import { randomInt } from 'node:crypto';
import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { hashPassword } from '../auth/password.js';
import { DATABASE, type Database } from '../database/database.types.js';
import { incrementRoutineItemsForCompletedOrder } from '../orders/routine-tracker.js';
import type {
  CreateBranchInput,
  CreateStaffInput,
  HqUpdateInventoryInput,
  HqUpdateOrderStatusInput,
  UpdateBranchInput,
  UpdateStaffInput,
  UpdateStorefrontSettingsInput,
  UpdateTebusMurahInput,
  UpsertBannerInput,
  UpsertProductInput,
  UpsertPromotionInput,
  UpsertVoucherInput,
} from './hq.schema.js';

export interface HqStaffMember {
  id: string;
  full_name: string;
  phone_number: string;
  member_code: string;
  role: 'branch_admin' | 'courier' | 'hq_admin';
  assigned_branch_id: string | null;
  branch_name: string | null;
  branch_code: string | null;
  created_at: string;
}

function toAmount(value: string | number): number {
  const amount = Number(value);
  return Number.isFinite(amount) ? Math.round(amount) : 0;
}

function toIso(value: Date | string): string {
  return value instanceof Date ? value.toISOString() : new Date(value).toISOString();
}

function maskPhone(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (digits.length < 8) return phone;
  return `${digits.slice(0, 4)}-****-${digits.slice(-4)}`;
}

const TRANSITIONS: Record<string, string[]> = {
  pending: ['preparing', 'cancelled'],
  confirmed: ['preparing', 'cancelled'],
  preparing: ['delivering', 'ready_pickup', 'cancelled'],
  delivering: ['completed', 'cancelled'],
  ready_pickup: ['completed', 'cancelled'],
  completed: [],
  cancelled: [],
};

const DAY_LABELS_ID = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'] as const;
const MONTH_LABELS_ID = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agu',
  'Sep',
  'Okt',
  'Nov',
  'Des',
] as const;

export interface HqSalesPoint {
  label: string;
  revenue: number;
  prev: number;
  orders: number;
}

export interface HqSalesSeries {
  daily: HqSalesPoint[];
  weekly: HqSalesPoint[];
  monthly: HqSalesPoint[];
}

export interface HqBranchSummary {
  branch_id: string;
  branch_code: string;
  branch_name: string;
  city: string;
  province: string;
  address: string;
  latitude: number;
  longitude: number;
  delivery_fee: number;
  free_shipping_min: number;
  operational_hours: Record<string, string>;
  whatsapp: string | null;
  is_active: boolean;
  is_online_open: boolean;
  out_of_stock_count: number;
  total_products: number;
  orders_count: number;
  members_count: number;
  gross_revenue: number;
  avg_order_value: number;
}

export interface HqOrderItem {
  product_id: string;
  name: string;
  qty: number;
  unit_price: number;
  notes: string | null;
}

export interface HqOrder {
  id: string;
  order_number: string;
  branch_id: string;
  branch_code: string;
  branch_name: string;
  customer_name: string;
  customer_member_code: string;
  customer_phone_masked: string;
  fulfillment_type: 'delivery' | 'pickup';
  delivery_address: string | null;
  delivery_slot: string;
  subtotal: number;
  discount_amount: number;
  shipping_fee: number;
  grand_total: number;
  points_earned: number;
  payment_method: string;
  payment_status: string;
  order_status: string;
  delivery_proof_url: string | null;
  created_at: string;
  items: HqOrderItem[];
}

export interface HqBranchInventoryItem {
  product_id: string;
  sku: string;
  name: string;
  category: string;
  unit: string;
  base_price: number;
  promo_price: number | null;
  stock_qty: number;
  is_available: boolean;
}

export interface HqBanner {
  id: string;
  title: string;
  subtitle: string;
  badge: string;
  image_url: string;
  target_path: string;
  starts_at: string;
  ends_at: string;
  sort_order: number;
  is_active: boolean;
}

export interface HqPromotion {
  id: string;
  branch_id: string | null;
  code: string;
  title: string;
  description: string;
  discount_type: string;
  discount_value: number;
  min_purchase: number;
  starts_at: string;
  ends_at: string;
  is_active: boolean;
}

export interface HqVoucher {
  id: string;
  code: string;
  title: string;
  description: string;
  discount_type: string;
  discount_value: number;
  min_purchase: number;
  quota: number;
  quota_used: number;
  points_cost: number | null;
  valid_until: string;
  is_active: boolean;
}

export interface HqTebusMurahItem {
  id: string;
  product_id: string;
  product_name: string;
  sku: string;
  branch_id: string | null;
  required_min_spend: number;
  special_price: number;
  is_active: boolean;
}

export interface HqMasterProduct {
  id: string;
  sku: string;
  barcode: string | null;
  name: string;
  category: string;
  unit: string;
  description: string;
  image_url: string;
  is_tebus_murah: boolean;
  tebus_murah_min_spend: number | null;
  min_base_price: number;
  min_promo_price: number | null;
}

function jakartaDayStartMs(date: Date): number {
  const iso = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' }).format(date);
  return Date.parse(`${iso}T00:00:00+07:00`);
}

function buildSalesSeries(
  rows: Array<{ created_at: Date | string; grand_total: string }>,
): HqSalesSeries {
  const now = new Date();
  const todayStart = jakartaDayStartMs(now);
  const DAY_MS = 86_400_000;

  const parsed = rows.map((row) => ({
    ts: row.created_at instanceof Date ? row.created_at.getTime() : Date.parse(row.created_at),
    amount: toAmount(row.grand_total),
  }));

  // 7 hari terakhir vs 7 hari sebelumnya
  const daily: HqSalesPoint[] = [];
  for (let offset = 6; offset >= 0; offset -= 1) {
    const start = todayStart - offset * DAY_MS;
    const end = start + DAY_MS;
    const prevStart = start - 7 * DAY_MS;
    const prevEnd = end - 7 * DAY_MS;

    let revenue = 0;
    let prev = 0;
    let orders = 0;
    for (const item of parsed) {
      if (item.ts >= start && item.ts < end) {
        revenue += item.amount;
        orders += 1;
      } else if (item.ts >= prevStart && item.ts < prevEnd) {
        prev += item.amount;
      }
    }
    const dayIdx = new Date(start + 7 * 3600_000).getUTCDay();
    daily.push({
      label: DAY_LABELS_ID[dayIdx] ?? 'Hari',
      revenue,
      prev,
      orders,
    });
  }

  // 4 minggu terakhir vs 4 minggu sebelumnya
  const weekly: HqSalesPoint[] = [];
  for (let w = 0; w < 4; w += 1) {
    const start = todayStart - (27 - w * 7) * DAY_MS;
    const end = start + 7 * DAY_MS;
    const prevStart = start - 28 * DAY_MS;
    const prevEnd = end - 28 * DAY_MS;

    let revenue = 0;
    let prev = 0;
    let orders = 0;
    for (const item of parsed) {
      if (item.ts >= start && item.ts < end) {
        revenue += item.amount;
        orders += 1;
      } else if (item.ts >= prevStart && item.ts < prevEnd) {
        prev += item.amount;
      }
    }
    weekly.push({
      label: `Mgg ${w + 1}`,
      revenue,
      prev,
      orders,
    });
  }

  // 6 bulan terakhir vs 6 bulan sebelumnya
  const jakartaParts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
  })
    .format(now)
    .split('-');
  const curYear = Number(jakartaParts[0]);
  const curMonthIdx = Number(jakartaParts[1]) - 1;

  const monthBounds = (year: number, monthIdx: number) => {
    const startDate = new Date(Date.UTC(year, monthIdx, 1, 0, 0, 0));
    const nextDate = new Date(Date.UTC(year, monthIdx + 1, 1, 0, 0, 0));
    return {
      start: startDate.getTime() - 7 * 3600_000,
      end: nextDate.getTime() - 7 * 3600_000,
      label: MONTH_LABELS_ID[((monthIdx % 12) + 12) % 12] ?? 'Bln',
    };
  };

  const monthly: HqSalesPoint[] = [];
  for (let offset = 5; offset >= 0; offset -= 1) {
    const current = monthBounds(curYear, curMonthIdx - offset);
    const previous = monthBounds(curYear, curMonthIdx - offset - 6);

    let revenue = 0;
    let prev = 0;
    let orders = 0;
    for (const item of parsed) {
      if (item.ts >= current.start && item.ts < current.end) {
        revenue += item.amount;
        orders += 1;
      } else if (item.ts >= previous.start && item.ts < previous.end) {
        prev += item.amount;
      }
    }
    monthly.push({
      label: current.label,
      revenue,
      prev,
      orders,
    });
  }

  return { daily, weekly, monthly };
}

@Injectable()
export class HqService {
  constructor(@Inject(DATABASE) private readonly db: Database) {}

  async overview(): Promise<{
    branches: HqBranchSummary[];
    totals: {
      active_branches: number;
      online_open_branches: number;
      total_orders: number;
      total_members: number;
      gross_revenue: number;
      avg_order_value: number;
    };
    series: HqSalesSeries;
  }> {
    const [result, memberCountRes, salesRowsRes] = await Promise.all([
      this.db.query<{
        branch_id: string;
        branch_code: string;
        branch_name: string;
        city: string;
        province: string;
        address: string;
        latitude: string;
        longitude: string;
        delivery_fee: string;
        free_shipping_min: string;
        operational_hours: Record<string, string>;
        whatsapp: string | null;
        is_active: boolean;
        is_online_open: boolean;
        out_of_stock_count: number;
        total_products: number;
        orders_count: number;
        members_count: number;
        gross_revenue: string;
      }>(
        `SELECT b.id AS branch_id,
                b.branch_code,
                b.name AS branch_name,
                r.name AS city,
                r.province,
                b.address,
                b.latitude::text AS latitude,
                b.longitude::text AS longitude,
                b.delivery_fee::text AS delivery_fee,
                b.free_shipping_min::text AS free_shipping_min,
                b.operational_hours,
                b.whatsapp,
                b.is_active,
                b.is_online_open,
                COALESCE(inv.out_of_stock_count, 0)::int AS out_of_stock_count,
                COALESCE(inv.total_products, 0)::int AS total_products,
                COALESCE(ord.orders_count, 0)::int AS orders_count,
                COALESCE(ord.members_count, 0)::int AS members_count,
                COALESCE(ord.gross_revenue, 0)::text AS gross_revenue
         FROM branches b
         JOIN regions r ON r.id = b.region_id
         LEFT JOIN (
           SELECT branch_id,
                  COUNT(*) FILTER (WHERE is_available = FALSE OR stock_qty = 0) AS out_of_stock_count,
                  COUNT(*) AS total_products
           FROM branch_inventories
           GROUP BY branch_id
         ) inv ON inv.branch_id = b.id
         LEFT JOIN (
           SELECT branch_id,
                  COUNT(*) FILTER (WHERE order_status <> 'cancelled') AS orders_count,
                  COUNT(DISTINCT user_id) FILTER (WHERE order_status <> 'cancelled') AS members_count,
                  COALESCE(SUM(grand_total) FILTER (WHERE order_status <> 'cancelled'), 0) AS gross_revenue
           FROM orders
           GROUP BY branch_id
         ) ord ON ord.branch_id = b.id
         ORDER BY r.name ASC, b.branch_code ASC`,
      ),
      this.db.query<{ total_members: number }>(
        `SELECT COUNT(*)::int AS total_members FROM users WHERE role = 'customer'`,
      ),
      this.db.query<{ created_at: Date | string; grand_total: string }>(
        `SELECT created_at, grand_total::text AS grand_total
         FROM orders
         WHERE order_status <> 'cancelled'
           AND created_at >= NOW() - INTERVAL '13 months'`,
      ),
    ]);

    const branches: HqBranchSummary[] = result.rows.map((row) => {
      const revenue = toAmount(row.gross_revenue);
      const ordersCount = row.orders_count;
      return {
        branch_id: row.branch_id,
        branch_code: row.branch_code,
        branch_name: row.branch_name,
        city: row.city,
        province: row.province,
        address: row.address,
        latitude: Number(row.latitude),
        longitude: Number(row.longitude),
        delivery_fee: toAmount(row.delivery_fee),
        free_shipping_min: toAmount(row.free_shipping_min),
        operational_hours: row.operational_hours ?? {},
        whatsapp: row.whatsapp ?? null,
        is_active: row.is_active,
        is_online_open: row.is_online_open,
        out_of_stock_count: row.out_of_stock_count,
        total_products: row.total_products,
        orders_count: ordersCount,
        members_count: row.members_count,
        gross_revenue: revenue,
        avg_order_value: ordersCount > 0 ? Math.round(revenue / ordersCount) : 0,
      };
    });

    const totalOrders = branches.reduce((sum, b) => sum + b.orders_count, 0);
    const grossRevenue = branches.reduce((sum, b) => sum + b.gross_revenue, 0);
    const totalMembers = memberCountRes.rows[0]?.total_members ?? 0;

    return {
      branches,
      totals: {
        active_branches: branches.filter((b) => b.is_active).length,
        online_open_branches: branches.filter((b) => b.is_online_open).length,
        total_orders: totalOrders,
        total_members: totalMembers,
        gross_revenue: grossRevenue,
        avg_order_value: totalOrders > 0 ? Math.round(grossRevenue / totalOrders) : 0,
      },
      series: buildSalesSeries(salesRowsRes.rows),
    };
  }

  async createBranch(input: CreateBranchInput): Promise<{ branch: HqBranchSummary }> {
    const existing = await this.db.query<{ id: string }>(
      'SELECT id FROM branches WHERE UPPER(branch_code) = $1',
      [input.branch_code],
    );
    if (existing.rows[0]) {
      throw new ConflictException({
        error: 'BRANCH_CODE_EXISTS',
        message: `Kode cabang ${input.branch_code} sudah terdaftar.`,
      });
    }

    const createdId = await this.db.withTransaction(async (tx) => {
      const regionLookup = await tx.query<{ id: string }>(
        'SELECT id FROM regions WHERE LOWER(name) = LOWER($1) LIMIT 1',
        [input.city],
      );
      let regionId = regionLookup.rows[0]?.id;
      if (!regionId) {
        const insertedRegion = await tx.query<{ id: string }>(
          'INSERT INTO regions (name, province) VALUES ($1, $2) RETURNING id',
          [input.city, input.province],
        );
        regionId = insertedRegion.rows[0]!.id;
      }

      const branchRes = await tx.query<{ id: string }>(
        `INSERT INTO branches (
           region_id, branch_code, name, address, latitude, longitude,
           free_shipping_min, delivery_fee, is_active, is_online_open,
           operational_hours, whatsapp
         )
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, TRUE, $9, $10::jsonb, $11)
         RETURNING id`,
        [
          regionId,
          input.branch_code,
          input.name,
          input.address,
          input.latitude,
          input.longitude,
          input.free_shipping_min,
          input.delivery_fee,
          input.is_online_open,
          JSON.stringify(input.operational_hours),
          input.whatsapp?.trim() ? input.whatsapp.trim() : null,
        ],
      );
      const newBranchId = branchRes.rows[0]!.id;

      if (input.catalog_source_branch_id) {
        const sourceCheck = await tx.query<{ id: string }>(
          'SELECT id FROM branches WHERE id = $1',
          [input.catalog_source_branch_id],
        );
        if (!sourceCheck.rows[0]) {
          throw new BadRequestException({
            error: 'SOURCE_BRANCH_NOT_FOUND',
            message: 'Cabang sumber katalog tidak ditemukan.',
          });
        }
        await tx.query(
          `INSERT INTO branch_inventories (branch_id, product_id, base_price, promo_price, stock_qty, is_available)
           SELECT $1, product_id, base_price, promo_price, stock_qty, is_available
           FROM branch_inventories
           WHERE branch_id = $2
           ON CONFLICT (branch_id, product_id) DO NOTHING`,
          [newBranchId, input.catalog_source_branch_id],
        );
      } else {
        await tx.query(
          `INSERT INTO branch_inventories (branch_id, product_id, base_price, promo_price, stock_qty, is_available)
           SELECT $1,
                  p.id,
                  COALESCE(MIN(bi.base_price), 10000),
                  MIN(bi.promo_price),
                  20,
                  TRUE
           FROM products p
           LEFT JOIN branch_inventories bi ON bi.product_id = p.id
           GROUP BY p.id
           ON CONFLICT (branch_id, product_id) DO NOTHING`,
          [newBranchId],
        );
      }

      return newBranchId;
    });

    const { branches } = await this.overview();
    const created = branches.find((b) => b.branch_id === createdId);
    if (!created) {
      throw new NotFoundException({
        error: 'BRANCH_NOT_FOUND',
        message: 'Cabang baru tidak ditemukan setelah disimpan.',
      });
    }
    return { branch: created };
  }

  async updateBranch(id: string, input: UpdateBranchInput): Promise<{ branch: HqBranchSummary }> {
    await this.db.withTransaction(async (tx) => {
      const existing = await tx.query<{ id: string }>('SELECT id FROM branches WHERE id = $1', [
        id,
      ]);
      if (!existing.rows[0]) {
        throw new NotFoundException({
          error: 'BRANCH_NOT_FOUND',
          message: 'Cabang tidak ditemukan.',
        });
      }

      const regionLookup = await tx.query<{ id: string }>(
        'SELECT id FROM regions WHERE LOWER(name) = LOWER($1) LIMIT 1',
        [input.city],
      );
      let regionId = regionLookup.rows[0]?.id;
      if (!regionId) {
        const insertedRegion = await tx.query<{ id: string }>(
          'INSERT INTO regions (name, province) VALUES ($1, $2) RETURNING id',
          [input.city, input.province],
        );
        regionId = insertedRegion.rows[0]!.id;
      }

      await tx.query(
        `UPDATE branches
         SET region_id = $2,
             name = $3,
             address = $4,
             latitude = $5,
             longitude = $6,
             delivery_fee = $7,
             free_shipping_min = $8,
             whatsapp = $9,
             operational_hours = $10::jsonb,
             is_online_open = COALESCE($11, is_online_open),
             is_active = COALESCE($12, is_active)
         WHERE id = $1`,
        [
          id,
          regionId,
          input.name,
          input.address,
          input.latitude,
          input.longitude,
          input.delivery_fee,
          input.free_shipping_min,
          input.whatsapp?.trim() ? input.whatsapp.trim() : null,
          JSON.stringify(input.operational_hours),
          input.is_online_open ?? null,
          input.is_active ?? null,
        ],
      );
    });

    const { branches } = await this.overview();
    const updated = branches.find((b) => b.branch_id === id);
    if (!updated) {
      throw new NotFoundException({
        error: 'BRANCH_NOT_FOUND',
        message: 'Cabang tidak ditemukan setelah diperbarui.',
      });
    }
    return { branch: updated };
  }

  async deleteBranch(id: string): Promise<{ deleted: boolean; archived: boolean }> {
    return this.db.withTransaction(async (tx) => {
      const existing = await tx.query<{ id: string }>('SELECT id FROM branches WHERE id = $1', [
        id,
      ]);
      if (!existing.rows[0]) {
        throw new NotFoundException({
          error: 'BRANCH_NOT_FOUND',
          message: 'Cabang tidak ditemukan.',
        });
      }

      const refs = await tx.query<{ ref_count: number }>(
        `SELECT (
           (SELECT COUNT(*) FROM orders WHERE branch_id = $1) +
           (SELECT COUNT(*) FROM users WHERE assigned_branch_id = $1)
         )::int AS ref_count`,
        [id],
      );

      if ((refs.rows[0]?.ref_count ?? 0) > 0) {
        await tx.query(
          'UPDATE branches SET is_active = FALSE, is_online_open = FALSE WHERE id = $1',
          [id],
        );
        return { deleted: false, archived: true };
      }

      await tx.query('DELETE FROM tebus_murah_items WHERE branch_id = $1', [id]);
      await tx.query('DELETE FROM promotions WHERE branch_id = $1', [id]);
      await tx.query('DELETE FROM branch_inventories WHERE branch_id = $1', [id]);
      await tx.query('DELETE FROM branches WHERE id = $1', [id]);
      return { deleted: true, archived: false };
    });
  }

  async updateBranchOnlineStatus(
    branchId: string,
    isOnlineOpen: boolean,
  ): Promise<{ branch: HqBranchSummary }> {
    const updated = await this.db.query<{ id: string }>(
      'UPDATE branches SET is_online_open = $2 WHERE id = $1 RETURNING id',
      [branchId, isOnlineOpen],
    );
    if (!updated.rows[0]) {
      throw new NotFoundException({
        error: 'BRANCH_NOT_FOUND',
        message: 'Cabang tidak ditemukan.',
      });
    }
    const { branches } = await this.overview();
    const branch = branches.find((b) => b.branch_id === branchId);
    if (!branch) {
      throw new NotFoundException({
        error: 'BRANCH_NOT_FOUND',
        message: 'Cabang tidak ditemukan.',
      });
    }
    return { branch };
  }

  async listOrders(branchId?: string, limit = 100): Promise<{ orders: HqOrder[] }> {
    const params: unknown[] = [];
    const whereClause = branchId ? `WHERE o.branch_id = $1` : '';
    if (branchId) params.push(branchId);
    params.push(limit);
    const limitParam = `$${params.length}`;

    const orderRes = await this.db.query<{
      id: string;
      order_number: string;
      branch_id: string;
      branch_code: string;
      branch_name: string;
      customer_name: string;
      customer_member_code: string;
      customer_phone: string;
      fulfillment_type: 'delivery' | 'pickup';
      delivery_address: string | null;
      delivery_slot: string;
      subtotal: string;
      discount_amount: string;
      shipping_fee: string;
      grand_total: string;
      points_earned: number;
      payment_method: string;
      payment_status: string;
      order_status: string;
      delivery_proof_url: string | null;
      created_at: Date | string;
    }>(
      `SELECT o.id, o.order_number, o.branch_id, b.branch_code, b.name AS branch_name,
              u.full_name AS customer_name, u.member_code AS customer_member_code,
              u.phone_number AS customer_phone,
              o.fulfillment_type, o.delivery_address, o.delivery_slot,
              o.subtotal::text AS subtotal, o.discount_amount::text AS discount_amount,
              o.shipping_fee::text AS shipping_fee, o.grand_total::text AS grand_total,
              o.points_earned, o.payment_method, o.payment_status, o.order_status,
              o.delivery_proof_url, o.created_at
       FROM orders o
       JOIN branches b ON b.id = o.branch_id
       JOIN users u ON u.id = o.user_id
       ${whereClause}
       ORDER BY o.created_at DESC
       LIMIT ${limitParam}`,
      params,
    );

    const rows = orderRes.rows;
    const itemsByOrder = new Map<string, HqOrderItem[]>();
    if (rows.length > 0) {
      const placeholders = rows.map((_, i) => `$${i + 1}`).join(', ');
      const itemRes = await this.db.query<{
        order_id: string;
        product_id: string;
        name: string;
        qty: number;
        unit_price: string;
        notes: string | null;
      }>(
        `SELECT oi.order_id, oi.product_id, p.name, oi.qty, oi.unit_price::text AS unit_price, oi.notes
         FROM order_items oi
         JOIN products p ON p.id = oi.product_id
         WHERE oi.order_id IN (${placeholders})
         ORDER BY p.name ASC`,
        rows.map((r) => r.id),
      );
      for (const item of itemRes.rows) {
        const list = itemsByOrder.get(item.order_id) ?? [];
        list.push({
          product_id: item.product_id,
          name: item.name,
          qty: item.qty,
          unit_price: toAmount(item.unit_price),
          notes: item.notes,
        });
        itemsByOrder.set(item.order_id, list);
      }
    }

    return {
      orders: rows.map((r) => ({
        id: r.id,
        order_number: r.order_number,
        branch_id: r.branch_id,
        branch_code: r.branch_code,
        branch_name: r.branch_name,
        customer_name: r.customer_name,
        customer_member_code: r.customer_member_code,
        customer_phone_masked: maskPhone(r.customer_phone),
        fulfillment_type: r.fulfillment_type,
        delivery_address: r.delivery_address,
        delivery_slot: r.delivery_slot,
        subtotal: toAmount(r.subtotal),
        discount_amount: toAmount(r.discount_amount),
        shipping_fee: toAmount(r.shipping_fee),
        grand_total: toAmount(r.grand_total),
        points_earned: r.points_earned,
        payment_method: r.payment_method,
        payment_status: r.payment_status,
        order_status: r.order_status,
        delivery_proof_url: r.delivery_proof_url ?? null,
        created_at: toIso(r.created_at),
        items: itemsByOrder.get(r.id) ?? [],
      })),
    };
  }

  async updateOrderStatus(
    orderId: string,
    input: HqUpdateOrderStatusInput,
  ): Promise<{ order: HqOrder }> {
    const updatedOrder = await this.db.withTransaction(async (tx) => {
      const res = await tx.query<{
        id: string;
        user_id: string;
        order_number: string;
        branch_id: string;
        branch_code: string;
        branch_name: string;
        customer_name: string;
        customer_member_code: string;
        customer_phone: string;
        fulfillment_type: 'delivery' | 'pickup';
        delivery_address: string | null;
        delivery_slot: string;
        subtotal: string;
        discount_amount: string;
        shipping_fee: string;
        grand_total: string;
        points_earned: number;
        payment_method: string;
        payment_status: string;
        order_status: string;
        delivery_proof_url: string | null;
        created_at: Date | string;
      }>(
        `SELECT o.id, o.user_id, o.order_number, o.branch_id, b.branch_code, b.name AS branch_name,
                u.full_name AS customer_name, u.member_code AS customer_member_code,
                u.phone_number AS customer_phone,
                o.fulfillment_type, o.delivery_address, o.delivery_slot,
                o.subtotal::text AS subtotal, o.discount_amount::text AS discount_amount,
                o.shipping_fee::text AS shipping_fee, o.grand_total::text AS grand_total,
                o.points_earned, o.payment_method, o.payment_status, o.order_status,
                o.delivery_proof_url, o.created_at
         FROM orders o
         JOIN branches b ON b.id = o.branch_id
         JOIN users u ON u.id = o.user_id
         WHERE o.id = $1
         FOR UPDATE OF o`,
        [orderId],
      );
      const order = res.rows[0];
      if (!order) {
        throw new NotFoundException({
          error: 'ORDER_NOT_FOUND',
          message: 'Pesanan tidak ditemukan.',
        });
      }

      const allowed = TRANSITIONS[order.order_status] ?? [];
      if (!allowed.includes(input.status)) {
        throw new ConflictException({
          error: 'INVALID_STATUS_TRANSITION',
          message: `Status ${order.order_status} tidak dapat diubah langsung menjadi ${input.status}.`,
        });
      }
      if (input.status === 'delivering' && order.fulfillment_type !== 'delivery') {
        throw new BadRequestException({
          error: 'DELIVERY_ONLY',
          message: 'Status Dalam Pengantaran hanya untuk pesanan antar.',
        });
      }
      if (input.status === 'ready_pickup' && order.fulfillment_type !== 'pickup') {
        throw new BadRequestException({
          error: 'PICKUP_ONLY',
          message: 'Status Siap Diambil hanya untuk pesanan ambil di toko.',
        });
      }

      await tx.query('UPDATE orders SET order_status = $2 WHERE id = $1', [order.id, input.status]);
      await tx.query(
        `INSERT INTO order_status_events (order_id, status, note)
         VALUES ($1, $2, $3)`,
        [order.id, input.status, input.note?.trim() || 'Status diperbarui oleh Admin Pusat HQ.'],
      );
      if (input.status === 'completed') {
        await incrementRoutineItemsForCompletedOrder(tx, order.id, order.user_id);
      }

      const itemRes = await tx.query<{
        product_id: string;
        name: string;
        qty: number;
        unit_price: string;
        notes: string | null;
      }>(
        `SELECT oi.product_id, p.name, oi.qty, oi.unit_price::text AS unit_price, oi.notes
         FROM order_items oi
         JOIN products p ON p.id = oi.product_id
         WHERE oi.order_id = $1
         ORDER BY p.name ASC`,
        [order.id],
      );

      return {
        id: order.id,
        order_number: order.order_number,
        branch_id: order.branch_id,
        branch_code: order.branch_code,
        branch_name: order.branch_name,
        customer_name: order.customer_name,
        customer_member_code: order.customer_member_code,
        customer_phone_masked: maskPhone(order.customer_phone),
        fulfillment_type: order.fulfillment_type,
        delivery_address: order.delivery_address,
        delivery_slot: order.delivery_slot,
        subtotal: toAmount(order.subtotal),
        discount_amount: toAmount(order.discount_amount),
        shipping_fee: toAmount(order.shipping_fee),
        grand_total: toAmount(order.grand_total),
        points_earned: order.points_earned,
        payment_method: order.payment_method,
        payment_status: order.payment_status,
        order_status: input.status,
        delivery_proof_url: order.delivery_proof_url ?? null,
        created_at: toIso(order.created_at),
        items: itemRes.rows.map((item) => ({
          product_id: item.product_id,
          name: item.name,
          qty: item.qty,
          unit_price: toAmount(item.unit_price),
          notes: item.notes,
        })),
      };
    });

    return { order: updatedOrder };
  }

  async branchInventory(branchId: string): Promise<{ items: HqBranchInventoryItem[] }> {
    const branchCheck = await this.db.query<{ id: string }>(
      'SELECT id FROM branches WHERE id = $1',
      [branchId],
    );
    if (!branchCheck.rows[0]) {
      throw new NotFoundException({
        error: 'BRANCH_NOT_FOUND',
        message: 'Cabang tidak ditemukan.',
      });
    }

    const result = await this.db.query<{
      product_id: string;
      sku: string;
      name: string;
      category: string;
      unit: string;
      base_price: string;
      promo_price: string | null;
      stock_qty: number;
      is_available: boolean;
    }>(
      `SELECT p.id AS product_id, p.sku, p.name, p.category, p.unit,
              bi.base_price::text AS base_price,
              bi.promo_price::text AS promo_price,
              bi.stock_qty, bi.is_available
       FROM branch_inventories bi
       JOIN products p ON p.id = bi.product_id
       WHERE bi.branch_id = $1
       ORDER BY p.category ASC, p.name ASC`,
      [branchId],
    );

    return {
      items: result.rows.map((row) => ({
        product_id: row.product_id,
        sku: row.sku,
        name: row.name,
        category: row.category,
        unit: row.unit,
        base_price: toAmount(row.base_price),
        promo_price: row.promo_price === null ? null : toAmount(row.promo_price),
        stock_qty: row.stock_qty,
        is_available: row.is_available,
      })),
    };
  }

  async updateBranchInventory(
    branchId: string,
    productId: string,
    input: HqUpdateInventoryInput,
  ): Promise<{ item: HqBranchInventoryItem }> {
    const hasPromoPrice = input.promo_price !== undefined;
    const result = await this.db.query<{
      product_id: string;
      sku: string;
      name: string;
      category: string;
      unit: string;
      base_price: string;
      promo_price: string | null;
      stock_qty: number;
      is_available: boolean;
    }>(
      `UPDATE branch_inventories bi
       SET stock_qty = COALESCE($3, bi.stock_qty),
           is_available = COALESCE($4, bi.is_available),
           base_price = COALESCE($5, bi.base_price),
           promo_price = CASE WHEN $6::boolean THEN $7::numeric ELSE bi.promo_price END,
           updated_at = NOW()
       FROM products p
       WHERE bi.branch_id = $1 AND bi.product_id = $2 AND p.id = bi.product_id
       RETURNING p.id AS product_id, p.sku, p.name, p.category, p.unit,
                 bi.base_price::text AS base_price,
                 bi.promo_price::text AS promo_price,
                 bi.stock_qty, bi.is_available`,
      [
        branchId,
        productId,
        input.stock_qty ?? null,
        input.is_available ?? null,
        input.base_price ?? null,
        hasPromoPrice,
        input.promo_price ?? null,
      ],
    );
    const row = result.rows[0];
    if (!row) {
      throw new NotFoundException({
        error: 'INVENTORY_NOT_FOUND',
        message: 'Stok produk tidak ditemukan pada cabang tersebut.',
      });
    }
    return {
      item: {
        product_id: row.product_id,
        sku: row.sku,
        name: row.name,
        category: row.category,
        unit: row.unit,
        base_price: toAmount(row.base_price),
        promo_price: row.promo_price === null ? null : toAmount(row.promo_price),
        stock_qty: row.stock_qty,
        is_available: row.is_available,
      },
    };
  }

  async getSettings(): Promise<{ ticker_text: string }> {
    const res = await this.db.query<{ value: string }>(
      `SELECT value FROM storefront_settings WHERE key = 'ticker_text' LIMIT 1`,
    );
    return {
      ticker_text: res.rows[0]?.value ?? '',
    };
  }

  async updateSettings(input: UpdateStorefrontSettingsInput): Promise<{ ticker_text: string }> {
    const res = await this.db.query<{ value: string }>(
      `INSERT INTO storefront_settings (key, value, updated_at)
       VALUES ('ticker_text', $1, NOW())
       ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = NOW()
       RETURNING value`,
      [input.ticker_text],
    );
    return { ticker_text: res.rows[0]?.value ?? input.ticker_text };
  }

  async listBanners(): Promise<{ banners: HqBanner[] }> {
    const result = await this.db.query<{
      id: string;
      title: string;
      subtitle: string;
      badge: string;
      image_url: string;
      target_path: string;
      starts_at: Date | string;
      ends_at: Date | string;
      sort_order: number;
      is_active: boolean;
    }>(
      `SELECT id, title, subtitle, badge, image_url, target_path,
              starts_at, ends_at, sort_order, is_active
       FROM hero_banners
       ORDER BY sort_order ASC, created_at DESC`,
    );
    return {
      banners: result.rows.map((r) => ({
        ...r,
        starts_at: toIso(r.starts_at),
        ends_at: toIso(r.ends_at),
      })),
    };
  }

  async upsertBanner(input: UpsertBannerInput, id?: string): Promise<{ banner: HqBanner }> {
    const startsAt = input.starts_at ?? new Date().toISOString();
    const sql = id
      ? `UPDATE hero_banners
         SET title = $2, subtitle = $3, badge = $4, image_url = $5, target_path = $6,
             starts_at = $7::timestamptz, ends_at = $8::timestamptz, sort_order = $9,
             is_active = $10, updated_at = NOW()
         WHERE id = $1
         RETURNING id, title, subtitle, badge, image_url, target_path, starts_at, ends_at, sort_order, is_active`
      : `INSERT INTO hero_banners (
           title, subtitle, badge, image_url, target_path, starts_at, ends_at, sort_order, is_active
         )
         VALUES ($1, $2, $3, $4, $5, $6::timestamptz, $7::timestamptz, $8, $9)
         RETURNING id, title, subtitle, badge, image_url, target_path, starts_at, ends_at, sort_order, is_active`;

    const params = id
      ? [
          id,
          input.title,
          input.subtitle,
          input.badge,
          input.image_url,
          input.target_path,
          startsAt,
          input.ends_at,
          input.sort_order,
          input.is_active,
        ]
      : [
          input.title,
          input.subtitle,
          input.badge,
          input.image_url,
          input.target_path,
          startsAt,
          input.ends_at,
          input.sort_order,
          input.is_active,
        ];

    const result = await this.db.query<{
      id: string;
      title: string;
      subtitle: string;
      badge: string;
      image_url: string;
      target_path: string;
      starts_at: Date | string;
      ends_at: Date | string;
      sort_order: number;
      is_active: boolean;
    }>(sql, params);

    const row = result.rows[0];
    if (!row) {
      throw new NotFoundException({
        error: 'BANNER_NOT_FOUND',
        message: 'Banner tidak ditemukan.',
      });
    }
    return {
      banner: { ...row, starts_at: toIso(row.starts_at), ends_at: toIso(row.ends_at) },
    };
  }

  async deleteBanner(id: string): Promise<{ deleted: true }> {
    const result = await this.db.query<{ id: string }>(
      'DELETE FROM hero_banners WHERE id = $1 RETURNING id',
      [id],
    );
    if (!result.rows[0]) {
      throw new NotFoundException({
        error: 'BANNER_NOT_FOUND',
        message: 'Banner tidak ditemukan.',
      });
    }
    return { deleted: true };
  }

  async listPromotions(): Promise<{ promotions: HqPromotion[] }> {
    const result = await this.db.query<{
      id: string;
      branch_id: string | null;
      code: string;
      title: string;
      description: string;
      discount_type: string;
      discount_value: string;
      min_purchase: string;
      starts_at: Date | string;
      ends_at: Date | string;
      is_active: boolean;
    }>(
      `SELECT id, branch_id, code, title, description, discount_type, discount_value,
              min_purchase, starts_at, ends_at, is_active
       FROM promotions
       ORDER BY ends_at DESC`,
    );
    return {
      promotions: result.rows.map((r) => ({
        ...r,
        discount_value: toAmount(r.discount_value),
        min_purchase: toAmount(r.min_purchase),
        starts_at: toIso(r.starts_at),
        ends_at: toIso(r.ends_at),
      })),
    };
  }

  async upsertPromotion(
    input: UpsertPromotionInput,
    id?: string,
  ): Promise<{ promotion: HqPromotion }> {
    const startsAt = input.starts_at ?? new Date().toISOString();
    const sql = id
      ? `UPDATE promotions
         SET branch_id = $2, code = $3, title = $4, description = $5, discount_type = $6,
             discount_value = $7, min_purchase = $8, starts_at = $9::timestamptz,
             ends_at = $10::timestamptz, is_active = $11
         WHERE id = $1
         RETURNING id, branch_id, code, title, description, discount_type, discount_value, min_purchase, starts_at, ends_at, is_active`
      : `INSERT INTO promotions (
           branch_id, code, title, description, discount_type, discount_value, min_purchase, starts_at, ends_at, is_active
         )
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8::timestamptz, $9::timestamptz, $10)
         ON CONFLICT (code) DO UPDATE SET
           branch_id = EXCLUDED.branch_id,
           title = EXCLUDED.title,
           description = EXCLUDED.description,
           discount_type = EXCLUDED.discount_type,
           discount_value = EXCLUDED.discount_value,
           min_purchase = EXCLUDED.min_purchase,
           starts_at = EXCLUDED.starts_at,
           ends_at = EXCLUDED.ends_at,
           is_active = EXCLUDED.is_active
         RETURNING id, branch_id, code, title, description, discount_type, discount_value, min_purchase, starts_at, ends_at, is_active`;

    const params = id
      ? [
          id,
          input.branch_id,
          input.code,
          input.title,
          input.description,
          input.discount_type,
          input.discount_value,
          input.min_purchase,
          startsAt,
          input.ends_at,
          input.is_active,
        ]
      : [
          input.branch_id,
          input.code,
          input.title,
          input.description,
          input.discount_type,
          input.discount_value,
          input.min_purchase,
          startsAt,
          input.ends_at,
          input.is_active,
        ];

    const result = await this.db.query<{
      id: string;
      branch_id: string | null;
      code: string;
      title: string;
      description: string;
      discount_type: string;
      discount_value: string;
      min_purchase: string;
      starts_at: Date | string;
      ends_at: Date | string;
      is_active: boolean;
    }>(sql, params);

    const row = result.rows[0];
    if (!row) {
      throw new NotFoundException({
        error: 'PROMOTION_NOT_FOUND',
        message: 'Promo tidak ditemukan.',
      });
    }
    return {
      promotion: {
        ...row,
        discount_value: toAmount(row.discount_value),
        min_purchase: toAmount(row.min_purchase),
        starts_at: toIso(row.starts_at),
        ends_at: toIso(row.ends_at),
      },
    };
  }

  async listTebusMurah(): Promise<{ items: HqTebusMurahItem[] }> {
    const result = await this.db.query<{
      id: string;
      product_id: string;
      product_name: string;
      sku: string;
      branch_id: string | null;
      required_min_spend: string;
      special_price: string;
      is_active: boolean;
    }>(
      `SELECT tm.id, tm.product_id, p.name AS product_name, p.sku, tm.branch_id,
              tm.required_min_spend, tm.special_price, tm.is_active
       FROM tebus_murah_items tm
       JOIN products p ON p.id = tm.product_id
       ORDER BY tm.is_active DESC, p.name ASC`,
    );
    return {
      items: result.rows.map((r) => ({
        ...r,
        required_min_spend: toAmount(r.required_min_spend),
        special_price: toAmount(r.special_price),
      })),
    };
  }

  async upsertTebusMurah(input: UpdateTebusMurahInput): Promise<{ item: HqTebusMurahItem }> {
    const prod = await this.db.query<{ id: string; name: string; sku: string }>(
      'SELECT id, name, sku FROM products WHERE id = $1',
      [input.product_id],
    );
    const product = prod.rows[0];
    if (!product) {
      throw new NotFoundException({
        error: 'PRODUCT_NOT_FOUND',
        message: 'Produk tidak ditemukan.',
      });
    }

    const updated = await this.db.withTransaction(async (tx) => {
      if (input.branch_id === null) {
        await tx.query(
          `UPDATE products
           SET is_tebus_murah = $2,
               tebus_murah_min_spend = $3
           WHERE id = $1`,
          [input.product_id, input.is_active, input.required_min_spend],
        );

        const existingNational = await tx.query<{ id: string }>(
          `SELECT id FROM tebus_murah_items
           WHERE product_id = $1 AND branch_id IS NULL
           ORDER BY id ASC
           LIMIT 1`,
          [input.product_id],
        );
        const existingId = existingNational.rows[0]?.id;
        if (existingId) {
          const res = await tx.query<{
            id: string;
            product_id: string;
            branch_id: string | null;
            required_min_spend: string;
            special_price: string;
            is_active: boolean;
          }>(
            `UPDATE tebus_murah_items
             SET required_min_spend = $2,
                 special_price = $3,
                 is_active = $4
             WHERE id = $1
             RETURNING id, product_id, branch_id, required_min_spend, special_price, is_active`,
            [existingId, input.required_min_spend, input.special_price, input.is_active],
          );
          return res.rows[0]!;
        }

        const inserted = await tx.query<{
          id: string;
          product_id: string;
          branch_id: string | null;
          required_min_spend: string;
          special_price: string;
          is_active: boolean;
        }>(
          `INSERT INTO tebus_murah_items (
             product_id, branch_id, required_min_spend, special_price, is_active
           )
           VALUES ($1, NULL, $2, $3, $4)
           RETURNING id, product_id, branch_id, required_min_spend, special_price, is_active`,
          [input.product_id, input.required_min_spend, input.special_price, input.is_active],
        );
        return inserted.rows[0]!;
      }

      const res = await tx.query<{
        id: string;
        product_id: string;
        branch_id: string | null;
        required_min_spend: string;
        special_price: string;
        is_active: boolean;
      }>(
        `INSERT INTO tebus_murah_items (
           product_id, branch_id, required_min_spend, special_price, is_active
         )
         VALUES ($1, $2, $3, $4, $5)
         ON CONFLICT (product_id, branch_id) DO UPDATE SET
           required_min_spend = EXCLUDED.required_min_spend,
           special_price = EXCLUDED.special_price,
           is_active = EXCLUDED.is_active
         RETURNING id, product_id, branch_id, required_min_spend, special_price, is_active`,
        [
          input.product_id,
          input.branch_id,
          input.required_min_spend,
          input.special_price,
          input.is_active,
        ],
      );
      return res.rows[0]!;
    });

    return {
      item: {
        id: updated.id,
        product_id: updated.product_id,
        product_name: product.name,
        sku: product.sku,
        branch_id: updated.branch_id,
        required_min_spend: toAmount(updated.required_min_spend),
        special_price: toAmount(updated.special_price),
        is_active: updated.is_active,
      },
    };
  }

  async deletePromotion(id: string): Promise<{ deleted: true }> {
    const res = await this.db.query<{ id: string }>(
      'DELETE FROM promotions WHERE id = $1 RETURNING id',
      [id],
    );
    if (!res.rows[0]) {
      throw new NotFoundException({
        error: 'PROMOTION_NOT_FOUND',
        message: 'Promosi tidak ditemukan.',
      });
    }
    return { deleted: true };
  }

  async deleteTebusMurah(id: string): Promise<{ deleted: true }> {
    await this.db.withTransaction(async (tx) => {
      const deleted = await tx.query<{ product_id: string; branch_id: string | null }>(
        'DELETE FROM tebus_murah_items WHERE id = $1 RETURNING product_id, branch_id',
        [id],
      );
      const row = deleted.rows[0];
      if (!row) {
        throw new NotFoundException({
          error: 'TEBUS_MURAH_NOT_FOUND',
          message: 'Item Tebus Murah tidak ditemukan.',
        });
      }
      if (row.branch_id === null) {
        const remaining = await tx.query<{ active_count: number }>(
          `SELECT COUNT(*)::int AS active_count
           FROM tebus_murah_items
           WHERE product_id = $1 AND branch_id IS NULL AND is_active = TRUE`,
          [row.product_id],
        );
        if ((remaining.rows[0]?.active_count ?? 0) === 0) {
          await tx.query('UPDATE products SET is_tebus_murah = FALSE WHERE id = $1', [
            row.product_id,
          ]);
        }
      }
    });
    return { deleted: true };
  }

  async listVouchers(): Promise<{ vouchers: HqVoucher[] }> {
    const result = await this.db.query<{
      id: string;
      code: string;
      title: string;
      description: string;
      discount_type: string;
      discount_value: string;
      min_purchase: string;
      quota: number;
      quota_used: number;
      points_cost: number | null;
      valid_until: Date | string;
      is_active: boolean;
    }>(
      `SELECT v.id, v.code, v.title, v.description, v.discount_type, v.discount_value,
              v.min_purchase, v.quota, v.points_cost, v.valid_until, v.is_active,
              GREATEST(COALESCE(uv.used_count, 0), COALESCE(ord.used_count, 0))::int AS quota_used
       FROM vouchers v
       LEFT JOIN (
         SELECT voucher_id, COUNT(*) FILTER (WHERE status = 'used') AS used_count
         FROM user_vouchers
         GROUP BY voucher_id
       ) uv ON uv.voucher_id = v.id
       LEFT JOIN (
         SELECT voucher_id, COUNT(*) FILTER (WHERE order_status <> 'cancelled') AS used_count
         FROM orders
         WHERE voucher_id IS NOT NULL
         GROUP BY voucher_id
       ) ord ON ord.voucher_id = v.id
       ORDER BY v.valid_until DESC`,
    );
    return {
      vouchers: result.rows.map((r) => ({
        ...r,
        discount_value: toAmount(r.discount_value),
        min_purchase: toAmount(r.min_purchase),
        valid_until: toIso(r.valid_until),
      })),
    };
  }

  async upsertVoucher(input: UpsertVoucherInput, id?: string): Promise<{ voucher: HqVoucher }> {
    const sql = id
      ? `UPDATE vouchers
         SET code = $2, title = $3, description = $4, discount_type = $5, discount_value = $6,
             min_purchase = $7, quota = $8, points_cost = $9, valid_until = $10::timestamptz,
             is_active = $11
         WHERE id = $1
         RETURNING id, code, title, description, discount_type, discount_value, min_purchase, quota, points_cost, valid_until, is_active`
      : `INSERT INTO vouchers (
           code, title, description, discount_type, discount_value, min_purchase, quota, points_cost, valid_until, is_active
         )
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9::timestamptz, $10)
         ON CONFLICT (code) DO UPDATE SET
           title = EXCLUDED.title,
           description = EXCLUDED.description,
           discount_type = EXCLUDED.discount_type,
           discount_value = EXCLUDED.discount_value,
           min_purchase = EXCLUDED.min_purchase,
           quota = EXCLUDED.quota,
           points_cost = EXCLUDED.points_cost,
           valid_until = EXCLUDED.valid_until,
           is_active = EXCLUDED.is_active
         RETURNING id, code, title, description, discount_type, discount_value, min_purchase, quota, points_cost, valid_until, is_active`;

    const params = id
      ? [
          id,
          input.code,
          input.title,
          input.description,
          input.discount_type,
          input.discount_value,
          input.min_purchase,
          input.quota,
          input.points_cost ?? null,
          input.valid_until,
          input.is_active,
        ]
      : [
          input.code,
          input.title,
          input.description,
          input.discount_type,
          input.discount_value,
          input.min_purchase,
          input.quota,
          input.points_cost ?? null,
          input.valid_until,
          input.is_active,
        ];

    const result = await this.db.query<{
      id: string;
      code: string;
      title: string;
      description: string;
      discount_type: string;
      discount_value: string;
      min_purchase: string;
      quota: number;
      points_cost: number | null;
      valid_until: Date | string;
      is_active: boolean;
    }>(sql, params);

    const row = result.rows[0];
    if (!row) {
      throw new NotFoundException({
        error: 'VOUCHER_NOT_FOUND',
        message: 'Voucher tidak ditemukan.',
      });
    }

    const usedRes = await this.db.query<{ used_count: number }>(
      `SELECT GREATEST(
                (SELECT COUNT(*) FROM user_vouchers WHERE voucher_id = $1 AND status = 'used'),
                (SELECT COUNT(*) FROM orders WHERE voucher_id = $1 AND order_status <> 'cancelled')
              )::int AS used_count`,
      [row.id],
    );

    return {
      voucher: {
        ...row,
        discount_value: toAmount(row.discount_value),
        min_purchase: toAmount(row.min_purchase),
        quota_used: usedRes.rows[0]?.used_count ?? 0,
        valid_until: toIso(row.valid_until),
      },
    };
  }

  async deleteVoucher(id: string): Promise<{ deleted: boolean; archived: boolean }> {
    return this.db.withTransaction(async (tx) => {
      const existing = await tx.query<{ id: string }>('SELECT id FROM vouchers WHERE id = $1', [
        id,
      ]);
      if (!existing.rows[0]) {
        throw new NotFoundException({
          error: 'VOUCHER_NOT_FOUND',
          message: 'Voucher tidak ditemukan.',
        });
      }

      const refs = await tx.query<{ order_count: number }>(
        'SELECT COUNT(*)::int AS order_count FROM orders WHERE voucher_id = $1',
        [id],
      );
      if ((refs.rows[0]?.order_count ?? 0) > 0) {
        await tx.query('UPDATE vouchers SET is_active = FALSE WHERE id = $1', [id]);
        return { deleted: false, archived: true };
      }

      await tx.query('DELETE FROM user_vouchers WHERE voucher_id = $1', [id]);
      await tx.query('DELETE FROM vouchers WHERE id = $1', [id]);
      return { deleted: true, archived: false };
    });
  }

  async listProducts(): Promise<{ products: HqMasterProduct[] }> {
    const result = await this.db.query<{
      id: string;
      sku: string;
      barcode: string | null;
      name: string;
      category: string;
      unit: string;
      description: string;
      image_url: string;
      is_tebus_murah: boolean;
      tebus_murah_min_spend: string | null;
      min_base_price: string | null;
      min_promo_price: string | null;
    }>(
      `SELECT p.id, p.sku, p.barcode, p.name, p.category, p.unit, p.description, p.image_url,
              p.is_tebus_murah, p.tebus_murah_min_spend,
              MIN(bi.base_price)::text AS min_base_price,
              MIN(bi.promo_price)::text AS min_promo_price
       FROM products p
       LEFT JOIN branch_inventories bi ON bi.product_id = p.id
       GROUP BY p.id
       ORDER BY p.category ASC, p.name ASC`,
    );
    return {
      products: result.rows.map((r) => ({
        id: r.id,
        sku: r.sku,
        barcode: r.barcode,
        name: r.name,
        category: r.category,
        unit: r.unit,
        description: r.description,
        image_url: r.image_url,
        is_tebus_murah: r.is_tebus_murah,
        tebus_murah_min_spend:
          r.tebus_murah_min_spend !== null ? toAmount(r.tebus_murah_min_spend) : null,
        min_base_price: r.min_base_price !== null ? toAmount(r.min_base_price) : 0,
        min_promo_price: r.min_promo_price !== null ? toAmount(r.min_promo_price) : null,
      })),
    };
  }

  async upsertProduct(
    input: UpsertProductInput,
    id?: string,
  ): Promise<{ product: HqMasterProduct }> {
    const productId = await this.db.withTransaction(async (tx) => {
      const hasBarcode = input.barcode !== undefined;
      const sql = id
        ? `UPDATE products
           SET sku = $2, name = $3, category = $4, unit = $5, description = $6,
               image_url = $7, is_tebus_murah = $8, tebus_murah_min_spend = $9,
               barcode = CASE WHEN $10::boolean THEN $11 ELSE barcode END
           WHERE id = $1
           RETURNING id`
        : `INSERT INTO products (
             sku, name, category, unit, description, image_url, is_tebus_murah, tebus_murah_min_spend, barcode
           )
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
           ON CONFLICT (sku) DO UPDATE SET
             name = EXCLUDED.name,
             category = EXCLUDED.category,
             unit = EXCLUDED.unit,
             description = EXCLUDED.description,
             image_url = EXCLUDED.image_url,
             is_tebus_murah = EXCLUDED.is_tebus_murah,
             tebus_murah_min_spend = EXCLUDED.tebus_murah_min_spend,
             barcode = COALESCE(EXCLUDED.barcode, products.barcode)
           RETURNING id`;

      const params = id
        ? [
            id,
            input.sku,
            input.name,
            input.category,
            input.unit,
            input.description,
            input.image_url,
            input.is_tebus_murah,
            input.is_tebus_murah ? (input.tebus_murah_min_spend ?? 50000) : null,
            hasBarcode,
            input.barcode ?? null,
          ]
        : [
            input.sku,
            input.name,
            input.category,
            input.unit,
            input.description,
            input.image_url,
            input.is_tebus_murah,
            input.is_tebus_murah ? (input.tebus_murah_min_spend ?? 50000) : null,
            input.barcode ?? null,
          ];

      const res = await tx.query<{ id: string }>(sql, params);
      const savedId = res.rows[0]?.id;
      if (!savedId) {
        throw new NotFoundException({
          error: 'PRODUCT_NOT_FOUND',
          message: 'Produk tidak ditemukan.',
        });
      }

      const shouldSyncAllBranchPrices = !id || input.apply_price_to_all_branches;
      if (shouldSyncAllBranchPrices && input.base_price !== undefined) {
        await tx.query(
          `INSERT INTO branch_inventories (branch_id, product_id, base_price, promo_price, stock_qty, is_available)
           SELECT b.id, $1, $2, $3, 20, TRUE FROM branches b WHERE b.is_active = TRUE
           ON CONFLICT (branch_id, product_id) DO UPDATE SET
             base_price = EXCLUDED.base_price,
             promo_price = EXCLUDED.promo_price,
             updated_at = NOW()`,
          [savedId, input.base_price, input.promo_price ?? null],
        );
      } else if (shouldSyncAllBranchPrices && input.promo_price !== undefined) {
        await tx.query(
          `UPDATE branch_inventories
           SET promo_price = $2, updated_at = NOW()
           WHERE product_id = $1`,
          [savedId, input.promo_price],
        );
      }

      return savedId;
    });

    const { products } = await this.listProducts();
    const saved = products.find((p) => p.id === productId);
    if (!saved) {
      throw new NotFoundException({
        error: 'PRODUCT_NOT_FOUND',
        message: 'Produk tidak ditemukan.',
      });
    }
    return { product: saved };
  }

  async deleteProduct(id: string): Promise<{ deleted: boolean; archived: boolean }> {
    return this.db.withTransaction(async (tx) => {
      const existing = await tx.query<{ id: string }>('SELECT id FROM products WHERE id = $1', [
        id,
      ]);
      if (!existing.rows[0]) {
        throw new NotFoundException({
          error: 'PRODUCT_NOT_FOUND',
          message: 'Produk tidak ditemukan.',
        });
      }

      await tx.query('DELETE FROM tebus_murah_items WHERE product_id = $1', [id]);
      await tx.query('DELETE FROM member_cart_items WHERE product_id = $1', [id]);
      await tx.query('DELETE FROM user_routine_items WHERE product_id = $1', [id]);
      await tx.query('DELETE FROM branch_inventories WHERE product_id = $1', [id]);

      const refs = await tx.query<{ order_count: number }>(
        'SELECT COUNT(*)::int AS order_count FROM order_items WHERE product_id = $1',
        [id],
      );
      if ((refs.rows[0]?.order_count ?? 0) > 0) {
        await tx.query('UPDATE products SET is_tebus_murah = FALSE WHERE id = $1', [id]);
        return { deleted: false, archived: true };
      }

      await tx.query('DELETE FROM products WHERE id = $1', [id]);
      return { deleted: true, archived: false };
    });
  }

  async revenueReportCsv(): Promise<{
    filename: string;
    csv: string;
    summary: { total_orders: number; gross_revenue: number };
  }> {
    const { branches, totals } = await this.overview();
    const escapeCsv = (val: string | number) => `"${String(val ?? '').replace(/"/g, '""')}"`;

    const header = [
      'Kode Cabang',
      'Nama Cabang',
      'Kota',
      'Layanan Online',
      'Stok Habis',
      'Total Pesanan',
      'Omzet Gabungan (Rp)',
    ].join(',');

    const lines = branches.map((b) =>
      [
        escapeCsv(b.branch_code),
        escapeCsv(b.branch_name),
        escapeCsv(b.city),
        escapeCsv(b.is_online_open ? 'Buka' : 'Tutup'),
        b.out_of_stock_count,
        b.orders_count,
        b.gross_revenue,
      ].join(','),
    );

    const todayIso = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' }).format(
      new Date(),
    );

    return {
      filename: `laporan-omzet-gabungan-fresh-group-${todayIso}.csv`,
      csv: `\uFEFF${[header, ...lines].join('\r\n')}`,
      summary: {
        total_orders: totals.total_orders,
        gross_revenue: totals.gross_revenue,
      },
    };
  }

  async listStaff(): Promise<{ staff: HqStaffMember[] }> {
    const result = await this.db.query<{
      id: string;
      full_name: string;
      phone_number: string;
      member_code: string;
      role: 'branch_admin' | 'courier' | 'hq_admin';
      assigned_branch_id: string | null;
      branch_name: string | null;
      branch_code: string | null;
      created_at: Date | string;
    }>(
      `SELECT u.id, u.full_name, u.phone_number, u.member_code, u.role,
              u.assigned_branch_id, b.name AS branch_name, b.branch_code, u.created_at
       FROM users u
       LEFT JOIN branches b ON b.id = u.assigned_branch_id
       WHERE u.role IN ('branch_admin', 'courier', 'hq_admin')
       ORDER BY
         CASE u.role
           WHEN 'hq_admin' THEN 0
           WHEN 'branch_admin' THEN 1
           ELSE 2
         END,
         b.branch_code NULLS FIRST,
         u.full_name ASC`,
    );

    return {
      staff: result.rows.map((row) => ({
        id: row.id,
        full_name: row.full_name,
        phone_number: row.phone_number,
        member_code: row.member_code,
        role: row.role,
        assigned_branch_id: row.assigned_branch_id,
        branch_name: row.branch_name,
        branch_code: row.branch_code,
        created_at: toIso(row.created_at),
      })),
    };
  }

  async createStaff(input: CreateStaffInput): Promise<{ staff: HqStaffMember }> {
    const createdId = await this.db.withTransaction(async (tx) => {
      const dup = await tx.query<{ id: string }>(
        'SELECT id FROM users WHERE phone_number = $1 LIMIT 1',
        [input.phone_number],
      );
      if (dup.rows[0]) {
        throw new ConflictException({
          error: 'PHONE_ALREADY_EXISTS',
          message: 'Nomor WhatsApp sudah terdaftar pada akun lain.',
        });
      }

      let branchPrefix = '2026';
      if (input.assigned_branch_id) {
        const br = await tx.query<{ id: string; branch_code: string }>(
          'SELECT id, branch_code FROM branches WHERE id = $1 AND is_active = TRUE LIMIT 1',
          [input.assigned_branch_id],
        );
        if (!br.rows[0]) {
          throw new NotFoundException({
            error: 'BRANCH_NOT_FOUND',
            message: 'Cabang tugas tidak ditemukan atau tidak aktif.',
          });
        }
        const parts = br.rows[0].branch_code.split('-');
        branchPrefix = parts[1] || 'GEN';
      }

      const rolePrefix =
        input.role === 'hq_admin' ? 'FGH' : input.role === 'branch_admin' ? 'FGA' : 'FGC';

      let memberCode = '';
      for (let attempt = 0; attempt < 10; attempt += 1) {
        const suffix = String(randomInt(1000, 9999));
        const candidate = `${rolePrefix}-${branchPrefix}-${suffix}`;
        const exists = await tx.query<{ id: string }>(
          'SELECT id FROM users WHERE member_code = $1 LIMIT 1',
          [candidate],
        );
        if (!exists.rows[0]) {
          memberCode = candidate;
          break;
        }
      }
      if (!memberCode) {
        throw new ConflictException({
          error: 'STAFF_CODE_GENERATION_FAILED',
          message: 'Gagal membuat kode staf unik. Silakan coba lagi.',
        });
      }

      const inserted = await tx.query<{ id: string }>(
        `INSERT INTO users (phone_number, full_name, member_code, role, assigned_branch_id)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING id`,
        [
          input.phone_number,
          input.full_name,
          memberCode,
          input.role,
          input.role === 'hq_admin' ? null : input.assigned_branch_id,
        ],
      );
      const userId = inserted.rows[0]!.id;

      await tx.query(
        `INSERT INTO user_credentials (user_id, password_hash)
         VALUES ($1, $2)`,
        [userId, hashPassword(input.password)],
      );

      return userId;
    });

    const { staff } = await this.listStaff();
    const saved = staff.find((item) => item.id === createdId);
    if (!saved) {
      throw new NotFoundException({
        error: 'STAFF_NOT_FOUND',
        message: 'Akun staf tidak ditemukan setelah dibuat.',
      });
    }
    return { staff: saved };
  }

  async updateStaff(
    id: string,
    input: UpdateStaffInput,
    actorUserId: string,
  ): Promise<{ staff: HqStaffMember }> {
    await this.db.withTransaction(async (tx) => {
      const existing = await tx.query<{ id: string; role: string }>(
        `SELECT id, role FROM users
         WHERE id = $1 AND role IN ('branch_admin', 'courier', 'hq_admin')
         LIMIT 1`,
        [id],
      );
      if (!existing.rows[0]) {
        throw new NotFoundException({
          error: 'STAFF_NOT_FOUND',
          message: 'Akun staf tidak ditemukan.',
        });
      }

      if (id === actorUserId && input.role !== 'hq_admin') {
        throw new BadRequestException({
          error: 'CANNOT_DEMOTE_SELF',
          message: 'Anda tidak dapat menurunkan peran akun HQ Anda sendiri.',
        });
      }

      const dup = await tx.query<{ id: string }>(
        'SELECT id FROM users WHERE phone_number = $1 AND id <> $2 LIMIT 1',
        [input.phone_number, id],
      );
      if (dup.rows[0]) {
        throw new ConflictException({
          error: 'PHONE_ALREADY_EXISTS',
          message: 'Nomor WhatsApp sudah dipakai oleh akun lain.',
        });
      }

      if (input.assigned_branch_id) {
        const br = await tx.query<{ id: string }>(
          'SELECT id FROM branches WHERE id = $1 AND is_active = TRUE LIMIT 1',
          [input.assigned_branch_id],
        );
        if (!br.rows[0]) {
          throw new NotFoundException({
            error: 'BRANCH_NOT_FOUND',
            message: 'Cabang tugas tidak ditemukan atau tidak aktif.',
          });
        }
      }

      await tx.query(
        `UPDATE users
         SET full_name = $2,
             phone_number = $3,
             role = $4,
             assigned_branch_id = $5
         WHERE id = $1`,
        [
          id,
          input.full_name,
          input.phone_number,
          input.role,
          input.role === 'hq_admin' ? null : input.assigned_branch_id,
        ],
      );

      if (input.new_password) {
        await tx.query(
          `INSERT INTO user_credentials (user_id, password_hash, updated_at)
           VALUES ($1, $2, NOW())
           ON CONFLICT (user_id) DO UPDATE SET
             password_hash = EXCLUDED.password_hash,
             updated_at = NOW()`,
          [id, hashPassword(input.new_password)],
        );
      }
    });

    const { staff } = await this.listStaff();
    const saved = staff.find((item) => item.id === id);
    if (!saved) {
      throw new NotFoundException({
        error: 'STAFF_NOT_FOUND',
        message: 'Akun staf tidak ditemukan.',
      });
    }
    return { staff: saved };
  }

  async deleteStaff(id: string, actorUserId: string): Promise<{ deleted: true }> {
    if (id === actorUserId) {
      throw new BadRequestException({
        error: 'CANNOT_DELETE_SELF',
        message: 'Anda tidak dapat menghapus akun HQ yang sedang aktif digunakan.',
      });
    }

    await this.db.withTransaction(async (tx) => {
      const existing = await tx.query<{ id: string }>(
        `SELECT id FROM users
         WHERE id = $1 AND role IN ('branch_admin', 'courier', 'hq_admin')
         LIMIT 1`,
        [id],
      );
      if (!existing.rows[0]) {
        throw new NotFoundException({
          error: 'STAFF_NOT_FOUND',
          message: 'Akun staf tidak ditemukan.',
        });
      }

      const linkedOrders = await tx.query<{ total: number }>(
        'SELECT COUNT(*)::int AS total FROM orders WHERE user_id = $1 OR courier_id = $1',
        [id],
      );
      if ((linkedOrders.rows[0]?.total ?? 0) > 0) {
        throw new ConflictException({
          error: 'STAFF_HAS_ORDERS',
          message:
            'Akun staf ini memiliki riwayat pesanan/pengantaran dan tidak dapat dihapus permanen.',
        });
      }

      await tx.query('DELETE FROM users WHERE id = $1', [id]);
    });

    return { deleted: true };
  }
}
