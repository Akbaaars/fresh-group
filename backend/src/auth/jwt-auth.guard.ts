import {
  ForbiddenException,
  HttpException,
  Inject,
  Injectable,
  UnauthorizedException,
  type CanActivate,
  type ExecutionContext,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AUTH_CONFIG, type AuthConfig } from './auth.config.js';
import type { AuthUser } from './auth-user.js';
import { IS_PUBLIC_KEY } from './public.decorator.js';
import { verifyAccessToken } from './tokens.js';

interface AuthenticatedRequest {
  headers: Record<string, string | undefined>;
  user?: AuthUser;
}

/**
 * Guard autentikasi JWT global.
 * Seluruh endpoint wajib membawa header Authorization: Bearer <token>
 * kecuali endpoint yang secara eksplisit ditandai @Public().
 */
@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    @Inject(Reflector) private readonly reflector: Reflector,
    @Inject(AUTH_CONFIG) private readonly config: AuthConfig,
  ) {}

  canActivate(context: ExecutionContext): boolean {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) {
      return true;
    }

    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const authorization = request.headers.authorization;
    if (!authorization?.startsWith('Bearer ')) {
      throw new UnauthorizedException({
        error: 'UNAUTHENTICATED',
        message: 'Sertakan header Authorization: Bearer <token>.',
      });
    }

    const token = authorization.slice(7).trim();
    if (!token) {
      throw new UnauthorizedException({
        error: 'UNAUTHENTICATED',
        message: 'Token akses tidak boleh kosong.',
      });
    }

    try {
      const claims = verifyAccessToken(token, this.config.jwtSecret);
      if (
        (claims.role === 'branch_admin' || claims.role === 'courier') &&
        !claims.assigned_branch_id
      ) {
        throw new ForbiddenException({
          error: 'BRANCH_SCOPE_REQUIRED',
          message: 'Akun petugas cabang harus terikat pada satu cabang.',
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
