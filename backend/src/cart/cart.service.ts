import { BadRequestException, Inject, Injectable } from '@nestjs/common';
import type { AuthUser } from '../auth/auth-user.js';
import { DATABASE, type Database, type Queryable } from '../database/database.types.js';
import { formatRupiah } from '../orders/pricing.js';
import type { CartItemInput } from './cart.schema.js';

interface CartRow {
  product_id: string;
  qty: number;
  branch_id: string | null;
  updated_at: Date | string;
}

interface ProductCartMetaRow {
  id: string;
  is_tebus_murah: boolean;
  tebus_murah_min_spend: string | number | null;
}

interface BranchPriceRow {
  product_id: string;
  unit_price: string | number;
}

interface TebusRuleRow {
  product_id: string;
  required_min_spend: string | number;
}

export interface CartItemResponse {
  product_id: string;
  qty: number;
}

export interface CartResponse {
  items: CartItemResponse[];
  updated_at: string | null;
  branch_id?: string;
}

function toIso(value: Date | string): string {
  return (value instanceof Date ? value : new Date(value)).toISOString();
}

@Injectable()
export class CartService {
  constructor(@Inject(DATABASE) private readonly db: Database) {}

  get(user: AuthUser): Promise<CartResponse> {
    return this.read(this.db, user.userId);
  }

  async replace(
    user: AuthUser,
    items: readonly CartItemInput[],
    branchId: string | null = null,
  ): Promise<CartResponse> {
    const productIds = items.map((item) => item.product_id);

    return this.db.withTransaction(async (tx) => {
      if (branchId && items.length > 0) {
        const branchRes = await tx.query<{ id: string }>(
          'SELECT id FROM branches WHERE id = $1 AND is_active = TRUE',
          [branchId],
        );
        if (!branchRes.rows[0]) {
          throw new BadRequestException({
            error: 'BRANCH_NOT_FOUND',
            message: 'Cabang yang dipilih tidak ditemukan atau sedang nonaktif.',
          });
        }
      }

      if (productIds.length > 0) {
        const foundResult = await tx.query<ProductCartMetaRow>(
          `SELECT id, is_tebus_murah, tebus_murah_min_spend
           FROM products
           WHERE id = ANY($1::uuid[])`,
          [productIds],
        );
        const productById = new Map(foundResult.rows.map((row) => [row.id, row]));
        const missingIds = productIds.filter((id) => !productById.has(id));
        if (missingIds.length > 0) {
          throw new BadRequestException({
            error: 'PRODUCT_NOT_FOUND',
            message: `Produk ${missingIds.join(', ')} tidak ditemukan. Muat ulang katalog untuk melihat produk terbaru.`,
          });
        }

        const branchPriceByProduct = new Map<string, number>();
        const tebusOverrideMinSpend = new Map<string, number>();

        if (branchId) {
          const invResult = await tx.query<BranchPriceRow>(
            `SELECT product_id, COALESCE(promo_price, base_price) AS unit_price
             FROM branch_inventories
             WHERE branch_id = $1 AND product_id = ANY($2::uuid[])`,
            [branchId, productIds],
          );
          for (const row of invResult.rows) {
            branchPriceByProduct.set(row.product_id, Number(row.unit_price));
          }

          const tebusResult = await tx.query<TebusRuleRow>(
            `SELECT product_id, required_min_spend
             FROM tebus_murah_items
             WHERE is_active = TRUE
               AND (branch_id = $1 OR branch_id IS NULL)
               AND product_id = ANY($2::uuid[])
             ORDER BY branch_id NULLS LAST`,
            [branchId, productIds],
          );
          for (const row of tebusResult.rows) {
            if (!tebusOverrideMinSpend.has(row.product_id)) {
              tebusOverrideMinSpend.set(row.product_id, Number(row.required_min_spend));
            }
          }
        }

        let tebusProductCount = 0;
        let tebusTotalQty = 0;
        let tebusThreshold = 0;
        let regularSubtotal = 0;

        for (const item of items) {
          const meta = productById.get(item.product_id);
          if (!meta) continue;
          const overrideMin = tebusOverrideMinSpend.get(item.product_id);
          const isTebus = overrideMin !== undefined || meta.is_tebus_murah;
          if (isTebus) {
            tebusProductCount += 1;
            tebusTotalQty += item.qty;
            const minSpend =
              overrideMin ??
              (meta.tebus_murah_min_spend !== null ? Number(meta.tebus_murah_min_spend) : 0);
            tebusThreshold = Math.max(tebusThreshold, minSpend);
          } else {
            const unitPrice = branchPriceByProduct.get(item.product_id) ?? 0;
            regularSubtotal += unitPrice * item.qty;
          }
        }

        if (tebusProductCount > 1 || tebusTotalQty > 1) {
          throw new BadRequestException({
            error: 'TEBUS_MURAH_MAX_LIMIT',
            message: 'Promo Tebus Murah hanya berlaku maksimal 1 barang per transaksi',
          });
        }

        if (tebusProductCount > 0 && regularSubtotal < tebusThreshold) {
          throw new BadRequestException({
            error: 'TEBUS_MURAH_MIN_SPEND',
            message: `Tebus Murah butuh belanja non-Tebus minimal ${formatRupiah(tebusThreshold)}.`,
          });
        }
      }

      await tx.query('DELETE FROM member_cart_items WHERE member_id = $1', [user.userId]);

      for (const item of items) {
        await tx.query(
          'INSERT INTO member_cart_items (member_id, product_id, qty, branch_id) VALUES ($1, $2, $3, $4)',
          [user.userId, item.product_id, item.qty, branchId],
        );
      }

      return this.read(tx, user.userId);
    });
  }

  private async read(queryable: Queryable, memberId: string): Promise<CartResponse> {
    const result = await queryable.query<CartRow>(
      `SELECT product_id, qty, branch_id, updated_at
       FROM member_cart_items
       WHERE member_id = $1
       ORDER BY product_id`,
      [memberId],
    );
    const rows = result.rows;

    let updatedAt: string | null = null;
    let storedBranchId: string | null = null;
    for (const row of rows) {
      const iso = toIso(row.updated_at);
      if (updatedAt === null || iso > updatedAt) {
        updatedAt = iso;
      }
      if (storedBranchId === null && row.branch_id) {
        storedBranchId = row.branch_id;
      }
    }

    return {
      items: rows.map((row) => ({ product_id: row.product_id, qty: row.qty })),
      updated_at: updatedAt,
      ...(storedBranchId ? { branch_id: storedBranchId } : {}),
    };
  }
}
