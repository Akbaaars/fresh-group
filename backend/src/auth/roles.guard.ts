import {
  ForbiddenException,
  HttpException,
  Inject,
  Injectable,
  Optional,
  SetMetadata,
  UnauthorizedException,
  type CanActivate,
  type ExecutionContext,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { env } from '../config/env.js';
import { AUTH_CONFIG, type AuthConfig } from './auth.config.js';
import type { AuthUser, UserRole } from './auth-user.js';
import { IS_PUBLIC_KEY } from './public.decorator.js';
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
 * Guard peran global & per-controller untuk endpoint admin cabang, owner, dan pelanggan.
 * Menggunakan request.user dari JwtAuthGuard jika tersedia, atau memverifikasi Bearer token.
 */
@Injectable()
export class RolesGuard implements CanActivate {
  constructor(
    @Inject(Reflector) private readonly reflector: Reflector,
    @Optional() @Inject(AUTH_CONFIG) private readonly config?: AuthConfig,
  ) {}

  canActivate(context: ExecutionContext): boolean {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) {
      return true;
    }

    const required = this.reflector.getAllAndOverride<UserRole[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const user = request.user ?? this.resolveFromHeader(request);
    request.user = user;

    if (required && required.length > 0 && !required.includes(user.role)) {
      throw new ForbiddenException({
        error: 'FORBIDDEN_ROLE',
        message: 'Peran akun ini tidak diizinkan mengakses endpoint tersebut.',
      });
    }

    if ((user.role === 'branch_admin' || user.role === 'courier') && !user.assignedBranchId) {
      throw new ForbiddenException({
        error: 'BRANCH_SCOPE_REQUIRED',
        message: 'Akun petugas cabang harus terikat pada satu cabang.',
      });
    }

    return true;
  }

  private resolveFromHeader(request: AuthenticatedRequest): AuthUser {
    const authorization = request.headers.authorization;
    if (!authorization?.startsWith('Bearer ')) {
      throw new UnauthorizedException({
        error: 'UNAUTHENTICATED',
        message: 'Sertakan header Authorization: Bearer <token>.',
      });
    }

    try {
      const secret = this.config?.jwtSecret ?? env.JWT_SECRET;
      const claims = verifyAccessToken(authorization.slice(7).trim(), secret);
      return {
        userId: claims.sub,
        role: claims.role,
        assignedBranchId: claims.assigned_branch_id,
      };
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
