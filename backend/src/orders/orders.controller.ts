import {
  BadRequestException,
  Body,
  Controller,
  Headers,
  Post,
  Res,
  UseGuards,
} from '@nestjs/common';
import type { AuthUser } from '../auth/auth-user.js';
import { CurrentUser } from '../auth/current-user.decorator.js';
import { CustomerAuthGuard } from '../auth/customer-auth.guard.js';
import { ZodValidationPipe } from '../common/zod-validation.pipe.js';
import { createOrderSchema, idempotencyKeySchema, type CreateOrderInput } from './orders.schema.js';
import { OrdersService, type OrderResponse } from './orders.service.js';

@Controller('orders')
export class OrdersController {
  constructor(private readonly orders: OrdersService) {}

  @Post()
  @UseGuards(CustomerAuthGuard)
  async create(
    @CurrentUser() user: AuthUser,
    @Headers('idempotency-key') idempotencyHeader: string | undefined,
    @Body(new ZodValidationPipe(createOrderSchema)) body: CreateOrderInput,
    @Res({ passthrough: true }) response: { status(code: number): void },
  ): Promise<OrderResponse> {
    const parsedKey = idempotencyKeySchema.safeParse(idempotencyHeader);
    if (!parsedKey.success) {
      throw new BadRequestException({
        error: 'IDEMPOTENCY_KEY_REQUIRED',
        message: 'Header Idempotency-Key wajib diisi dengan UUID v4 agar checkout tidak dobel.',
      });
    }

    const result = await this.orders.create(user, parsedKey.data.toLowerCase(), body);
    response.status(result.idempotent_replay ? 200 : 201);
    return result;
  }
}
