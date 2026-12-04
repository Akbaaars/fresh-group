import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { after, before, beforeEach, test } from 'node:test';
import { HttpException } from '@nestjs/common';
import { PGlite } from '@electric-sql/pglite';
import { AccountService } from '../account/account.service.js';
import type { Database, DatabaseResult, Queryable } from '../database/database.types.js';
import {
  applySeed,
  DEFAULT_MEMBER_SEED_PASSWORD,
  SEED_IDS,
  SEED_POINTS_BETA,
} from '../database/seed-data.js';
import { AuthService } from './auth.service.js';
import { hashPassword, verifyPassword } from './password.js';
import { verifyAccessToken } from './tokens.js';

const MIGRATIONS_DIR = fileURLToPath(new URL('../../db/migrations', import.meta.url));
const TEST_SECRET = 'uji-auth-secret-minimal-32-karakter-aman';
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
let authService: AuthService;
let accountService: AccountService;

async function expectHttpError(
  run: Promise<unknown>,
  status: number,
  code: string,
  expectedMessage?: string,
): Promise<void> {
  await assert.rejects(run, (error: unknown) => {
    assert.ok(error instanceof HttpException, 'error harus HttpException');
    assert.equal(error.getStatus(), status);
    const body = error.getResponse();
    assert.ok(typeof body === 'object' && body !== null, 'body error harus objek');
    assert.equal((body as { error?: unknown }).error, code);
    if (expectedMessage !== undefined) {
      assert.equal((body as { message?: unknown }).message, expectedMessage);
    }
    return true;
  });
}

before(async () => {
  pg = new PGlite();
  db = new PGliteDatabase(pg);
  authService = new AuthService(db, { jwtSecret: TEST_SECRET, jwtTtlHours: 24 });
  accountService = new AccountService(db);

  const files = (await readdir(MIGRATIONS_DIR)).filter((file) => file.endsWith('.sql')).sort();
  for (const file of files) {
    await pg.exec(await readFile(path.join(MIGRATIONS_DIR, file), 'utf8'));
  }
  await applySeed(db);
});

beforeEach(async () => {
  authService.resetRateLimits();
  await db.query('DELETE FROM users WHERE id NOT IN ($1, $2, $3)', [
    SEED_IDS.memberBeta,
    SEED_IDS.admin,
    SEED_IDS.owner,
  ]);
  await db.query(
    `INSERT INTO user_credentials (user_id, password_hash, failed_login_attempts, locked_until)
     VALUES ($1, $2, 0, NULL)
     ON CONFLICT (user_id) DO UPDATE SET
       password_hash = EXCLUDED.password_hash,
       failed_login_attempts = 0,
       locked_until = NULL`,
    [SEED_IDS.memberBeta, hashPassword(DEFAULT_MEMBER_SEED_PASSWORD)],
  );
});

after(async () => {
  await pg.close();
});

test('hashPassword menghasilkan salt acak unik dan verifyPassword memvalidasi dengan benar', () => {
  const first = hashPassword('Fresh12345');
  const second = hashPassword('Fresh12345');
  assert.notEqual(first, second);
  assert.ok(first.startsWith('scrypt$'));
  assert.equal(verifyPassword('Fresh12345', first), true);
  assert.equal(verifyPassword('Salah12345', first), false);
  assert.equal(verifyPassword('Fresh12345', null), false);
});

test('login Budi Santoso dengan kata sandi seed mengembalikan JWT valid dan profil lengkap', async () => {
  const session = await authService.login(
    { phoneNumber: BUDI_PHONE, password: DEFAULT_MEMBER_SEED_PASSWORD },
    '203.0.113.10',
  );

  assert.equal(session.token_type, 'Bearer');
  assert.equal(session.expires_in, 24 * 3600);
  assert.equal(session.member.id, SEED_IDS.memberBeta);
  assert.equal(session.member.full_name, 'Budi Santoso');
  assert.equal(session.member.member_code, 'FGJ-2026-8841');
  assert.equal(session.member.phone_masked, '0812-****-1122');
  assert.equal(session.member.points_balance, SEED_POINTS_BETA);
  assert.equal(session.member.role, 'customer');
  assert.equal('password_hash' in session.member, false);

  const claims = verifyAccessToken(session.access_token, TEST_SECRET);
  assert.deepEqual(claims, {
    sub: SEED_IDS.memberBeta,
    role: 'customer',
    assigned_branch_id: null,
  });
});

test('login gagal dengan kata sandi salah atau nomor belum terdaftar mengembalikan 401 seragam', async () => {
  await expectHttpError(
    authService.login({ phoneNumber: BUDI_PHONE, password: 'PasswordSalah' }, '203.0.113.11'),
    401,
    'INVALID_CREDENTIALS',
    'Nomor WhatsApp atau kata sandi salah',
  );

  await expectHttpError(
    authService.login({ phoneNumber: '081299990000', password: 'PasswordSalah' }, '203.0.113.11'),
    401,
    'INVALID_CREDENTIALS',
    'Nomor WhatsApp atau kata sandi salah',
  );
});

test('register membuat akun customer baru dengan hash scrypt dan member_code FGJ-2026-XXXX', async () => {
  const created = await authService.register(
    {
      fullName: 'Siti Rahmawati',
      phoneNumber: '081299998888',
      password: 'Rahasia123',
    },
    '203.0.113.20',
  );

  assert.equal(created.member.full_name, 'Siti Rahmawati');
  assert.equal(created.member.phone_number, '081299998888');
  assert.equal(created.member.role, 'customer');
  assert.equal(created.member.points_balance, 0);
  assert.equal(created.member.tier, 'SILVER');
  assert.match(created.member.member_code, /^FGJ-2026-\d{4}$/);

  const stored = await db.query<{ password_hash: string }>(
    'SELECT password_hash FROM user_credentials WHERE user_id = $1',
    [created.member.id],
  );
  const hash = stored.rows[0]?.password_hash ?? '';
  assert.ok(hash.startsWith('scrypt$'));
  assert.notEqual(hash, 'Rahasia123');
  assert.equal(verifyPassword('Rahasia123', hash), true);

  const userColumns = await db.query<{ column_name: string }>(
    `SELECT column_name FROM information_schema.columns
     WHERE table_name = 'users' AND column_name = 'password_hash'`,
  );
  assert.equal(userColumns.rows.length, 0);

  const loggedIn = await authService.login(
    { phoneNumber: '081299998888', password: 'Rahasia123' },
    '203.0.113.20',
  );
  assert.equal(loggedIn.member.id, created.member.id);
});

test('register menolak nomor WhatsApp yang sudah terdaftar dengan pesan jelas', async () => {
  await expectHttpError(
    authService.register(
      {
        fullName: 'Duplikat Budi',
        phoneNumber: BUDI_PHONE,
        password: 'PasswordBaru1',
      },
      '203.0.113.30',
    ),
    409,
    'PHONE_ALREADY_REGISTERED',
    'Nomor WhatsApp sudah terdaftar, silakan masuk',
  );
});

test('login membatasi percobaan gagal berturut-turut', async () => {
  for (let attempt = 0; attempt < 10; attempt += 1) {
    await expectHttpError(
      authService.login({ phoneNumber: BUDI_PHONE, password: 'Salah' }, '203.0.113.40'),
      401,
      'INVALID_CREDENTIALS',
    );
  }

  await expectHttpError(
    authService.login(
      { phoneNumber: BUDI_PHONE, password: DEFAULT_MEMBER_SEED_PASSWORD },
      '203.0.113.40',
    ),
    429,
    'AUTH_RATE_LIMITED',
  );
});

test('updatePassword memverifikasi kata sandi lama lalu memperbarui hash', async () => {
  await expectHttpError(
    accountService.updatePassword(SEED_IDS.memberBeta, {
      currentPassword: 'SalahPassword',
      newPassword: 'BaruPassword99',
    }),
    400,
    'INVALID_CURRENT_PASSWORD',
  );

  const res = await accountService.updatePassword(SEED_IDS.memberBeta, {
    currentPassword: DEFAULT_MEMBER_SEED_PASSWORD,
    newPassword: 'BaruPassword99',
  });
  assert.equal(res.message, 'Kata sandi berhasil diperbarui.');

  await expectHttpError(
    authService.login(
      { phoneNumber: BUDI_PHONE, password: DEFAULT_MEMBER_SEED_PASSWORD },
      '203.0.113.50',
    ),
    401,
    'INVALID_CREDENTIALS',
  );

  const loggedIn = await authService.login(
    { phoneNumber: BUDI_PHONE, password: 'BaruPassword99' },
    '203.0.113.50',
  );
  assert.equal(loggedIn.member.id, SEED_IDS.memberBeta);
});
