import 'reflect-metadata';
import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { after, before, test } from 'node:test';
import { PGlite } from '@electric-sql/pglite';
import { AccountService } from '../account/account.service.js';
import { updateProfileSchema, upsertAddressSchema } from '../account/account.schema.js';
import { CatalogService } from '../catalog/catalog.service.js';
import type { Database, DatabaseResult, Queryable } from '../database/database.types.js';
import { applySeed, SEED_IDS } from '../database/seed-data.js';
import {
  createStaffSchema,
  hqUpdateInventorySchema,
  updateBranchSchema,
  updateStaffSchema,
  updateStorefrontSettingsSchema,
  upsertBannerSchema,
  upsertProductSchema,
  upsertPromotionSchema,
  upsertVoucherSchema,
} from './hq.schema.js';
import { HqService } from './hq.service.js';

const MIGRATIONS_DIR = fileURLToPath(new URL('../../db/migrations', import.meta.url));
const BERAS_SKU = 'FG-SMB-003';

class PGliteDatabase implements Database {
  constructor(private readonly pg: PGlite) {}

  async query<T>(sql: string, params: readonly unknown[] = []): Promise<DatabaseResult<T>> {
    const result = await this.pg.query<T>(sql, [...params]);
    return { rows: result.rows, rowCount: result.affectedRows ?? result.rows.length };
  }

  async withTransaction<T>(work: (tx: Queryable) => Promise<T>): Promise<T> {
    await this.pg.exec('BEGIN');
    try {
      const result = await work(this);
      await this.pg.exec('COMMIT');
      return result;
    } catch (error) {
      await this.pg.exec('ROLLBACK');
      throw error;
    }
  }

  async ping(): Promise<void> {
    await this.pg.query('SELECT 1');
  }
}

let pg: PGlite;
let catalog: CatalogService;
let account: AccountService;
let hq: HqService;

const inDays = (days: number): string => new Date(Date.now() + days * 86_400_000).toISOString();

async function catalogItem(branchId: string, sku: string) {
  const { items } = await catalog.catalog(branchId);
  const item = items.find((entry) => entry.sku === sku);
  assert.ok(item, `SKU ${sku} harus ada di katalog cabang`);
  return item;
}

async function masterProduct(sku: string) {
  const { products } = await hq.listProducts();
  const product = products.find((entry) => entry.sku === sku);
  assert.ok(product, `SKU ${sku} harus ada di master produk HQ`);
  return product;
}

before(async () => {
  pg = new PGlite();
  const db = new PGliteDatabase(pg);
  const files = (await readdir(MIGRATIONS_DIR)).filter((file) => file.endsWith('.sql')).sort();
  for (const file of files) {
    await pg.exec(await readFile(path.join(MIGRATIONS_DIR, file), 'utf8'));
  }
  await applySeed(db);
  catalog = new CatalogService(db);
  account = new AccountService(db);
  hq = new HqService(db);
});

after(async () => {
  await pg.close();
});

test('CMS: deskripsi, nama, satuan, kategori, dan foto produk tampil di storefront', async () => {
  const product = await masterProduct(BERAS_SKU);
  const input = upsertProductSchema.parse({
    sku: product.sku,
    name: 'Topi Koki Beras Setra Ramos 5 Kg Edisi Uji',
    category: 'Sembako',
    unit: 'Karung 5 Kg',
    description: 'Deskripsi baru dari CMS: beras pulen kualitas premium, simpan di wadah tertutup.',
    image_url: 'https://cdn.example.com/beras-baru.webp',
    is_tebus_murah: false,
  });
  await hq.upsertProduct(input, product.id);

  const item = await catalogItem(SEED_IDS.branches.oneMayang, BERAS_SKU);
  assert.equal(item.name, input.name);
  assert.equal(item.unit, 'Karung 5 Kg');
  assert.equal(item.description, input.description);
  assert.equal(item.image_url, input.image_url);

  const detail = await catalog.productBySlug(item.slug, SEED_IDS.branches.oneMayang);
  assert.equal(detail.product.description, input.description);
});

test('CMS: harga & stok per cabang bisa diubah tanpa memengaruhi cabang lain', async () => {
  const product = await masterProduct(BERAS_SKU);
  await hq.updateBranchInventory(
    SEED_IDS.branches.ulu,
    product.id,
    hqUpdateInventorySchema.parse({ base_price: 80000, promo_price: 76000, stock_qty: 7 }),
  );
  const ulu = await catalogItem(SEED_IDS.branches.ulu, BERAS_SKU);
  assert.equal(ulu.base_price, 80000);
  assert.equal(ulu.price, 76000);
  assert.equal(ulu.stock_qty, 7);

  const mayang = await catalogItem(SEED_IDS.branches.oneMayang, BERAS_SKU);
  assert.notEqual(mayang.base_price, 80000);

  await hq.updateBranchInventory(
    SEED_IDS.branches.ulu,
    product.id,
    hqUpdateInventorySchema.parse({ is_available: false }),
  );
  const hidden = await catalog.catalog(SEED_IDS.branches.ulu);
  const stillListed = hidden.items.find((entry) => entry.sku === BERAS_SKU);
  assert.ok(!stillListed || stillListed.is_available === false);
  await hq.updateBranchInventory(
    SEED_IDS.branches.ulu,
    product.id,
    hqUpdateInventorySchema.parse({ is_available: true }),
  );
});

test('CMS: menyimpan ulang form produk (alur panel HQ) mempertahankan harga khusus cabang', async () => {
  const product = await masterProduct(BERAS_SKU);
  // Panel HQ selalu mengirim min_base_price/min_promo_price saat menyimpan form edit.
  await hq.upsertProduct(
    upsertProductSchema.parse({
      sku: product.sku,
      name: product.name,
      category: product.category,
      unit: product.unit,
      description: `${product.description} Revisi kecil.`,
      image_url: product.image_url,
      is_tebus_murah: product.is_tebus_murah,
      base_price: product.min_base_price,
      promo_price: product.min_promo_price,
    }),
    product.id,
  );
  const ulu = await catalogItem(SEED_IDS.branches.ulu, BERAS_SKU);
  assert.equal(ulu.base_price, 80000, 'harga dasar khusus Ulu tertimpa oleh edit deskripsi');
  assert.equal(ulu.price, 76000, 'harga promo khusus Ulu tertimpa oleh edit deskripsi');
});

test('CMS: pengaturan cabang (nama, ongkir, jam, WhatsApp) tampil di pemilih cabang', async () => {
  const { branches } = await catalog.listBranches();
  const current = branches.find((branch) => branch.id === SEED_IDS.branches.tugujuang);
  assert.ok(current);
  await hq.updateBranch(
    current.id,
    updateBranchSchema.parse({
      name: 'Fresh Tugu Juang Baru',
      city: current.city,
      province: current.province,
      address: current.address,
      latitude: current.latitude,
      longitude: current.longitude,
      delivery_fee: 12000,
      free_shipping_min: 100000,
      whatsapp: '081299990000',
      operational_hours: { 'Senin-Jumat': '07:00-22:00', 'Sabtu-Minggu': '08:00-21:00' },
      is_online_open: false,
    }),
  );
  const updated = (await catalog.listBranches()).branches.find((b) => b.id === current.id);
  assert.equal(updated?.name, 'Fresh Tugu Juang Baru');
  assert.equal(updated?.delivery_fee, 12000);
  assert.equal(updated?.free_shipping_min, 100000);
  assert.equal(updated?.whatsapp, '081299990000');
  assert.equal(updated?.operational_hours['Senin-Jumat'], '07:00-22:00');
  assert.equal(updated?.is_online_open, false);
});

test('CMS: teks ticker beranda bisa diubah', async () => {
  await hq.updateSettings(
    updateStorefrontSettingsSchema.parse({ ticker_text: 'Ticker baru dari CMS minggu ini' }),
  );
  const settings = await catalog.getStorefrontSettings();
  assert.equal(settings.ticker_text, 'Ticker baru dari CMS minggu ini');
});

test('CMS: banner hero bisa dibuat, diubah, dinonaktifkan, dan dihapus', async () => {
  const { banner } = await hq.upsertBanner(
    upsertBannerSchema.parse({
      title: 'Banner Uji CMS',
      subtitle: 'Sub judul uji',
      image_url: '/images/banner-uji.webp',
      target_path: '/promo',
      ends_at: inDays(7),
      sort_order: 0,
    }),
  );
  assert.ok((await catalog.listBanners()).banners.some((b) => b.id === banner.id));

  await hq.upsertBanner(
    upsertBannerSchema.parse({
      title: 'Banner Uji CMS Revisi',
      image_url: '/images/banner-uji.webp',
      ends_at: inDays(7),
      is_active: false,
    }),
    banner.id,
  );
  assert.ok(!(await catalog.listBanners()).banners.some((b) => b.id === banner.id));

  await hq.deleteBanner(banner.id);
  assert.ok(!(await hq.listBanners()).banners.some((b) => b.id === banner.id));
});

test('CMS: promo cabang bisa dibuat, diubah, dan dihapus', async () => {
  const { promotion } = await hq.upsertPromotion(
    upsertPromotionSchema.parse({
      code: 'uji-cms-ulu',
      title: 'Promo Uji Ulu',
      description: 'Diskon uji untuk cabang Ulu',
      branch_id: SEED_IDS.branches.ulu,
      discount_type: 'percentage',
      discount_value: 10,
      ends_at: inDays(5),
    }),
  );
  const ulu = await catalog.promotions(SEED_IDS.branches.ulu);
  assert.ok(ulu.promotions.some((p) => p.code === 'UJI-CMS-ULU'));
  const mayang = await catalog.promotions(SEED_IDS.branches.oneMayang);
  assert.ok(!mayang.promotions.some((p) => p.code === 'UJI-CMS-ULU'));

  await hq.upsertPromotion(
    upsertPromotionSchema.parse({
      code: 'UJI-CMS-ULU',
      title: 'Promo Uji Ulu Revisi',
      description: 'Diskon uji direvisi',
      branch_id: SEED_IDS.branches.ulu,
      discount_type: 'fixed',
      discount_value: 5000,
      ends_at: inDays(5),
    }),
    promotion.id,
  );
  const revised = await catalog.promotions(SEED_IDS.branches.ulu);
  assert.equal(
    revised.promotions.find((p) => p.code === 'UJI-CMS-ULU')?.title,
    'Promo Uji Ulu Revisi',
  );

  await hq.deletePromotion(promotion.id);
  const afterDelete = await catalog.promotions(SEED_IDS.branches.ulu);
  assert.ok(!afterDelete.promotions.some((p) => p.code === 'UJI-CMS-ULU'));
});

test('CMS: voucher baru muncul di dompet voucher member dan bisa diubah', async () => {
  const { voucher } = await hq.upsertVoucher(
    upsertVoucherSchema.parse({
      code: 'ujicms15',
      title: 'Voucher Uji CMS',
      description: 'Potongan uji',
      discount_type: 'fixed',
      discount_value: 15000,
      min_purchase: 75000,
      quota: 50,
      valid_until: inDays(10),
    }),
  );
  const available = await account.availableVouchers(SEED_IDS.memberBeta);
  assert.ok(available.vouchers.some((v) => v.code === 'UJICMS15'));

  await hq.upsertVoucher(
    upsertVoucherSchema.parse({
      code: 'UJICMS15',
      title: 'Voucher Uji CMS Revisi',
      discount_type: 'fixed',
      discount_value: 20000,
      valid_until: inDays(10),
      is_active: false,
    }),
    voucher.id,
  );
  const afterDeactivate = await account.availableVouchers(SEED_IDS.memberBeta);
  assert.ok(!afterDeactivate.vouchers.some((v) => v.code === 'UJICMS15'));
});

test('CMS: staf bisa dibuat, diubah perannya, dan dihapus', async () => {
  const { staff } = await hq.createStaff(
    createStaffSchema.parse({
      full_name: 'Kurir Uji',
      phone_number: '081277776666',
      password: 'rahasia123',
      role: 'courier',
      assigned_branch_id: SEED_IDS.branches.ulu,
    }),
  );
  const { staff: updated } = await hq.updateStaff(
    staff.id,
    updateStaffSchema.parse({
      full_name: 'Admin Uji',
      phone_number: '081277776666',
      role: 'branch_admin',
      assigned_branch_id: SEED_IDS.branches.ulu,
    }),
    SEED_IDS.hqAdmin,
  );
  assert.equal(updated.full_name, 'Admin Uji');
  assert.equal(updated.role, 'branch_admin');
  await hq.deleteStaff(staff.id, SEED_IDS.hqAdmin);
  assert.ok(!(await hq.listStaff()).staff.some((s) => s.id === staff.id));
});

test('Akun: profil (nama, nomor, email, tanggal lahir) dan alamat bisa diedit member', async () => {
  const before = (await account.profile(SEED_IDS.memberBeta)).member;
  await account.updateProfile(
    SEED_IDS.memberBeta,
    updateProfileSchema.parse({
      full_name: 'Budi Santoso Uji',
      phone_number: before.phone_number,
      email: 'budi.uji@example.com',
      birth_date: '1990-05-17',
    }),
  );
  const after = (await account.profile(SEED_IDS.memberBeta)).member;
  assert.equal(after.full_name, 'Budi Santoso Uji');
  assert.equal(after.email, 'budi.uji@example.com');
  assert.equal(after.birth_date, '1990-05-17');

  const { address } = await account.createAddress(
    SEED_IDS.memberBeta,
    upsertAddressSchema.parse({
      label: 'Kantor',
      recipient_name: 'Budi',
      whatsapp: before.phone_number,
      city: 'Jambi',
      street_detail: 'Jl. Uji Coba No. 10, dekat masjid',
    }),
  );
  const { addresses } = await account.updateAddress(
    SEED_IDS.memberBeta,
    address.id,
    upsertAddressSchema.parse({
      label: 'Kantor Baru',
      recipient_name: 'Budi',
      whatsapp: before.phone_number,
      city: 'Jambi',
      street_detail: 'Jl. Uji Coba No. 12, dekat masjid',
    }),
  );
  assert.equal(addresses.find((a) => a.id === address.id)?.label, 'Kantor Baru');
});
