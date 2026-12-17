import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { after, before, beforeEach, test } from 'node:test';
import { PGlite } from '@electric-sql/pglite';
import { HttpException } from '@nestjs/common';
import type { AuthUser } from '../auth/auth-user.js';
import type { Database, DatabaseResult, Queryable } from '../database/database.types.js';
import { applySeed, SEED_IDS } from '../database/seed-data.js';
import type { CartItemInput } from './cart.schema.js';
import { CartService } from './cart.service.js';

const MIGRATIONS_DIR = fileURLToPath(new URL('../../db/migrations', import.meta.url));

const MEMBER: AuthUser = {
  userId: SEED_IDS.memberBeta,
  role: 'customer',
  assignedBranchId: null,
};

const OTHER_MEMBER: AuthUser = {
  userId: '33333333-3333-4333-8333-333333333399',
  role: 'customer',
  assignedBranchId: null,
};

const UNKNOWN_PRODUCT = '99999999-9999-4999-8999-999999999999';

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
let service: CartService;

function items(...pairs: Array<[string, number]>): CartItemInput[] {
  return pairs.map(([product_id, qty]) => ({ product_id, qty }));
}

function rowsOf(memberId: string): Promise<CartItemInput[]> {
  return db
    .query<{ product_id: string; qty: number }>(
      'SELECT product_id, qty FROM member_cart_items WHERE member_id = $1 ORDER BY product_id',
      [memberId],
    )
    .then((result) => result.rows);
}

async function expectHttpError(run: Promise<unknown>, status: number, code: string): Promise<void> {
  await assert.rejects(run, (error: unknown) => {
    assert.ok(error instanceof HttpException, 'error harus HttpException');
    assert.equal(error.getStatus(), status);
    const body = error.getResponse();
    assert.ok(typeof body === 'object' && body !== null, 'body error harus objek');
    assert.equal((body as { error?: unknown }).error, code);
    assert.ok(
      typeof (body as { message?: unknown }).message === 'string',
      'pesan error harus teks',
    );
    return true;
  });
}

before(async () => {
  pg = new PGlite();
  db = new PGliteDatabase(pg);
  service = new CartService(db);

  const files = (await readdir(MIGRATIONS_DIR)).filter((file) => file.endsWith('.sql')).sort();
  for (const file of files) {
    const migration = await readFile(path.join(MIGRATIONS_DIR, file), 'utf8');
    await pg.exec(migration);
  }
  await applySeed(db);
});

beforeEach(async () => {
  await db.query('DELETE FROM member_cart_items');
  await db.query('DELETE FROM users WHERE id = $1', [OTHER_MEMBER.userId]);
  await applySeed(db);
});

after(async () => {
  await pg.close();
});

test('GET keranjang kosong mengembalikan items kosong tanpa updated_at', async () => {
  assert.deepEqual(await service.get(MEMBER), { items: [], updated_at: null });
});

test('PUT menyimpan dua produk dan GET mengembalikannya urut product_id', async () => {
  const response = await service.replace(
    MEMBER,
    items([SEED_IDS.products.apel, 2], [SEED_IDS.products.beras, 1]),
  );

  assert.deepEqual(response.items, [
    { product_id: SEED_IDS.products.beras, qty: 1 },
    { product_id: SEED_IDS.products.apel, qty: 2 },
  ]);
  assert.ok(response.updated_at, 'updated_at wajib terisi saat ada item');
  assert.equal(new Date(response.updated_at).toISOString(), response.updated_at);

  const stored = await service.get(MEMBER);
  assert.deepEqual(stored, response);
  assert.deepEqual(await rowsOf(MEMBER.userId), [
    { product_id: SEED_IDS.products.beras, qty: 1 },
    { product_id: SEED_IDS.products.apel, qty: 2 },
  ]);
});

test('PUT memakai semantik replace-all sehingga item lama hilang', async () => {
  await service.replace(MEMBER, items([SEED_IDS.products.beras, 1], [SEED_IDS.products.apel, 2]));

  const response = await service.replace(MEMBER, items([SEED_IDS.products.susu, 3]));

  assert.deepEqual(response.items, [{ product_id: SEED_IDS.products.susu, qty: 3 }]);
  assert.deepEqual(await service.get(MEMBER), response);
  assert.equal((await rowsOf(MEMBER.userId)).length, 1);
});

test('PUT dengan array kosong membersihkan keranjang', async () => {
  await service.replace(MEMBER, items([SEED_IDS.products.beras, 1]));

  const response = await service.replace(MEMBER, []);

  assert.deepEqual(response.items, []);
  assert.deepEqual(await rowsOf(MEMBER.userId), []);
});

test('keranjang antar member terisolasi', async () => {
  await db.query(
    `INSERT INTO users (id, phone_number, full_name, member_code, role, points_balance)
     VALUES ($1, '081280001122', 'Pelanggan Lain', 'FGJ-2026-9902', 'customer', 0)`,
    [OTHER_MEMBER.userId],
  );

  await service.replace(MEMBER, items([SEED_IDS.products.beras, 4]));
  await service.replace(OTHER_MEMBER, items([SEED_IDS.products.minyak, 2]));

  const betaCart = await service.get(MEMBER);
  assert.deepEqual(betaCart.items, [{ product_id: SEED_IDS.products.beras, qty: 4 }]);
  assert.ok(betaCart.updated_at, 'updated_at terisi saat keranjang ada isinya');

  const otherCart = await service.get(OTHER_MEMBER);
  assert.deepEqual(otherCart.items, [{ product_id: SEED_IDS.products.minyak, qty: 2 }]);

  await service.replace(MEMBER, []);
  assert.deepEqual((await service.get(OTHER_MEMBER)).items, [
    { product_id: SEED_IDS.products.minyak, qty: 2 },
  ]);
  assert.deepEqual(await service.get(MEMBER), { items: [], updated_at: null });
});

test('product_id tidak dikenal ditolak tanpa menulis sebagian', async () => {
  const existing = await service.replace(MEMBER, items([SEED_IDS.products.beras, 1]));

  await expectHttpError(
    service.replace(MEMBER, items([SEED_IDS.products.apel, 1], [UNKNOWN_PRODUCT, 1])),
    400,
    'PRODUCT_NOT_FOUND',
  );

  assert.deepEqual(await service.get(MEMBER), existing);
  assert.deepEqual(await rowsOf(MEMBER.userId), [{ product_id: SEED_IDS.products.beras, qty: 1 }]);
});

test('GET setelah pembersih mengembalikan updated_at null', async () => {
  await service.replace(MEMBER, items([SEED_IDS.products.beras, 1]));
  await service.replace(MEMBER, []);

  assert.deepEqual(await service.get(MEMBER), { items: [], updated_at: null });
});

test('PUT keranjang menolak Tebus Murah lebih dari 1 barang atau qty > 1 dan wajib penuhi syarat minimal', async () => {
  const branchId = SEED_IDS.branches.oneMayang;

  await expectHttpError(
    service.replace(
      MEMBER,
      items([SEED_IDS.products.beras, 1], [SEED_IDS.products.tebusMinyak, 2]),
      branchId,
    ),
    400,
    'TEBUS_MURAH_MAX_LIMIT',
  );

  await expectHttpError(
    service.replace(
      MEMBER,
      items(
        [SEED_IDS.products.beras, 1],
        [SEED_IDS.products.tebusMinyak, 1],
        [SEED_IDS.products.tebusGula, 1],
      ),
      branchId,
    ),
    400,
    'TEBUS_MURAH_MAX_LIMIT',
  );

  await expectHttpError(
    service.replace(
      MEMBER,
      items([SEED_IDS.products.apel, 1], [SEED_IDS.products.tebusMinyak, 1]),
      branchId,
    ),
    400,
    'TEBUS_MURAH_MIN_SPEND',
  );

  const valid = await service.replace(
    MEMBER,
    items([SEED_IDS.products.beras, 1], [SEED_IDS.products.tebusMinyak, 1]),
    branchId,
  );
  assert.equal(valid.items.length, 2);
});
