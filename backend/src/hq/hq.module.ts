import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { HqController } from './hq.controller.js';
import { HqService } from './hq.service.js';

@Module({
  imports: [AuthModule],
  controllers: [HqController],
  providers: [HqService],
  exports: [HqService],
})
export class HqModule {}
