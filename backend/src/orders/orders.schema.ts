import { z } from 'zod';

export const deliveryScheduleTypeSchema = z.enum(['instant', 'slot', 'custom']);
export type DeliveryScheduleType = z.infer<typeof deliveryScheduleTypeSchema>;

export const createOrderSchema = z
  .object({
    branch_id: z.string().uuid('branch_id harus UUID.'),
    fulfillment_type: z.enum(['delivery', 'pickup']),
    delivery_address: z.string().trim().min(1).max(500).optional(),
    delivery_schedule_type: deliveryScheduleTypeSchema.optional(),
    delivery_custom_time: z.string().trim().max(120).optional(),
    delivery_slot: z.string().trim().min(1).max(160).optional(),
    payment_method: z.enum(['QRIS', 'VA', 'COD', 'KASIR']),
    voucher_code: z.string().trim().toUpperCase().min(1).max(40).optional(),
    use_points: z.boolean().default(false),
    note: z.string().trim().max(255).optional(),
    items: z
      .array(
        z.object({
          product_id: z.string().uuid('product_id harus UUID.'),
          qty: z.number().int().min(1).max(99),
          notes: z.string().trim().max(255).optional(),
        }),
      )
      .min(1, 'Keranjang belanja kosong.')
      .max(50),
  })
  .superRefine((value, ctx) => {
    if (value.fulfillment_type === 'delivery') {
      if (!value.delivery_address) {
        ctx.addIssue({
          code: 'custom',
          path: ['delivery_address'],
          message: 'Alamat pengiriman wajib untuk fulfillment delivery.',
        });
      }

      if (value.payment_method === 'KASIR') {
        ctx.addIssue({
          code: 'custom',
          path: ['payment_method'],
          message: 'Pembayaran KASIR hanya berlaku untuk pickup.',
        });
      }

      const scheduleType = value.delivery_schedule_type ?? 'instant';
      if (scheduleType === 'custom' && !value.delivery_custom_time?.trim()) {
        ctx.addIssue({
          code: 'custom',
          path: ['delivery_custom_time'],
          message: 'Waktu pengantaran custom wajib diisi.',
        });
      }
    } else if (value.payment_method === 'COD') {
      ctx.addIssue({
        code: 'custom',
        path: ['payment_method'],
        message: 'Pembayaran COD hanya berlaku untuk Pesan Antar.',
      });
    }

    const productIds = new Set(value.items.map((item) => item.product_id));
    if (productIds.size !== value.items.length) {
      ctx.addIssue({
        code: 'custom',
        path: ['items'],
        message: 'Produk yang sama tidak boleh dikirim lebih dari sekali; gabungkan jumlahnya.',
      });
    }
  })
  .transform((value) => ({
    ...value,
    delivery_schedule_type:
      value.fulfillment_type === 'delivery'
        ? (value.delivery_schedule_type ?? 'instant')
        : undefined,
  }));

export type CreateOrderInput = z.infer<typeof createOrderSchema>;

export const listOrdersQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

export type ListOrdersQuery = z.infer<typeof listOrdersQuerySchema>;

export const idempotencyKeySchema = z
  .string()
  .regex(
    /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
    'Idempotency-Key harus UUID v4.',
  );

export const orderIdParamSchema = z.string().uuid('ID pesanan tidak valid.');

export const cancelOrderSchema = z.object({
  reason: z
    .string()
    .trim()
    .min(3, 'Alasan pembatalan minimal 3 karakter.')
    .max(160, 'Alasan pembatalan maksimal 160 karakter.'),
  note: z.string().trim().max(160, 'Catatan pembatalan maksimal 160 karakter.').optional(),
});

export type CancelOrderInput = z.infer<typeof cancelOrderSchema>;

export const reviewOrderSchema = z.object({
  rating: z
    .number()
    .int('Rating harus bilangan bulat.')
    .min(1, 'Rating minimal 1 bintang.')
    .max(5, 'Rating maksimal 5 bintang.'),
  comment: z.string().trim().max(240, 'Ulasan maksimal 240 karakter.').optional().default(''),
});

export type ReviewOrderInput = z.infer<typeof reviewOrderSchema>;
