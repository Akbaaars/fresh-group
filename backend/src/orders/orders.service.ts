import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import type { AuthUser } from '../auth/auth-user.js';
import { DATABASE, type Database, type Queryable } from '../database/database.types.js';
import type {
  CancelOrderInput,
  CreateOrderInput,
  DeliveryScheduleType,
  ReviewOrderInput,
} from './orders.schema.js';
import {
  calculateOrderTotals,
  isWeekendWib,
  OrderRuleError,
  type OrderTotals,
  type PricingInput,
  type PricingItem,
  type PricingVoucher,
} from './pricing.js';

interface MemberRow {
  id: string;
  role: string;
  points_balance: number;
}

interface BranchRow {
  id: string;
  branch_code: string;
  name: string;
  free_shipping_min: string;
  delivery_fee: string;
  safety_stock_buffer: number;
  is_online_open: boolean;
}

interface InventoryRow {
  product_id: string;
  name: string;
  base_price: string;
  promo_price: string | null;
  stock_qty: number;
  is_available: boolean;
  is_tebus_murah: boolean;
  tebus_murah_min_spend: string | null;
}

interface VoucherRow {
  id: string;
  code: string;
  discount_type: 'fixed' | 'percentage' | 'free_shipping';
  discount_value: string;
  min_purchase: string;
  quota: number;
  valid_until: string | Date;
  is_active: boolean;
}

interface OrderRow {
  id: string;
  order_number: string;
  idempotency_key: string;
  user_id: string;
  branch_id: string;
  courier_id: string | null;
  fulfillment_type: 'delivery' | 'pickup';
  delivery_address: string | null;
  delivery_slot: string;
  delivery_schedule_type: DeliveryScheduleType;
  delivery_custom_time: string | null;
  subtotal: string;
  discount_amount: string;
  points_redeemed: number;
  shipping_fee: string;
  grand_total: string;
  points_earned: number;
  payment_method: string;
  payment_status: string;
  order_status: string;
  pos_sync_status: string;
  voucher_id?: string | null;
  cancellation_reason?: string | null;
  cancellation_note?: string | null;
  cancelled_at?: Date | string | null;
  delivery_proof_url?: string | null;
  created_at: Date | string;
}

interface ReplayOrderRow extends OrderRow {
  points_balance: number;
}

interface OrderHistoryRow extends OrderRow {
  branch_name: string;
  review_rating?: number | null;
  review_comment?: string | null;
  review_created_at?: Date | string | null;
}

interface OrderItemWithIdRow extends OrderItemRow {
  order_id: string;
}

interface OrderItemRow {
  product_id: string;
  name: string;
  qty: number;
  unit_price: string;
  notes: string | null;
}

interface SequenceRow {
  seq: string;
}

export interface OrderResponseItem {
  product_id: string;
  name: string;
  qty: number;
  unit_price: number;
  notes: string | null;
}

export interface OrderReviewInfo {
  rating: number;
  comment: string;
  created_at: string;
}

export interface OrderReviewResponse {
  order_id: string;
  review: OrderReviewInfo;
}

export type OrderHistoryItem = OrderResponse['order'] & {
  branch_name: string;
};

export interface OrderHistoryResponse {
  orders: OrderHistoryItem[];
  member: { points_balance: number };
}

export interface OrderResponse {
  order: {
    id: string;
    order_number: string;
    branch_id: string;
    courier_id: string | null;
    fulfillment_type: 'delivery' | 'pickup';
    delivery_address: string | null;
    delivery_slot: string;
    delivery_schedule_type: DeliveryScheduleType;
    delivery_custom_time: string | null;
    subtotal: number;
    discount_amount: number;
    points_redeemed: number;
    shipping_fee: number;
    grand_total: number;
    points_earned: number;
    payment_method: string;
    payment_status: string;
    order_status: string;
    pos_sync_status: string;
    cancellation_reason?: string | null;
    cancellation_note?: string | null;
    cancelled_at?: string | null;
    delivery_proof_url?: string | null;
    review?: OrderReviewInfo | null;
    created_at: string;
    items: OrderResponseItem[];
  };
  member: { points_balance: number };
  idempotent_replay?: true;
}

function readAmount(value: string | number, field: string): number {
  const amount = Number(value);
  if (!Number.isFinite(amount) || amount < 0) {
    throw new Error(`Nilai ${field} dari database tidak valid.`);
  }
  return Math.round(amount);
}

function normalizeNotes(notes: string | undefined): string | null {
  const trimmed = notes?.trim();
  return trimmed ? trimmed : null;
}

function wibDatePart(now: Date): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now);
  const valueOf = (type: string): string => parts.find((part) => part.type === type)?.value ?? '';

  return `${valueOf('year')}${valueOf('month')}${valueOf('day')}`;
}

function isUniqueViolation(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    (error as { code?: unknown }).code === '23505'
  );
}

@Injectable()
export class OrdersService {
  constructor(@Inject(DATABASE) private readonly db: Database) {}

  async create(
    user: AuthUser,
    idempotencyKey: string,
    input: CreateOrderInput,
  ): Promise<OrderResponse> {
    const replay = await this.findReplay(user, idempotencyKey);
    if (replay) {
      return replay;
    }

    try {
      return await this.db.withTransaction((tx) =>
        this.createInTransaction(tx, user, idempotencyKey, input),
      );
    } catch (error) {
      if (isUniqueViolation(error)) {
        const concurrentReplay = await this.findReplay(user, idempotencyKey);
        if (concurrentReplay) {
          return concurrentReplay;
        }
      }
      throw error;
    }
  }

  async simulatePay(user: AuthUser, orderId: string): Promise<OrderResponse> {
    return this.db.withTransaction(async (tx) => {
      const orderResult = await tx.query<OrderRow>(
        `SELECT * FROM orders WHERE id = $1 FOR UPDATE`,
        [orderId],
      );
      const order = orderResult.rows[0];
      if (!order) {
        throw new NotFoundException({
          error: 'ORDER_NOT_FOUND',
          message: 'Pesanan tidak ditemukan.',
        });
      }
      if (order.user_id !== user.userId) {
        throw new ForbiddenException({
          error: 'ORDER_FORBIDDEN',
          message: 'Anda tidak memiliki akses pada pesanan ini.',
        });
      }
      if (order.payment_method !== 'QRIS' && order.payment_method !== 'VA') {
        throw new BadRequestException({
          error: 'PAYMENT_METHOD_NOT_SIMULATABLE',
          message: 'Simulasi pembayaran hanya berlaku untuk metode QRIS atau Virtual Account.',
        });
      }
      if (order.order_status === 'cancelled') {
        throw new ConflictException({
          error: 'ORDER_CANCELLED',
          message: 'Pesanan yang sudah dibatalkan tidak dapat dibayar.',
        });
      }
      if (order.payment_status !== 'pending' && order.payment_status !== 'unpaid') {
        throw new ConflictException({
          error: 'ORDER_ALREADY_PAID',
          message: 'Pembayaran pesanan ini sudah terverifikasi.',
        });
      }

      const updatedResult = await tx.query<OrderRow>(
        `UPDATE orders
         SET payment_status = 'paid',
             order_status = CASE WHEN order_status = 'pending' THEN 'confirmed' ELSE order_status END
         WHERE id = $1
         RETURNING *`,
        [order.id],
      );
      const updated = updatedResult.rows[0] ?? order;

      await tx.query(
        `INSERT INTO order_status_events (order_id, status, note)
         VALUES ($1, 'confirmed', $2)`,
        [order.id, `Pembayaran ${order.payment_method} terverifikasi dan pesanan dikonfirmasi.`],
      );

      const itemsResult = await tx.query<OrderItemRow>(
        `SELECT oi.product_id, p.name, oi.qty, oi.unit_price, oi.notes
         FROM order_items oi
         JOIN products p ON p.id = oi.product_id
         WHERE oi.order_id = $1
         ORDER BY p.name`,
        [order.id],
      );

      const memberResult = await tx.query<{ points_balance: number }>(
        'SELECT points_balance FROM users WHERE id = $1',
        [user.userId],
      );

      return this.toResponse(
        updated,
        itemsResult.rows,
        memberResult.rows[0]?.points_balance ?? 0,
        false,
      );
    });
  }

  async cancelOrder(
    user: AuthUser,
    orderId: string,
    input: CancelOrderInput,
  ): Promise<OrderResponse> {
    return this.db.withTransaction(async (tx) => {
      const memberResult = await tx.query<{ points_balance: number }>(
        'SELECT points_balance FROM users WHERE id = $1 FOR UPDATE',
        [user.userId],
      );
      const member = memberResult.rows[0];
      if (!member) {
        throw new UnauthorizedException({
          error: 'INVALID_SESSION',
          message: 'Sesi pengguna tidak valid. Silakan login ulang.',
        });
      }

      const orderResult = await tx.query<OrderRow>(
        `SELECT * FROM orders WHERE id = $1 FOR UPDATE`,
        [orderId],
      );
      const order = orderResult.rows[0];
      if (!order) {
        throw new NotFoundException({
          error: 'ORDER_NOT_FOUND',
          message: 'Pesanan tidak ditemukan.',
        });
      }
      if (order.user_id !== user.userId) {
        throw new ForbiddenException({
          error: 'ORDER_FORBIDDEN',
          message: 'Anda tidak memiliki akses pada pesanan ini.',
        });
      }
      if (
        order.order_status !== 'pending' &&
        order.order_status !== 'confirmed' &&
        order.order_status !== 'received'
      ) {
        throw new ConflictException({
          error: 'ORDER_CANNOT_BE_CANCELLED',
          message: 'Pesanan yang sudah diproses atau selesai tidak dapat dibatalkan.',
        });
      }

      const itemsResult = await tx.query<OrderItemRow>(
        `SELECT oi.product_id, p.name, oi.qty, oi.unit_price, oi.notes
         FROM order_items oi
         JOIN products p ON p.id = oi.product_id
         WHERE oi.order_id = $1
         ORDER BY p.name`,
        [order.id],
      );

      for (const item of itemsResult.rows) {
        await tx.query(
          `UPDATE branch_inventories
           SET stock_qty = stock_qty + $3,
               is_available = (stock_qty + $3) > 0,
               updated_at = NOW()
           WHERE branch_id = $1 AND product_id = $2`,
          [order.branch_id, item.product_id, item.qty],
        );
      }

      let balanceAfter = member.points_balance;
      if (order.points_redeemed > 0) {
        balanceAfter += order.points_redeemed;
        await tx.query(
          `INSERT INTO point_ledgers (
             user_id, order_id, source, delta_points, balance_after, title, description
           )
           VALUES ($1, $2, 'refund', $3, $4, $5, $6)`,
          [
            user.userId,
            order.id,
            order.points_redeemed,
            balanceAfter,
            `Pengembalian Poin · ${order.order_number}`,
            'Pengembalian Fresh Poin dari pesanan yang dibatalkan.',
          ],
        );
      }

      const earnedLedger = await tx.query<{ delta_points: number }>(
        `SELECT delta_points FROM point_ledgers
         WHERE order_id = $1 AND source = 'online_order' AND delta_points > 0
         LIMIT 1`,
        [order.id],
      );
      const earnedCredited = earnedLedger.rows[0]?.delta_points ?? 0;
      if (earnedCredited > 0 && balanceAfter > 0) {
        const reversal = Math.min(balanceAfter, earnedCredited);
        balanceAfter -= reversal;
        await tx.query(
          `INSERT INTO point_ledgers (
             user_id, order_id, source, delta_points, balance_after, title, description
           )
           VALUES ($1, $2, 'refund', $3, $4, $5, $6)`,
          [
            user.userId,
            order.id,
            -reversal,
            balanceAfter,
            `Penyesuaian Poin Batal · ${order.order_number}`,
            'Penyesuaian perolehan poin karena pesanan dibatalkan.',
          ],
        );
      }

      if (balanceAfter !== member.points_balance) {
        await tx.query('UPDATE users SET points_balance = $1 WHERE id = $2', [
          balanceAfter,
          user.userId,
        ]);
      }

      if (order.voucher_id) {
        await tx.query('UPDATE vouchers SET quota = quota + 1 WHERE id = $1', [order.voucher_id]);
        await tx.query(
          `UPDATE user_vouchers
           SET status = 'available', used_at = NULL, order_id = NULL
           WHERE order_id = $1 AND user_id = $2`,
          [order.id, user.userId],
        );
      }

      const reason = input.reason.trim();
      const note = input.note?.trim() || null;
      const updatedResult = await tx.query<OrderRow>(
        `UPDATE orders
         SET order_status = 'cancelled',
             payment_status = CASE WHEN payment_status = 'paid' THEN 'refunded' ELSE payment_status END,
             cancellation_reason = $2,
             cancellation_note = $3,
             cancelled_at = NOW()
         WHERE id = $1
         RETURNING *`,
        [order.id, reason, note],
      );
      const updated = updatedResult.rows[0] ?? order;

      await tx.query(
        `INSERT INTO order_status_events (order_id, status, note)
         VALUES ($1, 'cancelled', $2)`,
        [
          order.id,
          note ? `Dibatalkan pelanggan: ${reason} (${note})` : `Dibatalkan pelanggan: ${reason}`,
        ],
      );

      return this.toResponse(updated, itemsResult.rows, balanceAfter, false);
    });
  }

  async reviewOrder(
    user: AuthUser,
    orderId: string,
    input: ReviewOrderInput,
  ): Promise<OrderReviewResponse> {
    const orderResult = await this.db.query<{
      id: string;
      user_id: string;
      order_status: string;
    }>('SELECT id, user_id, order_status FROM orders WHERE id = $1', [orderId]);
    const order = orderResult.rows[0];
    if (!order) {
      throw new NotFoundException({
        error: 'ORDER_NOT_FOUND',
        message: 'Pesanan tidak ditemukan.',
      });
    }
    if (order.user_id !== user.userId) {
      throw new ForbiddenException({
        error: 'ORDER_FORBIDDEN',
        message: 'Anda tidak memiliki akses pada pesanan ini.',
      });
    }
    if (order.order_status !== 'completed') {
      throw new ConflictException({
        error: 'ORDER_NOT_COMPLETED',
        message: 'Ulasan hanya dapat dikirim untuk pesanan yang sudah selesai.',
      });
    }

    const reviewResult = await this.db.query<{
      rating: number;
      comment: string;
      created_at: Date | string;
    }>(
      `INSERT INTO order_reviews (order_id, user_id, rating, comment)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (order_id) DO UPDATE SET
         rating = EXCLUDED.rating,
         comment = EXCLUDED.comment
       RETURNING rating, comment, created_at`,
      [order.id, user.userId, input.rating, input.comment ?? ''],
    );
    const review = reviewResult.rows[0];
    if (!review) {
      throw new Error('Gagal menyimpan ulasan pesanan.');
    }

    return {
      order_id: order.id,
      review: {
        rating: review.rating,
        comment: review.comment,
        created_at:
          review.created_at instanceof Date
            ? review.created_at.toISOString()
            : new Date(review.created_at).toISOString(),
      },
    };
  }

  async listForCustomer(user: AuthUser, limit: number): Promise<OrderHistoryResponse> {
    const memberResult = await this.db.query<{ points_balance: number }>(
      'SELECT points_balance FROM users WHERE id = $1',
      [user.userId],
    );
    const member = memberResult.rows[0];
    if (!member) {
      throw new UnauthorizedException({
        error: 'INVALID_SESSION',
        message: 'Sesi pengguna tidak valid. Silakan login ulang.',
      });
    }

    const ordersResult = await this.db.query<OrderHistoryRow>(
      `SELECT o.*, b.name AS branch_name,
              orv.rating AS review_rating,
              orv.comment AS review_comment,
              orv.created_at AS review_created_at
       FROM orders o
       JOIN branches b ON b.id = o.branch_id
       LEFT JOIN order_reviews orv ON orv.order_id = o.id
       WHERE o.user_id = $1
       ORDER BY o.created_at DESC
       LIMIT $2`,
      [user.userId, limit],
    );
    const rows = ordersResult.rows;

    const itemsByOrder = new Map<string, OrderItemRow[]>();
    if (rows.length > 0) {
      const placeholders = rows.map((_, index) => `$${index + 1}`).join(', ');
      const itemsResult = await this.db.query<OrderItemWithIdRow>(
        `SELECT oi.order_id, oi.product_id, p.name, oi.qty, oi.unit_price, oi.notes
         FROM order_items oi
         JOIN products p ON p.id = oi.product_id
         WHERE oi.order_id IN (${placeholders})
         ORDER BY p.name`,
        rows.map((row) => row.id),
      );
      for (const item of itemsResult.rows) {
        const list = itemsByOrder.get(item.order_id) ?? [];
        list.push(item);
        itemsByOrder.set(item.order_id, list);
      }
    }

    return {
      orders: rows.map((row) => ({
        ...this.toOrder(row, itemsByOrder.get(row.id) ?? [], {
          rating: row.review_rating ?? null,
          comment: row.review_comment ?? null,
          createdAt: row.review_created_at ?? null,
        }),
        branch_name: row.branch_name,
      })),
      member: { points_balance: member.points_balance },
    };
  }

  private async findReplay(user: AuthUser, idempotencyKey: string): Promise<OrderResponse | null> {
    const orderResult = await this.db.query<ReplayOrderRow>(
      `SELECT o.*, u.points_balance
       FROM orders o
       JOIN users u ON u.id = o.user_id
       WHERE o.idempotency_key = $1`,
      [idempotencyKey],
    );
    const order = orderResult.rows[0];
    if (!order) {
      return null;
    }

    if (order.user_id !== user.userId) {
      throw new ConflictException({
        error: 'IDEMPOTENCY_KEY_CONFLICT',
        message: 'Idempotency-Key sudah dipakai pengguna lain.',
      });
    }

    const itemsResult = await this.db.query<OrderItemRow>(
      `SELECT oi.product_id, p.name, oi.qty, oi.unit_price, oi.notes
       FROM order_items oi
       JOIN products p ON p.id = oi.product_id
       WHERE oi.order_id = $1
       ORDER BY p.name`,
      [order.id],
    );

    return this.toResponse(order, itemsResult.rows, order.points_balance, true);
  }

  private async createInTransaction(
    tx: Queryable,
    user: AuthUser,
    idempotencyKey: string,
    input: CreateOrderInput,
  ): Promise<OrderResponse> {
    const memberResult = await tx.query<MemberRow>(
      'SELECT id, role, points_balance FROM users WHERE id = $1 FOR UPDATE',
      [user.userId],
    );
    const member = memberResult.rows[0];
    if (!member) {
      throw new UnauthorizedException({
        error: 'INVALID_SESSION',
        message: 'Sesi pengguna tidak valid. Silakan login ulang.',
      });
    }
    if (member.role !== 'customer') {
      throw new ForbiddenException({
        error: 'FORBIDDEN_ROLE',
        message: 'Checkout hanya tersedia untuk pelanggan.',
      });
    }

    const branchResult = await tx.query<BranchRow>(
      `SELECT id, branch_code, name, free_shipping_min, delivery_fee,
              safety_stock_buffer, is_online_open
       FROM branches
       WHERE id = $1 AND is_active = TRUE`,
      [input.branch_id],
    );
    const branch = branchResult.rows[0];
    if (!branch) {
      throw new NotFoundException({
        error: 'BRANCH_NOT_FOUND',
        message: 'Cabang tidak ditemukan atau sedang nonaktif.',
      });
    }
    if (!branch.is_online_open) {
      throw new ConflictException({
        error: 'BRANCH_CLOSED',
        message: `${branch.name} sedang tutup sementara untuk pesanan online.`,
      });
    }

    const productIds = input.items.map((item) => item.product_id);
    const placeholders = productIds.map((_, index) => `$${index + 2}`).join(', ');
    const inventoryResult = await tx.query<InventoryRow>(
      `SELECT bi.product_id, p.name, bi.base_price, bi.promo_price, bi.stock_qty,
              bi.is_available, p.is_tebus_murah, p.tebus_murah_min_spend
       FROM branch_inventories bi
       JOIN products p ON p.id = bi.product_id
       WHERE bi.branch_id = $1 AND bi.product_id IN (${placeholders})
       FOR UPDATE OF bi`,
      [branch.id, ...productIds],
    );

    const tebusResult = await tx.query<{
      product_id: string;
      branch_id: string | null;
      required_min_spend: string;
      special_price: string;
    }>(
      `SELECT product_id, branch_id, required_min_spend::text AS required_min_spend,
              special_price::text AS special_price
       FROM tebus_murah_items
       WHERE is_active = TRUE
         AND (branch_id = $1 OR branch_id IS NULL)
         AND product_id IN (${placeholders})
       ORDER BY branch_id NULLS LAST`,
      [branch.id, ...productIds],
    );
    const tebusByProduct = new Map<string, { requiredMinSpend: number; specialPrice: number }>();
    for (const row of tebusResult.rows) {
      if (!tebusByProduct.has(row.product_id)) {
        tebusByProduct.set(row.product_id, {
          requiredMinSpend: readAmount(row.required_min_spend, 'minimum Tebus Murah'),
          specialPrice: readAmount(row.special_price, 'harga spesial Tebus Murah'),
        });
      }
    }

    const inventoryByProduct = new Map(inventoryResult.rows.map((row) => [row.product_id, row]));
    const missingProducts = productIds.filter((id) => !inventoryByProduct.has(id));
    if (missingProducts.length > 0) {
      throw new ConflictException({
        error: 'PRODUCT_UNAVAILABLE',
        message: 'Ada produk yang tidak dijual di cabang ini.',
        product_ids: missingProducts,
      });
    }

    const pricingItems: PricingItem[] = [];
    for (const line of input.items) {
      const inventory = inventoryByProduct.get(line.product_id);
      if (!inventory) {
        throw new ConflictException({
          error: 'PRODUCT_UNAVAILABLE',
          message: 'Produk tidak tersedia di cabang ini.',
        });
      }

      const effectiveStock = Math.max(0, inventory.stock_qty - branch.safety_stock_buffer);
      if (!inventory.is_available || effectiveStock < line.qty) {
        throw new ConflictException({
          error: 'STOCK_UNAVAILABLE',
          message: `Stok ${inventory.name} di ${branch.name} tidak mencukupi. Tersedia ${effectiveStock} unit.`,
          product_id: line.product_id,
          available_qty: effectiveStock,
        });
      }

      const tebusOverride = tebusByProduct.get(line.product_id);
      const isTebusMurah = tebusOverride ? true : inventory.is_tebus_murah;
      const unitPrice = tebusOverride
        ? tebusOverride.specialPrice
        : readAmount(inventory.promo_price ?? inventory.base_price, 'harga produk');
      const tebusMurahMinSpend = tebusOverride
        ? tebusOverride.requiredMinSpend
        : inventory.tebus_murah_min_spend === null
          ? null
          : readAmount(inventory.tebus_murah_min_spend, 'minimum Tebus Murah');

      pricingItems.push({
        productId: line.product_id,
        qty: line.qty,
        unitPrice,
        basePrice: readAmount(inventory.base_price, 'harga dasar'),
        isTebusMurah,
        tebusMurahMinSpend,
      });
    }

    let voucher: VoucherRow | null = null;
    let voucherOwnershipId: string | null = null;
    if (input.voucher_code) {
      const voucherResult = await tx.query<VoucherRow>(
        `SELECT id, code, discount_type, discount_value, min_purchase, quota,
                valid_until, is_active
         FROM vouchers
         WHERE code = $1
         FOR UPDATE`,
        [input.voucher_code],
      );
      voucher = voucherResult.rows[0] ?? null;

      if (!voucher) {
        throw new BadRequestException({
          error: 'VOUCHER_NOT_FOUND',
          message: `Voucher ${input.voucher_code} tidak ditemukan.`,
        });
      }
      if (!voucher.is_active) {
        throw new BadRequestException({
          error: 'VOUCHER_INACTIVE',
          message: `Voucher ${voucher.code} sedang tidak aktif.`,
        });
      }
      const validUntil = new Date(voucher.valid_until).getTime();
      if (!Number.isFinite(validUntil) || validUntil <= Date.now()) {
        throw new BadRequestException({
          error: 'VOUCHER_EXPIRED',
          message: `Voucher ${voucher.code} sudah kedaluwarsa.`,
        });
      }
      if (voucher.quota <= 0) {
        throw new ConflictException({
          error: 'VOUCHER_QUOTA_EXHAUSTED',
          message: `Kuota voucher ${voucher.code} sudah habis.`,
        });
      }

      const ownershipResult = await tx.query<{ id: string }>(
        `SELECT id FROM user_vouchers
         WHERE user_id = $1 AND voucher_id = $2 AND status = 'available'
         FOR UPDATE`,
        [user.userId, voucher.id],
      );
      const ownership = ownershipResult.rows[0];
      if (!ownership) {
        throw new BadRequestException({
          error: 'VOUCHER_NOT_OWNED',
          message: `Voucher ${voucher.code} tidak tersedia di akun Anda.`,
        });
      }
      voucherOwnershipId = ownership.id;
    }

    const pricingVoucher: PricingVoucher | null = voucher
      ? {
          code: voucher.code,
          discountType: voucher.discount_type,
          discountValue: readAmount(voucher.discount_value, 'nilai voucher'),
          minPurchase: readAmount(voucher.min_purchase, 'minimum voucher'),
        }
      : null;

    const now = new Date();
    const totals = this.calculateTotalsOrThrow({
      items: pricingItems,
      branch: {
        freeShippingMin: readAmount(branch.free_shipping_min, 'gratis ongkir'),
        deliveryFee: readAmount(branch.delivery_fee, 'ongkir'),
      },
      fulfillmentType: input.fulfillment_type,
      voucher: pricingVoucher,
      usePoints: input.use_points,
      availablePoints: member.points_balance,
      isWeekend: isWeekendWib(now),
    });

    const sequenceResult = await tx.query<SequenceRow>(
      `SELECT nextval('order_number_seq')::text AS seq`,
    );
    const sequence = sequenceResult.rows[0]?.seq;
    if (!sequence) {
      throw new Error('Gagal membuat nomor pesanan.');
    }
    const orderNumber = `INV-${branch.branch_code.replaceAll('-', '')}-${wibDatePart(
      now,
    )}-${String(Number(sequence)).padStart(4, '0')}`;

    const isPickup = input.fulfillment_type === 'pickup';
    const deliveryAddress = isPickup ? null : (input.delivery_address ?? null);
    const deliveryScheduleType: DeliveryScheduleType = isPickup
      ? 'instant'
      : (input.delivery_schedule_type ?? 'instant');
    const deliveryCustomTime =
      !isPickup && deliveryScheduleType === 'custom'
        ? input.delivery_custom_time?.trim() || null
        : null;
    const deliverySlot = isPickup
      ? input.delivery_slot?.trim() || 'Ambil di toko'
      : deliveryScheduleType === 'custom'
        ? input.delivery_slot?.trim() || deliveryCustomTime || 'Waktu Custom'
        : input.delivery_slot?.trim() || 'Secepatnya (30–60 Menit)';

    const orderResult = await tx.query<OrderRow>(
      `INSERT INTO orders (
         order_number, idempotency_key, user_id, branch_id, fulfillment_type,
         delivery_address, delivery_slot, delivery_schedule_type, delivery_custom_time,
         subtotal, discount_amount, points_redeemed,
         shipping_fee, grand_total, points_earned, payment_method, voucher_id
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17)
       RETURNING id, order_number, idempotency_key, user_id, branch_id, courier_id,
         fulfillment_type, delivery_address, delivery_slot, delivery_schedule_type,
         delivery_custom_time, subtotal, discount_amount, points_redeemed,
         shipping_fee, grand_total, points_earned, payment_method, payment_status,
         order_status, pos_sync_status, created_at`,
      [
        orderNumber,
        idempotencyKey,
        user.userId,
        branch.id,
        input.fulfillment_type,
        deliveryAddress,
        deliverySlot,
        deliveryScheduleType,
        deliveryCustomTime,
        totals.subtotal,
        totals.discountAmount,
        totals.pointsRedeemed,
        totals.shippingFee,
        totals.grandTotal,
        totals.pointsEarned,
        input.payment_method,
        voucher?.id ?? null,
      ],
    );
    const order = orderResult.rows[0];
    if (!order) {
      throw new Error('Gagal menyimpan pesanan.');
    }

    const orderNote = input.note?.trim();
    const initialStatusNote = orderNote
      ? `Pesanan diterima dan diteruskan ke petugas gerai. Catatan: ${orderNote}`
      : 'Pesanan diterima dan diteruskan ke petugas gerai.';

    await tx.query(
      `INSERT INTO order_status_events (order_id, status, note)
       VALUES ($1, 'pending', $2)`,
      [order.id, initialStatusNote],
    );

    const pricingByProduct = new Map(pricingItems.map((item) => [item.productId, item]));
    const responseItems: OrderResponseItem[] = [];

    for (const line of input.items) {
      const inventory = inventoryByProduct.get(line.product_id);
      const pricing = pricingByProduct.get(line.product_id);
      if (!inventory || !pricing) {
        throw new Error('Data produk hilang saat menyimpan pesanan.');
      }

      const notes = normalizeNotes(line.notes);
      await tx.query(
        `INSERT INTO order_items (order_id, product_id, qty, unit_price, notes)
         VALUES ($1, $2, $3, $4, $5)`,
        [order.id, line.product_id, line.qty, pricing.unitPrice, notes],
      );
      responseItems.push({
        product_id: line.product_id,
        name: inventory.name,
        qty: line.qty,
        unit_price: pricing.unitPrice,
        notes,
      });
    }

    let balanceAfter = member.points_balance;
    if (totals.pointsRedeemed > 0) {
      balanceAfter -= totals.pointsRedeemed;
      await tx.query(
        `INSERT INTO point_ledgers (user_id, order_id, source, delta_points, balance_after)
         VALUES ($1, $2, 'redemption', $3, $4)`,
        [user.userId, order.id, -totals.pointsRedeemed, balanceAfter],
      );
    }
    if (totals.pointsEarned > 0) {
      balanceAfter += totals.pointsEarned;
      await tx.query(
        `INSERT INTO point_ledgers (user_id, order_id, source, delta_points, balance_after)
         VALUES ($1, $2, 'online_order', $3, $4)`,
        [user.userId, order.id, totals.pointsEarned, balanceAfter],
      );
    }
    if (balanceAfter !== member.points_balance) {
      await tx.query('UPDATE users SET points_balance = $1 WHERE id = $2', [
        balanceAfter,
        user.userId,
      ]);
    }

    for (const line of input.items) {
      const stockResult = await tx.query(
        `UPDATE branch_inventories
         SET stock_qty = stock_qty - $3,
             is_available = (stock_qty - $3) > 0,
             updated_at = NOW()
         WHERE branch_id = $1 AND product_id = $2`,
        [branch.id, line.product_id, line.qty],
      );
      if (stockResult.rowCount !== 1) {
        throw new Error('Gagal memperbarui stok cabang.');
      }
    }

    if (voucher) {
      const quotaResult = await tx.query(
        `UPDATE vouchers SET quota = quota - 1
         WHERE id = $1 AND quota > 0
         RETURNING quota`,
        [voucher.id],
      );
      if (quotaResult.rowCount !== 1) {
        throw new ConflictException({
          error: 'VOUCHER_QUOTA_EXHAUSTED',
          message: `Kuota voucher ${voucher.code} sudah habis.`,
        });
      }
      if (voucherOwnershipId) {
        await tx.query(
          `UPDATE user_vouchers
           SET status = 'used', used_at = NOW(), order_id = $2
           WHERE id = $1`,
          [voucherOwnershipId, order.id],
        );
      }
    }

    return this.toResponse(order, responseItems, balanceAfter, false);
  }

  private calculateTotalsOrThrow(input: PricingInput): OrderTotals {
    try {
      return calculateOrderTotals(input);
    } catch (error) {
      if (error instanceof OrderRuleError) {
        throw new BadRequestException({ error: error.code, message: error.message });
      }
      throw error;
    }
  }

  private toOrder(
    order: OrderRow,
    items: OrderItemRow[] | OrderResponseItem[],
    reviewRow?: {
      rating: number | null;
      comment: string | null;
      createdAt: Date | string | null;
    },
  ): OrderResponse['order'] {
    const review: OrderReviewInfo | null =
      reviewRow && reviewRow.rating !== null
        ? {
            rating: reviewRow.rating,
            comment: reviewRow.comment ?? '',
            created_at:
              reviewRow.createdAt instanceof Date
                ? reviewRow.createdAt.toISOString()
                : reviewRow.createdAt
                  ? new Date(reviewRow.createdAt).toISOString()
                  : new Date().toISOString(),
          }
        : null;

    return {
      id: order.id,
      order_number: order.order_number,
      branch_id: order.branch_id,
      courier_id: order.courier_id ?? null,
      fulfillment_type: order.fulfillment_type,
      delivery_address: order.delivery_address,
      delivery_slot: order.delivery_slot,
      delivery_schedule_type: order.delivery_schedule_type ?? 'instant',
      delivery_custom_time: order.delivery_custom_time ?? null,
      subtotal: readAmount(order.subtotal, 'subtotal'),
      discount_amount: readAmount(order.discount_amount, 'diskon'),
      points_redeemed: order.points_redeemed,
      shipping_fee: readAmount(order.shipping_fee, 'ongkir'),
      grand_total: readAmount(order.grand_total, 'grand total'),
      points_earned: order.points_earned,
      payment_method: order.payment_method,
      payment_status: order.payment_status,
      order_status: order.order_status,
      pos_sync_status: order.pos_sync_status,
      cancellation_reason: order.cancellation_reason ?? null,
      cancellation_note: order.cancellation_note ?? null,
      cancelled_at:
        order.cancelled_at instanceof Date
          ? order.cancelled_at.toISOString()
          : order.cancelled_at
            ? new Date(order.cancelled_at).toISOString()
            : null,
      delivery_proof_url: order.delivery_proof_url ?? null,
      review,
      created_at:
        order.created_at instanceof Date
          ? order.created_at.toISOString()
          : new Date(order.created_at).toISOString(),
      items: items.map((item) => ({
        product_id: item.product_id,
        name: item.name,
        qty: item.qty,
        unit_price: readAmount(item.unit_price, 'harga item'),
        notes: item.notes,
      })),
    };
  }

  private toResponse(
    order: OrderRow,
    items: OrderItemRow[] | OrderResponseItem[],
    pointsBalance: number,
    replay: boolean,
  ): OrderResponse {
    const response: OrderResponse = {
      order: this.toOrder(order, items),
      member: { points_balance: pointsBalance },
    };

    if (replay) {
      response.idempotent_replay = true;
    }
    return response;
  }
}
