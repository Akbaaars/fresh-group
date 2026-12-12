import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Client } from 'pg';
import { hashPassword } from '../auth/password.js';
import { env } from '../config/env.js';
import type { Queryable } from './database.types.js';
import { resolvePgSsl } from './pg-config.js';
import { applySeed, DEFAULT_MEMBER_SEED_PASSWORD, SEED_IDS, SEED_PRODUCTS } from './seed-data.js';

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
        `INSERT INTO user_credentials (user_id, password_hash)
         SELECT id, $2 FROM users WHERE id = $1
         ON CONFLICT (user_id) DO NOTHING`,
        [SEED_IDS.member, hashPassword(DEFAULT_MEMBER_SEED_PASSWORD)],
      );
      if ((updated.rowCount ?? 0) > 0) {
        log('+ Kredensial awal member Budi Santoso diterapkan');
      }
      await client.query(
        `INSERT INTO users (id, phone_number, full_name, member_code, role, assigned_branch_id)
         VALUES ($1, '081274002201', 'Kepala Toko Mayang', 'FGA-JMB-01', 'branch_admin', $2)
         ON CONFLICT (id) DO UPDATE SET
           phone_number = EXCLUDED.phone_number,
           full_name = EXCLUDED.full_name,
           role = EXCLUDED.role,
           assigned_branch_id = EXCLUDED.assigned_branch_id`,
        [SEED_IDS.admin, SEED_IDS.branches.oneMayang],
      );
      await client.query(
        `INSERT INTO user_credentials (user_id, password_hash)
         VALUES ($1, $2)
         ON CONFLICT (user_id) DO NOTHING`,
        [SEED_IDS.admin, hashPassword(DEFAULT_MEMBER_SEED_PASSWORD)],
      );
      await client.query(
        `INSERT INTO users (id, phone_number, full_name, member_code, role, assigned_branch_id)
         VALUES ($1, '081274000001', 'Admin Pusat Fresh Group', 'FGH-2026-0001', 'hq_admin', NULL)
         ON CONFLICT (id) DO UPDATE SET
           phone_number = EXCLUDED.phone_number,
           full_name = EXCLUDED.full_name,
           role = EXCLUDED.role,
           assigned_branch_id = EXCLUDED.assigned_branch_id`,
        [SEED_IDS.hqAdmin],
      );
      await client.query(
        `INSERT INTO user_credentials (user_id, password_hash)
         VALUES ($1, $2)
         ON CONFLICT (user_id) DO NOTHING`,
        [SEED_IDS.hqAdmin, hashPassword(DEFAULT_MEMBER_SEED_PASSWORD)],
      );
      await client.query(
        `INSERT INTO users (id, phone_number, full_name, member_code, role, assigned_branch_id)
         VALUES ($1, '081274009901', 'Rian Hidayat', 'FGC-JMB-01', 'courier', $2)
         ON CONFLICT (id) DO UPDATE SET
           role = EXCLUDED.role,
           assigned_branch_id = EXCLUDED.assigned_branch_id`,
        [SEED_IDS.courier, SEED_IDS.branches.oneMayang],
      );
      await client.query(
        `INSERT INTO user_credentials (user_id, password_hash)
         VALUES ($1, $2)
         ON CONFLICT (user_id) DO NOTHING`,
        [SEED_IDS.courier, hashPassword(DEFAULT_MEMBER_SEED_PASSWORD)],
      );
      let descUpdated = 0;
      let imgUpdated = 0;
      for (const product of SEED_PRODUCTS) {
        const res = await client.query(
          `UPDATE products SET description = $2
           WHERE id = $1 AND length(btrim(description)) = 0`,
          [product.id, product.description],
        );
        descUpdated += res.rowCount ?? 0;

        const imgRes = await client.query(
          `UPDATE products SET image_url = $2
           WHERE id = $1
             AND (
               image_url ~* '^/images/products/[^/]+\\.(png|jpe?g)$'
               OR length(btrim(image_url)) = 0
             )`,
          [product.id, product.imageUrl],
        );
        imgUpdated += imgRes.rowCount ?? 0;
      }
      if (descUpdated > 0) {
        log(`+ Deskripsi ${descUpdated} produk diisi otomatis`);
      }
      if (imgUpdated > 0) {
        log(`+ Foto ${imgUpdated} produk diperbarui ke format .webp`);
      }
      await client.query(
        `INSERT INTO vouchers (
           id, code, title, description, discount_type, discount_value, min_purchase,
           quota, valid_until, is_active
         )
         VALUES ($1, 'KASIRFRESH5', 'Potongan Kasir Toko Rp 5.000',
           'Potongan khusus pembayaran langsung di kasir gerai Fresh Swalayan.',
           'fixed', 5000, 50000, 1000, '2026-12-31T23:59:59+07:00', TRUE)
         ON CONFLICT (code) DO UPDATE SET
           title = EXCLUDED.title,
           description = EXCLUDED.description,
           discount_type = EXCLUDED.discount_type,
           discount_value = EXCLUDED.discount_value,
           min_purchase = EXCLUDED.min_purchase,
           valid_until = EXCLUDED.valid_until,
           is_active = EXCLUDED.is_active`,
        [SEED_IDS.vouchers.kasirfresh5],
      );
      await client.query(
        `INSERT INTO user_vouchers (user_id, voucher_id, status)
         SELECT $1, id, 'available' FROM vouchers WHERE code = 'KASIRFRESH5'
         ON CONFLICT (user_id, voucher_id) DO NOTHING`,
        [SEED_IDS.member],
      );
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
