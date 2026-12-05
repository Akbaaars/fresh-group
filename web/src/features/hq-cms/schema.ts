import { z } from 'zod';

export const hqBannerSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, 'Judul banner minimal 3 karakter.')
    .max(120, 'Judul terlalu panjang.'),
  subtitle: z.string().trim().max(200, 'Subjudul maksimal 200 karakter.'),
  badge: z
    .string()
    .trim()
    .min(2, 'Badge minimal 2 karakter.')
    .max(24, 'Badge maksimal 24 karakter.'),
  target_path: z.enum(['/', '/belanja', '/promo', '/akun']),
});

export const hqPromotionSchema = z.object({
  code: z
    .string()
    .trim()
    .min(3, 'Kode promo minimal 3 karakter.')
    .max(32, 'Kode promo maksimal 32 karakter.')
    .regex(/^[A-Z0-9_-]+$/, 'Kode promo hanya huruf kapital, angka, - atau _.'),
  title: z
    .string()
    .trim()
    .min(3, 'Judul promo minimal 3 karakter.')
    .max(120, 'Judul terlalu panjang.'),
  description: z.string().trim().max(240, 'Deskripsi maksimal 240 karakter.'),
  discount_type: z.enum(['fixed', 'percent']),
  discount_value: z.number().int().positive('Nilai potongan harus lebih dari 0.'),
  min_purchase: z.number().int().min(0, 'Minimal belanja tidak boleh negatif.'),
  branch_id: z.string().nullable(),
});

export const hqTebusMurahSchema = z.object({
  product_id: z.string().min(1, 'Pilih produk terlebih dahulu.'),
  required_min_spend: z.number().int().min(0, 'Minimal belanja tidak boleh negatif.'),
  special_price: z.number().int().positive('Harga tebus spesial harus lebih dari 0.'),
});

export const hqVoucherSchema = z.object({
  code: z
    .string()
    .trim()
    .min(3, 'Kode voucher minimal 3 karakter.')
    .max(32, 'Kode voucher maksimal 32 karakter.')
    .regex(/^[A-Z0-9_-]+$/, 'Kode voucher hanya huruf kapital, angka, - atau _.'),
  title: z
    .string()
    .trim()
    .min(3, 'Judul voucher minimal 3 karakter.')
    .max(120, 'Judul terlalu panjang.'),
  discount_value: z.number().int().positive('Nilai potongan harus lebih dari 0.'),
  min_purchase: z.number().int().min(0, 'Minimal belanja tidak boleh negatif.'),
  quota: z.number().int().positive('Kuota voucher minimal 1.'),
  points_cost: z.number().int().positive('Biaya poin harus lebih dari 0.').nullable(),
});
