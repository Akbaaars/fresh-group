import { Body, Controller, Get, Put, UseGuards } from '@nestjs/common';
import type { AuthUser } from '../auth/auth-user.js';
import { CurrentUser } from '../auth/current-user.decorator.js';
import { CustomerAuthGuard } from '../auth/customer-auth.guard.js';
import { ZodValidationPipe } from '../common/zod-validation.pipe.js';
import { CartService, type CartResponse } from './cart.service.js';
import { cartSchema, type CartInput } from './cart.schema.js';

@Controller('cart')
@UseGuards(CustomerAuthGuard)
export class CartController {
  constructor(private readonly cart: CartService) {}

  @Get()
  getCart(@CurrentUser() user: AuthUser): Promise<CartResponse> {
    return this.cart.get(user);
  }

  @Put()
  replaceCart(
    @CurrentUser() user: AuthUser,
    @Body(new ZodValidationPipe(cartSchema)) body: CartInput,
  ): Promise<CartResponse> {
    return this.cart.replace(user, body.items, body.branch_id ?? null);
  }
}
