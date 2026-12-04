import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { DATABASE, type Database } from '../database/database.types.js';

interface ProfileRow {
  id: string;
  full_name: string;
  member_code: string;
  phone_number: string;
  points_balance: number;
  tier: string;
  fresh_star: number;
  stamp: number;
  member_since: Date | string;
  voucher_count: number;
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

export interface MemberProfile {
  id: string;
  full_name: string;
  member_code: string;
  phone_masked: string;
  points_balance: number;
  tier: string;
  fresh_star: number;
  stamp: number;
  member_since: string;
  voucher_count: number;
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

@Injectable()
export class AccountService {
  constructor(@Inject(DATABASE) private readonly db: Database) {}

  async profile(userId: string): Promise<{ member: MemberProfile }> {
    const result = await this.db.query<ProfileRow>(
      `SELECT u.id, u.full_name, u.member_code, u.phone_number, u.points_balance,
              u.tier, u.fresh_star, u.stamp, u.member_since,
              (SELECT COUNT(*)::int FROM user_vouchers uv
               WHERE uv.user_id = u.id AND uv.status = 'available') AS voucher_count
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

    return {
      member: {
        id: member.id,
        full_name: member.full_name,
        member_code: member.member_code,
        phone_masked: maskPhone(member.phone_number),
        points_balance: member.points_balance,
        tier: normalizeTier(member.tier),
        fresh_star: member.fresh_star,
        stamp: member.stamp,
        member_since: new Date(member.member_since).toISOString().slice(0, 10),
        voucher_count: member.voucher_count,
      },
    };
  }

  async vouchers(userId: string): Promise<{ vouchers: MemberVoucher[] }> {
    const result = await this.db.query<VoucherRow>(
      `SELECT v.id, v.code, v.title, v.description, v.discount_type, v.discount_value,
              v.min_purchase, v.valid_until, uv.status
       FROM user_vouchers uv
       JOIN vouchers v ON v.id = uv.voucher_id
       WHERE uv.user_id = $1
       ORDER BY uv.status, v.valid_until`,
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
      })),
    };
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
}
