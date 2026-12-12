import { z } from 'zod';
import {
  changePasswordSchema,
  phoneNumberSchema,
  type ChangePasswordInput,
} from '../auth/auth.schema.js';

export { changePasswordSchema, type ChangePasswordInput };

export interface ServerRewardItem {
  id: string;
  codePrefix: string;
  title: string;
  description: string;
  pointsCost: number;
  kind: 'fixed' | 'free_shipping';
  value: number;
  minSpend: number;
}

export const SERVER_REWARD_CATALOG: readonly ServerRewardItem[] = [
  {
    id: 'rw-potongan-5k',
    codePrefix: 'POIN5K',
    title: 'Potongan Belanja Rp 5.000',
    description: 'Berlaku di semua cabang aktif dengan minimal belanja Rp 30.000.',
    pointsCost: 4500,
    kind: 'fixed',
    value: 5000,
    minSpend: 30000,
  },
  {
    id: 'rw-potongan-10k',
    codePrefix: 'POIN10K',
    title: 'Potongan Belanja Rp 10.000',
    description: 'Berlaku di semua cabang aktif dengan minimal belanja Rp 50.000.',
    pointsCost: 8500,
    kind: 'fixed',
    value: 10000,
    minSpend: 50000,
  },
  {
    id: 'rw-potongan-25k',
    codePrefix: 'POIN25K',
    title: 'Potongan Belanja Rp 25.000',
    description: 'Hemat lebih banyak untuk belanja mingguan minimal Rp 100.000.',
    pointsCost: 20000,
    kind: 'fixed',
    value: 25000,
    minSpend: 100000,
  },
  {
    id: 'rw-gratis-ongkir',
    codePrefix: 'POINONGKIR',
    title: 'Gratis Ongkos Kirim',
    description: 'Bebas ongkos kirim kurir lokal tanpa minimal belanja.',
    pointsCost: 3000,
    kind: 'free_shipping',
    value: 10000,
    minSpend: 0,
  },
];

export const claimVoucherSchema = z.object({
  code: z
    .string()
    .trim()
    .min(2, 'Kode voucher wajib diisi.')
    .max(40, 'Kode voucher terlalu panjang.')
    .transform((v) => v.toUpperCase()),
});

export type ClaimVoucherInput = z.infer<typeof claimVoucherSchema>;

export const updateProfileSchema = z.object({
  full_name: z
    .string()
    .trim()
    .min(2, 'Nama lengkap minimal 2 karakter.')
    .max(80, 'Nama lengkap maksimal 80 karakter.'),
  phone_number: phoneNumberSchema,
  email: z
    .string()
    .trim()
    .max(150, 'Alamat email terlalu panjang.')
    .refine((value) => value === '' || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value), {
      message: 'Format alamat email belum sesuai.',
    })
    .default(''),
  birth_date: z
    .string()
    .trim()
    .refine(
      (value) =>
        value === '' || (/^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value))),
      {
        message: 'Pilih tanggal lahir yang valid.',
      },
    )
    .default(''),
});

export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;

export const upsertAddressSchema = z.object({
  label: z
    .string()
    .trim()
    .min(2, 'Label alamat minimal 2 karakter.')
    .max(30, 'Label alamat maksimal 30 karakter.'),
  recipient_name: z
    .string()
    .trim()
    .min(2, 'Nama penerima minimal 2 karakter.')
    .max(80, 'Nama penerima maksimal 80 karakter.'),
  whatsapp: phoneNumberSchema,
  city: z.string().trim().min(2, 'Kota wajib diisi.').max(60, 'Nama kota terlalu panjang.'),
  street_detail: z
    .string()
    .trim()
    .min(8, 'Detail jalan dan patokan minimal 8 karakter.')
    .max(240, 'Detail alamat maksimal 240 karakter.'),
  is_primary: z.boolean().optional(),
});

export type UpsertAddressInput = z.infer<typeof upsertAddressSchema>;

export const addressIdParamSchema = z.string().uuid('ID alamat tidak valid.');

export const redeemPointsSchema = z.object({
  reward_id: z.string().trim().min(1, 'Pilihan reward tidak valid.'),
});

export type RedeemPointsInput = z.infer<typeof redeemPointsSchema>;

export const routineItemsQuerySchema = z.object({
  branchId: z.string().uuid('ID cabang tidak valid.').optional(),
});

export type RoutineItemsQuery = z.infer<typeof routineItemsQuerySchema>;

export const routineItemIdParamSchema = z.string().uuid('ID item rutin tidak valid.');

export const createRoutineItemSchema = z.object({
  product_id: z.string().uuid('ID produk tidak valid.'),
  default_qty: z.number().int().min(1).max(99).default(1),
  notes: z.string().trim().max(240, 'Catatan maksimal 240 karakter.').nullable().optional(),
  is_favorite: z.boolean().default(false),
});

export type CreateRoutineItemInput = z.infer<typeof createRoutineItemSchema>;

export const updateRoutineItemSchema = z
  .object({
    default_qty: z.number().int().min(1).max(99).optional(),
    notes: z.string().trim().max(240, 'Catatan maksimal 240 karakter.').nullable().optional(),
    is_favorite: z.boolean().optional(),
  })
  .refine(
    (data) =>
      data.default_qty !== undefined || data.notes !== undefined || data.is_favorite !== undefined,
    { message: 'Minimal satu field harus diperbarui.' },
  );

export type UpdateRoutineItemInput = z.infer<typeof updateRoutineItemSchema>;

export const claimMissionSchema = z.object({
  mission_id: z.string().trim().min(1).max(64).default('mission-daily-fresh'),
  title: z.string().trim().min(1).max(120).optional(),
});

export type ClaimMissionInput = z.infer<typeof claimMissionSchema>;
