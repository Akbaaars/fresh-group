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
import type { UpdateInventoryInput, UpdateOrderStatusInput } from './admin.schema.js';

interface OrderRow {
  id: string;
  order_number: string;
  branch_id: string;
  branch_name: string;
  customer_name: string;
  customer_phone: string;
  fulfillment_type: 'delivery' | 'pickup';
  delivery_address: string | null;
  delivery_slot: string;
  subtotal: string;
  discount_amount: string;
  shipping_fee: string;
  grand_total: string;
  payment_method: string;
  payment_status: string;
  order_status: string;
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

interface InventoryRow {
  product_id: string;
  sku: string;
  name: string;
  unit: string;
  base_price: string;
  promo_price: string | null;
  stock_qty: number;
  is_available: boolean;
}

export interface AdminOrder {
  id: string;
  order_number: string;
  customer_name: string;
  customer_phone_masked: string;
  fulfillment_type: 'delivery' | 'pickup';
  delivery_address: string | null;
  delivery_slot: string;
  subtotal: number;
  discount_amount: number;
  shipping_fee: number;
  grand_total: number;
  payment_method: string;
  payment_status: string;
  order_status: string;
  created_at: string;
  items: Array<{
    product_id: string;
    name: string;
    qty: number;
    unit_price: number;
    notes: string | null;
  }>;
}

export interface AdminInventoryItem {
  product_id: string;
  sku: string;
  name: string;
  unit: string;
  base_price: number;
  promo_price: number | null;
  stock_qty: number;
  is_available: boolean;
}

const TRANSITIONS: Record<string, string[]> = {
  pending: ['preparing', 'cancelled'],
  confirmed: ['preparing', 'cancelled'],
  preparing: ['delivering', 'ready_pickup', 'cancelled'],
  delivering: ['completed', 'cancelled'],
  ready_pickup: ['completed', 'cancelled'],
  completed: [],
  cancelled: [],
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

function maskPhone(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (digits.length < 8) return phone;
  return `${digits.slice(0, 4)}-****-${digits.slice(-4)}`;
}

function requireBranch(user: AuthUser, requestedBranchId?: string): string {
  if (user.role !== 'branch_admin' || !user.assignedBranchId) {
    throw new ForbiddenException({
      error: 'BRANCH_SCOPE_REQUIRED',
      message: 'Akun admin harus terikat pada satu cabang.',
    });
  }
  if (requestedBranchId && requestedBranchId !== user.assignedBranchId) {
    throw new ForbiddenException({
      error: 'BRANCH_FORBIDDEN',
      message: 'Admin cabang hanya dapat mengakses data cabang yang ditugaskan.',
    });
  }
  return user.assignedBranchId;
}

@Injectable()
export class AdminService {
  constructor(@Inject(DATABASE) private readonly db: Database) {}

  async orders(
    user: AuthUser,
    limit: number,
    requestedBranchId?: string,
  ): Promise<{ orders: AdminOrder[] }> {
    const branchId = requireBranch(user, requestedBranchId);
    const orderResult = await this.db.query<OrderRow>(
      `SELECT o.id, o.order_number, o.branch_id, b.name AS branch_name,
              u.full_name AS customer_name, u.phone_number AS customer_phone,
              o.fulfillment_type, o.delivery_address, o.delivery_slot, o.subtotal,
              o.discount_amount, o.shipping_fee, o.grand_total, o.payment_method,
              o.payment_status, o.order_status, o.created_at
       FROM orders o
       JOIN branches b ON b.id = o.branch_id
       JOIN users u ON u.id = o.user_id
       WHERE o.branch_id = $1
       ORDER BY o.created_at DESC
       LIMIT $2`,
      [branchId, limit],
    );

    const rows = orderResult.rows;
    const itemsByOrder = new Map<string, AdminOrder['items']>();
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
      orders: rows.map((row) => ({
        id: row.id,
        order_number: row.order_number,
        customer_name: row.customer_name,
        customer_phone_masked: maskPhone(row.customer_phone),
        fulfillment_type: row.fulfillment_type,
        delivery_address: row.delivery_address,
        delivery_slot: row.delivery_slot,
        subtotal: toAmount(row.subtotal),
        discount_amount: toAmount(row.discount_amount),
        shipping_fee: toAmount(row.shipping_fee),
        grand_total: toAmount(row.grand_total),
        payment_method: row.payment_method,
        payment_status: row.payment_status,
        order_status: row.order_status,
        created_at: toIso(row.created_at),
        items: itemsByOrder.get(row.id) ?? [],
      })),
    };
  }

  async updateOrderStatus(
    user: AuthUser,
    orderId: string,
    input: UpdateOrderStatusInput,
  ): Promise<{ order: AdminOrder }> {
    const branchId = requireBranch(user);

    const result = await this.db.withTransaction(async (tx) => {
      const orderResult = await tx.query<OrderRow>(
        `SELECT o.id, o.order_number, o.branch_id, b.name AS branch_name,
                u.full_name AS customer_name, u.phone_number AS customer_phone,
                o.fulfillment_type, o.delivery_address, o.delivery_slot, o.subtotal,
                o.discount_amount, o.shipping_fee, o.grand_total, o.payment_method,
                o.payment_status, o.order_status, o.created_at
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
          message: 'Pesanan tidak ditemukan di cabang Anda.',
        });
      }

      const allowed = TRANSITIONS[order.order_status] ?? [];
      if (!allowed.includes(input.status)) {
        throw new ConflictException({
          error: 'INVALID_STATUS_TRANSITION',
          message: `Status ${order.order_status} tidak dapat diubah langsung menjadi ${input.status}.`,
        });
      }
      if (input.status === 'delivering' && order.fulfillment_type !== 'delivery') {
        throw new BadRequestException({
          error: 'DELIVERY_ONLY',
          message: 'Status Dalam Pengantaran hanya untuk pesanan antar.',
        });
      }
      if (input.status === 'ready_pickup' && order.fulfillment_type !== 'pickup') {
        throw new BadRequestException({
          error: 'PICKUP_ONLY',
          message: 'Status Siap Diambil hanya untuk pesanan ambil di toko.',
        });
      }

      await tx.query('UPDATE orders SET order_status = $2 WHERE id = $1', [order.id, input.status]);
      await tx.query(
        `INSERT INTO order_status_events (order_id, status, note)
         VALUES ($1, $2, $3)`,
        [order.id, input.status, input.note?.trim() || 'Status diperbarui oleh admin cabang.'],
      );

      const itemResult = await tx.query<OrderItemRow>(
        `SELECT oi.order_id, oi.product_id, p.name, oi.qty, oi.unit_price, oi.notes
         FROM order_items oi
         JOIN products p ON p.id = oi.product_id
         WHERE oi.order_id = $1
         ORDER BY p.name`,
        [order.id],
      );

      const updated: AdminOrder = {
        id: order.id,
        order_number: order.order_number,
        customer_name: order.customer_name,
        customer_phone_masked: maskPhone(order.customer_phone),
        fulfillment_type: order.fulfillment_type,
        delivery_address: order.delivery_address,
        delivery_slot: order.delivery_slot,
        subtotal: toAmount(order.subtotal),
        discount_amount: toAmount(order.discount_amount),
        shipping_fee: toAmount(order.shipping_fee),
        grand_total: toAmount(order.grand_total),
        payment_method: order.payment_method,
        payment_status: order.payment_status,
        order_status: input.status,
        created_at: toIso(order.created_at),
        items: itemResult.rows.map((item) => ({
          product_id: item.product_id,
          name: item.name,
          qty: item.qty,
          unit_price: toAmount(item.unit_price),
          notes: item.notes,
        })),
      };

      return updated;
    });

    return { order: result };
  }

  async inventory(
    user: AuthUser,
    requestedBranchId?: string,
  ): Promise<{ items: AdminInventoryItem[] }> {
    const branchId = requireBranch(user, requestedBranchId);
    const result = await this.db.query<InventoryRow>(
      `SELECT p.id AS product_id, p.sku, p.name, p.unit, bi.base_price, bi.promo_price,
              bi.stock_qty, bi.is_available
       FROM branch_inventories bi
       JOIN products p ON p.id = bi.product_id
       WHERE bi.branch_id = $1
       ORDER BY p.category, p.name`,
      [branchId],
    );

    return {
      items: result.rows.map((row) => ({
        product_id: row.product_id,
        sku: row.sku,
        name: row.name,
        unit: row.unit,
        base_price: toAmount(row.base_price),
        promo_price: row.promo_price === null ? null : toAmount(row.promo_price),
        stock_qty: row.stock_qty,
        is_available: row.is_available,
      })),
    };
  }

  async updateInventory(
    user: AuthUser,
    productId: string,
    input: UpdateInventoryInput,
  ): Promise<{ item: AdminInventoryItem }> {
    const branchId = requireBranch(user);
    const result = await this.db.query<InventoryRow>(
      `UPDATE branch_inventories bi
       SET stock_qty = COALESCE($3, bi.stock_qty),
           is_available = COALESCE($4, bi.is_available),
           updated_at = NOW()
       FROM products p
       WHERE bi.branch_id = $1 AND bi.product_id = $2 AND p.id = bi.product_id
       RETURNING p.id AS product_id, p.sku, p.name, p.unit, bi.base_price, bi.promo_price,
                 bi.stock_qty, bi.is_available`,
      [branchId, productId, input.stock_qty ?? null, input.is_available ?? null],
    );
    const row = result.rows[0];
    if (!row) {
      throw new NotFoundException({
        error: 'INVENTORY_NOT_FOUND',
        message: 'Produk tidak terdaftar pada cabang Anda.',
      });
    }

    return {
      item: {
        product_id: row.product_id,
        sku: row.sku,
        name: row.name,
        unit: row.unit,
        base_price: toAmount(row.base_price),
        promo_price: row.promo_price === null ? null : toAmount(row.promo_price),
        stock_qty: row.stock_qty,
        is_available: row.is_available,
      },
    };
  }
}
