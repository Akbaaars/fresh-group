import { z } from 'zod';

export const branchIdQuerySchema = z.object({
  branch_id: z.string().uuid('branch_id harus berupa UUID cabang.'),
});

export type BranchIdQuery = z.infer<typeof branchIdQuerySchema>;

export const optionalBranchIdQuerySchema = z.object({
  branch_id: z.string().uuid('branch_id harus berupa UUID cabang.').optional(),
});

export type OptionalBranchIdQuery = z.infer<typeof optionalBranchIdQuerySchema>;

export const productSlugParamSchema = z
  .string()
  .trim()
  .min(1, 'Slug produk wajib diisi.')
  .max(160, 'Slug produk terlalu panjang.');
