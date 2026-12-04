import { Module } from '@nestjs/common';
import { DatabaseModule } from '../database/database.module.js';
import { AccountController } from './account.controller.js';
import { AccountService } from './account.service.js';

@Module({
  imports: [DatabaseModule],
  controllers: [AccountController],
  providers: [AccountService],
})
export class AccountModule {}
