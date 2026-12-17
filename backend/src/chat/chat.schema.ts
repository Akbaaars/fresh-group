import { z } from 'zod';

export const openChatThreadSchema = z.object({
  branchId: z.string().uuid('ID cabang tidak valid.'),
  orderId: z.string().uuid('ID pesanan tidak valid.').optional().nullable(),
});

export type OpenChatThreadInput = z.infer<typeof openChatThreadSchema>;

export const sendChatMessageSchema = z.object({
  body: z
    .string()
    .trim()
    .min(1, 'Pesan tidak boleh kosong.')
    .max(1000, 'Pesan maksimal 1000 karakter.'),
});

export type SendChatMessageInput = z.infer<typeof sendChatMessageSchema>;
