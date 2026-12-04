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
  assignCourierSchema,
  updateBranchStatusSchema,
  updateInventorySchema,
  updateOrderStatusSchema,
  type AdminBranchQuery,
  type AdminOrdersQuery,
  type AssignCourierInput,
  type UpdateBranchStatusInput,
  type UpdateInventoryInput,
  type UpdateOrderStatusInput,
} from './admin.schema.js';
import {
  AdminService,
  type AdminInventoryItem,
  type AdminOrder,
  type BranchCourierOption,
  type BranchOnlineStatus,
} from './admin.service.js';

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

  @Get('couriers')
  couriers(@CurrentUser() user: AuthUser): Promise<{ couriers: BranchCourierOption[] }> {
    return this.admin.couriers(user);
  }

  @Patch('orders/:id/courier')
  assignCourier(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) orderId: string,
    @Body(new ZodValidationPipe(assignCourierSchema)) body: AssignCourierInput,
  ): Promise<{ order_id: string; courier_id: string; courier_name: string }> {
    return this.admin.assignCourier(user, orderId, body.courier_id);
  }

  @Get('branch-status')
  branchStatus(@CurrentUser() user: AuthUser): Promise<{ branch: BranchOnlineStatus }> {
    return this.admin.branchStatus(user);
  }

  @Patch('branch-status')
  updateBranchStatus(
    @CurrentUser() user: AuthUser,
    @Body(new ZodValidationPipe(updateBranchStatusSchema)) body: UpdateBranchStatusInput,
  ): Promise<{ branch: BranchOnlineStatus }> {
    return this.admin.updateBranchStatus(user, body.is_online_open);
  }

  @Get('reports/daily-csv')
  dailyReportCsv(@CurrentUser() user: AuthUser): Promise<{
    filename: string;
    csv: string;
    summary: { total_orders: number; completed_orders: number; gross_revenue: number };
  }> {
    return this.admin.dailyReportCsv(user);
  }
}
