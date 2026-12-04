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
  adminBranchQuerySchema,
  adminOrdersQuerySchema,
  updateInventorySchema,
  updateOrderStatusSchema,
  type AdminBranchQuery,
  type AdminOrdersQuery,
  type UpdateInventoryInput,
  type UpdateOrderStatusInput,
} from './admin.schema.js';
import { AdminService, type AdminInventoryItem, type AdminOrder } from './admin.service.js';

@Controller('admin')
@UseGuards(RolesGuard)
@Roles('branch_admin')
export class AdminController {
  constructor(@Inject(AdminService) private readonly admin: AdminService) {}

  @Get('orders')
  orders(
    @CurrentUser() user: AuthUser,
    @Query(new ZodValidationPipe(adminOrdersQuerySchema)) query: AdminOrdersQuery,
  ): Promise<{ orders: AdminOrder[] }> {
    return this.admin.orders(user, query.limit, query.branch_id);
  }

  @Patch('orders/:id/status')
  updateStatus(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) orderId: string,
    @Body(new ZodValidationPipe(updateOrderStatusSchema)) body: UpdateOrderStatusInput,
  ): Promise<{ order: AdminOrder }> {
    return this.admin.updateOrderStatus(user, orderId, body);
  }

  @Get('inventory')
  inventory(
    @CurrentUser() user: AuthUser,
    @Query(new ZodValidationPipe(adminBranchQuerySchema)) query: AdminBranchQuery,
  ): Promise<{ items: AdminInventoryItem[] }> {
    return this.admin.inventory(user, query.branch_id);
  }

  @Patch('inventory/:productId')
  updateInventory(
    @CurrentUser() user: AuthUser,
    @Param('productId', ParseUUIDPipe) productId: string,
    @Body(new ZodValidationPipe(updateInventorySchema)) body: UpdateInventoryInput,
  ): Promise<{ item: AdminInventoryItem }> {
    return this.admin.updateInventory(user, productId, body);
  }
}
