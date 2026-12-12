import {
  Body,
  Controller,
  Delete,
  Get,
  Inject,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import type { AuthUser } from '../auth/auth-user.js';
import { CurrentUser } from '../auth/current-user.decorator.js';
import { Roles, RolesGuard } from '../auth/roles.guard.js';
import { ZodValidationPipe } from '../common/zod-validation.pipe.js';
import {
  createBranchSchema,
  createStaffSchema,
  hqOrdersQuerySchema,
  hqUpdateInventorySchema,
  hqUpdateOrderStatusSchema,
  updateBranchOnlineSchema,
  updateBranchSchema,
  updateStaffSchema,
  updateStorefrontSettingsSchema,
  updateTebusMurahSchema,
  upsertBannerSchema,
  upsertProductSchema,
  upsertPromotionSchema,
  upsertVoucherSchema,
  type CreateBranchInput,
  type CreateStaffInput,
  type HqOrdersQuery,
  type HqUpdateInventoryInput,
  type HqUpdateOrderStatusInput,
  type UpdateBranchInput,
  type UpdateBranchOnlineInput,
  type UpdateStaffInput,
  type UpdateStorefrontSettingsInput,
  type UpdateTebusMurahInput,
  type UpsertBannerInput,
  type UpsertProductInput,
  type UpsertPromotionInput,
  type UpsertVoucherInput,
} from './hq.schema.js';
import {
  HqService,
  type HqBanner,
  type HqBranchInventoryItem,
  type HqBranchSummary,
  type HqMasterProduct,
  type HqOrder,
  type HqPromotion,
  type HqSalesSeries,
  type HqStaffMember,
  type HqTebusMurahItem,
  type HqVoucher,
} from './hq.service.js';

@Controller('hq')
@UseGuards(RolesGuard)
@Roles('hq_admin')
export class HqController {
  constructor(@Inject(HqService) private readonly hq: HqService) {}

  @Get('overview')
  overview(): Promise<{
    branches: HqBranchSummary[];
    totals: {
      active_branches: number;
      online_open_branches: number;
      total_orders: number;
      total_members: number;
      gross_revenue: number;
      avg_order_value: number;
    };
    series: HqSalesSeries;
  }> {
    return this.hq.overview();
  }

  @Post('branches')
  createBranch(
    @Body(new ZodValidationPipe(createBranchSchema)) body: CreateBranchInput,
  ): Promise<{ branch: HqBranchSummary }> {
    return this.hq.createBranch(body);
  }

  @Patch('branches/:id')
  updateBranch(
    @Param('id', ParseUUIDPipe) id: string,
    @Body(new ZodValidationPipe(updateBranchSchema)) body: UpdateBranchInput,
  ): Promise<{ branch: HqBranchSummary }> {
    return this.hq.updateBranch(id, body);
  }

  @Delete('branches/:id')
  deleteBranch(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<{ deleted: boolean; archived: boolean }> {
    return this.hq.deleteBranch(id);
  }

  @Patch('branches/:id/online-status')
  updateBranchOnlineStatus(
    @Param('id', ParseUUIDPipe) id: string,
    @Body(new ZodValidationPipe(updateBranchOnlineSchema)) body: UpdateBranchOnlineInput,
  ): Promise<{ branch: HqBranchSummary }> {
    return this.hq.updateBranchOnlineStatus(id, body.is_online_open);
  }

  @Get('branches/:id/inventory')
  branchInventory(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<{ items: HqBranchInventoryItem[] }> {
    return this.hq.branchInventory(id);
  }

  @Patch('branches/:id/inventory/:productId')
  updateBranchInventory(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('productId', ParseUUIDPipe) productId: string,
    @Body(new ZodValidationPipe(hqUpdateInventorySchema)) body: HqUpdateInventoryInput,
  ): Promise<{ item: HqBranchInventoryItem }> {
    return this.hq.updateBranchInventory(id, productId, body);
  }

  @Get('orders')
  listOrders(
    @Query(new ZodValidationPipe(hqOrdersQuerySchema)) query: HqOrdersQuery,
  ): Promise<{ orders: HqOrder[] }> {
    return this.hq.listOrders(query.branch_id, query.limit);
  }

  @Patch('orders/:id/status')
  updateOrderStatus(
    @Param('id', ParseUUIDPipe) id: string,
    @Body(new ZodValidationPipe(hqUpdateOrderStatusSchema)) body: HqUpdateOrderStatusInput,
  ): Promise<{ order: HqOrder }> {
    return this.hq.updateOrderStatus(id, body);
  }

  @Get('settings')
  getSettings(): Promise<{ ticker_text: string }> {
    return this.hq.getSettings();
  }

  @Patch('settings')
  updateSettings(
    @Body(new ZodValidationPipe(updateStorefrontSettingsSchema))
    body: UpdateStorefrontSettingsInput,
  ): Promise<{ ticker_text: string }> {
    return this.hq.updateSettings(body);
  }

  @Get('banners')
  listBanners(): Promise<{ banners: HqBanner[] }> {
    return this.hq.listBanners();
  }

  @Post('banners')
  createBanner(
    @Body(new ZodValidationPipe(upsertBannerSchema)) body: UpsertBannerInput,
  ): Promise<{ banner: HqBanner }> {
    return this.hq.upsertBanner(body);
  }

  @Patch('banners/:id')
  updateBanner(
    @Param('id', ParseUUIDPipe) id: string,
    @Body(new ZodValidationPipe(upsertBannerSchema)) body: UpsertBannerInput,
  ): Promise<{ banner: HqBanner }> {
    return this.hq.upsertBanner(body, id);
  }

  @Delete('banners/:id')
  deleteBanner(@Param('id', ParseUUIDPipe) id: string): Promise<{ deleted: true }> {
    return this.hq.deleteBanner(id);
  }

  @Get('promotions')
  listPromotions(): Promise<{ promotions: HqPromotion[] }> {
    return this.hq.listPromotions();
  }

  @Post('promotions')
  createPromotion(
    @Body(new ZodValidationPipe(upsertPromotionSchema)) body: UpsertPromotionInput,
  ): Promise<{ promotion: HqPromotion }> {
    return this.hq.upsertPromotion(body);
  }

  @Patch('promotions/:id')
  updatePromotion(
    @Param('id', ParseUUIDPipe) id: string,
    @Body(new ZodValidationPipe(upsertPromotionSchema)) body: UpsertPromotionInput,
  ): Promise<{ promotion: HqPromotion }> {
    return this.hq.upsertPromotion(body, id);
  }

  @Delete('promotions/:id')
  deletePromotion(@Param('id', ParseUUIDPipe) id: string): Promise<{ deleted: true }> {
    return this.hq.deletePromotion(id);
  }

  @Get('tebus-murah')
  listTebusMurah(): Promise<{ items: HqTebusMurahItem[] }> {
    return this.hq.listTebusMurah();
  }

  @Post('tebus-murah')
  upsertTebusMurah(
    @Body(new ZodValidationPipe(updateTebusMurahSchema)) body: UpdateTebusMurahInput,
  ): Promise<{ item: HqTebusMurahItem }> {
    return this.hq.upsertTebusMurah(body);
  }

  @Delete('tebus-murah/:id')
  deleteTebusMurah(@Param('id', ParseUUIDPipe) id: string): Promise<{ deleted: true }> {
    return this.hq.deleteTebusMurah(id);
  }

  @Get('vouchers')
  listVouchers(): Promise<{ vouchers: HqVoucher[] }> {
    return this.hq.listVouchers();
  }

  @Post('vouchers')
  createVoucher(
    @Body(new ZodValidationPipe(upsertVoucherSchema)) body: UpsertVoucherInput,
  ): Promise<{ voucher: HqVoucher }> {
    return this.hq.upsertVoucher(body);
  }

  @Patch('vouchers/:id')
  updateVoucher(
    @Param('id', ParseUUIDPipe) id: string,
    @Body(new ZodValidationPipe(upsertVoucherSchema)) body: UpsertVoucherInput,
  ): Promise<{ voucher: HqVoucher }> {
    return this.hq.upsertVoucher(body, id);
  }

  @Delete('vouchers/:id')
  deleteVoucher(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<{ deleted: boolean; archived: boolean }> {
    return this.hq.deleteVoucher(id);
  }

  @Get('products')
  listProducts(): Promise<{ products: HqMasterProduct[] }> {
    return this.hq.listProducts();
  }

  @Post('products')
  createProduct(
    @Body(new ZodValidationPipe(upsertProductSchema)) body: UpsertProductInput,
  ): Promise<{ product: HqMasterProduct }> {
    return this.hq.upsertProduct(body);
  }

  @Patch('products/:id')
  updateProduct(
    @Param('id', ParseUUIDPipe) id: string,
    @Body(new ZodValidationPipe(upsertProductSchema)) body: UpsertProductInput,
  ): Promise<{ product: HqMasterProduct }> {
    return this.hq.upsertProduct(body, id);
  }

  @Delete('products/:id')
  deleteProduct(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<{ deleted: boolean; archived: boolean }> {
    return this.hq.deleteProduct(id);
  }

  @Get('reports/revenue-csv')
  revenueReportCsv(): Promise<{
    filename: string;
    csv: string;
    summary: { total_orders: number; gross_revenue: number };
  }> {
    return this.hq.revenueReportCsv();
  }

  @Get('staff')
  listStaff(): Promise<{ staff: HqStaffMember[] }> {
    return this.hq.listStaff();
  }

  @Post('staff')
  createStaff(
    @Body(new ZodValidationPipe(createStaffSchema)) body: CreateStaffInput,
  ): Promise<{ staff: HqStaffMember }> {
    return this.hq.createStaff(body);
  }

  @Patch('staff/:id')
  updateStaff(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body(new ZodValidationPipe(updateStaffSchema)) body: UpdateStaffInput,
  ): Promise<{ staff: HqStaffMember }> {
    return this.hq.updateStaff(id, body, user.userId);
  }

  @Delete('staff/:id')
  deleteStaff(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<{ deleted: true }> {
    return this.hq.deleteStaff(id, user.userId);
  }
}
