import { Controller, Get, Inject, Logger, ServiceUnavailableException } from '@nestjs/common';
import { DATABASE, type Database } from './database/database.types.js';

function extractSafeErrorCode(error: unknown): string | undefined {
  if (typeof error === 'object' && error !== null && 'code' in error) {
    const code = (error as { code?: unknown }).code;
    if (typeof code === 'string' && code.trim().length > 0) {
      return code.trim();
    }
  }
  return undefined;
}

@Controller('health')
export class HealthController {
  private readonly logger = new Logger(HealthController.name);

  constructor(@Inject(DATABASE) private readonly db: Database) {}

  @Get()
  async check(): Promise<{ status: string; database: string; timestamp: string }> {
    try {
      await this.db.ping();
      return { status: 'ok', database: 'up', timestamp: new Date().toISOString() };
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      const code = extractSafeErrorCode(error);
      this.logger.error(`Health check database gagal: ${message}`);
      throw new ServiceUnavailableException({
        status: 'degraded',
        database: 'down',
        errorCode: code ?? 'DB_UNAVAILABLE',
        message: 'Database tidak terjangkau.',
      });
    }
  }
}
