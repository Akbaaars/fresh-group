import { Controller, Get, Inject, Param, ParseUUIDPipe, Query } from '@nestjs/common';
import { Public } from '../auth/public.decorator.js';
import { ZodValidationPipe } from '../common/zod-validation.pipe.js';
import {
  branchIdQuerySchema,
  optionalBranchIdQuerySchema,
  productSlugParamSchema,
  type BranchIdQuery,
  type OptionalBranchIdQuery,
} from './catalog.schema.js';
import {
  CatalogService,
  type BranchResponse,
  type CatalogResponse,
  type ProductDetailResponse,
  type PromotionsResponse,
  type PublicBannerItem,
  type StorefrontSettingsResponse,
} from './catalog.service.js';

@Controller()
export class CatalogController {
  constructor(@Inject(CatalogService) private readonly catalog: CatalogService) {}

  @Public()
  @Get('branches')
  listBranches(): Promise<{ branches: BranchResponse[] }> {
    return this.catalog.listBranches();
  }

  @Public()
  @Get('banners')
  listBanners(): Promise<{ banners: PublicBannerItem[] }> {
    return this.catalog.listBanners();
  }

  @Public()
  @Get('storefront-settings')
  getStorefrontSettings(): Promise<StorefrontSettingsResponse> {
    return this.catalog.getStorefrontSettings();
  }

  @Public()
  @Get('branches/:branchId/products')
  getBranchProducts(@Param('branchId', ParseUUIDPipe) branchId: string): Promise<CatalogResponse> {
    return this.catalog.catalog(branchId);
  }

  @Public()
  @Get('branches/:branchId/promotions')
  getBranchPromotions(
    @Param('branchId', ParseUUIDPipe) branchId: string,
  ): Promise<PromotionsResponse> {
    return this.catalog.promotions(branchId);
  }

  @Public()
  @Get('catalog')
  getCatalog(
    @Query(new ZodValidationPipe(branchIdQuerySchema)) query: BranchIdQuery,
  ): Promise<CatalogResponse> {
    return this.catalog.catalog(query.branch_id);
  }

  @Public()
  @Get('products/:slug')
  getProductBySlug(
    @Param('slug', new ZodValidationPipe(productSlugParamSchema)) slug: string,
    @Query(new ZodValidationPipe(optionalBranchIdQuerySchema)) query: OptionalBranchIdQuery,
  ): Promise<ProductDetailResponse> {
    return this.catalog.productBySlug(slug, query.branch_id);
  }

  @Public()
  @Get('promotions')
  getPromotions(
    @Query(new ZodValidationPipe(branchIdQuerySchema)) query: BranchIdQuery,
  ): Promise<PromotionsResponse> {
    return this.catalog.promotions(query.branch_id);
  }
}
