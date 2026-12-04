import {
  Body,
  Controller,
  Get,
  Inject,
  Param,
  ParseUUIDPipe,
  Patch,
  Query,
  UseGuards,
} from '@nestjs/common';
import type { AuthUser } from '../auth/auth-user.js';
import { CurrentUser } from '../auth/current-user.decorator.js';
import { Roles, RolesGuard } from '../auth/roles.guard.js';
import { ZodValidationPipe } from '../common/zod-validation.pipe.js';
import {
  courierOrdersQuerySchema,
  updateCourierOrderStatusSchema,
  type CourierOrdersQuery,
  type UpdateCourierOrderStatusInput,
} from './courier.schema.js';
import {
  CourierService,
  type CourierOrder,
  type CourierStatusUpdateResponse,
} from './courier.service.js';

@Controller('courier')
@UseGuards(RolesGuard)
@Roles('courier')
export class CourierController {
  constructor(@Inject(CourierService) private readonly courier: CourierService) {}

  @Get('orders')
  listOrders(
    @CurrentUser() user: AuthUser,
    @Query(new ZodValidationPipe(courierOrdersQuerySchema)) query: CourierOrdersQuery,
  ): Promise<{ orders: CourierOrder[] }> {
    return this.courier.listOrders(user, query.limit, query.branch_id);
  }

  @Patch('orders/:orderId/status')
  updateStatus(
    @CurrentUser() user: AuthUser,
    @Param('orderId', ParseUUIDPipe) orderId: string,
    @Body(new ZodValidationPipe(updateCourierOrderStatusSchema))
    body: UpdateCourierOrderStatusInput,
  ): Promise<CourierStatusUpdateResponse> {
    return this.courier.updateOrderStatus(user, orderId, body);
  }
}
