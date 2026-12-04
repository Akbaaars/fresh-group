import { Module } from '@nestjs/common';
import { env } from '../config/env.js';
import { DatabaseModule } from '../database/database.module.js';
import { AUTH_CONFIG, type AuthConfig } from './auth.config.js';
import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';
import { JwtAuthGuard } from './jwt-auth.guard.js';
import { RolesGuard } from './roles.guard.js';

@Module({
  imports: [DatabaseModule],
  controllers: [AuthController],
  providers: [
    AuthService,
    JwtAuthGuard,
    RolesGuard,
    {
      provide: AUTH_CONFIG,
      useFactory: (): AuthConfig => ({
        jwtSecret: env.JWT_SECRET,
        jwtTtlHours: env.JWT_TTL_HOURS,
      }),
    },
  ],
  exports: [AUTH_CONFIG, JwtAuthGuard, RolesGuard],
})
export class AuthModule {}
