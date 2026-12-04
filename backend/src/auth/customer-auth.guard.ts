import {
  ForbiddenException,
  HttpException,
  Injectable,
  UnauthorizedException,
  type CanActivate,
  type ExecutionContext,
} from '@nestjs/common';
import { env } from '../config/env.js';
import type { AuthUser } from './auth-user.js';
import { verifyAccessToken } from './tokens.js';

interface AuthenticatedRequest {
  headers: Record<string, string | undefined>;
  user?: AuthUser;
}

@Injectable()
export class CustomerAuthGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();

    if (request.user) {
      if (request.user.role !== 'customer') {
        throw new ForbiddenException({
          error: 'FORBIDDEN_ROLE',
          message: 'Endpoint ini hanya untuk pelanggan.',
        });
      }
      return true;
    }

    const authorization = request.headers.authorization;
    if (!authorization?.startsWith('Bearer ')) {
      throw new UnauthorizedException({
        error: 'UNAUTHENTICATED',
        message: 'Sertakan header Authorization: Bearer <token>.',
      });
    }

    try {
      const claims = verifyAccessToken(authorization.slice(7).trim(), env.JWT_SECRET);
      if (claims.role !== 'customer') {
        throw new ForbiddenException({
          error: 'FORBIDDEN_ROLE',
          message: 'Endpoint ini hanya untuk pelanggan.',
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
