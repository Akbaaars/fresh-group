import { z } from 'zod';

export const cartItemSchema = z.object({
  product_id: z.string().uuid('product_id harus UUID.'),
  qty: z.number().int('qty harus bilangan bulat.').min(1).max(99),
});

export const cartSchema = z
  .object({
    branch_id: z.string().uuid('branch_id harus UUID.').nullable().optional(),
    items: z.array(cartItemSchema).max(50, 'Keranjang maksimal 50 produk berbeda.'),
  })
  .superRefine((value, ctx) => {
    const productIds = new Set(value.items.map((item) => item.product_id));
    if (productIds.size !== value.items.length) {
      ctx.addIssue({
        code: 'custom',
        path: ['items'],
        message: 'Produk yang sama tidak boleh disimpan lebih dari sekali; gabungkan jumlahnya.',
      });
    }
  });

export type CartInput = z.infer<typeof cartSchema>;
export type CartItemInput = z.infer<typeof cartItemSchema>;
