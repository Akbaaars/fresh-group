import { Controller, Get, Inject, Logger, ServiceUnavailableException } from '@nestjs/common';
import { DATABASE, type Database } from './database/database.types.js';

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
      this.logger.error(`Health check database gagal: ${message}`);
      throw new ServiceUnavailableException({
        status: 'degraded',
        database: 'down',
        message: 'Database tidak terjangkau.',
      });
    }
  }
}
