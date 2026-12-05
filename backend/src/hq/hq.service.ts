import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { DATABASE, type Database } from '../database/database.types.js';
import type {
  UpdateTebusMurahInput,
  UpsertBannerInput,
  UpsertProductInput,
  UpsertPromotionInput,
  UpsertVoucherInput,
} from './hq.schema.js';

function toAmount(value: string | number): number {
  const amount = Number(value);
  return Number.isFinite(amount) ? Math.round(amount) : 0;
}

function toIso(value: Date | string): string {
  return value instanceof Date ? value.toISOString() : new Date(value).toISOString();
}

export interface HqBranchSummary {
  branch_id: string;
  branch_code: string;
  branch_name: string;
  city: string;
  is_active: boolean;
  is_online_open: boolean;
  out_of_stock_count: number;
  total_products: number;
  orders_count: number;
  gross_revenue: number;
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

@Injectable()
export class HqService {
  constructor(@Inject(DATABASE) private readonly db: Database) {}

  async overview(): Promise<{
    branches: HqBranchSummary[];
    totals: {
      active_branches: number;
      online_open_branches: number;
      total_orders: number;
      gross_revenue: number;
    };
  }> {
    const result = await this.db.query<{
      branch_id: string;
      branch_code: string;
      branch_name: string;
      city: string;
      is_active: boolean;
      is_online_open: boolean;
      out_of_stock_count: number;
      total_products: number;
      orders_count: number;
      gross_revenue: string;
    }>(
      `SELECT b.id AS branch_id,
              b.branch_code,
              b.name AS branch_name,
              r.name AS city,
              b.is_active,
              b.is_online_open,
              COALESCE(inv.out_of_stock_count, 0)::int AS out_of_stock_count,
              COALESCE(inv.total_products, 0)::int AS total_products,
              COALESCE(ord.orders_count, 0)::int AS orders_count,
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
                COALESCE(SUM(grand_total) FILTER (WHERE order_status <> 'cancelled'), 0) AS gross_revenue
         FROM orders
         GROUP BY branch_id
       ) ord ON ord.branch_id = b.id
       ORDER BY r.name ASC, b.branch_code ASC`,
    );

    const branches: HqBranchSummary[] = result.rows.map((row) => ({
      branch_id: row.branch_id,
      branch_code: row.branch_code,
      branch_name: row.branch_name,
      city: row.city,
      is_active: row.is_active,
      is_online_open: row.is_online_open,
      out_of_stock_count: row.out_of_stock_count,
      total_products: row.total_products,
      orders_count: row.orders_count,
      gross_revenue: toAmount(row.gross_revenue),
    }));

    return {
      branches,
      totals: {
        active_branches: branches.filter((b) => b.is_active).length,
        online_open_branches: branches.filter((b) => b.is_online_open).length,
        total_orders: branches.reduce((sum, b) => sum + b.orders_count, 0),
        gross_revenue: branches.reduce((sum, b) => sum + b.gross_revenue, 0),
      },
    };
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
      await tx.query(
        `UPDATE products
         SET is_tebus_murah = $2,
             tebus_murah_min_spend = $3
         WHERE id = $1`,
        [input.product_id, input.is_active, input.required_min_spend],
      );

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
      points_cost: number | null;
      valid_until: Date | string;
      is_active: boolean;
    }>(
      `SELECT id, code, title, description, discount_type, discount_value,
              min_purchase, quota, points_cost, valid_until, is_active
       FROM vouchers
       ORDER BY valid_until DESC`,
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
    return {
      voucher: {
        ...row,
        discount_value: toAmount(row.discount_value),
        min_purchase: toAmount(row.min_purchase),
        valid_until: toIso(row.valid_until),
      },
    };
  }

  async listProducts(): Promise<{ products: HqMasterProduct[] }> {
    const result = await this.db.query<{
      id: string;
      sku: string;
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
      `SELECT p.id, p.sku, p.name, p.category, p.unit, p.description, p.image_url,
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
      const sql = id
        ? `UPDATE products
           SET sku = $2, name = $3, category = $4, unit = $5, description = $6,
               image_url = $7, is_tebus_murah = $8, tebus_murah_min_spend = $9
           WHERE id = $1
           RETURNING id`
        : `INSERT INTO products (
             sku, name, category, unit, description, image_url, is_tebus_murah, tebus_murah_min_spend
           )
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
           ON CONFLICT (sku) DO UPDATE SET
             name = EXCLUDED.name,
             category = EXCLUDED.category,
             unit = EXCLUDED.unit,
             description = EXCLUDED.description,
             image_url = EXCLUDED.image_url,
             is_tebus_murah = EXCLUDED.is_tebus_murah,
             tebus_murah_min_spend = EXCLUDED.tebus_murah_min_spend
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
          ];

      const res = await tx.query<{ id: string }>(sql, params);
      const savedId = res.rows[0]?.id;
      if (!savedId) {
        throw new NotFoundException({
          error: 'PRODUCT_NOT_FOUND',
          message: 'Produk tidak ditemukan.',
        });
      }

      if (input.base_price !== undefined) {
        await tx.query(
          `INSERT INTO branch_inventories (branch_id, product_id, base_price, promo_price, stock_qty, is_available)
           SELECT b.id, $1, $2, $3, 20, TRUE FROM branches b WHERE b.is_active = TRUE
           ON CONFLICT (branch_id, product_id) DO UPDATE SET
             base_price = EXCLUDED.base_price,
             promo_price = EXCLUDED.promo_price,
             updated_at = NOW()`,
          [savedId, input.base_price, input.promo_price ?? null],
        );
      } else if (input.promo_price !== undefined) {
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
}
