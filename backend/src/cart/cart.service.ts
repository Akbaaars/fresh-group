import { BadRequestException, Inject, Injectable } from '@nestjs/common';
import type { AuthUser } from '../auth/auth-user.js';
import { DATABASE, type Database, type Queryable } from '../database/database.types.js';
import type { CartItemInput } from './cart.schema.js';

interface CartRow {
  product_id: string;
  qty: number;
  branch_id: string | null;
  updated_at: Date | string;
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
        const foundResult = await tx.query<{ id: string }>(
          'SELECT id FROM products WHERE id = ANY($1::uuid[])',
          [productIds],
        );
        const knownIds = new Set(foundResult.rows.map((row) => row.id));
        const missingIds = productIds.filter((id) => !knownIds.has(id));
        if (missingIds.length > 0) {
          throw new BadRequestException({
            error: 'PRODUCT_NOT_FOUND',
            message: `Produk ${missingIds.join(', ')} tidak ditemukan. Muat ulang katalog untuk melihat produk terbaru.`,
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
