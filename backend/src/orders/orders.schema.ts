import { z } from 'zod';

export const createOrderSchema = z
  .object({
    branch_id: z.string().uuid('branch_id harus UUID.'),
    fulfillment_type: z.enum(['delivery', 'pickup']),
    delivery_address: z.string().trim().min(1).max(500).optional(),
    delivery_slot: z.string().trim().min(1, 'Slot pengiriman wajib diisi.').max(60),
    payment_method: z.enum(['QRIS', 'VA', 'COD', 'KASIR']),
    voucher_code: z.string().trim().toUpperCase().min(1).max(40).optional(),
    use_points: z.boolean().default(false),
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
    if (value.fulfillment_type === 'delivery' && !value.delivery_address) {
      ctx.addIssue({
        code: 'custom',
        path: ['delivery_address'],
        message: 'Alamat pengiriman wajib untuk fulfillment delivery.',
      });
    }

    if (value.fulfillment_type === 'delivery' && value.payment_method === 'KASIR') {
      ctx.addIssue({
        code: 'custom',
        path: ['payment_method'],
        message: 'Pembayaran KASIR hanya berlaku untuk pickup.',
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
  });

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
