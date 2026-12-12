import {
  Body,
  Controller,
  Delete,
  Get,
  Inject,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import type { AuthUser } from '../auth/auth-user.js';
import { CurrentUser } from '../auth/current-user.decorator.js';
import { CustomerAuthGuard } from '../auth/customer-auth.guard.js';
import { ZodValidationPipe } from '../common/zod-validation.pipe.js';
import {
  addressIdParamSchema,
  changePasswordSchema,
  claimMissionSchema,
  claimVoucherSchema,
  createRoutineItemSchema,
  redeemPointsSchema,
  routineItemIdParamSchema,
  routineItemsQuerySchema,
  updateProfileSchema,
  updateRoutineItemSchema,
  upsertAddressSchema,
  type ChangePasswordInput,
  type ClaimMissionInput,
  type ClaimVoucherInput,
  type CreateRoutineItemInput,
  type RedeemPointsInput,
  type RoutineItemsQuery,
  type UpdateProfileInput,
  type UpdateRoutineItemInput,
  type UpsertAddressInput,
} from './account.schema.js';
import {
  AccountService,
  type AvailablePromoVoucher,
  type MemberAddress,
  type MemberProfile,
  type MemberVoucher,
  type MissionClaimResponse,
  type PointMutationItem,
  type RoutineItem,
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

  @Get('me/vouchers/available')
  availableVouchers(
    @CurrentUser() user: AuthUser,
  ): Promise<{ vouchers: AvailablePromoVoucher[] }> {
    return this.account.availableVouchers(user.userId);
  }

  @Post('me/vouchers/claim')
  claimVoucher(
    @CurrentUser() user: AuthUser,
    @Body(new ZodValidationPipe(claimVoucherSchema)) body: ClaimVoucherInput,
  ): Promise<{ voucher: MemberVoucher }> {
    return this.account.claimVoucher(user.userId, body);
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

  @Post('me/missions/claim')
  claimMission(
    @CurrentUser() user: AuthUser,
    @Body(new ZodValidationPipe(claimMissionSchema)) body: ClaimMissionInput,
  ): Promise<MissionClaimResponse> {
    return this.account.claimMission(user.userId, body);
  }

  @Get('receipts')
  receipts(@CurrentUser() user: AuthUser): Promise<{ receipts: StoreReceipt[] }> {
    return this.account.receipts(user.userId);
  }

  @Get('me/routine-items')
  routineItems(
    @CurrentUser() user: AuthUser,
    @Query(new ZodValidationPipe(routineItemsQuerySchema)) query: RoutineItemsQuery,
  ): Promise<{ items: RoutineItem[] }> {
    return this.account.routineItems(user.userId, query.branchId);
  }

  @Post('me/routine-items')
  createRoutineItem(
    @CurrentUser() user: AuthUser,
    @Body(new ZodValidationPipe(createRoutineItemSchema)) body: CreateRoutineItemInput,
  ): Promise<{ item: RoutineItem }> {
    return this.account.createRoutineItem(user.userId, body);
  }

  @Patch('me/routine-items/:id')
  updateRoutineItem(
    @CurrentUser() user: AuthUser,
    @Param('id', new ZodValidationPipe(routineItemIdParamSchema)) itemId: string,
    @Body(new ZodValidationPipe(updateRoutineItemSchema)) body: UpdateRoutineItemInput,
  ): Promise<{ item: RoutineItem }> {
    return this.account.updateRoutineItem(user.userId, itemId, body);
  }

  @Delete('me/routine-items/:id')
  deleteRoutineItem(
    @CurrentUser() user: AuthUser,
    @Param('id', new ZodValidationPipe(routineItemIdParamSchema)) itemId: string,
  ): Promise<{ deleted: true }> {
    return this.account.deleteRoutineItem(user.userId, itemId);
  }
}
