import { Controller, Get, Inject, Query } from '@nestjs/common';
import { ZodValidationPipe } from '../common/zod-validation.pipe.js';
import { branchIdQuerySchema, type BranchIdQuery } from './catalog.schema.js';
import {
  CatalogService,
  type BranchResponse,
  type CatalogResponse,
  type PromotionsResponse,
} from './catalog.service.js';

@Controller()
export class CatalogController {
  constructor(@Inject(CatalogService) private readonly catalog: CatalogService) {}

  @Get('branches')
  listBranches(): Promise<{ branches: BranchResponse[] }> {
    return this.catalog.listBranches();
  }

  @Get('catalog')
  getCatalog(
    @Query(new ZodValidationPipe(branchIdQuerySchema)) query: BranchIdQuery,
  ): Promise<CatalogResponse> {
    return this.catalog.catalog(query.branch_id);
  }

  @Get('promotions')
  getPromotions(
    @Query(new ZodValidationPipe(branchIdQuerySchema)) query: BranchIdQuery,
  ): Promise<PromotionsResponse> {
    return this.catalog.promotions(query.branch_id);
  }
}
