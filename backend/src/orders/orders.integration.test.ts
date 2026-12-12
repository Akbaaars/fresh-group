import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { after, before, beforeEach, test } from 'node:test';
import { PGlite } from '@electric-sql/pglite';
import { HttpException } from '@nestjs/common';
import type { AuthUser } from '../auth/auth-user.js';
import type { Database, DatabaseResult, Queryable } from '../database/database.types.js';
import { applySeed, SEED_IDS, SEED_POINTS_BETA } from '../database/seed-data.js';
import { createOrderSchema, type CreateOrderInput } from './orders.schema.js';
import { OrdersService } from './orders.service.js';
import { isWeekendWib, WEEKEND_BONUS_MIN_SPEND } from './pricing.js';

function expectedPointsEarned(grandTotal: number): number {
  const base = Math.floor(grandTotal / 1000);
  return isWeekendWib() && grandTotal >= WEEKEND_BONUS_MIN_SPEND ? base * 2 : base;
}

const MIGRATIONS_DIR = fileURLToPath(new URL('../../db/migrations', import.meta.url));

const MEMBER: AuthUser = {
  userId: SEED_IDS.memberBeta,
  role: 'customer',
  assignedBranchId: null,
};

const OTHER_MEMBER = '33333333-3333-4333-8333-333333333399';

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
let service: OrdersService;

function orderInput(overrides: Partial<CreateOrderInput> = {}): CreateOrderInput {
  return createOrderSchema.parse({
    branch_id: SEED_IDS.branches.sentot,
    fulfillment_type: 'pickup',
    delivery_slot: 'Ambil di toko sore ini',
    payment_method: 'KASIR',
    items: [{ product_id: SEED_IDS.products.beras, qty: 1 }],
    ...overrides,
  });
}

async function resetState(): Promise<void> {
  await db.query('DELETE FROM point_ledgers');
  await db.query('DELETE FROM orders');
  await db.query(`UPDATE user_vouchers SET status = 'available', used_at = NULL, order_id = NULL`);
  await db.query('DELETE FROM users WHERE id = $1', [OTHER_MEMBER]);
  await db.query('UPDATE users SET points_balance = $1 WHERE id = $2', [
    SEED_POINTS_BETA,
    SEED_IDS.memberBeta,
  ]);
  await applySeed(db);
}

async function pointsBalance(): Promise<number> {
  const result = await db.query<{ points_balance: number }>(
    'SELECT points_balance FROM users WHERE id = $1',
    [SEED_IDS.memberBeta],
  );
  const row = result.rows[0];
  assert.ok(row, 'member seed harus ada');
  return row.points_balance;
}

async function stockOf(productId: string): Promise<number> {
  const result = await db.query<{ stock_qty: number }>(
    `SELECT stock_qty FROM branch_inventories
     WHERE branch_id = $1 AND product_id = $2`,
    [SEED_IDS.branches.sentot, productId],
  );
  const row = result.rows[0];
  assert.ok(row, 'inventaris seed harus ada');
  return row.stock_qty;
}

async function expectHttpError(run: Promise<unknown>, status: number, code: string): Promise<void> {
  await assert.rejects(run, (error: unknown) => {
    assert.ok(error instanceof HttpException, 'error harus HttpException');
    assert.equal(error.getStatus(), status);
    const body = error.getResponse();
    assert.ok(typeof body === 'object' && body !== null, 'body error harus objek');
    assert.equal((body as { error?: unknown }).error, code);
    return true;
  });
}

before(async () => {
  pg = new PGlite();
  db = new PGliteDatabase(pg);
  service = new OrdersService(db);

  const files = (await readdir(MIGRATIONS_DIR)).filter((file) => file.endsWith('.sql')).sort();
  const migrations = await Promise.all(
    files.map((file) => readFile(path.join(MIGRATIONS_DIR, file), 'utf8')),
  );
  for (const sql of migrations) {
    await pg.exec(sql);
  }
  await applySeed(db);
});

beforeEach(async () => {
  await resetState();
});

after(async () => {
  await pg.close();
});

test('delivery menghitung harga server, ongkir, stok, dan ledger poin', async () => {
  const response = await service.create(
    MEMBER,
    '11111111-aaaa-4bbb-8ccc-111111111111',
    orderInput({
      fulfillment_type: 'delivery',
      delivery_address: 'Jl. Sentot Ali Basa No. 10, Jambi',
      payment_method: 'COD',
      items: [
        { product_id: SEED_IDS.products.beras, qty: 1 },
        { product_id: SEED_IDS.products.apel, qty: 2 },
      ],
    }),
  );

  const expectedEarned = expectedPointsEarned(137900);
  const expectedBalance = SEED_POINTS_BETA + expectedEarned;

  assert.match(response.order.order_number, /^INV-FGJMB01-\d{8}-\d{4,}$/);
  assert.equal(response.order.subtotal, 137900);
  assert.equal(response.order.discount_amount, 0);
  assert.equal(response.order.shipping_fee, 0);
  assert.equal(response.order.grand_total, 137900);
  assert.equal(response.order.points_earned, expectedEarned);
  assert.equal(response.order.order_status, 'pending');
  assert.equal(response.order.payment_method, 'COD');
  assert.equal(response.member.points_balance, expectedBalance);
  assert.equal(response.idempotent_replay, undefined);
  assert.deepEqual(
    response.order.items.map((item) => [item.name, item.qty, item.unit_price]),
    [
      ['Topi Koki Beras Setra Ramos 5 Kg', 1, 67900],
      ['Apel Fuji Super Wangshan 1 Kg', 2, 35000],
    ],
  );

  assert.equal(await stockOf(SEED_IDS.products.beras), 23);
  assert.equal(await stockOf(SEED_IDS.products.apel), 16);
  assert.equal(await pointsBalance(), expectedBalance);

  const ledger = await db.query<{ delta_points: number; balance_after: number }>(
    `SELECT delta_points, balance_after FROM point_ledgers
     WHERE order_id = (SELECT id FROM orders WHERE idempotency_key = $1)`,
    ['11111111-aaaa-4bbb-8ccc-111111111111'],
  );
  assert.equal(ledger.rows.length, 1);
  assert.deepEqual(ledger.rows[0], {
    delta_points: expectedEarned,
    balance_after: expectedBalance,
  });
});

test('pickup memakai voucher dan poin dengan ledger berurutan', async () => {
  const response = await service.create(
    MEMBER,
    '22222222-aaaa-4bbb-8ccc-222222222222',
    orderInput({
      voucher_code: 'FRESHHEMAT10',
      use_points: true,
    }),
  );

  assert.equal(response.order.subtotal, 67900);
  assert.equal(response.order.discount_amount, 10000);
  assert.equal(response.order.shipping_fee, 0);
  assert.equal(response.order.points_redeemed, 12500);
  assert.equal(response.order.grand_total, 45400);
  assert.equal(response.order.points_earned, 45);
  assert.equal(response.member.points_balance, 45);
  assert.equal(await pointsBalance(), 45);

  const quota = await db.query<{ quota: number }>(
    `SELECT quota FROM vouchers WHERE code = 'FRESHHEMAT10'`,
  );
  assert.deepEqual(quota.rows[0], { quota: 999 });

  const ledger = await db.query<{
    source: string;
    delta_points: number;
    balance_after: number;
  }>(
    `SELECT source, delta_points, balance_after FROM point_ledgers
     WHERE order_id = (SELECT id FROM orders WHERE idempotency_key = $1)
     ORDER BY delta_points`,
    ['22222222-aaaa-4bbb-8ccc-222222222222'],
  );
  assert.deepEqual(ledger.rows, [
    { source: 'redemption', delta_points: -12500, balance_after: 0 },
    { source: 'online_order', delta_points: 45, balance_after: 45 },
  ]);
});

test('idempotency replay mengembalikan pesanan sama tanpa memotong stok dua kali', async () => {
  const key = '33333333-bbbb-4ccc-8ddd-333333333333';
  const first = await service.create(MEMBER, key, orderInput());
  const second = await service.create(MEMBER, key, orderInput());

  assert.equal(second.idempotent_replay, true);
  assert.equal(second.order.id, first.order.id);
  assert.equal(second.order.order_number, first.order.order_number);
  assert.equal(await stockOf(SEED_IDS.products.beras), 23);
  assert.equal(await pointsBalance(), SEED_POINTS_BETA + expectedPointsEarned(67900));

  const count = await db.query<{ count: string | number }>('SELECT count(*) AS count FROM orders');
  assert.equal(Number(count.rows[0]?.count), 1);
});

test('Idempotency-Key milik pengguna lain tidak membocorkan pesanan', async () => {
  await db.query(
    `INSERT INTO users (id, phone_number, full_name, member_code, role, points_balance)
     VALUES ($1, '081299999999', 'Pelanggan Lain', 'FGJ-2026-9999', 'customer', 0)`,
    [OTHER_MEMBER],
  );

  const key = '44444444-bbbb-4ccc-8ddd-444444444444';
  await service.create(MEMBER, key, orderInput());

  await expectHttpError(
    service.create(
      { userId: OTHER_MEMBER, role: 'customer', assignedBranchId: null },
      key,
      orderInput(),
    ),
    409,
    'IDEMPOTENCY_KEY_CONFLICT',
  );
});

test('safety stock buffer menolak qty yang melebihi stok efektif', async () => {
  await expectHttpError(
    service.create(
      MEMBER,
      '55555555-bbbb-4ccc-8ddd-555555555555',
      orderInput({
        items: [{ product_id: SEED_IDS.products.beras, qty: 23 }],
      }),
    ),
    409,
    'STOCK_UNAVAILABLE',
  );
});

test('Tebus Murah ditolak server jika ambang belanja belum tercapai', async () => {
  await expectHttpError(
    service.create(
      MEMBER,
      '66666666-bbbb-4ccc-8ddd-666666666666',
      orderInput({
        items: [{ product_id: SEED_IDS.products.tebusMinyak, qty: 1 }],
      }),
    ),
    400,
    'TEBUS_MURAH_MIN_SPEND',
  );
});

test('Tebus Murah sah menurunkan stok kedua produk', async () => {
  const response = await service.create(
    MEMBER,
    '77777777-bbbb-4ccc-8ddd-777777777777',
    orderInput({
      items: [
        { product_id: SEED_IDS.products.beras, qty: 1 },
        { product_id: SEED_IDS.products.tebusMinyak, qty: 1 },
      ],
    }),
  );

  assert.equal(response.order.subtotal, 80800);
  assert.equal(response.order.grand_total, 80800);
  assert.equal(await stockOf(SEED_IDS.products.beras), 23);
  assert.equal(await stockOf(SEED_IDS.products.tebusMinyak), 11);
});

test('voucher di bawah minimum belanja ditolak', async () => {
  await expectHttpError(
    service.create(
      MEMBER,
      '88888888-bbbb-4ccc-8ddd-888888888888',
      orderInput({
        voucher_code: 'FRESHHEMAT10',
        items: [{ product_id: SEED_IDS.products.susu, qty: 1 }],
      }),
    ),
    400,
    'VOUCHER_MIN_SPEND',
  );
});

test('voucher kedaluwarsa ditolak', async () => {
  await db.query(
    `UPDATE vouchers SET valid_until = NOW() - INTERVAL '1 day' WHERE code = 'FRESHHEMAT10'`,
  );

  await expectHttpError(
    service.create(
      MEMBER,
      '99999999-bbbb-4ccc-8ddd-999999999999',
      orderInput({ voucher_code: 'FRESHHEMAT10' }),
    ),
    400,
    'VOUCHER_EXPIRED',
  );
});

test('kuota voucher habis ditolak tanpa mengubah stok', async () => {
  await db.query(`UPDATE vouchers SET quota = 0 WHERE code = 'FRESHHEMAT10'`);

  await expectHttpError(
    service.create(
      MEMBER,
      'aaaaaaaa-bbbb-4ccc-8ddd-aaaaaaaaaaaa',
      orderInput({ voucher_code: 'FRESHHEMAT10' }),
    ),
    409,
    'VOUCHER_QUOTA_EXHAUSTED',
  );
  assert.equal(await stockOf(SEED_IDS.products.beras), 24);
});

test('produk habis di cabang ditolak', async () => {
  await expectHttpError(
    service.create(
      MEMBER,
      'bbbbbbbb-bbbb-4ccc-8ddd-bbbbbbbbbbbb',
      orderInput({
        items: [{ product_id: SEED_IDS.products.telur, qty: 1 }],
      }),
    ),
    409,
    'STOCK_UNAVAILABLE',
  );
});

test('riwayat pesanan pelanggan berisi transaksi terbaru dan item', async () => {
  const first = await service.create(MEMBER, 'cccccccc-bbbb-4ccc-8ddd-cccccccccccc', orderInput());
  const second = await service.create(
    MEMBER,
    'dddddddd-bbbb-4ccc-8ddd-dddddddddddd',
    orderInput({ items: [{ product_id: SEED_IDS.products.susu, qty: 2 }] }),
  );

  const history = await service.listForCustomer(MEMBER, 20);
  assert.equal(history.orders.length, 2);
  assert.equal(history.orders[0]?.id, second.order.id);
  assert.equal(history.orders[1]?.id, first.order.id);
  assert.equal(history.orders[0]?.branch_name, 'Fresh One Mayang');
  assert.equal(history.orders[0]?.grand_total, second.order.grand_total);
  assert.deepEqual(
    history.orders[0]?.items.map((item) => [item.name, item.qty]),
    [['Frisian Flag Susu UHT Purefarm Full Cream 946 ml', 2]],
  );
  assert.equal(history.member.points_balance, await pointsBalance());

  const limited = await service.listForCustomer(MEMBER, 1);
  assert.equal(limited.orders.length, 1);
});

test('riwayat pesanan kosong untuk pelanggan tanpa transaksi', async () => {
  const history = await service.listForCustomer(MEMBER, 20);

  assert.deepEqual(history.orders, []);
  assert.equal(history.member.points_balance, SEED_POINTS_BETA);
});

test('riwayat pesanan menolak sesi pengguna yang tidak ada', async () => {
  await expectHttpError(
    service.listForCustomer({ userId: OTHER_MEMBER, role: 'customer', assignedBranchId: null }, 20),
    401,
    'INVALID_SESSION',
  );
});

test('simulatePay mengubah pesanan QRIS/VA dari pending menjadi paid & confirmed', async () => {
  const created = await service.create(
    MEMBER,
    '12121212-aaaa-4bbb-8ccc-121212121212',
    orderInput({ payment_method: 'QRIS' }),
  );
  assert.equal(created.order.payment_status, 'pending');
  assert.equal(created.order.order_status, 'pending');

  const paid = await service.simulatePay(MEMBER, created.order.id);
  assert.equal(paid.order.payment_status, 'paid');
  assert.equal(paid.order.order_status, 'confirmed');
});

test('cancelOrder mengembalikan stok cabang, poin terpakai, dan voucher secara atomik', async () => {
  const created = await service.create(
    MEMBER,
    '13131313-aaaa-4bbb-8ccc-131313131313',
    orderInput({
      voucher_code: 'FRESHHEMAT10',
      use_points: true,
      items: [{ product_id: SEED_IDS.products.beras, qty: 2 }],
    }),
  );
  assert.equal(await stockOf(SEED_IDS.products.beras), 22);

  const cancelled = await service.cancelOrder(MEMBER, created.order.id, {
    reason: 'Ingin mengubah alamat pengiriman',
    note: 'Ganti ke kantor',
  });
  assert.equal(cancelled.order.order_status, 'cancelled');
  assert.equal(cancelled.order.cancellation_reason, 'Ingin mengubah alamat pengiriman');
  assert.equal(await stockOf(SEED_IDS.products.beras), 24);
  assert.equal(await pointsBalance(), SEED_POINTS_BETA);
});

test('reviewOrder menyimpan rating dan ulasan hanya untuk pesanan completed', async () => {
  const created = await service.create(
    MEMBER,
    '14141414-aaaa-4bbb-8ccc-141414141414',
    orderInput(),
  );

  await expectHttpError(
    service.reviewOrder(MEMBER, created.order.id, { rating: 5, comment: 'Cepat sekali' }),
    409,
    'ORDER_NOT_COMPLETED',
  );

  await db.query(`UPDATE orders SET order_status = 'completed' WHERE id = $1`, [created.order.id]);
  const reviewed = await service.reviewOrder(MEMBER, created.order.id, {
    rating: 5,
    comment: 'Sayur dan beras sangat segar, pelayanan ramah',
  });
  assert.equal(reviewed.review.rating, 5);

  const history = await service.listForCustomer(MEMBER, 10);
  assert.equal(history.orders[0]?.review?.rating, 5);
});
