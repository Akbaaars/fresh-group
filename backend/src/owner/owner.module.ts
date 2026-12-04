import { Module } from '@nestjs/common';
import { DatabaseModule } from '../database/database.module.js';
import { OwnerController } from './owner.controller.js';
import { OwnerService } from './owner.service.js';

@Module({
  imports: [DatabaseModule],
  controllers: [OwnerController],
  providers: [OwnerService],
})
export class OwnerModule {}
