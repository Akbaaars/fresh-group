import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { config } from 'dotenv';
import { z } from 'zod';

const envDir = path.dirname(fileURLToPath(import.meta.url));
config({ path: path.resolve(envDir, '../../.env'), quiet: true });

const emptyToUndefined = (value: unknown): unknown =>
  typeof value === 'string' && value.trim() === '' ? undefined : value;

const envSchema = z.object({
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

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  const details = parsed.error.issues
    .map((issue) => `${issue.path.join('.')}: ${issue.message}`)
    .join(' | ');
  throw new Error(`Konfigurasi environment backend tidak valid. ${details}`);
}

export const env = parsed.data;
