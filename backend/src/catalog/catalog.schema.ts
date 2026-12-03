import { z } from 'zod';

export const branchIdQuerySchema = z.object({
  branch_id: z.string().uuid('branch_id harus berupa UUID cabang.'),
});

export type BranchIdQuery = z.infer<typeof branchIdQuerySchema>;
