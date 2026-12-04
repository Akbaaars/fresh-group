import {
  Body,
  Controller,
  Delete,
  Get,
  Inject,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import type { AuthUser } from '../auth/auth-user.js';
import { CurrentUser } from '../auth/current-user.decorator.js';
import { CustomerAuthGuard } from '../auth/customer-auth.guard.js';
import { ZodValidationPipe } from '../common/zod-validation.pipe.js';
import {
  addressIdParamSchema,
  changePasswordSchema,
  redeemPointsSchema,
  updateProfileSchema,
  upsertAddressSchema,
  type ChangePasswordInput,
  type RedeemPointsInput,
  type UpdateProfileInput,
  type UpsertAddressInput,
} from './account.schema.js';
import {
  AccountService,
  type MemberAddress,
  type MemberProfile,
  type MemberVoucher,
  type PointMutationItem,
  type StoreReceipt,
} from './account.service.js';

@Controller()
@UseGuards(CustomerAuthGuard)
export class AccountController {
  constructor(@Inject(AccountService) private readonly account: AccountService) {}

  @Get('me')
  profile(@CurrentUser() user: AuthUser): Promise<{ member: MemberProfile }> {
    return this.account.profile(user.userId);
  }

  @Patch('me')
  updateProfile(
    @CurrentUser() user: AuthUser,
    @Body(new ZodValidationPipe(updateProfileSchema)) body: UpdateProfileInput,
  ): Promise<{ member: MemberProfile }> {
    return this.account.updateProfile(user.userId, body);
  }

  @Patch('me/password')
  updatePassword(
    @CurrentUser() user: AuthUser,
    @Body(new ZodValidationPipe(changePasswordSchema)) body: ChangePasswordInput,
  ): Promise<{ message: string }> {
    return this.account.updatePassword(user.userId, body);
  }

  @Get('me/addresses')
  addresses(@CurrentUser() user: AuthUser): Promise<{ addresses: MemberAddress[] }> {
    return this.account.addresses(user.userId);
  }

  @Post('me/addresses')
  createAddress(
    @CurrentUser() user: AuthUser,
    @Body(new ZodValidationPipe(upsertAddressSchema)) body: UpsertAddressInput,
  ): Promise<{ address: MemberAddress; addresses: MemberAddress[] }> {
    return this.account.createAddress(user.userId, body);
  }

  @Patch('me/addresses/:id')
  updateAddress(
    @CurrentUser() user: AuthUser,
    @Param('id', new ZodValidationPipe(addressIdParamSchema)) addressId: string,
    @Body(new ZodValidationPipe(upsertAddressSchema)) body: UpsertAddressInput,
  ): Promise<{ address: MemberAddress; addresses: MemberAddress[] }> {
    return this.account.updateAddress(user.userId, addressId, body);
  }

  @Patch('me/addresses/:id/primary')
  setPrimaryAddress(
    @CurrentUser() user: AuthUser,
    @Param('id', new ZodValidationPipe(addressIdParamSchema)) addressId: string,
  ): Promise<{ addresses: MemberAddress[] }> {
    return this.account.setPrimaryAddress(user.userId, addressId);
  }

  @Delete('me/addresses/:id')
  deleteAddress(
    @CurrentUser() user: AuthUser,
    @Param('id', new ZodValidationPipe(addressIdParamSchema)) addressId: string,
  ): Promise<{ addresses: MemberAddress[] }> {
    return this.account.deleteAddress(user.userId, addressId);
  }

  @Get('me/vouchers')
  vouchers(@CurrentUser() user: AuthUser): Promise<{ vouchers: MemberVoucher[] }> {
    return this.account.vouchers(user.userId);
  }

  @Get('me/points')
  points(
    @CurrentUser() user: AuthUser,
  ): Promise<{ points_balance: number; mutations: PointMutationItem[] }> {
    return this.account.points(user.userId);
  }

  @Post('me/points/redeem')
  redeemPoints(
    @CurrentUser() user: AuthUser,
    @Body(new ZodValidationPipe(redeemPointsSchema)) body: RedeemPointsInput,
  ): Promise<{
    points_balance: number;
    voucher: MemberVoucher;
    mutation: PointMutationItem;
  }> {
    return this.account.redeemPoints(user.userId, body);
  }

  @Get('receipts')
  receipts(@CurrentUser() user: AuthUser): Promise<{ receipts: StoreReceipt[] }> {
    return this.account.receipts(user.userId);
  }
}
