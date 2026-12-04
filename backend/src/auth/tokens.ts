import jwt from 'jsonwebtoken';
import { z } from 'zod';
import type { TokenClaims } from './auth-user.js';

const tokenClaimsSchema = z.object({
  sub: z.string().uuid(),
  role: z.enum(['customer', 'branch_admin', 'hq_admin', 'courier']),
  assigned_branch_id: z.string().uuid().nullish(),
});

export function signAccessToken(claims: TokenClaims, secret: string, ttlHours: number): string {
  return jwt.sign(claims, secret, {
    algorithm: 'HS256',
    expiresIn: ttlHours * 3600,
  });
}

export function verifyAccessToken(token: string, secret: string): TokenClaims {
  const decoded = jwt.verify(token, secret, { algorithms: ['HS256'] });
  if (typeof decoded === 'string') {
    throw new Error('Token tidak berisi klaim.');
  }

  const parsed = tokenClaimsSchema.safeParse(decoded);
  if (!parsed.success) {
    throw new Error('Klaim token tidak valid.');
  }

  return {
    sub: parsed.data.sub,
    role: parsed.data.role,
    assigned_branch_id: parsed.data.assigned_branch_id ?? null,
  };
}
