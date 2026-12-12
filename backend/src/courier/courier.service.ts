import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { AuthUser } from '../auth/auth-user.js';
import { DATABASE, type Database } from '../database/database.types.js';
import { incrementRoutineItemsForCompletedOrder } from '../orders/routine-tracker.js';
import type { DeliveryScheduleType } from '../orders/orders.schema.js';
import type { UpdateCourierOrderStatusInput } from './courier.schema.js';

interface CourierOrderRow {
  id: string;
  order_number: string;
  user_id: string;
  branch_id: string;
  branch_name: string;
  courier_id: string | null;
  customer_name: string;
  customer_phone: string;
  fulfillment_type: 'delivery' | 'pickup';
  delivery_address: string | null;
  delivery_slot: string;
  delivery_schedule_type: DeliveryScheduleType;
  delivery_custom_time: string | null;
  shipping_fee: string;
  grand_total: string;
  points_earned: number;
  payment_method: string;
  payment_status: string;
  order_status: string;
  delivery_proof_url: string | null;
  created_at: Date | string;
}

interface OrderItemRow {
  order_id: string;
  product_id: string;
  name: string;
  qty: number;
  unit_price: string;
  notes: string | null;
}

export interface CourierOrder {
  id: string;
  order_number: string;
  branch_id: string;
  branch_name: string;
  courier_id: string | null;
  customer_name: string;
  customer_phone: string;
  delivery_address: string;
  delivery_slot: string;
  delivery_schedule_type: DeliveryScheduleType;
  delivery_custom_time: string | null;
  shipping_fee: number;
  grand_total: number;
  points_earned: number;
  payment_method: string;
  payment_status: string;
  order_status: string;
  delivery_proof_url: string | null;
  created_at: string;
  items: Array<{
    product_id: string;
    name: string;
    qty: number;
    unit_price: number;
    notes: string | null;
  }>;
}

export interface CourierStatusUpdateResponse {
  order: CourierOrder;
  points_credited: number;
}

const COURIER_TRANSITIONS: Record<string, readonly ('delivering' | 'completed')[]> = {
  preparing: ['delivering'],
  delivering: ['completed'],
};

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

function requireCourierBranch(user: AuthUser, requestedBranchId?: string): string {
  if (user.role !== 'courier' || !user.assignedBranchId) {
    throw new ForbiddenException({
      error: 'BRANCH_SCOPE_REQUIRED',
      message: 'Akun kurir harus terikat pada satu cabang.',
    });
  }
  if (requestedBranchId && requestedBranchId !== user.assignedBranchId) {
    throw new ForbiddenException({
      error: 'BRANCH_FORBIDDEN',
      message: 'Kurir hanya dapat mengakses pesanan pada cabang yang ditugaskan.',
    });
  }
  return user.assignedBranchId;
}

function toCourierOrder(row: CourierOrderRow, items: CourierOrder['items']): CourierOrder {
  return {
    id: row.id,
    order_number: row.order_number,
    branch_id: row.branch_id,
    branch_name: row.branch_name,
    courier_id: row.courier_id ?? null,
    customer_name: row.customer_name,
    customer_phone: row.customer_phone,
    delivery_address: row.delivery_address ?? '',
    delivery_slot: row.delivery_slot,
    delivery_schedule_type: row.delivery_schedule_type ?? 'instant',
    delivery_custom_time: row.delivery_custom_time ?? null,
    shipping_fee: toAmount(row.shipping_fee),
    grand_total: toAmount(row.grand_total),
    points_earned: row.points_earned,
    payment_method: row.payment_method,
    payment_status: row.payment_status,
    order_status: row.order_status,
    delivery_proof_url: row.delivery_proof_url ?? null,
    created_at: toIso(row.created_at),
    items,
  };
}

@Injectable()
export class CourierService {
  constructor(@Inject(DATABASE) private readonly db: Database) {}

  async listOrders(
    user: AuthUser,
    limit: number,
    requestedBranchId?: string,
  ): Promise<{ orders: CourierOrder[] }> {
    const branchId = requireCourierBranch(user, requestedBranchId);

    const orderResult = await this.db.query<CourierOrderRow>(
      `SELECT o.id, o.order_number, o.user_id, o.branch_id, b.name AS branch_name,
              o.courier_id, u.full_name AS customer_name, u.phone_number AS customer_phone,
              o.fulfillment_type, o.delivery_address, o.delivery_slot,
              o.delivery_schedule_type, o.delivery_custom_time,
              o.shipping_fee, o.grand_total, o.points_earned,
              o.payment_method, o.payment_status, o.order_status, o.delivery_proof_url, o.created_at
       FROM orders o
       JOIN branches b ON b.id = o.branch_id
       JOIN users u ON u.id = o.user_id
       WHERE o.branch_id = $1
         AND o.fulfillment_type = 'delivery'
         AND (
           o.order_status IN ('preparing', 'delivering')
           OR (
             o.order_status = 'completed'
             AND (o.created_at AT TIME ZONE 'Asia/Jakarta')::date = (NOW() AT TIME ZONE 'Asia/Jakarta')::date
           )
         )
       ORDER BY
         CASE o.order_status
           WHEN 'delivering' THEN 0
           WHEN 'preparing' THEN 1
           ELSE 2
         END,
         o.created_at DESC
       LIMIT $2`,
      [branchId, limit],
    );

    const rows = orderResult.rows;
    const itemsByOrder = new Map<string, CourierOrder['items']>();
    if (rows.length > 0) {
      const placeholders = rows.map((_, index) => `$${index + 1}`).join(', ');
      const itemResult = await this.db.query<OrderItemRow>(
        `SELECT oi.order_id, oi.product_id, p.name, oi.qty, oi.unit_price, oi.notes
         FROM order_items oi
         JOIN products p ON p.id = oi.product_id
         WHERE oi.order_id IN (${placeholders})
         ORDER BY p.name`,
        rows.map((row) => row.id),
      );
      for (const item of itemResult.rows) {
        const list = itemsByOrder.get(item.order_id) ?? [];
        list.push({
          product_id: item.product_id,
          name: item.name,
          qty: item.qty,
          unit_price: toAmount(item.unit_price),
          notes: item.notes,
        });
        itemsByOrder.set(item.order_id, list);
      }
    }

    return {
      orders: rows.map((row) => toCourierOrder(row, itemsByOrder.get(row.id) ?? [])),
    };
  }

  async updateOrderStatus(
    user: AuthUser,
    orderId: string,
    input: UpdateCourierOrderStatusInput,
  ): Promise<CourierStatusUpdateResponse> {
    const branchId = requireCourierBranch(user);

    return this.db.withTransaction(async (tx) => {
      const orderResult = await tx.query<CourierOrderRow>(
        `SELECT o.id, o.order_number, o.user_id, o.branch_id, b.name AS branch_name,
                o.courier_id, u.full_name AS customer_name, u.phone_number AS customer_phone,
                o.fulfillment_type, o.delivery_address, o.delivery_slot,
                o.delivery_schedule_type, o.delivery_custom_time,
                o.shipping_fee, o.grand_total, o.points_earned,
                o.payment_method, o.payment_status, o.order_status, o.delivery_proof_url, o.created_at
         FROM orders o
         JOIN branches b ON b.id = o.branch_id
         JOIN users u ON u.id = o.user_id
         WHERE o.id = $1 AND o.branch_id = $2
         FOR UPDATE OF o`,
        [orderId, branchId],
      );
      const order = orderResult.rows[0];
      if (!order) {
        const existsElsewhere = await tx.query<{ branch_id: string }>(
          'SELECT branch_id FROM orders WHERE id = $1',
          [orderId],
        );
        if (existsElsewhere.rows[0]) {
          throw new ForbiddenException({
            error: 'BRANCH_FORBIDDEN',
            message: 'Pesanan ini berada di luar cabang yang ditugaskan kepada Anda.',
          });
        }
        throw new NotFoundException({
          error: 'ORDER_NOT_FOUND',
          message: 'Pesanan pengantaran tidak ditemukan di cabang Anda.',
        });
      }

      if (order.fulfillment_type !== 'delivery') {
        throw new BadRequestException({
          error: 'DELIVERY_ONLY',
          message: 'Kurir hanya dapat memperbarui pesanan Pesan Antar.',
        });
      }

      const allowed = COURIER_TRANSITIONS[order.order_status] ?? [];
      if (!allowed.includes(input.status)) {
        throw new ConflictException({
          error: 'INVALID_STATUS_TRANSITION',
          message: `Status ${order.order_status} tidak dapat diubah menjadi ${input.status} oleh kurir.`,
        });
      }

      if (order.courier_id && order.courier_id !== user.userId) {
        throw new ConflictException({
          error: 'COURIER_ASSIGNED_TO_OTHER',
          message: 'Pesanan ini sedang ditangani oleh kurir lain.',
        });
      }

      const nextPaymentStatus =
        input.status === 'completed' && order.payment_method === 'COD'
          ? 'paid'
          : order.payment_status;

      const nextProofUrl =
        input.status === 'completed'
          ? (input.delivery_proof_url ?? order.delivery_proof_url ?? null)
          : (order.delivery_proof_url ?? null);

      await tx.query(
        `UPDATE orders
         SET order_status = $2,
             courier_id = $3,
             payment_status = $4,
             delivery_proof_url = COALESCE($5, delivery_proof_url)
         WHERE id = $1`,
        [order.id, input.status, user.userId, nextPaymentStatus, nextProofUrl],
      );

      const defaultNote =
        input.status === 'delivering'
          ? 'Kurir sedang menuju alamat pengantaran pelanggan.'
          : 'Pesanan telah diterima pelanggan dan pengantaran selesai.';

      await tx.query(
        `INSERT INTO order_status_events (order_id, status, note)
         VALUES ($1, $2, $3)`,
        [order.id, input.status, input.note?.trim() || defaultNote],
      );

      if (input.status === 'completed') {
        await incrementRoutineItemsForCompletedOrder(tx, order.id, order.user_id);
      }

      let pointsCredited = 0;
      if (input.status === 'completed' && order.points_earned > 0) {
        const existingLedger = await tx.query<{ id: string }>(
          `SELECT id FROM point_ledgers
           WHERE order_id = $1 AND source = 'online_order'
           LIMIT 1`,
          [order.id],
        );
        if (!existingLedger.rows[0]) {
          const customerResult = await tx.query<{ points_balance: number }>(
            'SELECT points_balance FROM users WHERE id = $1 FOR UPDATE',
            [order.user_id],
          );
          const customer = customerResult.rows[0];
          if (customer) {
            const balanceAfter = customer.points_balance + order.points_earned;
            await tx.query('UPDATE users SET points_balance = $1 WHERE id = $2', [
              balanceAfter,
              order.user_id,
            ]);
            await tx.query(
              `INSERT INTO point_ledgers (user_id, order_id, source, delta_points, balance_after, title, description)
               VALUES ($1, $2, 'online_order', $3, $4, $5, $6)`,
              [
                order.user_id,
                order.id,
                order.points_earned,
                balanceAfter,
                `Poin pesanan ${order.order_number}`,
                `Dikreditkan saat pengantaran di ${order.branch_name} selesai.`,
              ],
            );
            pointsCredited = order.points_earned;
          }
        }
      }

      const itemResult = await tx.query<OrderItemRow>(
        `SELECT oi.order_id, oi.product_id, p.name, oi.qty, oi.unit_price, oi.notes
         FROM order_items oi
         JOIN products p ON p.id = oi.product_id
         WHERE oi.order_id = $1
         ORDER BY p.name`,
        [order.id],
      );

      const updatedOrder = toCourierOrder(
        {
          ...order,
          courier_id: user.userId,
          payment_status: nextPaymentStatus,
          order_status: input.status,
          delivery_proof_url: nextProofUrl,
        },
        itemResult.rows.map((item) => ({
          product_id: item.product_id,
          name: item.name,
          qty: item.qty,
          unit_price: toAmount(item.unit_price),
          notes: item.notes,
        })),
      );

      return { order: updatedOrder, points_credited: pointsCredited };
    });
  }
}
