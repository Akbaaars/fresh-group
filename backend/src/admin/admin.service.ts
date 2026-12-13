import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { AuthUser } from '../auth/auth-user.js';
import { DATABASE, type Database } from '../database/database.types.js';
import { incrementRoutineItemsForCompletedOrder } from '../orders/routine-tracker.js';
import type { UpdateInventoryInput, UpdateOrderStatusInput } from './admin.schema.js';

interface OrderRow {
  id: string;
  user_id: string;
  order_number: string;
  branch_id: string;
  branch_name: string;
  courier_id?: string | null;
  courier_name?: string | null;
  customer_name: string;
  customer_phone: string;
  fulfillment_type: 'delivery' | 'pickup';
  delivery_address: string | null;
  delivery_slot: string;
  delivery_schedule_type?: string;
  delivery_custom_time?: string | null;
  subtotal: string;
  discount_amount: string;
  shipping_fee: string;
  grand_total: string;
  payment_method: string;
  payment_status: string;
  order_status: string;
  delivery_proof_url?: string | null;
  created_at: Date | string;
}

interface OrderItemRow {
  order_id: string;
  product_id: string;
  name: string;
  qty: number;
  unit_price: string;
  notes: string | null;
}

interface InventoryRow {
  product_id: string;
  sku: string;
  name: string;
  unit: string;
  base_price: string;
  promo_price: string | null;
  stock_qty: number;
  is_available: boolean;
}

export interface AdminOrder {
  id: string;
  order_number: string;
  courier_id: string | null;
  courier_name: string | null;
  customer_name: string;
  customer_phone_masked: string;
  fulfillment_type: 'delivery' | 'pickup';
  delivery_address: string | null;
  delivery_slot: string;
  delivery_schedule_type: string;
  delivery_custom_time: string | null;
  subtotal: number;
  discount_amount: number;
  shipping_fee: number;
  grand_total: number;
  payment_method: string;
  payment_status: string;
  order_status: string;
  delivery_proof_url: string | null;
  created_at: string;
  items: Array<{
    product_id: string;
    name: string;
    qty: number;
    unit_price: number;
    notes: string | null;
  }>;
}

export interface BranchCourierOption {
  id: string;
  full_name: string;
  phone_masked: string;
}

export interface BranchOnlineStatus {
  branch_id: string;
  branch_code: string;
  branch_name: string;
  is_online_open: boolean;
}

export interface AdminInventoryItem {
  product_id: string;
  sku: string;
  name: string;
  unit: string;
  base_price: number;
  promo_price: number | null;
  stock_qty: number;
  is_available: boolean;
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

function toAmount(value: string | number): number {
  const amount = Number(value);
  if (!Number.isFinite(amount)) {
    throw new Error('Nilai nominal dari database tidak valid.');
  }
  return Math.round(amount);
}

function toIso(value: Date | string): string {
  return value instanceof Date ? value.toISOString() : new Date(value).toISOString();
}

function maskPhone(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (digits.length < 8) return phone;
  return `${digits.slice(0, 4)}-****-${digits.slice(-4)}`;
}

function requireBranch(user: AuthUser, requestedBranchId?: string): string {
  if (user.role !== 'branch_admin' || !user.assignedBranchId) {
    throw new ForbiddenException({
      error: 'BRANCH_SCOPE_REQUIRED',
      message: 'Akun admin harus terikat pada satu cabang.',
    });
  }
  if (requestedBranchId && requestedBranchId !== user.assignedBranchId) {
    throw new ForbiddenException({
      error: 'BRANCH_FORBIDDEN',
      message: 'Admin cabang hanya dapat mengakses data cabang yang ditugaskan.',
    });
  }
  return user.assignedBranchId;
}

@Injectable()
export class AdminService {
  constructor(@Inject(DATABASE) private readonly db: Database) {}

  async orders(
    user: AuthUser,
    limit: number,
    requestedBranchId?: string,
  ): Promise<{ orders: AdminOrder[] }> {
    const branchId = requireBranch(user, requestedBranchId);
    const orderResult = await this.db.query<OrderRow>(
      `SELECT o.id, o.user_id, o.order_number, o.branch_id, b.name AS branch_name,
              o.courier_id, c.full_name AS courier_name,
              u.full_name AS customer_name, u.phone_number AS customer_phone,
              o.fulfillment_type, o.delivery_address, o.delivery_slot,
              o.delivery_schedule_type, o.delivery_custom_time, o.subtotal,
              o.discount_amount, o.shipping_fee, o.grand_total, o.payment_method,
              o.payment_status, o.order_status, o.delivery_proof_url, o.created_at
       FROM orders o
       JOIN branches b ON b.id = o.branch_id
       JOIN users u ON u.id = o.user_id
       LEFT JOIN users c ON c.id = o.courier_id
       WHERE o.branch_id = $1
       ORDER BY o.created_at DESC
       LIMIT $2`,
      [branchId, limit],
    );

    const rows = orderResult.rows;
    const itemsByOrder = new Map<string, AdminOrder['items']>();
    if (rows.length > 0) {
      const placeholders = rows.map((_, index) => `$${index + 1}`).join(', ');
      const itemResult = await this.db.query<OrderItemRow>(
        `SELECT oi.order_id, oi.product_id, p.name, oi.qty, oi.unit_price, oi.notes
         FROM order_items oi
         JOIN products p ON p.id = oi.product_id
         WHERE oi.order_id IN (${placeholders})
         ORDER BY p.name`,
        rows.map((row) => row.id),
      );
      for (const item of itemResult.rows) {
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
      orders: rows.map((row) => ({
        id: row.id,
        order_number: row.order_number,
        courier_id: row.courier_id ?? null,
        courier_name: row.courier_name ?? null,
        customer_name: row.customer_name,
        customer_phone_masked: maskPhone(row.customer_phone),
        fulfillment_type: row.fulfillment_type,
        delivery_address: row.delivery_address,
        delivery_slot: row.delivery_slot,
        delivery_schedule_type: row.delivery_schedule_type ?? 'instant',
        delivery_custom_time: row.delivery_custom_time ?? null,
        subtotal: toAmount(row.subtotal),
        discount_amount: toAmount(row.discount_amount),
        shipping_fee: toAmount(row.shipping_fee),
        grand_total: toAmount(row.grand_total),
        payment_method: row.payment_method,
        payment_status: row.payment_status,
        order_status: row.order_status,
        delivery_proof_url: row.delivery_proof_url ?? null,
        created_at: toIso(row.created_at),
        items: itemsByOrder.get(row.id) ?? [],
      })),
    };
  }

  async updateOrderStatus(
    user: AuthUser,
    orderId: string,
    input: UpdateOrderStatusInput,
  ): Promise<{ order: AdminOrder }> {
    const branchId = requireBranch(user);

    const result = await this.db.withTransaction(async (tx) => {
      const orderResult = await tx.query<OrderRow>(
        `SELECT o.id, o.user_id, o.order_number, o.branch_id, b.name AS branch_name,
                o.courier_id, c.full_name AS courier_name,
                u.full_name AS customer_name, u.phone_number AS customer_phone,
                o.fulfillment_type, o.delivery_address, o.delivery_slot,
                o.delivery_schedule_type, o.delivery_custom_time, o.subtotal,
                o.discount_amount, o.shipping_fee, o.grand_total, o.payment_method,
                o.payment_status, o.order_status, o.delivery_proof_url, o.created_at
         FROM orders o
         JOIN branches b ON b.id = o.branch_id
         JOIN users u ON u.id = o.user_id
         LEFT JOIN users c ON c.id = o.courier_id
         WHERE o.id = $1 AND o.branch_id = $2
         FOR UPDATE OF o`,
        [orderId, branchId],
      );
      const order = orderResult.rows[0];
      if (!order) {
        const existsElsewhere = await tx.query<{ branch_id: string }>(
          'SELECT branch_id FROM orders WHERE id = $1',
          [orderId],
        );
        if (existsElsewhere.rows[0]) {
          throw new ForbiddenException({
            error: 'BRANCH_FORBIDDEN',
            message: 'Pesanan ini berada di luar cabang yang ditugaskan kepada Anda.',
          });
        }
        throw new NotFoundException({
          error: 'ORDER_NOT_FOUND',
          message: 'Pesanan tidak ditemukan di cabang Anda.',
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
        [order.id, input.status, input.note?.trim() || 'Status diperbarui oleh admin cabang.'],
      );

      if (input.status === 'completed') {
        await incrementRoutineItemsForCompletedOrder(tx, order.id, order.user_id);
      }

      const itemResult = await tx.query<OrderItemRow>(
        `SELECT oi.order_id, oi.product_id, p.name, oi.qty, oi.unit_price, oi.notes
         FROM order_items oi
         JOIN products p ON p.id = oi.product_id
         WHERE oi.order_id = $1
         ORDER BY p.name`,
        [order.id],
      );

      const updated: AdminOrder = {
        id: order.id,
        order_number: order.order_number,
        courier_id: order.courier_id ?? null,
        courier_name: order.courier_name ?? null,
        customer_name: order.customer_name,
        customer_phone_masked: maskPhone(order.customer_phone),
        fulfillment_type: order.fulfillment_type,
        delivery_address: order.delivery_address,
        delivery_slot: order.delivery_slot,
        delivery_schedule_type: order.delivery_schedule_type ?? 'instant',
        delivery_custom_time: order.delivery_custom_time ?? null,
        subtotal: toAmount(order.subtotal),
        discount_amount: toAmount(order.discount_amount),
        shipping_fee: toAmount(order.shipping_fee),
        grand_total: toAmount(order.grand_total),
        payment_method: order.payment_method,
        payment_status: order.payment_status,
        order_status: input.status,
        delivery_proof_url: order.delivery_proof_url ?? null,
        created_at: toIso(order.created_at),
        items: itemResult.rows.map((item) => ({
          product_id: item.product_id,
          name: item.name,
          qty: item.qty,
          unit_price: toAmount(item.unit_price),
          notes: item.notes,
        })),
      };

      return updated;
    });

    return { order: result };
  }

  async inventory(
    user: AuthUser,
    requestedBranchId?: string,
  ): Promise<{ items: AdminInventoryItem[] }> {
    const branchId = requireBranch(user, requestedBranchId);
    const result = await this.db.query<InventoryRow>(
      `SELECT p.id AS product_id, p.sku, p.name, p.unit, bi.base_price, bi.promo_price,
              bi.stock_qty, bi.is_available
       FROM branch_inventories bi
       JOIN products p ON p.id = bi.product_id
       WHERE bi.branch_id = $1
       ORDER BY p.category, p.name`,
      [branchId],
    );

    return {
      items: result.rows.map((row) => ({
        product_id: row.product_id,
        sku: row.sku,
        name: row.name,
        unit: row.unit,
        base_price: toAmount(row.base_price),
        promo_price: row.promo_price === null ? null : toAmount(row.promo_price),
        stock_qty: row.stock_qty,
        is_available: row.is_available,
      })),
    };
  }

  async updateInventory(
    user: AuthUser,
    productId: string,
    input: UpdateInventoryInput,
  ): Promise<{ item: AdminInventoryItem }> {
    const branchId = requireBranch(user);
    const result = await this.db.query<InventoryRow>(
      `UPDATE branch_inventories bi
       SET stock_qty = COALESCE($3, bi.stock_qty),
           is_available = COALESCE($4, bi.is_available),
           updated_at = NOW()
       FROM products p
       WHERE bi.branch_id = $1 AND bi.product_id = $2 AND p.id = bi.product_id
       RETURNING p.id AS product_id, p.sku, p.name, p.unit, bi.base_price, bi.promo_price,
                 bi.stock_qty, bi.is_available`,
      [branchId, productId, input.stock_qty ?? null, input.is_available ?? null],
    );
    const row = result.rows[0];
    if (!row) {
      throw new NotFoundException({
        error: 'INVENTORY_NOT_FOUND',
        message: 'Produk tidak terdaftar pada cabang Anda.',
      });
    }

    return {
      item: {
        product_id: row.product_id,
        sku: row.sku,
        name: row.name,
        unit: row.unit,
        base_price: toAmount(row.base_price),
        promo_price: row.promo_price === null ? null : toAmount(row.promo_price),
        stock_qty: row.stock_qty,
        is_available: row.is_available,
      },
    };
  }

  async couriers(user: AuthUser): Promise<{ couriers: BranchCourierOption[] }> {
    const branchId = requireBranch(user);
    const result = await this.db.query<{
      id: string;
      full_name: string;
      phone_number: string;
    }>(
      `SELECT id, full_name, phone_number
       FROM users
       WHERE role = 'courier' AND assigned_branch_id = $1
       ORDER BY full_name ASC`,
      [branchId],
    );
    return {
      couriers: result.rows.map((row) => ({
        id: row.id,
        full_name: row.full_name,
        phone_masked: maskPhone(row.phone_number),
      })),
    };
  }

  async assignCourier(
    user: AuthUser,
    orderId: string,
    courierId: string,
  ): Promise<{ order_id: string; courier_id: string; courier_name: string }> {
    const branchId = requireBranch(user);
    const courierResult = await this.db.query<{ id: string; full_name: string }>(
      `SELECT id, full_name
       FROM users
       WHERE id = $1 AND role = 'courier' AND assigned_branch_id = $2`,
      [courierId, branchId],
    );
    const courier = courierResult.rows[0];
    if (!courier) {
      throw new BadRequestException({
        error: 'COURIER_INVALID',
        message: 'Kurir tidak ditemukan atau tidak terdaftar pada cabang ini.',
      });
    }

    const updated = await this.db.query<{ id: string }>(
      `UPDATE orders
       SET courier_id = $3
       WHERE id = $1 AND branch_id = $2 AND fulfillment_type = 'delivery'
       RETURNING id`,
      [orderId, branchId, courier.id],
    );
    if (!updated.rows[0]) {
      throw new NotFoundException({
        error: 'ORDER_NOT_FOUND',
        message: 'Pesanan antar tidak ditemukan di cabang Anda.',
      });
    }

    await this.db
      .query(
        `INSERT INTO order_status_events (order_id, status, note)
       SELECT id, order_status, $2 FROM orders WHERE id = $1`,
        [orderId, `Kurir ${courier.full_name} ditugaskan untuk mengantar pesanan.`],
      )
      .catch(() => undefined);

    return {
      order_id: orderId,
      courier_id: courier.id,
      courier_name: courier.full_name,
    };
  }

  async branchStatus(user: AuthUser): Promise<{ branch: BranchOnlineStatus }> {
    const branchId = requireBranch(user);
    const result = await this.db.query<{
      id: string;
      branch_code: string;
      name: string;
      is_online_open: boolean;
    }>(
      `SELECT id, branch_code, name, is_online_open
       FROM branches
       WHERE id = $1`,
      [branchId],
    );
    const branch = result.rows[0];
    if (!branch) {
      throw new NotFoundException({
        error: 'BRANCH_NOT_FOUND',
        message: 'Data cabang tidak ditemukan.',
      });
    }
    return {
      branch: {
        branch_id: branch.id,
        branch_code: branch.branch_code,
        branch_name: branch.name,
        is_online_open: branch.is_online_open,
      },
    };
  }

  async updateBranchStatus(
    user: AuthUser,
    isOnlineOpen: boolean,
  ): Promise<{ branch: BranchOnlineStatus }> {
    const branchId = requireBranch(user);
    const result = await this.db.query<{
      id: string;
      branch_code: string;
      name: string;
      is_online_open: boolean;
    }>(
      `UPDATE branches
       SET is_online_open = $2
       WHERE id = $1
       RETURNING id, branch_code, name, is_online_open`,
      [branchId, isOnlineOpen],
    );
    const branch = result.rows[0];
    if (!branch) {
      throw new NotFoundException({
        error: 'BRANCH_NOT_FOUND',
        message: 'Data cabang tidak ditemukan.',
      });
    }
    return {
      branch: {
        branch_id: branch.id,
        branch_code: branch.branch_code,
        branch_name: branch.name,
        is_online_open: branch.is_online_open,
      },
    };
  }

  async dailyReportCsv(user: AuthUser): Promise<{
    filename: string;
    csv: string;
    summary: { total_orders: number; completed_orders: number; gross_revenue: number };
  }> {
    const branchId = requireBranch(user);
    const branchInfo = await this.branchStatus(user);
    const result = await this.db.query<{
      order_number: string;
      customer_name: string;
      fulfillment_type: string;
      payment_method: string;
      payment_status: string;
      order_status: string;
      grand_total: string;
      created_at: Date | string;
    }>(
      `SELECT o.order_number, u.full_name AS customer_name, o.fulfillment_type,
              o.payment_method, o.payment_status, o.order_status, o.grand_total, o.created_at
       FROM orders o
       JOIN users u ON u.id = o.user_id
       WHERE o.branch_id = $1
         AND (o.created_at AT TIME ZONE 'Asia/Jakarta')::date = (NOW() AT TIME ZONE 'Asia/Jakarta')::date
       ORDER BY o.created_at DESC`,
      [branchId],
    );

    const escapeCsv = (val: string | number) => {
      const str = String(val ?? '');
      return `"${str.replace(/"/g, '""')}"`;
    };

    const header = [
      'No Pesanan',
      'Pelanggan',
      'Layanan',
      'Metode Bayar',
      'Status Bayar',
      'Status Pesanan',
      'Total (Rp)',
      'Waktu',
    ].join(',');
    const lines = result.rows.map((row) =>
      [
        escapeCsv(row.order_number),
        escapeCsv(row.customer_name),
        escapeCsv(row.fulfillment_type),
        escapeCsv(row.payment_method),
        escapeCsv(row.payment_status),
        escapeCsv(row.order_status),
        toAmount(row.grand_total),
        escapeCsv(toIso(row.created_at)),
      ].join(','),
    );

    const completed = result.rows.filter((r) => r.order_status !== 'cancelled');
    const grossRevenue = completed.reduce((sum, r) => sum + toAmount(r.grand_total), 0);
    const todayIso = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' }).format(
      new Date(),
    );

    return {
      filename: `rekap-harian-${branchInfo.branch.branch_code.toLowerCase()}-${todayIso}.csv`,
      csv: `\uFEFF${[header, ...lines].join('\r\n')}`,
      summary: {
        total_orders: result.rows.length,
        completed_orders: result.rows.filter((r) => r.order_status === 'completed').length,
        gross_revenue: grossRevenue,
      },
    };
  }
}
