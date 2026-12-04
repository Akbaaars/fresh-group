import { SetMetadata } from '@nestjs/common';

export const IS_PUBLIC_KEY = 'fresh-group:is-public';

/**
 * Menandai endpoint yang dapat diakses tanpa header Authorization: Bearer <token>.
 * Hanya dipakai untuk POST /v1/auth/register dan POST /v1/auth/login.
 */
export const Public = (): MethodDecorator & ClassDecorator => SetMetadata(IS_PUBLIC_KEY, true);
