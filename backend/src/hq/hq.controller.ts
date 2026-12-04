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
  UseGuards,
} from '@nestjs/common';
import { Roles, RolesGuard } from '../auth/roles.guard.js';
import { ZodValidationPipe } from '../common/zod-validation.pipe.js';
import {
  updateTebusMurahSchema,
  upsertBannerSchema,
  upsertProductSchema,
  upsertPromotionSchema,
  upsertVoucherSchema,
  type UpdateTebusMurahInput,
  type UpsertBannerInput,
  type UpsertProductInput,
  type UpsertPromotionInput,
  type UpsertVoucherInput,
} from './hq.schema.js';
import {
  HqService,
  type HqBanner,
  type HqBranchSummary,
  type HqMasterProduct,
  type HqPromotion,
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
      gross_revenue: number;
    };
  }> {
    return this.hq.overview();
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

  @Get('reports/revenue-csv')
  revenueReportCsv(): Promise<{
    filename: string;
    csv: string;
    summary: { total_orders: number; gross_revenue: number };
  }> {
    return this.hq.revenueReportCsv();
  }
}
