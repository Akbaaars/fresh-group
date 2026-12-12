import { z } from 'zod';

export const orderStatusSchema = z.enum([
  'preparing',
  'delivering',
  'ready_pickup',
  'completed',
  'cancelled',
]);

export const updateOrderStatusSchema = z.object({
  status: orderStatusSchema,
  note: z.string().trim().max(255).optional(),
});

export type UpdateOrderStatusInput = z.infer<typeof updateOrderStatusSchema>;

export const updateInventorySchema = z
  .object({
    stock_qty: z.coerce.number().int().min(0).max(100_000).optional(),
    is_available: z.boolean().optional(),
  })
  .refine((value) => value.stock_qty !== undefined || value.is_available !== undefined, {
    message: 'Isi stock_qty atau is_available.',
  });

export type UpdateInventoryInput = z.infer<typeof updateInventorySchema>;

export const adminOrdersQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(50),
  branch_id: z.string().uuid('branch_id harus UUID yang valid.').optional(),
});

export type AdminOrdersQuery = z.infer<typeof adminOrdersQuerySchema>;

export const adminBranchQuerySchema = z.object({
  branch_id: z.string().uuid('branch_id harus UUID yang valid.').optional(),
});

export type AdminBranchQuery = z.infer<typeof adminBranchQuerySchema>;

export const assignCourierSchema = z.object({
  courier_id: z.string().uuid('courier_id harus UUID yang valid.'),
});

export type AssignCourierInput = z.infer<typeof assignCourierSchema>;

export const updateBranchStatusSchema = z.object({
  is_online_open: z.boolean(),
});

export type UpdateBranchStatusInput = z.infer<typeof updateBranchStatusSchema>;
