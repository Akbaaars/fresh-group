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
import { ChatService } from './chat.service.js';

const MIGRATIONS_DIR = fileURLToPath(new URL('../../db/migrations', import.meta.url));

const CUSTOMER: AuthUser = {
  userId: SEED_IDS.member,
  role: 'customer',
  assignedBranchId: null,
};

const ADMIN_MAYANG: AuthUser = {
  userId: SEED_IDS.admin,
  role: 'branch_admin',
  assignedBranchId: SEED_IDS.branches.oneMayang,
};

const ADMIN_ULU: AuthUser = {
  userId: SEED_IDS.admin,
  role: 'branch_admin',
  assignedBranchId: SEED_IDS.branches.ulu,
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

  async ping(): Promise<void> {
    await this.pg.query('SELECT 1');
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
}

let pg: PGlite;
let db: PGliteDatabase;
let chat: ChatService;

before(async () => {
  pg = new PGlite();
  const files = (await readdir(MIGRATIONS_DIR)).filter((f) => f.endsWith('.sql')).sort();
  for (const file of files) {
    const sql = await readFile(path.join(MIGRATIONS_DIR, file), 'utf8');
    await pg.exec(sql);
  }
  db = new PGliteDatabase(pg);
  chat = new ChatService(db);
});

beforeEach(async () => {
  await pg.exec('TRUNCATE chat_messages, chat_threads RESTART IDENTITY CASCADE');
  await applySeed(db);
});

after(async () => {
  await pg.close();
});

test('pelanggan dapat membuka thread, mengirim pesan, dan admin cabang terisolasi dapat membalas', async () => {
  const opened = await chat.openOrCreateThread(CUSTOMER, {
    branchId: SEED_IDS.branches.oneMayang,
  });
  assert.equal(opened.thread.branchId, SEED_IDS.branches.oneMayang);

  const sent = await chat.sendCustomerMessage(CUSTOMER, opened.thread.id, {
    body: 'Halo toko, apakah beras 5 kg tersedia?',
  });
  assert.equal(sent.message.senderRole, 'customer');

  // Admin cabang lain (Ulu) tidak boleh melihat atau mengakses thread Mayang
  const uluThreads = await chat.listAdminThreads(ADMIN_ULU);
  assert.equal(uluThreads.threads.length, 0);
  await assert.rejects(
    () => chat.getAdminMessages(ADMIN_ULU, opened.thread.id),
    (err: unknown) => err instanceof HttpException && err.getStatus() === 403,
  );

  // Admin cabang Mayang melihat 1 pesan belum dibaca lalu membalas
  const mayangThreads = await chat.listAdminThreads(ADMIN_MAYANG);
  assert.equal(mayangThreads.threads.length, 1);
  assert.equal(mayangThreads.totalUnread, 1);

  const adminRoom = await chat.getAdminMessages(ADMIN_MAYANG, opened.thread.id);
  assert.equal(adminRoom.messages.length, 1);

  await chat.sendAdminMessage(ADMIN_MAYANG, opened.thread.id, {
    body: 'Tersedia Kak, stok baru masuk pagi ini.',
  });

  // Pelanggan melihat 1 balasan belum dibaca, lalu 0 setelah membuka ruang chat
  const custListBefore = await chat.listCustomerThreads(CUSTOMER);
  assert.equal(custListBefore.totalUnread, 1);

  const custRoom = await chat.getCustomerMessages(CUSTOMER, opened.thread.id);
  assert.equal(custRoom.messages.length, 2);

  const custListAfter = await chat.listCustomerThreads(CUSTOMER);
  assert.equal(custListAfter.totalUnread, 0);
});
