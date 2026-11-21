import { Controller, Get, Inject, ServiceUnavailableException } from '@nestjs/common';
import { DATABASE, type Database } from './database/database.types.js';

@Controller('health')
export class HealthController {
  constructor(@Inject(DATABASE) private readonly db: Database) {}

  @Get()
  async check(): Promise<{ status: string; database: string; timestamp: string }> {
    try {
      await this.db.ping();
      return { status: 'ok', database: 'up', timestamp: new Date().toISOString() };
    } catch {
      throw new ServiceUnavailableException({
        status: 'degraded',
        database: 'down',
        message: 'Database tidak terjangkau.',
      });
    }
  }
}
