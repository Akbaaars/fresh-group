import {
  ForbiddenException,
  HttpException,
  Injectable,
  SetMetadata,
  UnauthorizedException,
  type CanActivate,
  type ExecutionContext,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { env } from '../config/env.js';
import type { AuthUser, UserRole } from './auth-user.js';
import { verifyAccessToken } from './tokens.js';

export const ROLES_KEY = 'fresh-group:roles';

/** Menandai endpoint dengan peran yang boleh mengakses. */
export const Roles = (...roles: UserRole[]): MethodDecorator & ClassDecorator =>
  SetMetadata(ROLES_KEY, roles);

interface AuthenticatedRequest {
  headers: Record<string, string | undefined>;
  user?: AuthUser;
}

/**
 * Guard peran untuk endpoint admin cabang dan owner.
 * Token diverifikasi dengan secret yang sama seperti sesi pelanggan.
 */
@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const required = this.reflector.getAllAndOverride<UserRole[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const authorization = request.headers.authorization;

    if (!authorization?.startsWith('Bearer ')) {
      throw new UnauthorizedException({
        error: 'UNAUTHENTICATED',
        message: 'Sertakan header Authorization: Bearer <token>.',
      });
    }

    try {
      const claims = verifyAccessToken(authorization.slice(7).trim(), env.JWT_SECRET);
      if (required && !required.includes(claims.role)) {
        throw new ForbiddenException({
          error: 'FORBIDDEN_ROLE',
          message: 'Peran akun ini tidak diizinkan membuka halaman tersebut.',
        });
      }

      request.user = {
        userId: claims.sub,
        role: claims.role,
        assignedBranchId: claims.assigned_branch_id,
      };
      return true;
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      throw new UnauthorizedException({
        error: 'INVALID_TOKEN',
        message: 'Token tidak valid atau kedaluwarsa.',
      });
    }
  }
}
