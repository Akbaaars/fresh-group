import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Client } from 'pg';
import { env } from '../config/env.js';

const MIGRATIONS_DIR = fileURLToPath(new URL('../../db/migrations', import.meta.url));

export type MigrationLog = (message: string) => void;

function createClient(): Client {
  return new Client({
    connectionString: env.DATABASE_URL,
    ssl: env.DATABASE_SSL === 'true' ? { rejectUnauthorized: true } : undefined,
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
