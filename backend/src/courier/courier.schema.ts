import { z } from 'zod';

export const courierOrdersQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(40),
  branch_id: z.string().uuid('branch_id harus berupa UUID cabang.').optional(),
});

export type CourierOrdersQuery = z.infer<typeof courierOrdersQuerySchema>;

export const updateCourierOrderStatusSchema = z.object({
  status: z.enum(['delivering', 'completed']),
  note: z.string().trim().max(240).optional(),
});

export type UpdateCourierOrderStatusInput = z.infer<typeof updateCourierOrderStatusSchema>;
