import { Controller, Get, UseGuards } from '@nestjs/common';
import type { AuthUser } from '../auth/auth-user.js';
import { CurrentUser } from '../auth/current-user.decorator.js';
import { CustomerAuthGuard } from '../auth/customer-auth.guard.js';
import {
  AccountService,
  type MemberProfile,
  type MemberVoucher,
  type StoreReceipt,
} from './account.service.js';

@Controller()
@UseGuards(CustomerAuthGuard)
export class AccountController {
  constructor(private readonly account: AccountService) {}

  @Get('me')
  profile(@CurrentUser() user: AuthUser): Promise<{ member: MemberProfile }> {
    return this.account.profile(user.userId);
  }

  @Get('me/vouchers')
  vouchers(@CurrentUser() user: AuthUser): Promise<{ vouchers: MemberVoucher[] }> {
    return this.account.vouchers(user.userId);
  }

  @Get('receipts')
  receipts(@CurrentUser() user: AuthUser): Promise<{ receipts: StoreReceipt[] }> {
    return this.account.receipts(user.userId);
  }
}
