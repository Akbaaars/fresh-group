import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { after, before, beforeEach, test } from 'node:test';
import { HttpException } from '@nestjs/common';
import { PGlite } from '@electric-sql/pglite';
import type { Database, DatabaseResult, Queryable } from '../database/database.types.js';
import { applySeed, SEED_IDS, SEED_POINTS_BETA } from '../database/seed-data.js';
import { OtpService } from './otp.service.js';
import { verifyAccessToken } from './tokens.js';

const MIGRATIONS = [
  fileURLToPath(new URL('../../db/migrations/001_init.sql', import.meta.url)),
  fileURLToPath(new URL('../../db/migrations/002_auth_otp.sql', import.meta.url)),
  fileURLToPath(new URL('../../db/migrations/003_cart.sql', import.meta.url)),
  fileURLToPath(new URL('../../db/migrations/004_product_barcodes_optional.sql', import.meta.url)),
  fileURLToPath(
    new URL('../../db/migrations/005_loyalty_promotions_receipts.sql', import.meta.url),
  ),
];

const TEST_SECRET = 'uji-otp-secret-minimal-32-karakter-aman';
const BUDI_PHONE = '081274001122';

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
let service: OtpService;

function wrongCodeFor(code: string): string {
  return code === '000000' ? '111111' : '000000';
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
  service = new OtpService(db, { jwtSecret: TEST_SECRET, jwtTtlHours: 24 });

  for (const path of MIGRATIONS) {
    await pg.exec(await readFile(path, 'utf8'));
  }
  await applySeed(db);
});

beforeEach(async () => {
  await db.query('DELETE FROM otp_challenges');
});

after(async () => {
  await pg.close();
});

test('request OTP menyimpan hash dan mengembalikan kode simulasi tersamar', async () => {
  const response = await service.request(BUDI_PHONE, '203.0.113.10');

  assert.equal(response.delivery, 'simulated');
  assert.equal(response.masked_phone, '0812-****-1122');
  assert.equal(response.expires_in_seconds, 300);
  assert.match(response.simulated_code, /^\d{6}$/);

  const stored = await db.query<{ code_hash: string; request_ip: string }>(
    'SELECT code_hash, request_ip FROM otp_challenges',
  );
  assert.equal(stored.rows.length, 1);
  assert.equal(stored.rows[0]?.request_ip, '203.0.113.10');
  assert.notEqual(stored.rows[0]?.code_hash, response.simulated_code);
  assert.match(stored.rows[0]?.code_hash ?? '', /^[0-9a-f]{64}$/);
});

test('request OTP dibatasi 3 kali per nomor dalam 10 menit', async () => {
  for (let attempt = 0; attempt < 3; attempt += 1) {
    await service.request(BUDI_PHONE, '203.0.113.11');
  }

  await expectHttpError(service.request(BUDI_PHONE, '203.0.113.11'), 429, 'OTP_RATE_LIMITED');
});

test('request OTP dibatasi 10 kali per IP dalam satu jam', async () => {
  for (let index = 1; index <= 10; index += 1) {
    const phone = `08120000${String(index).padStart(4, '0')}`;
    await service.request(phone, '203.0.113.20');
  }

  await expectHttpError(service.request('081200000011', '203.0.113.20'), 429, 'OTP_RATE_LIMITED');
});

test('verify OTP benar mengembalikan token pelanggan dan saldo poin', async () => {
  const requested = await service.request(BUDI_PHONE, '203.0.113.30');
  const session = await service.verify(BUDI_PHONE, requested.simulated_code);

  assert.equal(session.token_type, 'Bearer');
  assert.equal(session.expires_in, 24 * 3600);
  assert.equal(session.member.id, SEED_IDS.memberBeta);
  assert.equal(session.member.full_name, 'Budi Santoso');
  assert.equal(session.member.member_code, 'FGJ-2026-8841');
  assert.equal(session.member.phone_masked, '0812-****-1122');
  assert.equal(session.member.points_balance, SEED_POINTS_BETA);

  const claims = verifyAccessToken(session.access_token, TEST_SECRET);
  assert.deepEqual(claims, {
    sub: SEED_IDS.memberBeta,
    role: 'customer',
    assigned_branch_id: null,
  });

  await expectHttpError(
    service.verify(BUDI_PHONE, requested.simulated_code),
    400,
    'OTP_NOT_REQUESTED',
  );
});

test('kode salah menghitung percobaan lalu mengunci 5 menit', async () => {
  const requested = await service.request(BUDI_PHONE, '203.0.113.40');
  const wrong = wrongCodeFor(requested.simulated_code);

  for (let attempt = 1; attempt <= 4; attempt += 1) {
    await expectHttpError(service.verify(BUDI_PHONE, wrong), 400, 'OTP_INVALID');
  }

  await expectHttpError(service.verify(BUDI_PHONE, wrong), 429, 'OTP_RATE_LIMITED');
  await expectHttpError(
    service.verify(BUDI_PHONE, requested.simulated_code),
    429,
    'OTP_RATE_LIMITED',
  );
});

test('kode kedaluwarsa ditolak dan harus diminta ulang', async () => {
  const requested = await service.request(BUDI_PHONE, '203.0.113.50');
  await db.query(`UPDATE otp_challenges SET expires_at = NOW() - INTERVAL '1 minute'`);

  await expectHttpError(service.verify(BUDI_PHONE, requested.simulated_code), 400, 'OTP_EXPIRED');
});

test('nomor valid yang belum terdaftar ditolak dengan pesan jelas', async () => {
  const requested = await service.request('081299999998', '203.0.113.60');

  await expectHttpError(
    service.verify('081299999998', requested.simulated_code),
    404,
    'MEMBER_NOT_FOUND',
  );
});
