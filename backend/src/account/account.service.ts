import { randomInt } from 'node:crypto';
import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { hashPassword, verifyPassword } from '../auth/password.js';
import { DATABASE, type Database } from '../database/database.types.js';
import {
  SERVER_REWARD_CATALOG,
  type ChangePasswordInput,
  type ClaimMissionInput,
  type ClaimVoucherInput,
  type CreateRoutineItemInput,
  type RedeemPointsInput,
  type UpdateProfileInput,
  type UpdateRoutineItemInput,
  type UpsertAddressInput,
} from './account.schema.js';

interface ProfileRow {
  id: string;
  full_name: string;
  member_code: string;
  phone_number: string;
  email: string;
  birth_date: Date | string | null;
  points_balance: number;
  role: string;
  assigned_branch_id: string | null;
  tier: string;
  fresh_star: number;
  stamp: number;
  member_since: Date | string;
  voucher_count: number;
  routine_item_count: number;
}

interface VoucherRow {
  id: string;
  code: string;
  title: string;
  description: string;
  discount_type: string;
  discount_value: string;
  min_purchase: string;
  valid_until: Date | string;
  status: string;
  source: string | null;
  used_at: Date | string | null;
}

export interface AvailablePromoVoucher {
  id: string;
  code: string;
  title: string;
  description: string;
  discount_type: string;
  discount_value: number;
  min_purchase: number;
  quota: number;
  quota_used: number;
  valid_until: string;
  claimed: boolean;
}

interface ReceiptRow {
  id: string;
  receipt_number: string;
  branch_name: string;
  total_amount: string;
  points_earned: number;
  purchased_at: Date | string;
}

interface ReceiptItemRow {
  receipt_id: string;
  product_id: string;
  name: string;
  qty: number;
  unit_price: string;
}

interface AddressRow {
  id: string;
  label: string;
  recipient_name: string;
  whatsapp: string;
  city: string;
  street_detail: string;
  is_primary: boolean;
}

interface PointLedgerRow {
  id: string;
  source: string;
  delta_points: number;
  balance_after: number;
  title: string;
  description: string;
  created_at: Date | string;
  order_number: string | null;
}

export interface MemberProfile {
  id: string;
  full_name: string;
  member_code: string;
  phone_number: string;
  phone_masked: string;
  email: string;
  birth_date: string;
  points_balance: number;
  role: string;
  assigned_branch_id: string | null;
  tier: string;
  fresh_star: number;
  stamp: number;
  member_since: string;
  voucher_count: number;
  routine_item_count: number;
  primary_address: MemberAddress | null;
}

export interface RoutineItem {
  id: string;
  product_id: string;
  sku: string;
  name: string;
  category: string;
  unit: string;
  image_url: string;
  default_qty: number;
  notes: string | null;
  is_favorite: boolean;
  order_count: number;
  last_ordered_at: string;
  base_price: number | null;
  promo_price: number | null;
  effective_price: number | null;
  stock_qty: number;
  is_available: boolean;
}

export interface MemberVoucher {
  id: string;
  code: string;
  title: string;
  description: string;
  discount_type: string;
  discount_value: number;
  min_purchase: number;
  valid_until: string;
  status: string;
  source: 'bawaan' | 'tukar_poin';
  used_at: string | null;
}

export interface StoreReceiptItem {
  product_id: string;
  name: string;
  qty: number;
  unit_price: number;
}

export interface StoreReceipt {
  id: string;
  receipt_number: string;
  branch_name: string;
  total_amount: number;
  points_earned: number;
  purchased_at: string;
  items: StoreReceiptItem[];
}

export interface MemberAddress {
  id: string;
  label: string;
  recipient_name: string;
  whatsapp: string;
  city: string;
  street_detail: string;
  is_primary: boolean;
}

export interface PointMutationItem {
  id: string;
  type: 'earn' | 'redeem';
  amount: number;
  title: string;
  description: string;
  created_at: string;
}

export interface MissionClaimResponse {
  points_balance: number;
  claimed_points: number;
  mission_id: string;
  mutation: PointMutationItem;
}

function toAmount(value: string | number): number {
  const amount = Number(value);
  if (!Number.isFinite(amount)) {
    throw new Error('Nilai nominal dari database tidak valid.');
  }
  return Math.round(amount);
}

function toIso(value: Date | string): string {
  return value instanceof Date ? value.toISOString() : new Date(value).toISOString();
}

function normalizeTier(raw: string): 'SILVER' | 'GOLD' {
  return raw.toUpperCase().includes('GOLD') ? 'GOLD' : 'SILVER';
}

function maskPhone(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (digits.length < 8) return phone;
  return `${digits.slice(0, 4)}-****-${digits.slice(-4)}`;
}

function toAddress(row: AddressRow): MemberAddress {
  return {
    id: row.id,
    label: row.label,
    recipient_name: row.recipient_name,
    whatsapp: row.whatsapp,
    city: row.city,
    street_detail: row.street_detail,
    is_primary: row.is_primary,
  };
}

function defaultLedgerTitle(row: PointLedgerRow): string {
  if (row.title.trim()) return row.title.trim();
  const suffix = row.order_number ? ` · ${row.order_number}` : '';
  if (row.source === 'redemption') return `Potongan Checkout${suffix}`;
  if (row.source === 'refund') return `Pengembalian Poin${suffix}`;
  if (row.source === 'offline_pos_scan') return `Poin Belanja Toko${suffix}`;
  return `Poin Pesanan${suffix}`;
}

function defaultLedgerDescription(row: PointLedgerRow): string {
  if (row.description.trim()) return row.description.trim();
  if (row.source === 'redemption') return 'Penggunaan saldo Fresh Poin.';
  if (row.source === 'refund') return 'Penyesuaian poin dari pembatalan pesanan.';
  if (row.source === 'offline_pos_scan') return 'Tambahan poin dari transaksi kasir QR Member.';
  return 'Tambahan Fresh Poin dari belanja di Fresh Group.';
}

@Injectable()
export class AccountService {
  constructor(@Inject(DATABASE) private readonly db: Database) {}

  async profile(userId: string): Promise<{ member: MemberProfile }> {
    const result = await this.db.query<ProfileRow>(
      `SELECT u.id, u.full_name, u.member_code, u.phone_number, u.email, u.birth_date,
              u.points_balance, u.role, u.assigned_branch_id, u.tier, u.fresh_star, u.stamp,
              u.member_since,
              (SELECT COUNT(*)::int FROM user_vouchers uv
               WHERE uv.user_id = u.id AND uv.status = 'available') AS voucher_count,
              (SELECT COUNT(*)::int FROM user_routine_items uri
               WHERE uri.user_id = u.id) AS routine_item_count
       FROM users u
       WHERE u.id = $1`,
      [userId],
    );
    const member = result.rows[0];
    if (!member) {
      throw new NotFoundException({
        error: 'MEMBER_NOT_FOUND',
        message: 'Akun member tidak ditemukan.',
      });
    }

    const primaryAddrResult = await this.db.query<AddressRow>(
      `SELECT id, label, recipient_name, whatsapp, city, street_detail, is_primary
       FROM user_addresses
       WHERE user_id = $1
       ORDER BY is_primary DESC, created_at ASC
       LIMIT 1`,
      [userId],
    );

    return {
      member: {
        id: member.id,
        full_name: member.full_name,
        member_code: member.member_code,
        phone_number: member.phone_number,
        phone_masked: maskPhone(member.phone_number),
        email: member.email ?? '',
        birth_date: member.birth_date ? new Date(member.birth_date).toISOString().slice(0, 10) : '',
        points_balance: member.points_balance,
        role: member.role,
        assigned_branch_id: member.assigned_branch_id,
        tier: normalizeTier(member.tier),
        fresh_star: member.fresh_star,
        stamp: member.stamp,
        member_since: new Date(member.member_since).toISOString().slice(0, 10),
        voucher_count: member.voucher_count,
        routine_item_count: member.routine_item_count,
        primary_address: primaryAddrResult.rows[0] ? toAddress(primaryAddrResult.rows[0]) : null,
      },
    };
  }

  async updateProfile(
    userId: string,
    input: UpdateProfileInput,
  ): Promise<{ member: MemberProfile }> {
    await this.db.withTransaction(async (tx) => {
      const existing = await tx.query<{ id: string }>(
        'SELECT id FROM users WHERE id = $1 FOR UPDATE',
        [userId],
      );
      if (!existing.rows[0]) {
        throw new NotFoundException({
          error: 'MEMBER_NOT_FOUND',
          message: 'Akun member tidak ditemukan.',
        });
      }

      const duplicate = await tx.query<{ id: string }>(
        'SELECT id FROM users WHERE phone_number = $1 AND id <> $2',
        [input.phone_number, userId],
      );
      if (duplicate.rows[0]) {
        throw new ConflictException({
          error: 'PHONE_ALREADY_IN_USE',
          message: 'Nomor WhatsApp sudah terdaftar pada akun lain.',
        });
      }

      await tx.query(
        `UPDATE users
         SET full_name = $2,
             phone_number = $3,
             email = $4,
             birth_date = NULLIF($5, '')::date
         WHERE id = $1`,
        [userId, input.full_name, input.phone_number, input.email, input.birth_date],
      );
    });

    return this.profile(userId);
  }

  async updatePassword(userId: string, input: ChangePasswordInput): Promise<{ message: string }> {
    await this.db.withTransaction(async (tx) => {
      const existing = await tx.query<{ id: string }>(
        'SELECT id FROM users WHERE id = $1 FOR UPDATE',
        [userId],
      );
      if (!existing.rows[0]) {
        throw new NotFoundException({
          error: 'MEMBER_NOT_FOUND',
          message: 'Akun member tidak ditemukan.',
        });
      }

      const credRes = await tx.query<{ password_hash: string }>(
        'SELECT password_hash FROM user_credentials WHERE user_id = $1 FOR UPDATE',
        [userId],
      );
      const currentHash = credRes.rows[0]?.password_hash ?? null;

      if (currentHash && !verifyPassword(input.currentPassword, currentHash)) {
        throw new BadRequestException({
          error: 'INVALID_CURRENT_PASSWORD',
          message: 'Kata sandi saat ini tidak sesuai.',
        });
      }

      const nextHash = hashPassword(input.newPassword);
      await tx.query(
        `INSERT INTO user_credentials (user_id, password_hash, password_updated_at, updated_at)
         VALUES ($1, $2, NOW(), NOW())
         ON CONFLICT (user_id) DO UPDATE SET
           password_hash = EXCLUDED.password_hash,
           password_updated_at = NOW(),
           token_version = user_credentials.token_version + 1,
           failed_login_attempts = 0,
           locked_until = NULL,
           updated_at = NOW()`,
        [userId, nextHash],
      );
    });

    return { message: 'Kata sandi berhasil diperbarui.' };
  }

  async addresses(userId: string): Promise<{ addresses: MemberAddress[] }> {
    const result = await this.db.query<AddressRow>(
      `SELECT id, label, recipient_name, whatsapp, city, street_detail, is_primary
       FROM user_addresses
       WHERE user_id = $1
       ORDER BY is_primary DESC, created_at ASC`,
      [userId],
    );
    return {
      addresses: result.rows.map(toAddress),
    };
  }

  async createAddress(
    userId: string,
    input: UpsertAddressInput,
  ): Promise<{ address: MemberAddress; addresses: MemberAddress[] }> {
    const createdId = await this.db.withTransaction(async (tx) => {
      const countRes = await tx.query<{ total: number }>(
        'SELECT COUNT(*)::int AS total FROM user_addresses WHERE user_id = $1',
        [userId],
      );
      const shouldMakePrimary = (countRes.rows[0]?.total ?? 0) === 0 || Boolean(input.is_primary);
      if (shouldMakePrimary) {
        await tx.query('UPDATE user_addresses SET is_primary = FALSE WHERE user_id = $1', [userId]);
      }

      const inserted = await tx.query<{ id: string }>(
        `INSERT INTO user_addresses (
           user_id, label, recipient_name, whatsapp, city, street_detail, is_primary
         )
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         RETURNING id`,
        [
          userId,
          input.label,
          input.recipient_name,
          input.whatsapp,
          input.city,
          input.street_detail,
          shouldMakePrimary,
        ],
      );
      return inserted.rows[0]?.id ?? '';
    });

    const list = await this.addresses(userId);
    const created = list.addresses.find((item) => item.id === createdId) ?? list.addresses[0];
    if (!created) {
      throw new Error('Gagal membaca alamat yang baru disimpan.');
    }
    return { address: created, addresses: list.addresses };
  }

  async updateAddress(
    userId: string,
    addressId: string,
    input: UpsertAddressInput,
  ): Promise<{ address: MemberAddress; addresses: MemberAddress[] }> {
    await this.db.withTransaction(async (tx) => {
      const result = await tx.query<{ id: string }>(
        `UPDATE user_addresses
         SET label = $3,
             recipient_name = $4,
             whatsapp = $5,
             city = $6,
             street_detail = $7,
             updated_at = NOW()
         WHERE id = $1 AND user_id = $2
         RETURNING id`,
        [
          addressId,
          userId,
          input.label,
          input.recipient_name,
          input.whatsapp,
          input.city,
          input.street_detail,
        ],
      );
      if (!result.rows[0]) {
        throw new NotFoundException({
          error: 'ADDRESS_NOT_FOUND',
          message: 'Alamat tidak ditemukan.',
        });
      }
      if (input.is_primary) {
        await tx.query(
          'UPDATE user_addresses SET is_primary = (id = $2), updated_at = NOW() WHERE user_id = $1',
          [userId, addressId],
        );
      }
    });

    const list = await this.addresses(userId);
    const updated = list.addresses.find((item) => item.id === addressId) ?? list.addresses[0];
    if (!updated) {
      throw new NotFoundException({
        error: 'ADDRESS_NOT_FOUND',
        message: 'Alamat tidak ditemukan.',
      });
    }
    return { address: updated, addresses: list.addresses };
  }

  async setPrimaryAddress(
    userId: string,
    addressId: string,
  ): Promise<{ addresses: MemberAddress[] }> {
    await this.db.withTransaction(async (tx) => {
      const target = await tx.query<{ id: string }>(
        'SELECT id FROM user_addresses WHERE id = $1 AND user_id = $2 FOR UPDATE',
        [addressId, userId],
      );
      if (!target.rows[0]) {
        throw new NotFoundException({
          error: 'ADDRESS_NOT_FOUND',
          message: 'Alamat tidak ditemukan.',
        });
      }
      await tx.query(
        'UPDATE user_addresses SET is_primary = (id = $2), updated_at = NOW() WHERE user_id = $1',
        [userId, addressId],
      );
    });

    return this.addresses(userId);
  }

  async deleteAddress(userId: string, addressId: string): Promise<{ addresses: MemberAddress[] }> {
    await this.db.withTransaction(async (tx) => {
      const current = await tx.query<{ id: string; is_primary: boolean }>(
        `SELECT id, is_primary
         FROM user_addresses
         WHERE user_id = $1
         ORDER BY is_primary DESC, created_at ASC
         FOR UPDATE`,
        [userId],
      );
      const target = current.rows.find((row) => row.id === addressId);
      if (!target) {
        throw new NotFoundException({
          error: 'ADDRESS_NOT_FOUND',
          message: 'Alamat tidak ditemukan.',
        });
      }
      if (current.rows.length <= 1) {
        throw new ConflictException({
          error: 'LAST_ADDRESS_REQUIRED',
          message: 'Sisakan minimal satu alamat pengiriman pada akun Anda.',
        });
      }

      await tx.query('DELETE FROM user_addresses WHERE id = $1 AND user_id = $2', [
        addressId,
        userId,
      ]);

      if (target.is_primary) {
        const nextPrimary = current.rows.find((row) => row.id !== addressId);
        if (nextPrimary) {
          await tx.query(
            'UPDATE user_addresses SET is_primary = TRUE, updated_at = NOW() WHERE id = $1',
            [nextPrimary.id],
          );
        }
      }
    });

    return this.addresses(userId);
  }

  async vouchers(userId: string): Promise<{ vouchers: MemberVoucher[] }> {
    const result = await this.db.query<VoucherRow>(
      `SELECT v.id, v.code, v.title, v.description, v.discount_type, v.discount_value,
              v.min_purchase, v.valid_until, uv.status, uv.source, uv.used_at
       FROM user_vouchers uv
       JOIN vouchers v ON v.id = uv.voucher_id
       WHERE uv.user_id = $1
       ORDER BY uv.status, uv.claimed_at DESC, v.valid_until`,
      [userId],
    );

    return {
      vouchers: result.rows.map((row) => ({
        id: row.id,
        code: row.code,
        title: row.title,
        description: row.description,
        discount_type: row.discount_type,
        discount_value: toAmount(row.discount_value),
        min_purchase: toAmount(row.min_purchase),
        valid_until: toIso(row.valid_until),
        status: row.status,
        source: row.source === 'tukar_poin' ? 'tukar_poin' : 'bawaan',
        used_at: row.used_at ? toIso(row.used_at) : null,
      })),
    };
  }

  async availableVouchers(userId: string): Promise<{ vouchers: AvailablePromoVoucher[] }> {
    const result = await this.db.query<{
      id: string;
      code: string;
      title: string;
      description: string;
      discount_type: string;
      discount_value: string;
      min_purchase: string;
      quota: number;
      quota_used: number;
      valid_until: Date | string;
      claimed: boolean;
    }>(
      `SELECT v.id, v.code, v.title, v.description, v.discount_type, v.discount_value,
              v.min_purchase, v.quota, v.valid_until,
              GREATEST(COALESCE(uv_used.used_count, 0), COALESCE(ord.used_count, 0))::int AS quota_used,
              (uv_me.id IS NOT NULL) AS claimed
       FROM vouchers v
       LEFT JOIN user_vouchers uv_me ON uv_me.voucher_id = v.id AND uv_me.user_id = $1
       LEFT JOIN (
         SELECT voucher_id, COUNT(*) FILTER (WHERE status = 'used') AS used_count
         FROM user_vouchers
         GROUP BY voucher_id
       ) uv_used ON uv_used.voucher_id = v.id
       LEFT JOIN (
         SELECT voucher_id, COUNT(*) FILTER (WHERE order_status <> 'cancelled') AS used_count
         FROM orders
         WHERE voucher_id IS NOT NULL
         GROUP BY voucher_id
       ) ord ON ord.voucher_id = v.id
       WHERE v.is_active = TRUE
         AND v.valid_until > NOW()
         AND (v.points_cost IS NULL OR v.points_cost = 0)
         AND v.quota > 0
       ORDER BY claimed ASC, v.valid_until ASC`,
      [userId],
    );

    return {
      vouchers: result.rows.map((row) => ({
        id: row.id,
        code: row.code,
        title: row.title,
        description: row.description,
        discount_type: row.discount_type,
        discount_value: toAmount(row.discount_value),
        min_purchase: toAmount(row.min_purchase),
        quota: row.quota,
        quota_used: row.quota_used,
        valid_until: toIso(row.valid_until),
        claimed: row.claimed,
      })),
    };
  }

  async claimVoucher(
    userId: string,
    input: ClaimVoucherInput,
  ): Promise<{ voucher: MemberVoucher }> {
    const claimed = await this.db.withTransaction(async (tx) => {
      const voucherRes = await tx.query<{
        id: string;
        code: string;
        title: string;
        description: string;
        discount_type: string;
        discount_value: string;
        min_purchase: string;
        quota: number;
        points_cost: number | null;
        valid_until: Date | string;
        is_active: boolean;
      }>(
        `SELECT id, code, title, description, discount_type, discount_value,
                min_purchase, quota, points_cost, valid_until, is_active
         FROM vouchers
         WHERE UPPER(code) = $1
         FOR UPDATE`,
        [input.code],
      );
      const voucher = voucherRes.rows[0];
      if (!voucher) {
        throw new NotFoundException({
          error: 'VOUCHER_NOT_FOUND',
          message: `Voucher ${input.code} tidak ditemukan.`,
        });
      }
      if (!voucher.is_active) {
        throw new BadRequestException({
          error: 'VOUCHER_INACTIVE',
          message: 'Voucher ini sedang tidak aktif.',
        });
      }
      if (new Date(voucher.valid_until).getTime() <= Date.now()) {
        throw new BadRequestException({
          error: 'VOUCHER_EXPIRED',
          message: 'Masa berlaku voucher ini sudah berakhir.',
        });
      }
      if (voucher.points_cost !== null && voucher.points_cost > 0) {
        throw new BadRequestException({
          error: 'VOUCHER_REQUIRES_POINTS',
          message: 'Voucher ini hanya dapat ditukar dengan Fresh Poin.',
        });
      }
      if (voucher.quota <= 0) {
        throw new ConflictException({
          error: 'VOUCHER_QUOTA_EXHAUSTED',
          message: 'Kuota voucher ini sudah habis.',
        });
      }

      const existing = await tx.query<{ status: string; used_at: Date | string | null }>(
        `SELECT status, used_at FROM user_vouchers WHERE user_id = $1 AND voucher_id = $2`,
        [userId, voucher.id],
      );
      if (existing.rows[0]) {
        throw new ConflictException({
          error: 'VOUCHER_ALREADY_CLAIMED',
          message: 'Voucher ini sudah ada di dompet Anda.',
        });
      }

      await tx.query(
        `INSERT INTO user_vouchers (user_id, voucher_id, status, source)
         VALUES ($1, $2, 'available', 'bawaan')`,
        [userId, voucher.id],
      );

      return voucher;
    });

    return {
      voucher: {
        id: claimed.id,
        code: claimed.code,
        title: claimed.title,
        description: claimed.description,
        discount_type: claimed.discount_type,
        discount_value: toAmount(claimed.discount_value),
        min_purchase: toAmount(claimed.min_purchase),
        valid_until: toIso(claimed.valid_until),
        status: 'available',
        source: 'bawaan',
        used_at: null,
      },
    };
  }

  async points(
    userId: string,
  ): Promise<{ points_balance: number; mutations: PointMutationItem[] }> {
    const userRes = await this.db.query<{ points_balance: number }>(
      'SELECT points_balance FROM users WHERE id = $1',
      [userId],
    );
    const userRow = userRes.rows[0];
    if (!userRow) {
      throw new NotFoundException({
        error: 'MEMBER_NOT_FOUND',
        message: 'Akun member tidak ditemukan.',
      });
    }

    const ledgerRes = await this.db.query<PointLedgerRow>(
      `SELECT pl.id, pl.source, pl.delta_points, pl.balance_after, pl.title, pl.description,
              pl.created_at, o.order_number
       FROM point_ledgers pl
       LEFT JOIN orders o ON o.id = pl.order_id
       WHERE pl.user_id = $1
       ORDER BY pl.created_at DESC
       LIMIT 50`,
      [userId],
    );

    return {
      points_balance: userRow.points_balance,
      mutations: ledgerRes.rows.map((row) => ({
        id: row.id,
        type: row.delta_points >= 0 ? 'earn' : 'redeem',
        amount: Math.abs(row.delta_points),
        title: defaultLedgerTitle(row),
        description: defaultLedgerDescription(row),
        created_at: toIso(row.created_at),
      })),
    };
  }

  async redeemPoints(
    userId: string,
    input: RedeemPointsInput,
  ): Promise<{
    points_balance: number;
    voucher: MemberVoucher;
    mutation: PointMutationItem;
  }> {
    const reward = SERVER_REWARD_CATALOG.find((item) => item.id === input.reward_id);
    if (!reward) {
      throw new BadRequestException({
        error: 'REWARD_NOT_FOUND',
        message: 'Pilihan hadiah penukaran poin tidak ditemukan.',
      });
    }

    return this.db.withTransaction(async (tx) => {
      const userRes = await tx.query<{ points_balance: number }>(
        'SELECT points_balance FROM users WHERE id = $1 FOR UPDATE',
        [userId],
      );
      const member = userRes.rows[0];
      if (!member) {
        throw new NotFoundException({
          error: 'MEMBER_NOT_FOUND',
          message: 'Akun member tidak ditemukan.',
        });
      }
      if (member.points_balance < reward.pointsCost) {
        throw new BadRequestException({
          error: 'INSUFFICIENT_POINTS',
          message: 'Saldo Fresh Poin Anda belum mencukupi untuk penukaran ini.',
        });
      }

      const nextBalance = member.points_balance - reward.pointsCost;
      await tx.query('UPDATE users SET points_balance = $1 WHERE id = $2', [nextBalance, userId]);

      const suffix = `${randomInt(1000, 10000)}${Date.now().toString(36).slice(-2).toUpperCase()}`;
      const voucherCode = `${reward.codePrefix}-${suffix}`;

      const voucherRes = await tx.query<{
        id: string;
        code: string;
        title: string;
        description: string;
        discount_type: string;
        discount_value: string;
        min_purchase: string;
        valid_until: Date | string;
      }>(
        `INSERT INTO vouchers (
           code, title, description, discount_type, discount_value, min_purchase,
           quota, valid_until, is_active
         )
         VALUES ($1, $2, $3, $4, $5, $6, 1, NOW() + INTERVAL '30 days', TRUE)
         RETURNING id, code, title, description, discount_type, discount_value, min_purchase, valid_until`,
        [voucherCode, reward.title, reward.description, reward.kind, reward.value, reward.minSpend],
      );
      const createdVoucher = voucherRes.rows[0];
      if (!createdVoucher) {
        throw new Error('Gagal membuat voucher penukaran poin.');
      }

      await tx.query(
        `INSERT INTO user_vouchers (user_id, voucher_id, status, source)
         VALUES ($1, $2, 'available', 'tukar_poin')`,
        [userId, createdVoucher.id],
      );

      const ledgerTitle = `Tukar Poin · ${reward.title}`;
      const ledgerDesc = `Voucher ${voucherCode} ditambahkan ke Dompet Voucher.`;
      const ledgerRes = await tx.query<{ id: string; created_at: Date | string }>(
        `INSERT INTO point_ledgers (
           user_id, order_id, source, delta_points, balance_after, title, description
         )
         VALUES ($1, NULL, 'redemption', $2, $3, $4, $5)
         RETURNING id, created_at`,
        [userId, -reward.pointsCost, nextBalance, ledgerTitle, ledgerDesc],
      );
      const ledger = ledgerRes.rows[0];
      if (!ledger) {
        throw new Error('Gagal mencatat mutasi penukaran poin.');
      }

      return {
        points_balance: nextBalance,
        voucher: {
          id: createdVoucher.id,
          code: createdVoucher.code,
          title: createdVoucher.title,
          description: createdVoucher.description,
          discount_type: createdVoucher.discount_type,
          discount_value: toAmount(createdVoucher.discount_value),
          min_purchase: toAmount(createdVoucher.min_purchase),
          valid_until: toIso(createdVoucher.valid_until),
          status: 'available',
          source: 'tukar_poin',
          used_at: null,
        },
        mutation: {
          id: ledger.id,
          type: 'redeem',
          amount: reward.pointsCost,
          title: ledgerTitle,
          description: ledgerDesc,
          created_at: toIso(ledger.created_at),
        },
      };
    });
  }

  async claimMission(userId: string, input: ClaimMissionInput): Promise<MissionClaimResponse> {
    const missionId = input.mission_id.trim();
    const rewardPoints = 500;
    const ledgerTitle = input.title?.trim() || `Klaim Misi · ${missionId}`;
    const ledgerMarker = `[mission:${missionId}]`;

    return this.db.withTransaction(async (tx) => {
      const userRes = await tx.query<{ points_balance: number }>(
        'SELECT points_balance FROM users WHERE id = $1 FOR UPDATE',
        [userId],
      );
      const member = userRes.rows[0];
      if (!member) {
        throw new NotFoundException({
          error: 'MEMBER_NOT_FOUND',
          message: 'Akun member tidak ditemukan.',
        });
      }

      const existingClaim = await tx.query<{ id: string }>(
        `SELECT id FROM point_ledgers
         WHERE user_id = $1 AND order_id IS NULL AND description LIKE $2
         LIMIT 1`,
        [userId, `%${ledgerMarker}%`],
      );
      if (existingClaim.rows[0]) {
        throw new ConflictException({
          error: 'MISSION_ALREADY_CLAIMED',
          message: 'Hadiah misi ini sudah pernah diklaim pada akun Anda.',
        });
      }

      const nextBalance = member.points_balance + rewardPoints;
      await tx.query('UPDATE users SET points_balance = $1 WHERE id = $2', [nextBalance, userId]);

      const ledgerDesc = `Bonus penyelesaian misi belanja Fresh Swalayan ${ledgerMarker}`;
      const ledgerRes = await tx.query<{ id: string; created_at: Date | string }>(
        `INSERT INTO point_ledgers (
           user_id, order_id, source, delta_points, balance_after, title, description
         )
         VALUES ($1, NULL, 'online_order', $2, $3, $4, $5)
         RETURNING id, created_at`,
        [userId, rewardPoints, nextBalance, ledgerTitle, ledgerDesc],
      );
      const ledger = ledgerRes.rows[0];
      if (!ledger) {
        throw new Error('Gagal mencatat klaim poin misi.');
      }

      return {
        points_balance: nextBalance,
        claimed_points: rewardPoints,
        mission_id: missionId,
        mutation: {
          id: ledger.id,
          type: 'earn',
          amount: rewardPoints,
          title: ledgerTitle,
          description: 'Bonus penyelesaian misi belanja Fresh Swalayan.',
          created_at: toIso(ledger.created_at),
        },
      };
    });
  }

  async receipts(userId: string): Promise<{ receipts: StoreReceipt[] }> {
    const receiptResult = await this.db.query<ReceiptRow>(
      `SELECT r.id, r.receipt_number, b.name AS branch_name, r.total_amount,
              r.points_earned, r.purchased_at
       FROM store_receipts r
       JOIN branches b ON b.id = r.branch_id
       WHERE r.user_id = $1
       ORDER BY r.purchased_at DESC`,
      [userId],
    );

    const rows = receiptResult.rows;
    const itemsByReceipt = new Map<string, StoreReceiptItem[]>();
    if (rows.length > 0) {
      const placeholders = rows.map((_, index) => `$${index + 1}`).join(', ');
      const itemResult = await this.db.query<ReceiptItemRow>(
        `SELECT ri.receipt_id, ri.product_id, p.name, ri.qty, ri.unit_price
         FROM store_receipt_items ri
         JOIN products p ON p.id = ri.product_id
         WHERE ri.receipt_id IN (${placeholders})
         ORDER BY p.name`,
        rows.map((row) => row.id),
      );
      for (const item of itemResult.rows) {
        const list = itemsByReceipt.get(item.receipt_id) ?? [];
        list.push({
          product_id: item.product_id,
          name: item.name,
          qty: item.qty,
          unit_price: toAmount(item.unit_price),
        });
        itemsByReceipt.set(item.receipt_id, list);
      }
    }

    return {
      receipts: rows.map((row) => ({
        id: row.id,
        receipt_number: row.receipt_number,
        branch_name: row.branch_name,
        total_amount: toAmount(row.total_amount),
        points_earned: row.points_earned,
        purchased_at: toIso(row.purchased_at),
        items: itemsByReceipt.get(row.id) ?? [],
      })),
    };
  }

  async routineItems(userId: string, branchId?: string): Promise<{ items: RoutineItem[] }> {
    const result = await this.db.query<{
      id: string;
      product_id: string;
      sku: string;
      name: string;
      category: string;
      unit: string;
      image_url: string;
      default_qty: number;
      notes: string | null;
      is_favorite: boolean;
      order_count: number;
      last_ordered_at: Date | string;
      base_price: string | null;
      promo_price: string | null;
      stock_qty: number | null;
      is_available: boolean | null;
    }>(
      `SELECT uri.id, uri.product_id, p.sku, p.name, p.category, p.unit, p.image_url,
              uri.default_qty, uri.notes, uri.is_favorite, uri.order_count, uri.last_ordered_at,
              bi.base_price, bi.promo_price, bi.stock_qty, bi.is_available
       FROM user_routine_items uri
       JOIN products p ON p.id = uri.product_id
       LEFT JOIN branch_inventories bi
         ON bi.product_id = uri.product_id AND bi.branch_id = $2::uuid
       WHERE uri.user_id = $1
       ORDER BY uri.is_favorite DESC, uri.order_count DESC, uri.last_ordered_at DESC`,
      [userId, branchId ?? null],
    );

    return {
      items: result.rows.map((row) => {
        const basePrice = row.base_price !== null ? toAmount(row.base_price) : null;
        const promoPrice = row.promo_price !== null ? toAmount(row.promo_price) : null;
        const effectivePrice = promoPrice ?? basePrice;
        const stockQty = row.stock_qty ?? 0;
        const isAvailable = Boolean(row.is_available) && stockQty > 0;
        return {
          id: row.id,
          product_id: row.product_id,
          sku: row.sku,
          name: row.name,
          category: row.category,
          unit: row.unit,
          image_url: row.image_url,
          default_qty: row.default_qty,
          notes: row.notes,
          is_favorite: row.is_favorite,
          order_count: row.order_count,
          last_ordered_at: toIso(row.last_ordered_at),
          base_price: basePrice,
          promo_price: promoPrice,
          effective_price: effectivePrice,
          stock_qty: stockQty,
          is_available: isAvailable,
        };
      }),
    };
  }

  async createRoutineItem(
    userId: string,
    input: CreateRoutineItemInput,
  ): Promise<{ item: RoutineItem }> {
    const productExists = await this.db.query<{ id: string }>(
      'SELECT id FROM products WHERE id = $1',
      [input.product_id],
    );
    if (!productExists.rows[0]) {
      throw new NotFoundException({
        error: 'PRODUCT_NOT_FOUND',
        message: 'Produk tidak ditemukan di katalog master.',
      });
    }

    const upserted = await this.db.query<{ id: string }>(
      `INSERT INTO user_routine_items (
         user_id, product_id, default_qty, notes, is_favorite, order_count, last_ordered_at, updated_at
       )
       VALUES ($1, $2, $3, $4, $5, 1, NOW(), NOW())
       ON CONFLICT (user_id, product_id) DO UPDATE SET
         default_qty = EXCLUDED.default_qty,
         notes = COALESCE(EXCLUDED.notes, user_routine_items.notes),
         is_favorite = EXCLUDED.is_favorite,
         updated_at = NOW()
       RETURNING id`,
      [userId, input.product_id, input.default_qty, input.notes ?? null, input.is_favorite],
    );

    const { items } = await this.routineItems(userId);
    const created = items.find((item) => item.id === upserted.rows[0]?.id);
    if (!created) {
      throw new NotFoundException({
        error: 'ROUTINE_ITEM_NOT_FOUND',
        message: 'Item rutin tidak ditemukan setelah disimpan.',
      });
    }
    return { item: created };
  }

  async updateRoutineItem(
    userId: string,
    itemId: string,
    input: UpdateRoutineItemInput,
  ): Promise<{ item: RoutineItem }> {
    const current = await this.db.query<{
      id: string;
      default_qty: number;
      notes: string | null;
      is_favorite: boolean;
    }>(
      `SELECT id, default_qty, notes, is_favorite
       FROM user_routine_items
       WHERE id = $1 AND user_id = $2`,
      [itemId, userId],
    );
    const existing = current.rows[0];
    if (!existing) {
      throw new NotFoundException({
        error: 'ROUTINE_ITEM_NOT_FOUND',
        message: 'Item belanja rutin tidak ditemukan.',
      });
    }

    await this.db.query(
      `UPDATE user_routine_items
       SET default_qty = $3,
           notes = $4,
           is_favorite = $5,
           updated_at = NOW()
       WHERE id = $1 AND user_id = $2`,
      [
        itemId,
        userId,
        input.default_qty ?? existing.default_qty,
        input.notes !== undefined ? input.notes : existing.notes,
        input.is_favorite ?? existing.is_favorite,
      ],
    );

    const { items } = await this.routineItems(userId);
    const updated = items.find((item) => item.id === itemId);
    if (!updated) {
      throw new NotFoundException({
        error: 'ROUTINE_ITEM_NOT_FOUND',
        message: 'Item belanja rutin tidak ditemukan.',
      });
    }
    return { item: updated };
  }

  async deleteRoutineItem(userId: string, itemId: string): Promise<{ deleted: true }> {
    const deleted = await this.db.query<{ id: string }>(
      `DELETE FROM user_routine_items
       WHERE id = $1 AND user_id = $2
       RETURNING id`,
      [itemId, userId],
    );
    if (!deleted.rows[0]) {
      throw new NotFoundException({
        error: 'ROUTINE_ITEM_NOT_FOUND',
        message: 'Item belanja rutin tidak ditemukan.',
      });
    }
    return { deleted: true };
  }
}
