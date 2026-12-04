import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { config } from 'dotenv';
import { z } from 'zod';

const envDir = path.dirname(fileURLToPath(import.meta.url));
config({ path: path.resolve(envDir, '../../.env'), quiet: true });

const emptyToUndefined = (value: unknown): unknown =>
  typeof value === 'string' && value.trim() === '' ? undefined : value;

export const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.preprocess(emptyToUndefined, z.coerce.number().int().min(1).max(65535).default(4000)),
  DATABASE_URL: z
    .string()
    .min(1, 'DATABASE_URL wajib diisi dengan connection string PostgreSQL.')
    .startsWith('postgres', 'DATABASE_URL harus connection string postgres:// atau postgresql://.'),
  DATABASE_SSL: z.preprocess(emptyToUndefined, z.enum(['true', 'false']).default('false')),
  JWT_SECRET: z.string().min(32, 'JWT_SECRET minimal 32 karakter.'),
  JWT_TTL_HOURS: z.preprocess(
    emptyToUndefined,
    z.coerce.number().int().min(1).max(720).default(24),
  ),
  CORS_ORIGIN: z.string().trim().optional(),
  CORS_ORIGINS: z.string().trim().optional(),
});

export type BackendEnv = z.infer<typeof envSchema>;

export type EnvValidationResult =
  { ok: true; data: BackendEnv } | { ok: false; invalidFields: string[]; details: string };

export function validateBackendEnv(source: NodeJS.ProcessEnv = process.env): EnvValidationResult {
  const parsed = envSchema.safeParse(source);
  if (parsed.success) {
    return { ok: true, data: parsed.data };
  }
  const invalidFields = Array.from(
    new Set(parsed.error.issues.map((issue) => issue.path.join('.') || 'env')),
  );
  const details = parsed.error.issues
    .map((issue) => `${issue.path.join('.')}: ${issue.message}`)
    .join(' | ');
  return { ok: false, invalidFields, details };
}

function parseValidPort(raw: string | undefined): number | null {
  if (!raw) return null;
  const parsed = Number(raw);
  if (Number.isInteger(parsed) && parsed >= 1 && parsed <= 65535) {
    return parsed;
  }
  return null;
}

/**
 * Menentukan port HTTP listen. Pada Azure App Service Linux, trafik diarahkan
 * ke WEBSITES_PORT atau default 8080, bukan default lokal 4000.
 */
export function resolveListenPort(
  fallbackPort = 4000,
  source: NodeJS.ProcessEnv = process.env,
): number {
  const websitesPort = parseValidPort(source.WEBSITES_PORT);
  if (websitesPort !== null) {
    return websitesPort;
  }
  const processPort = parseValidPort(source.PORT);
  if (processPort !== null) {
    return processPort;
  }
  if (source.WEBSITE_SITE_NAME || source.WEBSITE_INSTANCE_ID) {
    return 8080;
  }
  return fallbackPort;
}
