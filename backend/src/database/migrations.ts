import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Client } from 'pg';
import { hashPassword } from '../auth/password.js';
import { env } from '../config/env.js';
import type { Queryable } from './database.types.js';
import { resolvePgSsl } from './pg-config.js';
import { applySeed, DEFAULT_MEMBER_SEED_PASSWORD, SEED_IDS } from './seed-data.js';

const MIGRATIONS_DIR = fileURLToPath(new URL('../../db/migrations', import.meta.url));
const DB_CONNECT_TIMEOUT_MS = 10_000;
const DB_QUERY_TIMEOUT_MS = 30_000;

export type MigrationLog = (message: string) => void;

function createClient(): Client {
  return new Client({
    connectionString: env.DATABASE_URL,
    ssl: resolvePgSsl(env.DATABASE_URL, env.DATABASE_SSL),
    connectionTimeoutMillis: DB_CONNECT_TIMEOUT_MS,
    query_timeout: DB_QUERY_TIMEOUT_MS,
  });
}

/**
 * Menerapkan migrasi SQL yang belum tercatat di `schema_migrations`.
 * Dipakai CLI `npm run db:migrate` dan saat API boot di App Service, sehingga
 * deploy tidak bergantung pada langkah manual dari mesin developer.
 */
export async function runMigrations(log: MigrationLog = () => undefined): Promise<void> {
  const client = createClient();
  await client.connect();

  try {
    await client.query('SELECT pg_advisory_lock(7231001)');
    await client.query(
      `CREATE TABLE IF NOT EXISTS schema_migrations (
         filename TEXT PRIMARY KEY,
         applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
       )`,
    );

    const files = (await readdir(MIGRATIONS_DIR)).filter((file) => file.endsWith('.sql')).sort();
    if (files.length === 0) {
      throw new Error(`Tidak ada file migrasi di ${MIGRATIONS_DIR}.`);
    }

    const appliedResult = await client.query<{ filename: string }>(
      'SELECT filename FROM schema_migrations',
    );
    const applied = new Set(appliedResult.rows.map((row) => row.filename));

    for (const file of files) {
      if (applied.has(file)) {
        log(`= ${file} sudah diterapkan`);
        continue;
      }

      const sql = await readFile(path.join(MIGRATIONS_DIR, file), 'utf8');
      await client.query('BEGIN');
      try {
        await client.query(sql);
        await client.query('INSERT INTO schema_migrations (filename) VALUES ($1)', [file]);
        await client.query('COMMIT');
        log(`+ ${file} diterapkan`);
      } catch (error) {
        await client.query('ROLLBACK');
        throw error;
      }
    }
  } finally {
    await client.query('SELECT pg_advisory_unlock(7231001)').catch(() => undefined);
    await client.end();
  }
}

/**
 * Memastikan 9 cabang seed aktif tersedia setelah migrasi diterapkan.
 * Tidak menimpa data jika 9 cabang sudah ada di database.
 */
export async function ensureDemoSeedIfIncomplete(
  log: MigrationLog = () => undefined,
): Promise<void> {
  const client = createClient();
  await client.connect();

  const db: Queryable = {
    query: async <T>(sql: string, params: readonly unknown[] = []) => {
      const result = await client.query(sql, [...params]);
      return { rows: result.rows as T[], rowCount: result.rowCount ?? 0 };
    },
  };

  try {
    const countResult = await client.query<{ total: number }>(
      'SELECT COUNT(*)::int AS total FROM branches WHERE is_active = TRUE',
    );
    const total = countResult.rows[0]?.total ?? 0;
    if (total >= 9) {
      const updated = await client.query(
        `UPDATE users SET password_hash = $2
         WHERE id = $1 AND password_hash IS NULL`,
        [SEED_IDS.member, hashPassword(DEFAULT_MEMBER_SEED_PASSWORD)],
      );
      if ((updated.rowCount ?? 0) > 0) {
        log('+ Kata sandi awal member Budi Santoso diterapkan');
      }
      log(`= Seed cabang sudah lengkap (${total} cabang aktif)`);
      return;
    }

    await client.query('BEGIN');
    try {
      await applySeed(db);
      await client.query('COMMIT');
      log(`+ Seed diperbarui ke 9 cabang aktif dan katalog lengkap (sebelumnya ${total})`);
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    }
  } finally {
    await client.end();
  }
}
