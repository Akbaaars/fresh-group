import { Injectable, Logger, type OnModuleDestroy } from '@nestjs/common';
import { Pool } from 'pg';
import { env } from '../config/env.js';
import type { Database, DatabaseResult, Queryable } from './database.types.js';
import { describeDatabaseTarget, resolvePgSsl } from './pg-config.js';

@Injectable()
export class PgDatabaseService implements Database, OnModuleDestroy {
  private readonly logger = new Logger(PgDatabaseService.name);
  private readonly pool: Pool;

  constructor() {
    const ssl = resolvePgSsl(env.DATABASE_URL, env.DATABASE_SSL);
    this.pool = new Pool({
      connectionString: env.DATABASE_URL,
      ssl,
      max: 10,
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 10_000,
    });

    this.logger.log(
      `PostgreSQL pool terkonfigurasi (${describeDatabaseTarget(env.DATABASE_URL)}, ssl=${ssl ? 'on' : 'off'})`,
    );

    this.pool.on('error', (error) => {
      this.logger.error(`Koneksi PostgreSQL idle gagal: ${error.message}`);
    });
  }

  async query<T>(sql: string, params: readonly unknown[] = []): Promise<DatabaseResult<T>> {
    const result = await this.pool.query(sql, [...params]);
    return { rows: result.rows as T[], rowCount: result.rowCount ?? 0 };
  }

  async withTransaction<T>(work: (tx: Queryable) => Promise<T>): Promise<T> {
    const client = await this.pool.connect();
    const tx: Queryable = {
      query: async <R>(
        sql: string,
        params: readonly unknown[] = [],
      ): Promise<DatabaseResult<R>> => {
        const result = await client.query(sql, [...params]);
        return { rows: result.rows as R[], rowCount: result.rowCount ?? 0 };
      },
    };

    try {
      await client.query('BEGIN');
      const result = await work(tx);
      await client.query('COMMIT');
      return result;
    } catch (error) {
      try {
        await client.query('ROLLBACK');
      } catch {
        // Rollback gagal; error asli tetap dilempar agar tidak tersamarkan.
      }
      throw error;
    } finally {
      client.release();
    }
  }

  async ping(): Promise<void> {
    await this.pool.query('SELECT 1');
  }

  async onModuleDestroy(): Promise<void> {
    await this.pool.end();
  }
}
