import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Headers,
  Post,
  Query,
  Res,
  UseGuards,
} from '@nestjs/common';
import type { AuthUser } from '../auth/auth-user.js';
import { CurrentUser } from '../auth/current-user.decorator.js';
import { CustomerAuthGuard } from '../auth/customer-auth.guard.js';
import { ZodValidationPipe } from '../common/zod-validation.pipe.js';
import {
  createOrderSchema,
  idempotencyKeySchema,
  listOrdersQuerySchema,
  type CreateOrderInput,
  type ListOrdersQuery,
} from './orders.schema.js';
import { OrdersService, type OrderHistoryResponse, type OrderResponse } from './orders.service.js';

@Controller('orders')
export class OrdersController {
  constructor(private readonly orders: OrdersService) {}

  @Get()
  @UseGuards(CustomerAuthGuard)
  list(
    @CurrentUser() user: AuthUser,
    @Query(new ZodValidationPipe(listOrdersQuerySchema)) query: ListOrdersQuery,
  ): Promise<OrderHistoryResponse> {
    return this.orders.listForCustomer(user, query.limit);
  }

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
