import { Client } from 'pg';
import { env } from '../config/env.js';
import { applySeed } from './seed-data.js';
import type { Queryable } from './database.types.js';

function createClient(): Client {
  return new Client({
    connectionString: env.DATABASE_URL,
    ssl: env.DATABASE_SSL === 'true' ? { rejectUnauthorized: true } : undefined,
  });
}

async function main(): Promise<void> {
  const client = createClient();
  await client.connect();

  const db: Queryable = {
    query: async <T>(sql: string, params: readonly unknown[] = []) => {
      const result = await client.query(sql, [...params]);
      return { rows: result.rows as T[], rowCount: result.rowCount ?? 0 };
    },
  };

  try {
    await client.query('BEGIN');
    await applySeed(db);
    await client.query('COMMIT');
    console.log('Seed demo diterapkan: Budi Santoso, 4 cabang, 11 produk, 2 voucher.');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    await client.end();
  }
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`Seed gagal: ${message}`);
  process.exitCode = 1;
});
