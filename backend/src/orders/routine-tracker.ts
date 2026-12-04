import type { Queryable } from '../database/database.types.js';

/**
 * Memperbarui counter pesanan rutin pelanggan saat pesanan berstatus completed.
 * Jika produk belum ada di daftar rutin, item dicatat otomatis dengan order_count = 1.
 */
export async function incrementRoutineItemsForCompletedOrder(
  tx: Queryable,
  orderId: string,
  userId: string,
): Promise<void> {
  await tx.query(
    `INSERT INTO user_routine_items (
       user_id, product_id, default_qty, notes, is_favorite, order_count, last_ordered_at, updated_at
     )
     SELECT $1, oi.product_id, LEAST(99, GREATEST(1, oi.qty)), oi.notes, FALSE, 1, NOW(), NOW()
     FROM order_items oi
     WHERE oi.order_id = $2
     ON CONFLICT (user_id, product_id) DO UPDATE SET
       order_count = user_routine_items.order_count + 1,
       last_ordered_at = NOW(),
       updated_at = NOW()`,
    [userId, orderId],
  );
}
