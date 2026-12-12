import 'reflect-metadata';
import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { after, before, test } from 'node:test';
import { PGlite } from '@electric-sql/pglite';
import { HttpException, Module } from '@nestjs/common';
import { APP_GUARD, NestFactory } from '@nestjs/core';
import type { AddressInfo } from 'node:net';
import { resolveListenPort, validateBackendEnv } from '../config/env-schema.js';
import { AccountService } from '../account/account.service.js';
import { AdminService } from '../admin/admin.service.js';
import { AUTH_CONFIG, type AuthConfig } from '../auth/auth.config.js';
import type { AuthUser } from '../auth/auth-user.js';
import { AuthService } from '../auth/auth.service.js';
import { signAccessToken } from '../auth/tokens.js';
import { CartService } from '../cart/cart.service.js';
import { CatalogService } from '../catalog/catalog.service.js';
import { CourierService } from '../courier/courier.service.js';
import {
  DATABASE,
  type Database,
  type DatabaseResult,
  type Queryable,
} from '../database/database.types.js';
import { applySeed, DEFAULT_MEMBER_SEED_PASSWORD, SEED_IDS } from '../database/seed-data.js';
import { HqService } from '../hq/hq.service.js';
import { OrdersService } from '../orders/orders.service.js';
import { createOrderSchema } from '../orders/orders.schema.js';

const MIGRATIONS_DIR = fileURLToPath(new URL('../../db/migrations', import.meta.url));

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
let hq: HqService;
let orders: OrdersService;

before(async () => {
  pg = new PGlite();
  db = new PGliteDatabase(pg);
  const files = (await readdir(MIGRATIONS_DIR)).filter((file) => file.endsWith('.sql')).sort();
  for (const file of files) {
    await pg.exec(await readFile(path.join(MIGRATIONS_DIR, file), 'utf8'));
  }
  await applySeed(db);

  catalog = new CatalogService(db);
  account = new AccountService(db);
  admin = new AdminService(db);
  hq = new HqService(db);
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
  assert.ok(beras?.description && beras.description.length > 30);
  assert.ok(beras?.slug && beras.slug.length > 0);
  assert.ok(response.items.every((item) => item.description.trim().length > 20));

  const tebus = response.items.find((item) => item.sku === 'FG-TEBUS-MINYAK-1L');
  assert.equal(tebus?.is_tebus_murah, true);
  assert.equal(tebus?.tebus_murah_min_spend, 50000);

  const bySlug = await catalog.productBySlug(beras.slug, SEED_IDS.branches.oneMayang);
  assert.equal(bySlug.product.sku, 'FG-SMB-003');
  assert.equal(bySlug.branch.code, 'FG-JMB-01');

  const bySku = await catalog.productBySlug('FG-SMB-003');
  assert.equal(bySku.product.product_id, beras.product_id);

  await assert.rejects(
    () => catalog.productBySlug('produk-tidak-ada-xyz'),
    (error: unknown) => error instanceof HttpException && error.getStatus() === 404,
  );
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
  assert.equal(member.tier, 'GOLD');
  assert.equal(member.points_balance, 12500);
  assert.equal(member.fresh_star, 450);
  assert.equal(member.stamp, 4);
  assert.equal(member.member_since, '2026-03-02');
  assert.equal(member.voucher_count, 4);
});

test('voucher member hanya berisi voucher yang dimiliki akun', async () => {
  const { vouchers } = await account.vouchers(SEED_IDS.memberBeta);
  assert.equal(vouchers.length, 4);
  assert.deepEqual(vouchers.map((voucher) => voucher.code).sort(), [
    'FRESHBARU25',
    'FRESHHEMAT10',
    'KASIRFRESH5',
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

test('ringkasan HQ menghitung sembilan cabang aktif dan daftar rutin member memuat 6 item', async () => {
  const summary = await hq.overview();
  assert.equal(summary.totals.active_branches, 9);
  assert.equal(summary.branches.length, 9);
  assert.ok(summary.totals.total_orders >= 2);
  assert.ok(summary.totals.gross_revenue > 0);

  const routine = await account.routineItems(SEED_IDS.memberBeta, SEED_IDS.branches.oneMayang);
  assert.equal(routine.items.length, 6);
  assert.ok(routine.items.every((item) => item.effective_price !== null));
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

test('AppModule menyelesaikan seluruh dependensi NestJS tanpa env WhatsApp dan memblokir endpoint tanpa JWT', async () => {
  const testSecret = '0123456789abcdef0123456789abcdef';
  const prevDb = process.env.DATABASE_URL;
  const prevSecret = process.env.JWT_SECRET;
  const prevMode = process.env.OTP_DELIVERY_MODE;
  const prevWaUrl = process.env.WHATSAPP_API_URL;
  const prevWaToken = process.env.WHATSAPP_API_TOKEN;
  process.env.DATABASE_URL = 'postgresql://user:pass@localhost:5432/fresh_group';
  process.env.JWT_SECRET = testSecret;
  delete process.env.OTP_DELIVERY_MODE;
  delete process.env.WHATSAPP_API_URL;
  delete process.env.WHATSAPP_API_TOKEN;
  try {
    const validEnv = validateBackendEnv({
      DATABASE_URL: process.env.DATABASE_URL,
      JWT_SECRET: process.env.JWT_SECRET,
    });
    assert.equal(validEnv.ok, true);
    const { AppModule } = await import('../app.module.js');
    const app = await NestFactory.create(AppModule, { logger: false, abortOnError: false });
    app.setGlobalPrefix('v1');
    await app.listen(0, '127.0.0.1');
    try {
      const address = app.getHttpServer().address() as AddressInfo;
      const base = `http://127.0.0.1:${address.port}`;

      const publicCatalogPaths = [
        '/v1/branches',
        `/v1/branches/${SEED_IDS.branches.oneMayang}/products`,
        `/v1/branches/${SEED_IDS.branches.oneMayang}/promotions`,
        `/v1/catalog?branch_id=${SEED_IDS.branches.oneMayang}`,
        `/v1/promotions?branch_id=${SEED_IDS.branches.oneMayang}`,
        '/v1/products/FG-SMB-003',
      ];

      for (const route of publicCatalogPaths) {
        const res = await fetch(`${base}${route}`);
        assert.notEqual(
          res.status,
          401,
          `katalog publik tidak boleh 401 tanpa token pada ${route}`,
        );
      }

      const checkBypass = await fetch(`${base}/v1/auth/check-account`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ identifier: '088912347776' }),
      });
      assert.notEqual(checkBypass.status, 401);

      const protectedPaths = [
        '/v1/health',
        '/v1/me',
        '/v1/cart',
        '/v1/orders',
        '/v1/admin/orders',
        '/v1/admin/inventory',
        '/v1/courier/orders',
        '/v1/hq/overview',
        '/v1/me/routine-items',
      ];

      for (const route of protectedPaths) {
        const res = await fetch(`${base}${route}`);
        assert.equal(res.status, 401, `tanpa token harus 401 pada ${route}`);
        const badRes = await fetch(`${base}${route}`, {
          headers: { authorization: 'Bearer invalid.jwt.token' },
        });
        assert.equal(badRes.status, 401, `token tidak valid harus 401 pada ${route}`);
      }

      const customerToken = signAccessToken(
        { sub: SEED_IDS.memberBeta, role: 'customer', assigned_branch_id: null },
        testSecret,
        1,
      );
      for (const route of [
        '/v1/admin/orders',
        '/v1/admin/inventory',
        '/v1/courier/orders',
        '/v1/hq/overview',
      ]) {
        const res = await fetch(`${base}${route}`, {
          headers: { authorization: `Bearer ${customerToken}` },
        });
        assert.equal(res.status, 403, `customer harus 403 pada ${route}`);
      }
    } finally {
      await app.close();
    }
  } finally {
    if (prevDb === undefined) delete process.env.DATABASE_URL;
    else process.env.DATABASE_URL = prevDb;
    if (prevSecret === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = prevSecret;
    if (prevMode === undefined) delete process.env.OTP_DELIVERY_MODE;
    else process.env.OTP_DELIVERY_MODE = prevMode;
    if (prevWaUrl === undefined) delete process.env.WHATSAPP_API_URL;
    else process.env.WHATSAPP_API_URL = prevWaUrl;
    if (prevWaToken === undefined) delete process.env.WHATSAPP_API_TOKEN;
    else process.env.WHATSAPP_API_TOKEN = prevWaToken;
  }
});

test('HTTP e2e: rute register/login publik, ubah kata sandi, dan isolasi ketat role serta cabang', async () => {
  const testSecret = 'e2e-jwt-secret-minimal-32-karakter-aman';
  const prevDb = process.env.DATABASE_URL;
  const prevSecret = process.env.JWT_SECRET;
  process.env.DATABASE_URL = 'postgresql://user:pass@localhost:5432/fresh_group';
  process.env.JWT_SECRET = testSecret;

  const authConfig: AuthConfig = {
    jwtSecret: testSecret,
    jwtTtlHours: 24,
  };

  try {
    const [
      { HealthController },
      { AuthController },
      { CatalogController },
      { AccountController },
      { CartController },
      { OrdersController },
      { AdminController },
      { CourierController },
      { HqController },
      { JwtAuthGuard },
      { RolesGuard },
    ] = await Promise.all([
      import('../health.controller.js'),
      import('../auth/auth.controller.js'),
      import('../catalog/catalog.controller.js'),
      import('../account/account.controller.js'),
      import('../cart/cart.controller.js'),
      import('../orders/orders.controller.js'),
      import('../admin/admin.controller.js'),
      import('../courier/courier.controller.js'),
      import('../hq/hq.controller.js'),
      import('../auth/jwt-auth.guard.js'),
      import('../auth/roles.guard.js'),
    ]);

    @Module({
      controllers: [
        HealthController,
        AuthController,
        CatalogController,
        AccountController,
        CartController,
        OrdersController,
        AdminController,
        CourierController,
        HqController,
      ],
      providers: [
        { provide: DATABASE, useValue: db },
        { provide: AUTH_CONFIG, useValue: authConfig },
        AuthService,
        CatalogService,
        AccountService,
        CartService,
        OrdersService,
        AdminService,
        CourierService,
        HqService,
        JwtAuthGuard,
        RolesGuard,
        { provide: APP_GUARD, useClass: JwtAuthGuard },
        { provide: APP_GUARD, useClass: RolesGuard },
      ],
    })
    class TestHttpModule {}

    const otherBranchOrder = await orders.create(
      MEMBER,
      'cccc1111-2222-4333-8444-555566667777',
      createOrderSchema.parse({
        branch_id: SEED_IDS.branches.ulu,
        fulfillment_type: 'pickup',
        delivery_slot: 'Ambil di toko sore ini',
        payment_method: 'KASIR',
        items: [{ product_id: SEED_IDS.products.apel, qty: 1 }],
      }),
    );

    const app = await NestFactory.create(TestHttpModule, { logger: false, abortOnError: false });
    app.setGlobalPrefix('v1');
    await app.listen(0, '127.0.0.1');

    try {
      const address = app.getHttpServer().address() as AddressInfo;
      const base = `http://127.0.0.1:${address.port}`;

      // Register & login are public (no Authorization header needed)
      const regRes = await fetch(`${base}/v1/auth/register`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          fullName: 'Dewi Anggraini',
          phoneNumber: '+62 812-7777-6666',
          password: 'Password123',
        }),
      });
      assert.equal(regRes.status, 201);
      const regBody = (await regRes.json()) as {
        access_token: string;
        member: { role: string; member_code: string; full_name: string };
      };
      assert.equal(regBody.member.role, 'customer');
      assert.equal(regBody.member.full_name, 'Dewi Anggraini');
      assert.match(regBody.member.member_code, /^FGJ-2026-\d{4}$/);

      // Public read-only catalog endpoints return 200 without JWT
      for (const publicRoute of [
        '/v1/branches',
        `/v1/branches/${SEED_IDS.branches.oneMayang}/products`,
        `/v1/branches/${SEED_IDS.branches.oneMayang}/promotions`,
        `/v1/catalog?branch_id=${SEED_IDS.branches.oneMayang}`,
        `/v1/promotions?branch_id=${SEED_IDS.branches.oneMayang}`,
      ]) {
        const pubRes = await fetch(`${base}${publicRoute}`);
        assert.equal(
          pubRes.status,
          200,
          `katalog publik harus 200 tanpa token pada ${publicRoute}`,
        );
      }

      // POST /v1/auth/check-account returns exists=false for unregistered phone and exists=true for registered phone & member code
      const checkUnregRes = await fetch(`${base}/v1/auth/check-account`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ identifier: '088912347776' }),
      });
      assert.equal(checkUnregRes.status, 200);
      const checkUnregJson = (await checkUnregRes.json()) as {
        exists: boolean;
        channel: string;
        normalizedIdentifier: string;
        maskedIdentifier: string;
      };
      assert.equal(checkUnregJson.exists, false);
      assert.equal(checkUnregJson.channel, 'phone');
      assert.equal(checkUnregJson.normalizedIdentifier, '088912347776');

      const checkRegPhoneRes = await fetch(`${base}/v1/auth/check-account`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ identifier: '+62 812-7777-6666' }),
      });
      assert.equal(checkRegPhoneRes.status, 200);
      const checkRegPhoneJson = (await checkRegPhoneRes.json()) as {
        exists: boolean;
        channel: string;
        normalizedIdentifier: string;
        maskedIdentifier: string;
      };
      assert.equal(checkRegPhoneJson.exists, true);
      assert.equal(checkRegPhoneJson.channel, 'phone');
      assert.equal(checkRegPhoneJson.normalizedIdentifier, '081277776666');

      const checkRegCodeRes = await fetch(`${base}/v1/auth/check-account`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ identifier: regBody.member.member_code.toLowerCase() }),
      });
      assert.equal(checkRegCodeRes.status, 200);
      const checkRegCodeJson = (await checkRegCodeRes.json()) as {
        exists: boolean;
        channel: string;
      };
      assert.equal(checkRegCodeJson.exists, true);
      assert.equal(checkRegCodeJson.channel, 'member_code');

      // Duplicate phone rejected with 409 and clear message
      const dupRes = await fetch(`${base}/v1/auth/register`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          fullName: 'Duplikat Dewi',
          phoneNumber: '081277776666',
          password: 'Password123',
        }),
      });
      assert.equal(dupRes.status, 409);
      const dupBody = (await dupRes.json()) as { message: string };
      assert.equal(dupBody.message, 'Nomor WhatsApp sudah terdaftar, silakan masuk');

      // Wrong password rejected with 401 and clear message
      const badLogin = await fetch(`${base}/v1/auth/login`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ phoneNumber: '081277776666', password: 'SalahPassword' }),
      });
      assert.equal(badLogin.status, 401);
      const badLoginBody = (await badLogin.json()) as { message: string };
      assert.equal(badLoginBody.message, 'Nomor WhatsApp atau kata sandi salah');

      // Valid login returns JWT
      const loginRes = await fetch(`${base}/v1/auth/login`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ phoneNumber: '081277776666', password: 'Password123' }),
      });
      assert.equal(loginRes.status, 200);
      const session = (await loginRes.json()) as {
        access_token: string;
        member: { role: string; member_code: string };
      };
      assert.equal(session.member.member_code, regBody.member.member_code);

      // PATCH /v1/me/password requires JWT and updates password hash
      const unauthPw = await fetch(`${base}/v1/me/password`, {
        method: 'PATCH',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ currentPassword: 'Password123', newPassword: 'BaruPassword1' }),
      });
      assert.equal(unauthPw.status, 401);

      const changePw = await fetch(`${base}/v1/me/password`, {
        method: 'PATCH',
        headers: {
          authorization: `Bearer ${session.access_token}`,
          'content-type': 'application/json',
        },
        body: JSON.stringify({ currentPassword: 'Password123', newPassword: 'BaruPassword1' }),
      });
      assert.equal(changePw.status, 200);

      const reloginRes = await fetch(`${base}/v1/auth/login`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ phoneNumber: '081277776666', password: 'BaruPassword1' }),
      });
      assert.equal(reloginRes.status, 200);

      // Customer token accesses customer endpoints
      const branchesRes = await fetch(`${base}/v1/branches`, {
        headers: { authorization: `Bearer ${session.access_token}` },
      });
      assert.equal(branchesRes.status, 200);

      const meRes = await fetch(`${base}/v1/me`, {
        headers: { authorization: `Bearer ${session.access_token}` },
      });
      assert.equal(meRes.status, 200);

      // Customer blocked from admin & hq
      const custAdmin = await fetch(`${base}/v1/admin/orders`, {
        headers: { authorization: `Bearer ${session.access_token}` },
      });
      assert.equal(custAdmin.status, 403);

      const custHq = await fetch(`${base}/v1/hq/overview`, {
        headers: { authorization: `Bearer ${session.access_token}` },
      });
      assert.equal(custHq.status, 403);

      // Branch admin allowed on own branch, blocked on other branch & owner
      const adminToken = signAccessToken(
        {
          sub: SEED_IDS.admin,
          role: 'branch_admin',
          assigned_branch_id: SEED_IDS.branches.oneMayang,
        },
        testSecret,
        1,
      );
      const ownOrders = await fetch(`${base}/v1/admin/orders`, {
        headers: { authorization: `Bearer ${adminToken}` },
      });
      assert.equal(ownOrders.status, 200);

      const otherOrders = await fetch(
        `${base}/v1/admin/orders?branch_id=${SEED_IDS.branches.ulu}`,
        {
          headers: { authorization: `Bearer ${adminToken}` },
        },
      );
      assert.equal(otherOrders.status, 403);

      const otherInv = await fetch(
        `${base}/v1/admin/inventory?branch_id=${SEED_IDS.branches.ulu}`,
        {
          headers: { authorization: `Bearer ${adminToken}` },
        },
      );
      assert.equal(otherInv.status, 403);

      const patchOtherOrder = await fetch(
        `${base}/v1/admin/orders/${otherBranchOrder.order.id}/status`,
        {
          method: 'PATCH',
          headers: {
            authorization: `Bearer ${adminToken}`,
            'content-type': 'application/json',
          },
          body: JSON.stringify({ status: 'preparing' }),
        },
      );
      assert.equal(patchOtherOrder.status, 403);

      const adminHq = await fetch(`${base}/v1/hq/overview`, {
        headers: { authorization: `Bearer ${adminToken}` },
      });
      assert.equal(adminHq.status, 403);

      // HQ admin allowed on hq overview, blocked on admin orders
      const hqToken = signAccessToken(
        { sub: SEED_IDS.hqAdmin, role: 'hq_admin', assigned_branch_id: null },
        testSecret,
        1,
      );
      const hqSummary = await fetch(`${base}/v1/hq/overview`, {
        headers: { authorization: `Bearer ${hqToken}` },
      });
      assert.equal(hqSummary.status, 200);

      const hqAdminCheck = await fetch(`${base}/v1/admin/orders`, {
        headers: { authorization: `Bearer ${hqToken}` },
      });
      assert.equal(hqAdminCheck.status, 403);

      // Branch products endpoint includes description and product detail resolves by slug
      const branchProductsRes = await fetch(
        `${base}/v1/branches/${SEED_IDS.branches.oneMayang}/products`,
        { headers: { authorization: `Bearer ${session.access_token}` } },
      );
      assert.equal(branchProductsRes.status, 200);
      const branchProductsBody = (await branchProductsRes.json()) as {
        items: Array<{ sku: string; slug: string; description: string }>;
      };
      const berasItem = branchProductsBody.items.find((item) => item.sku === 'FG-SMB-003');
      assert.ok(berasItem && berasItem.description.length > 20);

      const detailRes = await fetch(
        `${base}/v1/products/${encodeURIComponent(berasItem.slug)}?branch_id=${SEED_IDS.branches.oneMayang}`,
        { headers: { authorization: `Bearer ${session.access_token}` } },
      );
      assert.equal(detailRes.status, 200);
      const detailBody = (await detailRes.json()) as {
        product: { sku: string; description: string };
      };
      assert.equal(detailBody.product.sku, 'FG-SMB-003');
      assert.equal(detailBody.product.description, berasItem.description);

      // Delivery order with custom schedule + courier login & isolated workflow
      const customOrder = await orders.create(
        MEMBER,
        'dddd1111-2222-4333-8444-555566667777',
        createOrderSchema.parse({
          branch_id: SEED_IDS.branches.oneMayang,
          fulfillment_type: 'delivery',
          delivery_address: 'Jl. Kolonel Abunjani No. 12, Sipin, Jambi',
          delivery_schedule_type: 'custom',
          delivery_custom_time: 'Hari Ini, 15:00 WIB - hubungi sebelum tiba',
          payment_method: 'COD',
          items: [{ product_id: SEED_IDS.products.minyak, qty: 2 }],
        }),
      );
      assert.equal(customOrder.order.delivery_schedule_type, 'custom');
      assert.equal(
        customOrder.order.delivery_custom_time,
        'Hari Ini, 15:00 WIB - hubungi sebelum tiba',
      );
      await admin.updateOrderStatus(ADMIN, customOrder.order.id, { status: 'preparing' });

      // Remove auto-created online_order ledger on a second order to verify courier credits points idempotently
      const deferredOrder = await orders.create(
        MEMBER,
        'eeee1111-2222-4333-8444-555566667777',
        createOrderSchema.parse({
          branch_id: SEED_IDS.branches.oneMayang,
          fulfillment_type: 'delivery',
          delivery_address: 'Jl. Soemantri Brojonegoro No. 4, Jambi',
          payment_method: 'QRIS',
          items: [{ product_id: SEED_IDS.products.minyak, qty: 1 }],
        }),
      );
      assert.equal(deferredOrder.order.delivery_schedule_type, 'instant');
      await db.query(`DELETE FROM point_ledgers WHERE order_id = $1 AND source = 'online_order'`, [
        deferredOrder.order.id,
      ]);
      await admin.updateOrderStatus(ADMIN, deferredOrder.order.id, { status: 'preparing' });

      const pickupNoAddr = await orders.create(
        MEMBER,
        'ffff1111-2222-4333-8444-555566667777',
        createOrderSchema.parse({
          branch_id: SEED_IDS.branches.oneMayang,
          fulfillment_type: 'pickup',
          payment_method: 'KASIR',
          items: [{ product_id: SEED_IDS.products.gula, qty: 1 }],
        }),
      );
      assert.equal(pickupNoAddr.order.shipping_fee, 0);
      assert.equal(pickupNoAddr.order.delivery_address, null);

      const courierLogin = await fetch(`${base}/v1/auth/login`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          phoneNumber: '081274009901',
          password: DEFAULT_MEMBER_SEED_PASSWORD,
        }),
      });
      assert.equal(courierLogin.status, 200);
      const courierSession = (await courierLogin.json()) as {
        access_token: string;
        member: { role: string; full_name: string };
      };
      assert.equal(courierSession.member.role, 'courier');
      assert.equal(courierSession.member.full_name, 'Rian Hidayat');

      // Customer blocked from courier endpoint; courier blocked from other branch & admin
      const custCourier = await fetch(`${base}/v1/courier/orders`, {
        headers: { authorization: `Bearer ${session.access_token}` },
      });
      assert.equal(custCourier.status, 403);

      const courierOtherBranch = await fetch(
        `${base}/v1/courier/orders?branch_id=${SEED_IDS.branches.ulu}`,
        { headers: { authorization: `Bearer ${courierSession.access_token}` } },
      );
      assert.equal(courierOtherBranch.status, 403);

      const courierAdminRes = await fetch(`${base}/v1/admin/orders`, {
        headers: { authorization: `Bearer ${courierSession.access_token}` },
      });
      assert.equal(courierAdminRes.status, 403);

      const courierListRes = await fetch(`${base}/v1/courier/orders`, {
        headers: { authorization: `Bearer ${courierSession.access_token}` },
      });
      assert.equal(courierListRes.status, 200);
      const courierList = (await courierListRes.json()) as {
        orders: Array<{ id: string; delivery_schedule_type: string; order_status: string }>;
      };
      assert.ok(courierList.orders.some((o) => o.id === customOrder.order.id));
      assert.ok(!courierList.orders.some((o) => o.id === pickupNoAddr.order.id));

      // Cross-branch PATCH rejected with 403
      const courierPatchOther = await fetch(
        `${base}/v1/courier/orders/${otherBranchOrder.order.id}/status`,
        {
          method: 'PATCH',
          headers: {
            authorization: `Bearer ${courierSession.access_token}`,
            'content-type': 'application/json',
          },
          body: JSON.stringify({ status: 'delivering' }),
        },
      );
      assert.equal(courierPatchOther.status, 403);

      // COD order: preparing -> delivering -> completed (payment settled to paid, no duplicate points)
      const startCod = await fetch(`${base}/v1/courier/orders/${customOrder.order.id}/status`, {
        method: 'PATCH',
        headers: {
          authorization: `Bearer ${courierSession.access_token}`,
          'content-type': 'application/json',
        },
        body: JSON.stringify({ status: 'delivering' }),
      });
      assert.equal(startCod.status, 200);
      const startCodBody = (await startCod.json()) as {
        order: { order_status: string; courier_id: string | null };
      };
      assert.equal(startCodBody.order.order_status, 'delivering');
      assert.equal(startCodBody.order.courier_id, SEED_IDS.courier);

      const completeCod = await fetch(`${base}/v1/courier/orders/${customOrder.order.id}/status`, {
        method: 'PATCH',
        headers: {
          authorization: `Bearer ${courierSession.access_token}`,
          'content-type': 'application/json',
        },
        body: JSON.stringify({ status: 'completed' }),
      });
      assert.equal(completeCod.status, 200);
      const completeCodBody = (await completeCod.json()) as {
        order: { order_status: string; payment_status: string };
        points_credited: number;
      };
      assert.equal(completeCodBody.order.order_status, 'completed');
      assert.equal(completeCodBody.order.payment_status, 'paid');
      assert.equal(completeCodBody.points_credited, 0);

      // Deferred-ledger order: completing credits points_earned cleanly
      const pointsBefore = (await account.profile(SEED_IDS.memberBeta)).member.points_balance;
      await fetch(`${base}/v1/courier/orders/${deferredOrder.order.id}/status`, {
        method: 'PATCH',
        headers: {
          authorization: `Bearer ${courierSession.access_token}`,
          'content-type': 'application/json',
        },
        body: JSON.stringify({ status: 'delivering' }),
      });
      const completeDeferred = await fetch(
        `${base}/v1/courier/orders/${deferredOrder.order.id}/status`,
        {
          method: 'PATCH',
          headers: {
            authorization: `Bearer ${courierSession.access_token}`,
            'content-type': 'application/json',
          },
          body: JSON.stringify({ status: 'completed' }),
        },
      );
      assert.equal(completeDeferred.status, 200);
      const completeDeferredBody = (await completeDeferred.json()) as { points_credited: number };
      assert.equal(completeDeferredBody.points_credited, deferredOrder.order.points_earned);
      const pointsAfter = (await account.profile(SEED_IDS.memberBeta)).member.points_balance;
      assert.equal(pointsAfter, pointsBefore + deferredOrder.order.points_earned);
    } finally {
      await app.close();
    }
  } finally {
    if (prevDb === undefined) delete process.env.DATABASE_URL;
    else process.env.DATABASE_URL = prevDb;
    if (prevSecret === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = prevSecret;
  }
});

test('HQ CMS: overview series, tambah cabang, stok cabang, ledger pesanan, dan running ticker tersimpan di database', async () => {
  const overview = await hq.overview();
  assert.ok(overview.totals.total_members >= 1);
  assert.equal(overview.series.daily.length, 7);
  assert.equal(overview.series.weekly.length, 4);
  assert.equal(overview.series.monthly.length, 6);

  const created = await hq.createBranch({
    branch_code: 'FG-KDL-01',
    name: 'Fresh Swalayan Kendal',
    city: 'Kendal',
    province: 'Jawa Tengah',
    address: 'Jl. Soekarno Hatta No. 88, Kendal',
    latitude: -6.9261,
    longitude: 110.2037,
    delivery_fee: 10000,
    free_shipping_min: 100000,
    whatsapp: '628112233445',
    operational_hours: { open: '07:00', close: '21:00' },
    is_online_open: true,
    catalog_source_branch_id: SEED_IDS.branches.oneMayang,
  });
  assert.equal(created.branch.branch_code, 'FG-KDL-01');
  assert.equal(created.branch.total_products, 55);

  await assert.rejects(
    () =>
      hq.createBranch({
        branch_code: 'FG-KDL-01',
        name: 'Duplikat Kendal',
        city: 'Kendal',
        province: 'Jawa Tengah',
        address: 'Jl. Duplikat No. 1, Kendal',
        latitude: -6.9261,
        longitude: 110.2037,
        delivery_fee: 10000,
        free_shipping_min: 100000,
        whatsapp: null,
        operational_hours: { open: '07:00', close: '21:00' },
        is_online_open: true,
        catalog_source_branch_id: null,
      }),
    (error: unknown) => error instanceof HttpException && error.getStatus() === 409,
  );

  const toggled = await hq.updateBranchOnlineStatus(created.branch.branch_id, false);
  assert.equal(toggled.branch.is_online_open, false);

  const inv = await hq.branchInventory(created.branch.branch_id);
  assert.equal(inv.items.length, 55);
  const firstSku = inv.items[0];
  assert.ok(firstSku);
  const invUpdated = await hq.updateBranchInventory(created.branch.branch_id, firstSku.product_id, {
    stock_qty: 12,
    is_available: false,
  });
  assert.equal(invUpdated.item.stock_qty, 12);
  assert.equal(invUpdated.item.is_available, false);

  const hqOrders = await hq.listOrders(undefined, 50);
  assert.ok(hqOrders.orders.length >= 1);
  const pendingOrder = hqOrders.orders.find(
    (order) => order.order_status === 'pending' || order.order_status === 'confirmed',
  );
  if (pendingOrder) {
    const moved = await hq.updateOrderStatus(pendingOrder.id, { status: 'preparing' });
    assert.equal(moved.order.order_status, 'preparing');
  }

  const initialSettings = await hq.getSettings();
  assert.ok(initialSettings.ticker_text.length > 0);
  const savedSettings = await hq.updateSettings({
    ticker_text: 'Promo Akhir Pekan Fresh Swalayan hemat hingga 30%.',
  });
  assert.equal(savedSettings.ticker_text, 'Promo Akhir Pekan Fresh Swalayan hemat hingga 30%.');
});

test('CMS ke Katalog: filter starts_at banner/promo, isolasi cabang Tebus Murah, dan anti-duplikat nasional', async () => {
  const futureStart = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
  const futureEnd = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString();

  const futureBanner = await hq.upsertBanner({
    title: 'Banner Masa Depan',
    subtitle: 'Belum waktunya tayang',
    badge: 'Terjadwal',
    image_url: '/assets/banners/banner-untukmu.webp',
    target_path: '/checkout',
    starts_at: futureStart,
    ends_at: futureEnd,
    sort_order: 99,
    is_active: true,
  });
  const publicBanners = await catalog.listBanners();
  assert.equal(
    publicBanners.banners.some((b) => b.id === futureBanner.banner.id),
    false,
    'banner dengan starts_at di masa depan tidak boleh tampil di katalog publik',
  );
  await hq.deleteBanner(futureBanner.banner.id);

  const futurePromo = await hq.upsertPromotion({
    branch_id: null,
    code: 'PROMOFUTURE99',
    title: 'Promo Minggu Depan',
    description: 'Belum dimulai',
    discount_type: 'fixed',
    discount_value: 5000,
    min_purchase: 50000,
    starts_at: futureStart,
    ends_at: futureEnd,
    is_active: true,
  });
  const publicPromos = await catalog.promotions(SEED_IDS.branches.oneMayang);
  assert.equal(
    publicPromos.promotions.some((p) => p.id === futurePromo.promotion.id),
    false,
    'promosi dengan starts_at di masa depan tidak boleh tampil di katalog publik',
  );
  await hq.deletePromotion(futurePromo.promotion.id);

  // Tebus Murah khusus cabang One Mayang tidak boleh membocorkan flag global ke cabang Ulu
  const branchTebus = await hq.upsertTebusMurah({
    product_id: SEED_IDS.products.apel,
    branch_id: SEED_IDS.branches.oneMayang,
    required_min_spend: 60000,
    special_price: 19900,
    is_active: true,
  });
  const mayangPromos = await catalog.promotions(SEED_IDS.branches.oneMayang);
  const uluPromos = await catalog.promotions(SEED_IDS.branches.ulu);
  const uluCatalog = await catalog.catalog(SEED_IDS.branches.ulu);
  const apelDiUlu = uluCatalog.items.find((item) => item.product_id === SEED_IDS.products.apel);

  assert.equal(
    mayangPromos.tebus_murah.some((item) => item.product_id === SEED_IDS.products.apel),
    true,
    'Tebus Murah cabang harus tampil pada cabang tujuan',
  );
  assert.equal(
    uluPromos.tebus_murah.some((item) => item.product_id === SEED_IDS.products.apel),
    false,
    'Tebus Murah khusus cabang tidak boleh tampil di cabang lain',
  );
  assert.equal(
    apelDiUlu?.is_tebus_murah,
    false,
    'flag global products.is_tebus_murah tidak boleh berubah akibat aturan khusus cabang',
  );
  await hq.deleteTebusMurah(branchTebus.item.id);

  // Upsert Tebus Murah nasional (branch_id: null) dua kali harus update baris yang sama, bukan duplikat
  const nat1 = await hq.upsertTebusMurah({
    product_id: SEED_IDS.products.telur,
    branch_id: null,
    required_min_spend: 55000,
    special_price: 22000,
    is_active: true,
  });
  const nat2 = await hq.upsertTebusMurah({
    product_id: SEED_IDS.products.telur,
    branch_id: null,
    required_min_spend: 65000,
    special_price: 21000,
    is_active: true,
  });
  assert.equal(nat1.item.id, nat2.item.id, 'upsert nasional harus memperbarui baris yang sama');
  assert.equal(nat2.item.special_price, 21000);
  await hq.deleteTebusMurah(nat2.item.id);
});

test('HQ Staff & Kurir: buat kurir baru, pindah cabang + reset sandi, blokir hapus diri sendiri, lalu hapus', async () => {
  const initial = await hq.listStaff();
  assert.ok(initial.staff.length >= 3, 'seed awal minimal memuat hq_admin, branch_admin, courier');

  const created = await hq.createStaff({
    full_name: 'Kurir Baru Palembang',
    phone_number: '081299887766',
    password: 'KurirPassword123',
    role: 'courier',
    assigned_branch_id: SEED_IDS.branches.ulu,
  });
  assert.equal(created.staff.role, 'courier');
  assert.equal(created.staff.assigned_branch_id, SEED_IDS.branches.ulu);
  assert.ok(created.staff.member_code.startsWith('FGC-'));

  const updated = await hq.updateStaff(
    created.staff.id,
    {
      full_name: 'Kurir Baru Jambi',
      phone_number: '081299887766',
      role: 'courier',
      assigned_branch_id: SEED_IDS.branches.oneMayang,
      new_password: 'KurirPassword456',
    },
    SEED_IDS.hqAdmin,
  );
  assert.equal(updated.staff.full_name, 'Kurir Baru Jambi');
  assert.equal(updated.staff.assigned_branch_id, SEED_IDS.branches.oneMayang);

  await assert.rejects(
    () => hq.deleteStaff(SEED_IDS.hqAdmin, SEED_IDS.hqAdmin),
    (error: unknown) => error instanceof HttpException && error.getStatus() === 400,
  );

  const deleted = await hq.deleteStaff(created.staff.id, SEED_IDS.hqAdmin);
  assert.equal(deleted.deleted, true);

  const after = await hq.listStaff();
  assert.equal(
    after.staff.some((item) => item.id === created.staff.id),
    false,
  );
});

test('E2E Proposal PoC: alur penuh HQ -> Pelanggan -> Admin Cabang -> Kurir -> Review -> Laporan HQ', async () => {
  // 1. HQ membuat banner aktif, update ticker, dan mendaftarkan kurir baru untuk One Mayang
  const now = Date.now();
  const bannerRes = await hq.upsertBanner({
    title: 'Promo Proposal Fresh Group',
    subtitle: 'Uji integrasi end-to-end',
    badge: 'Aktif',
    image_url: '/assets/banners/banner-untukmu.webp',
    target_path: '/promo',
    starts_at: new Date(now - 60_000).toISOString(),
    ends_at: new Date(now + 7 * 24 * 60 * 60 * 1000).toISOString(),
    sort_order: 1,
    is_active: true,
  });
  await hq.updateSettings({
    ticker_text: 'Uji PoC Fresh Group: katalog, pesanan, kurir, dan laporan terhubung live.',
  });
  const newCourier = await hq.createStaff({
    full_name: 'Kurir Uji Proposal',
    phone_number: '081288776655',
    password: 'CourierDemo123',
    role: 'courier',
    assigned_branch_id: SEED_IDS.branches.oneMayang,
  });

  // 2. Pelanggan melihat banner, ticker, katalog, lalu checkout & simulasi bayar QRIS
  const publicBanners = await catalog.listBanners();
  assert.ok(publicBanners.banners.some((b) => b.id === bannerRes.banner.id));
  const settings = await catalog.getStorefrontSettings();
  assert.ok(settings.ticker_text.includes('Uji PoC Fresh Group'));

  const ordersService = new OrdersService(db);
  const courierService = new CourierService(db);
  const customerUser: AuthUser = {
    userId: SEED_IDS.memberBeta,
    role: 'customer',
    assignedBranchId: null,
  };
  const idempotencyKey = '99999999-9999-4999-8999-999999999991';
  const createdOrder = await ordersService.create(customerUser, idempotencyKey, {
    branch_id: SEED_IDS.branches.oneMayang,
    fulfillment_type: 'delivery',
    delivery_address: 'Jl. Soekarno Hatta No. 12, Mayang, Jambi',
    delivery_slot: 'Hari ini 14:00-16:00',
    delivery_schedule_type: 'instant',
    payment_method: 'QRIS',
    use_points: false,
    items: [{ product_id: SEED_IDS.products.beras, qty: 2 }],
  });
  assert.equal(createdOrder.order.order_status, 'pending');
  assert.equal(createdOrder.order.payment_status, 'pending');

  const paidOrder = await ordersService.simulatePay(customerUser, createdOrder.order.id);
  assert.equal(paidOrder.order.payment_status, 'paid');

  // 3. Admin Cabang One Mayang memproses pesanan -> preparing & menugaskan kurir baru
  const adminUser: AuthUser = {
    userId: SEED_IDS.admin,
    role: 'branch_admin',
    assignedBranchId: SEED_IDS.branches.oneMayang,
  };
  const preparing = await admin.updateOrderStatus(adminUser, createdOrder.order.id, {
    status: 'preparing',
  });
  assert.equal(preparing.order.order_status, 'preparing');

  const assigned = await admin.assignCourier(adminUser, createdOrder.order.id, newCourier.staff.id);
  assert.equal(assigned.courier_id, newCourier.staff.id);

  // 4. Kurir baru menerima antrean, memulai pengantaran -> delivering, lalu menyelesaikan -> completed
  const courierUser: AuthUser = {
    userId: newCourier.staff.id,
    role: 'courier',
    assignedBranchId: SEED_IDS.branches.oneMayang,
  };
  const courierQueue = await courierService.listOrders(courierUser, 50);
  assert.ok(
    courierQueue.orders.some((o) => o.id === createdOrder.order.id),
    'pesanan yang ditugaskan harus muncul di aplikasi kurir',
  );

  const delivering = await courierService.updateOrderStatus(courierUser, createdOrder.order.id, {
    status: 'delivering',
  });
  assert.equal(delivering.order.order_status, 'delivering');

  const samplePodDataUrl =
    'data:image/webp;base64,UklGRh4AAABXRUJQVlA4TBEAAAAvAAAAAAfQ//73v/+BiOh/AAA=';
  const completed = await courierService.updateOrderStatus(courierUser, createdOrder.order.id, {
    status: 'completed',
    delivery_proof_url: samplePodDataUrl,
  });
  assert.equal(completed.order.order_status, 'completed');
  assert.equal(completed.order.delivery_proof_url, samplePodDataUrl);

  // 5. Pelanggan memberi ulasan, melihat bukti pengantaran, dan HQ melihat transaksi di laporan omzet CSV
  const customerHistory = await ordersService.listForCustomer(customerUser, 10);
  const completedInHistory = customerHistory.orders.find((o) => o.id === createdOrder.order.id);
  assert.equal(completedInHistory?.delivery_proof_url, samplePodDataUrl);

  const reviewed = await ordersService.reviewOrder(customerUser, createdOrder.order.id, {
    rating: 5,
    comment: 'Pengantaran cepat dan barang segar.',
  });
  assert.equal(reviewed.review.rating, 5);

  const revenueCsv = await hq.revenueReportCsv();
  assert.ok(revenueCsv.summary.total_orders >= 1);
  assert.ok(revenueCsv.summary.gross_revenue > 0);
  assert.ok(revenueCsv.csv.includes('FG-JMB-01'));

  await hq.deleteBanner(bannerRes.banner.id);
});
