import { z } from 'zod';

export const courierOrdersQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(40),
  branch_id: z.string().uuid('branch_id harus berupa UUID cabang.').optional(),
});

export type CourierOrdersQuery = z.infer<typeof courierOrdersQuerySchema>;

export const updateCourierOrderStatusSchema = z.object({
  status: z.enum(['delivering', 'completed']),
  note: z.string().trim().max(240).optional(),
  delivery_proof_url: z
    .string()
    .trim()
    .max(350_000, 'Ukuran foto bukti pengantaran terlalu besar.')
    .refine(
      (value) =>
        /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(value) ||
        /^https:\/\/\S+$/.test(value),
      {
        message:
          'Format foto bukti pengantaran harus berupa gambar (JPEG/PNG/WebP) atau HTTPS URL.',
      },
    )
    .nullable()
    .optional(),
});

export type UpdateCourierOrderStatusInput = z.infer<typeof updateCourierOrderStatusSchema>;
