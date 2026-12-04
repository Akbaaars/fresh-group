import 'reflect-metadata';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { after, before, test } from 'node:test';
import { PGlite } from '@electric-sql/pglite';
import { HttpException } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { resolveListenPort, validateBackendEnv } from '../config/env-schema.js';
import { AccountService } from '../account/account.service.js';
import { AdminService } from '../admin/admin.service.js';
import type { AuthUser } from '../auth/auth-user.js';
import { CatalogService } from '../catalog/catalog.service.js';
import type { Database, DatabaseResult, Queryable } from '../database/database.types.js';
import { applySeed, SEED_IDS } from '../database/seed-data.js';
import { OrdersService } from '../orders/orders.service.js';
import { createOrderSchema } from '../orders/orders.schema.js';
import { OwnerService } from '../owner/owner.service.js';

const MIGRATIONS = [
  fileURLToPath(new URL('../../db/migrations/001_init.sql', import.meta.url)),
  fileURLToPath(new URL('../../db/migrations/002_auth_otp.sql', import.meta.url)),
  fileURLToPath(new URL('../../db/migrations/003_cart.sql', import.meta.url)),
  fileURLToPath(new URL('../../db/migrations/004_product_barcodes_optional.sql', import.meta.url)),
  fileURLToPath(
    new URL('../../db/migrations/005_loyalty_promotions_receipts.sql', import.meta.url),
  ),
];

const MEMBER: AuthUser = {
  userId: SEED_IDS.memberBeta,
  role: 'customer',
  assignedBranchId: null,
};

const ADMIN: AuthUser = {
  userId: SEED_IDS.admin,
  role: 'branch_admin',
  assignedBranchId: SEED_IDS.branches.oneMayang,
};

class PGliteDatabase implements Database {
  constructor(private readonly pg: PGlite) {}

  async query<T>(sql: string, params: readonly unknown[] = []): Promise<DatabaseResult<T>> {
    const result = await this.pg.query<T>(sql, [...params]);
    return {
      rows: result.rows,
      rowCount: result.affectedRows ?? result.rows.length,
    };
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
let db: PGliteDatabase;
let catalog: CatalogService;
let account: AccountService;
let admin: AdminService;
let owner: OwnerService;
let orders: OrdersService;

before(async () => {
  pg = new PGlite();
  db = new PGliteDatabase(pg);
  for (const file of MIGRATIONS) {
    await pg.exec(await readFile(file, 'utf8'));
  }
  await applySeed(db);

  catalog = new CatalogService(db);
  account = new AccountService(db);
  admin = new AdminService(db);
  owner = new OwnerService(db);
  orders = new OrdersService(db);
});

after(async () => {
  await pg.close();
});

test('sembilan cabang resmi tersedia dari database', async () => {
  const { branches } = await catalog.listBranches();
  assert.equal(branches.length, 9);
  assert.deepEqual(branches.map((branch) => branch.code).sort(), [
    'FG-JMB-01',
    'FG-JMB-02',
    'FG-JMB-03',
    'FG-JMB-04',
    'FG-PLG-01',
    'FG-PLG-02',
    'FG-PLG-03',
    'FG-PLG-04',
    'FG-TNG-01',
  ]);
  const oneMayang = branches.find((branch) => branch.code === 'FG-JMB-01');
  assert.equal(oneMayang?.name, 'Fresh One Mayang');
  assert.equal(oneMayang?.city, 'Jambi');
});

test('katalog cabang memuat 55 SKU dengan harga dan stok dari database', async () => {
  const response = await catalog.catalog(SEED_IDS.branches.oneMayang);
  assert.equal(response.items.length, 55);
  assert.equal(response.branch.code, 'FG-JMB-01');

  const beras = response.items.find((item) => item.sku === 'FG-SMB-003');
  assert.equal(beras?.base_price, 74500);
  assert.equal(beras?.promo_price, 67900);
  assert.equal(beras?.price, 67900);

  const tebus = response.items.find((item) => item.sku === 'FG-TEBUS-MINYAK-1L');
  assert.equal(tebus?.is_tebus_murah, true);
  assert.equal(tebus?.tebus_murah_min_spend, 50000);
});

test('promosi nasional dan khusus cabang dipisahkan dengan benar', async () => {
  const oneMayang = await catalog.promotions(SEED_IDS.branches.oneMayang);
  const codes = oneMayang.promotions.map((promotion) => promotion.code).sort();
  assert.deepEqual(codes, ['GRATIS-ONGKIR-NASIONAL', 'HARGA-SUPER-NASIONAL', 'PROMO-JMB-05']);
  assert.equal(oneMayang.tebus_murah.length, 3);

  const ulu = await catalog.promotions(SEED_IDS.branches.ulu);
  assert.ok(ulu.promotions.some((promotion) => promotion.code === 'PROMO-ULU-10'));
  assert.ok(!ulu.promotions.some((promotion) => promotion.code === 'PROMO-JMB-05'));
});

test('profil member mengembalikan tier, Fresh Star, Stamp, dan jumlah voucher', async () => {
  const { member } = await account.profile(SEED_IDS.memberBeta);
  assert.equal(member.full_name, 'Budi Santoso');
  assert.equal(member.tier, 'PRIORITY GOLD');
  assert.equal(member.points_balance, 12500);
  assert.equal(member.fresh_star, 450);
  assert.equal(member.stamp, 4);
  assert.equal(member.member_since, '2026-03-02');
  assert.equal(member.voucher_count, 3);
});

test('voucher member hanya berisi voucher yang dimiliki akun', async () => {
  const { vouchers } = await account.vouchers(SEED_IDS.memberBeta);
  assert.equal(vouchers.length, 3);
  assert.deepEqual(vouchers.map((voucher) => voucher.code).sort(), [
    'FRESHBARU25',
    'FRESHHEMAT10',
    'ONGKIRGRATIS',
  ]);
  assert.ok(vouchers.every((voucher) => voucher.status === 'available'));
  assert.ok(vouchers.every((voucher) => voucher.description.length > 0));
});

test('struk toko tersimpan lengkap dengan item dan poin', async () => {
  const { receipts } = await account.receipts(SEED_IDS.memberBeta);
  assert.equal(receipts.length, 1);
  const receipt = receipts[0];
  assert.equal(receipt?.receipt_number, 'STR-PLG01-20261128-0001');
  assert.equal(receipt?.branch_name, 'Fresh Ulu Palembang');
  assert.equal(receipt?.total_amount, 129300);
  assert.equal(receipt?.points_earned, 129);
  assert.equal(receipt?.items.length, 3);
});

test('admin cabang hanya melihat pesanan cabangnya dan dapat mengubah status', async () => {
  const order = await orders.create(
    MEMBER,
    'aaaa1111-2222-4333-8444-555566667777',
    createOrderSchema.parse({
      branch_id: SEED_IDS.branches.oneMayang,
      fulfillment_type: 'pickup',
      delivery_slot: 'Ambil di toko sore ini',
      payment_method: 'KASIR',
      items: [{ product_id: SEED_IDS.products.beras, qty: 1 }],
    }),
  );

  const listed = await admin.orders(ADMIN, 50);
  assert.ok(listed.orders.some((item) => item.id === order.order.id));

  const updated = await admin.updateOrderStatus(ADMIN, order.order.id, {
    status: 'preparing',
    note: 'Pesanan mulai disiapkan.',
  });
  assert.equal(updated.order.order_status, 'preparing');

  await assert.rejects(
    () => admin.updateOrderStatus(ADMIN, order.order.id, { status: 'completed' }),
    (error: unknown) => error instanceof HttpException && error.getStatus() === 409,
  );

  const otherBranch = await orders.create(
    MEMBER,
    'bbbb1111-2222-4333-8444-555566667777',
    createOrderSchema.parse({
      branch_id: SEED_IDS.branches.ulu,
      fulfillment_type: 'pickup',
      delivery_slot: 'Ambil di toko besok pagi',
      payment_method: 'KASIR',
      items: [{ product_id: SEED_IDS.products.apel, qty: 1 }],
    }),
  );

  const afterOtherBranch = await admin.orders(ADMIN, 50);
  assert.ok(!afterOtherBranch.orders.some((item) => item.id === otherBranch.order.id));
});

test('admin dapat memperbarui stok cabang tanpa menyentuh cabang lain', async () => {
  const before = await admin.inventory(ADMIN);
  assert.equal(before.items.length, 55);

  const updated = await admin.updateInventory(ADMIN, SEED_IDS.products.beras, {
    stock_qty: 7,
  });
  assert.equal(updated.item.stock_qty, 7);

  const oneMayang = await catalog.catalog(SEED_IDS.branches.oneMayang);
  assert.equal(
    oneMayang.items.find((item) => item.product_id === SEED_IDS.products.beras)?.stock_qty,
    7,
  );

  const ulu = await catalog.catalog(SEED_IDS.branches.ulu);
  assert.notEqual(
    ulu.items.find((item) => item.product_id === SEED_IDS.products.beras)?.stock_qty,
    7,
  );
});

test('ringkasan owner menghitung sembilan cabang aktif', async () => {
  const summary = await owner.summary();
  assert.equal(summary.totals.branches, 9);
  assert.equal(summary.branches.length, 9);
  assert.ok(summary.totals.orders_today >= 2);
  assert.ok(summary.totals.revenue_today > 0);
});

test('resolveListenPort memprioritaskan WEBSITES_PORT, PORT, dan default 8080 di Azure', () => {
  assert.equal(resolveListenPort(4000, { WEBSITES_PORT: '8080', PORT: '3001' }), 8080);
  assert.equal(resolveListenPort(4000, { PORT: '3001' }), 3001);
  assert.equal(resolveListenPort(4000, { WEBSITE_SITE_NAME: 'freshgroup' }), 8080);
  assert.equal(resolveListenPort(4000, {}), 4000);
});

test('validateBackendEnv mendeteksi field wajib tanpa melempar exception', () => {
  const invalid = validateBackendEnv({});
  assert.equal(invalid.ok, false);
  if (!invalid.ok) {
    assert.ok(invalid.invalidFields.includes('DATABASE_URL'));
    assert.ok(invalid.invalidFields.includes('JWT_SECRET'));
  }
});

test('AppModule menyelesaikan seluruh dependensi NestJS tanpa error DI', async () => {
  const prevDb = process.env.DATABASE_URL;
  const prevSecret = process.env.JWT_SECRET;
  process.env.DATABASE_URL = 'postgresql://user:pass@localhost:5432/fresh_group';
  process.env.JWT_SECRET = '0123456789abcdef0123456789abcdef';
  try {
    const { AppModule } = await import('../app.module.js');
    const app = await NestFactory.create(AppModule, { logger: false });
    await app.init();
    await app.close();
  } finally {
    if (prevDb === undefined) delete process.env.DATABASE_URL;
    else process.env.DATABASE_URL = prevDb;
    if (prevSecret === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = prevSecret;
  }
});
