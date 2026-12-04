import { Client } from 'pg';
import { env } from '../config/env.js';
import type { Queryable } from './database.types.js';
import { resolvePgSsl } from './pg-config.js';
import { applySeed } from './seed-data.js';

function createClient(): Client {
  return new Client({
    connectionString: env.DATABASE_URL,
    ssl: resolvePgSsl(env.DATABASE_URL, env.DATABASE_SSL),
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
    console.log(
      'Seed diterapkan: Budi Santoso (081274001122, FGJ-2026-8841 dengan kata sandi ter-hash), 9 cabang di 3 kota, 55 produk, 3 voucher, promo, dan struk toko.',
    );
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
