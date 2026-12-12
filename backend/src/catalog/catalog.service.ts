import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { DATABASE, type Database } from '../database/database.types.js';

interface BranchRow {
  id: string;
  branch_code: string;
  name: string;
  address: string;
  latitude: string;
  longitude: string;
  free_shipping_min: string;
  delivery_fee: string;
  operational_hours: Record<string, string>;
  whatsapp: string | null;
  is_online_open: boolean;
  city: string;
  province: string;
}

interface CatalogRow {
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
  base_price: string;
  promo_price: string | null;
  stock_qty: number;
  is_available: boolean;
}

interface PromotionRow {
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
}

interface TebusRow {
  product_id: string;
  sku: string;
  name: string;
  branch_id: string | null;
  required_min_spend: string;
  special_price: string;
}

export interface BranchResponse {
  id: string;
  code: string;
  name: string;
  city: string;
  province: string;
  address: string;
  latitude: number;
  longitude: number;
  free_shipping_min: number;
  delivery_fee: number;
  operational_hours: Record<string, string>;
  whatsapp: string | null;
  is_online_open: boolean;
}

export interface CatalogItem {
  product_id: string;
  sku: string;
  slug: string;
  barcode: string | null;
  name: string;
  category: string;
  unit: string;
  description: string;
  image_url: string;
  is_tebus_murah: boolean;
  tebus_murah_min_spend: number | null;
  base_price: number;
  promo_price: number | null;
  price: number;
  stock_qty: number;
  is_available: boolean;
}

export interface CatalogResponse {
  branch: BranchResponse;
  items: CatalogItem[];
}

export interface ProductDetailResponse {
  branch: BranchResponse;
  product: CatalogItem;
}

export interface PromotionItem {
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
}

export interface TebusMurahItem {
  product_id: string;
  sku: string;
  name: string;
  branch_id: string | null;
  required_min_spend: number;
  special_price: number;
}

export interface PromotionsResponse {
  promotions: PromotionItem[];
  tebus_murah: TebusMurahItem[];
}

export interface PublicBannerItem {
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

export interface StorefrontSettingsResponse {
  ticker_text: string;
}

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

function slugifyName(name: string): string {
  return name
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function toCatalogItem(row: CatalogRow): CatalogItem {
  return {
    product_id: row.id,
    sku: row.sku,
    slug: slugifyName(row.name),
    barcode: row.barcode,
    name: row.name,
    category: row.category,
    unit: row.unit,
    description: row.description,
    image_url: row.image_url,
    is_tebus_murah: row.is_tebus_murah,
    tebus_murah_min_spend:
      row.tebus_murah_min_spend === null ? null : toAmount(row.tebus_murah_min_spend),
    base_price: toAmount(row.base_price),
    promo_price: row.promo_price === null ? null : toAmount(row.promo_price),
    price: toAmount(row.promo_price ?? row.base_price),
    stock_qty: row.stock_qty,
    is_available: row.is_available,
  };
}

function toBranch(row: BranchRow): BranchResponse {
  return {
    id: row.id,
    code: row.branch_code,
    name: row.name,
    city: row.city,
    province: row.province,
    address: row.address,
    latitude: Number(row.latitude),
    longitude: Number(row.longitude),
    free_shipping_min: toAmount(row.free_shipping_min),
    delivery_fee: toAmount(row.delivery_fee),
    operational_hours: row.operational_hours,
    whatsapp: row.whatsapp,
    is_online_open: row.is_online_open,
  };
}

function isPgMissingSchemaError(error: unknown): boolean {
  if (typeof error !== 'object' || error === null || !('code' in error)) return false;
  const code = (error as { code?: unknown }).code;
  return code === '42703' || code === '42P01';
}

@Injectable()
export class CatalogService {
  constructor(@Inject(DATABASE) private readonly db: Database) {}

  async listBranches(): Promise<{ branches: BranchResponse[] }> {
    try {
      const result = await this.db.query<BranchRow>(
        `SELECT b.id, b.branch_code, b.name, b.address, b.latitude, b.longitude,
                b.free_shipping_min, b.delivery_fee, b.operational_hours, b.whatsapp,
                b.is_online_open, r.name AS city, r.province
         FROM branches b
         JOIN regions r ON r.id = b.region_id
         WHERE b.is_active = TRUE
         ORDER BY r.name, b.branch_code`,
      );
      return { branches: result.rows.map(toBranch) };
    } catch (error) {
      if (!isPgMissingSchemaError(error)) throw error;
      const fallback = await this.db.query<Omit<BranchRow, 'is_online_open'>>(
        `SELECT b.id, b.branch_code, b.name, b.address, b.latitude, b.longitude,
                b.free_shipping_min, b.delivery_fee, b.operational_hours, b.whatsapp,
                r.name AS city, r.province
         FROM branches b
         JOIN regions r ON r.id = b.region_id
         WHERE b.is_active = TRUE
         ORDER BY r.name, b.branch_code`,
      );
      return {
        branches: fallback.rows.map((row) => toBranch({ ...row, is_online_open: true })),
      };
    }
  }

  async listBanners(): Promise<{ banners: PublicBannerItem[] }> {
    try {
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
         WHERE is_active = TRUE AND starts_at <= NOW() AND ends_at > NOW()
         ORDER BY sort_order ASC, created_at DESC`,
      );
      return {
        banners: result.rows.map((row) => ({
          ...row,
          starts_at: toIso(row.starts_at),
          ends_at: toIso(row.ends_at),
        })),
      };
    } catch (error) {
      if (isPgMissingSchemaError(error)) {
        return { banners: [] };
      }
      throw error;
    }
  }

  async getStorefrontSettings(): Promise<StorefrontSettingsResponse> {
    const result = await this.db.query<{ value: string }>(
      `SELECT value FROM storefront_settings WHERE key = 'ticker_text' LIMIT 1`,
    );
    return {
      ticker_text:
        result.rows[0]?.value ??
        'Gratis ongkir sesuai minimum cabang aktif · Tukar Fresh Poin langsung di kasir & aplikasi · Promo Harga Spesial diperbarui setiap hari',
    };
  }

  async catalog(branchId: string): Promise<CatalogResponse> {
    let branch: BranchRow | undefined;
    try {
      const branchResult = await this.db.query<BranchRow>(
        `SELECT b.id, b.branch_code, b.name, b.address, b.latitude, b.longitude,
                b.free_shipping_min, b.delivery_fee, b.operational_hours, b.whatsapp,
                b.is_online_open, r.name AS city, r.province
         FROM branches b
         JOIN regions r ON r.id = b.region_id
         WHERE b.id = $1 AND b.is_active = TRUE`,
        [branchId],
      );
      branch = branchResult.rows[0];
    } catch (error) {
      if (!isPgMissingSchemaError(error)) throw error;
      const fallback = await this.db.query<Omit<BranchRow, 'is_online_open'>>(
        `SELECT b.id, b.branch_code, b.name, b.address, b.latitude, b.longitude,
                b.free_shipping_min, b.delivery_fee, b.operational_hours, b.whatsapp,
                r.name AS city, r.province
         FROM branches b
         JOIN regions r ON r.id = b.region_id
         WHERE b.id = $1 AND b.is_active = TRUE`,
        [branchId],
      );
      branch = fallback.rows[0] ? { ...fallback.rows[0], is_online_open: true } : undefined;
    }
    if (!branch) {
      throw new NotFoundException({
        error: 'BRANCH_NOT_FOUND',
        message: 'Cabang tidak ditemukan atau sedang nonaktif.',
      });
    }

    const itemsResult = await this.db.query<CatalogRow>(
      `SELECT p.id, p.sku, p.barcode, p.name, p.category, p.unit, p.description, p.image_url,
              p.is_tebus_murah, p.tebus_murah_min_spend,
              bi.base_price, bi.promo_price, bi.stock_qty, bi.is_available
       FROM branch_inventories bi
       JOIN products p ON p.id = bi.product_id
       WHERE bi.branch_id = $1
       ORDER BY p.category, p.name`,
      [branchId],
    );

    return {
      branch: toBranch(branch),
      items: itemsResult.rows.map(toCatalogItem),
    };
  }

  async productBySlug(slug: string, branchId?: string): Promise<ProductDetailResponse> {
    let targetBranchId = branchId;
    if (!targetBranchId) {
      const defaultBranch = await this.db.query<{ id: string }>(
        `SELECT id FROM branches
         WHERE is_active = TRUE
         ORDER BY CASE WHEN branch_code = 'FG-JMB-01' THEN 0 ELSE 1 END, branch_code
         LIMIT 1`,
      );
      targetBranchId = defaultBranch.rows[0]?.id;
      if (!targetBranchId) {
        throw new NotFoundException({
          error: 'BRANCH_NOT_FOUND',
          message: 'Cabang aktif belum tersedia.',
        });
      }
    }

    const catalogData = await this.catalog(targetBranchId);
    const needle = slug.trim().toLowerCase();
    const normalizedNeedle = slugifyName(needle);
    const matched = catalogData.items.find(
      (item) =>
        item.product_id.toLowerCase() === needle ||
        item.sku.toLowerCase() === needle ||
        item.slug === needle ||
        (normalizedNeedle.length > 0 && item.slug === normalizedNeedle),
    );

    if (!matched) {
      throw new NotFoundException({
        error: 'PRODUCT_NOT_FOUND',
        message: 'Produk tidak ditemukan pada cabang ini.',
      });
    }

    return {
      branch: catalogData.branch,
      product: matched,
    };
  }

  async promotions(branchId: string): Promise<PromotionsResponse> {
    const promotionResult = await this.db.query<PromotionRow>(
      `SELECT id, branch_id, code, title, description, discount_type, discount_value,
              min_purchase, starts_at, ends_at
       FROM promotions
       WHERE is_active = TRUE
         AND (branch_id IS NULL OR branch_id = $1)
         AND starts_at <= NOW()
         AND ends_at > NOW()
       ORDER BY branch_id NULLS FIRST, title`,
      [branchId],
    );

    const tebusResult = await this.db.query<TebusRow>(
      `SELECT t.product_id, p.sku, p.name, t.branch_id, t.required_min_spend, t.special_price
       FROM tebus_murah_items t
       JOIN products p ON p.id = t.product_id
       WHERE t.is_active = TRUE AND (t.branch_id IS NULL OR t.branch_id = $1)
       ORDER BY p.name`,
      [branchId],
    );

    return {
      promotions: promotionResult.rows.map((row) => ({
        id: row.id,
        branch_id: row.branch_id,
        code: row.code,
        title: row.title,
        description: row.description,
        discount_type: row.discount_type,
        discount_value: toAmount(row.discount_value),
        min_purchase: toAmount(row.min_purchase),
        starts_at: toIso(row.starts_at),
        ends_at: toIso(row.ends_at),
      })),
      tebus_murah: tebusResult.rows.map((row) => ({
        product_id: row.product_id,
        sku: row.sku,
        name: row.name,
        branch_id: row.branch_id,
        required_min_spend: toAmount(row.required_min_spend),
        special_price: toAmount(row.special_price),
      })),
    };
  }
}
