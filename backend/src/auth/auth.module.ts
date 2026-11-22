import { Module } from '@nestjs/common';
import { env } from '../config/env.js';
import { DatabaseModule } from '../database/database.module.js';
import { AUTH_CONFIG, type AuthConfig } from './auth.config.js';
import { AuthController } from './auth.controller.js';
import { OtpService } from './otp.service.js';

@Module({
  imports: [DatabaseModule],
  controllers: [AuthController],
  providers: [
    OtpService,
    {
      provide: AUTH_CONFIG,
      useFactory: (): AuthConfig => ({
        jwtSecret: env.JWT_SECRET,
        jwtTtlHours: env.JWT_TTL_HOURS,
      }),
    },
  ],
})
export class AuthModule {}
