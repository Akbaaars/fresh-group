import 'reflect-metadata';
import { Logger } from '@nestjs/common';
import type { CustomOrigin } from '@nestjs/common/interfaces/external/cors-options.interface.js';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { env } from './config/env.js';
import { runMigrations } from './database/migrations.js';

const DEFAULT_CORS_ORIGINS = [
  'http://localhost:5173',
  'http://localhost:5180',
  'https://ambitious-pebble-058eff000.5.azurestaticapps.net',
];

async function bootstrap(): Promise<void> {
  const logger = new Logger('Bootstrap');

  try {
    await runMigrations((message) => logger.log(message));
    logger.log('Skema database siap.');
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    logger.error(`Migrasi database gagal: ${message}`);
  }

  const app = await NestFactory.create(AppModule);
  app.setGlobalPrefix('v1');

  const httpAdapter = app.getHttpAdapter();
  if (httpAdapter.getType() === 'express') {
    const instance = httpAdapter.getInstance() as { set(key: string, value: unknown): void };
    instance.set('trust proxy', 1);
  }

  const allowedOrigins = new Set([
    ...DEFAULT_CORS_ORIGINS,
    ...(env.CORS_ORIGINS?.split(',')
      .map((origin) => origin.trim())
      .filter(Boolean) ?? []),
  ]);
  const corsOrigin: CustomOrigin = (origin, callback) => {
    if (!origin || allowedOrigins.has(origin)) {
      callback(null, true);
      return;
    }
    callback(null, false);
  };

  app.enableCors({
    origin: corsOrigin,
    methods: ['GET', 'POST', 'PUT', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'Idempotency-Key'],
    maxAge: 600,
  });

  app.enableShutdownHooks();

  await app.listen(env.PORT);
  logger.log(`Fresh Group API aktif di http://localhost:${env.PORT}/v1`);
}

bootstrap().catch((error: unknown) => {
  const logger = new Logger('Bootstrap');
  const message = error instanceof Error ? (error.stack ?? error.message) : String(error);
  logger.error(`Gagal menjalankan API: ${message}`);
  process.exitCode = 1;
});
