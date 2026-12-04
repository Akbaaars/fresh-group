import type { ConnectionOptions } from 'node:tls';

/**
 * Menentukan konfigurasi SSL untuk `pg` berdasarkan `DATABASE_SSL` atau parameter
 * SSL pada `DATABASE_URL` (mis. Azure PostgreSQL dengan `sslmode=require`).
 */
export function resolvePgSsl(
  connectionString: string,
  databaseSsl: 'true' | 'false',
): ConnectionOptions | undefined {
  let sslRequested = databaseSsl === 'true';
  try {
    const parsed = new URL(connectionString);
    const sslmode = parsed.searchParams.get('sslmode')?.toLowerCase();
    const uselibpqcompat = parsed.searchParams.get('uselibpqcompat')?.toLowerCase();
    const sslParam = parsed.searchParams.get('ssl')?.toLowerCase();
    if (
      sslmode === 'require' ||
      sslmode === 'verify-ca' ||
      sslmode === 'verify-full' ||
      uselibpqcompat === 'true' ||
      sslParam === 'true' ||
      parsed.hostname.endsWith('.postgres.database.azure.com')
    ) {
      sslRequested = true;
    }
  } catch {
    if (/sslmode=require|uselibpqcompat=true/i.test(connectionString)) {
      sslRequested = true;
    }
  }

  return sslRequested ? { rejectUnauthorized: false } : undefined;
}

/**
 * Mengembalikan ringkasan target database (`host:port/db`) tanpa kredensial untuk log.
 */
export function describeDatabaseTarget(connectionString: string): string {
  try {
    const parsed = new URL(connectionString);
    const port = parsed.port ? `:${parsed.port}` : '';
    const dbName = parsed.pathname.replace(/^\//, '') || 'postgres';
    return `${parsed.hostname}${port}/${dbName}`;
  } catch {
    return 'postgresql-target';
  }
}
