import 'reflect-metadata';
import { Logger } from '@nestjs/common';
import type { CustomOrigin } from '@nestjs/common/interfaces/external/cors-options.interface.js';
import { NestFactory } from '@nestjs/core';
import express, { type Request, type Response } from 'express';
import { resolveListenPort, validateBackendEnv } from './config/env-schema.js';

const DEFAULT_CORS_ORIGINS = [
  'http://localhost:5173',
  'http://localhost:5180',
  'https://ambitious-pebble-058eff000.5.azurestaticapps.net',
];

const DB_INIT_GRACE_MS = 1500;

function startMisconfiguredFallbackServer(
  port: number,
  invalidFields: string[],
  details: string,
  logger: Logger,
): Promise<void> {
  const fallback = express();
  fallback.set('trust proxy', 1);

  fallback.get('/', (_req: Request, res: Response) => {
    res.status(200).json({
      status: 'degraded',
      mode: 'misconfigured',
      invalidFields,
      health: '/v1/health',
    });
  });

  fallback.use((_req: Request, res: Response) => {
    res.status(503).json({
      status: 'misconfigured',
      code: 'BACKEND_ENV_INVALID',
      invalidFields,
      message: `Konfigurasi environment backend belum lengkap atau tidak valid: ${details}`,
    });
  });

  return new Promise((resolve, reject) => {
    const server = fallback.listen(port, '0.0.0.0', () => {
      logger.error(
        `API berjalan dalam mode diagnostik di http://0.0.0.0:${port} karena environment belum valid (${invalidFields.join(', ')})`,
      );
      resolve();
    });
    server.on('error', reject);
  });
}

async function bootstrap(): Promise<void> {
  const logger = new Logger('Bootstrap');
  const envResult = validateBackendEnv();

  if (!envResult.ok) {
    const port = resolveListenPort(4000);
    logger.error(`Konfigurasi environment backend tidak valid. ${envResult.details}`);
    await startMisconfiguredFallbackServer(
      port,
      envResult.invalidFields,
      envResult.details,
      logger,
    );
    return;
  }

  const env = envResult.data;
  const port = resolveListenPort(env.PORT);

  const [{ AppModule }, { ensureDemoSeedIfIncomplete, runMigrations }, { describeDatabaseTarget }] =
    await Promise.all([
      import('./app.module.js'),
      import('./database/migrations.js'),
      import('./database/pg-config.js'),
    ]);

  const dbTarget = describeDatabaseTarget(env.DATABASE_URL);
  const dbInitPromise = (async (): Promise<void> => {
    try {
      await runMigrations((message) => logger.log(message));
      await ensureDemoSeedIfIncomplete((message) => logger.log(message));
      logger.log(`Skema database siap (${dbTarget}).`);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      logger.error(`Inisialisasi database gagal (${dbTarget}): ${message}`);
    }
  })();

  // Tunggu sebentar agar migrasi cepat selesai sebelum trafik masuk, tanpa
  // memblokir startup probe Azure jika database sedang lambat atau terblokir firewall.
  await Promise.race([
    dbInitPromise,
    new Promise<void>((resolve) => {
      setTimeout(resolve, DB_INIT_GRACE_MS);
    }),
  ]);

  const app = await NestFactory.create(AppModule);
  app.setGlobalPrefix('v1');

  const httpAdapter = app.getHttpAdapter();
  if (httpAdapter.getType() === 'express') {
    const instance = httpAdapter.getInstance() as express.Express;
    instance.set('trust proxy', 1);
    instance.get('/', (_req: Request, res: Response) => {
      res.status(200).json({
        status: 'ok',
        service: 'fresh-group-api',
        health: '/v1/health',
      });
    });
  }

  const configuredOrigins = [env.CORS_ORIGIN, env.CORS_ORIGINS]
    .flatMap((value) => (value ? value.split(',') : []))
    .map((origin) => origin.trim())
    .filter(Boolean);

  const allowedOrigins = new Set([...DEFAULT_CORS_ORIGINS, ...configuredOrigins]);
  const corsOrigin: CustomOrigin = (origin, callback) => {
    if (!origin || allowedOrigins.has(origin)) {
      callback(null, true);
      return;
    }
    callback(null, false);
  };

  app.enableCors({
    origin: corsOrigin,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'Idempotency-Key'],
    credentials: true,
    maxAge: 600,
  });

  app.enableShutdownHooks();

  await app.listen(port, '0.0.0.0');
  logger.log(`Fresh Group API aktif di http://0.0.0.0:${port}/v1`);
}

bootstrap().catch((error: unknown) => {
  const logger = new Logger('Bootstrap');
  const message = error instanceof Error ? (error.stack ?? error.message) : String(error);
  logger.error(`Gagal menjalankan API: ${message}`);
  process.exitCode = 1;
});
