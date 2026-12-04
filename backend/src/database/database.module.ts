import { Global, Module } from '@nestjs/common';
import { DATABASE } from './database.types.js';
import { PgDatabaseService } from './database.service.js';

@Global()
@Module({
  providers: [{ provide: DATABASE, useClass: PgDatabaseService }],
  exports: [DATABASE],
})
export class DatabaseModule {}
