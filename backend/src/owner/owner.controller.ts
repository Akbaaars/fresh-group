import { Controller, Get, Inject, UseGuards } from '@nestjs/common';
import { Roles, RolesGuard } from '../auth/roles.guard.js';
import { OwnerService, type OwnerSummary } from './owner.service.js';

@Controller('owner')
@UseGuards(RolesGuard)
@Roles('owner')
export class OwnerController {
  constructor(@Inject(OwnerService) private readonly owner: OwnerService) {}

  @Get('summary')
  summary(): Promise<OwnerSummary> {
    return this.owner.summary();
  }
}
