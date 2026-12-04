import { z } from 'zod';

export const upsertBannerSchema = z.object({
  title: z.string().trim().min(3, 'Judul banner minimal 3 karakter.').max(150),
  subtitle: z.string().trim().max(240).default(''),
  badge: z.string().trim().max(60).default(''),
  image_url: z.string().trim().max(500).default(''),
  target_path: z.string().trim().max(200).default('/promo'),
  starts_at: z.string().datetime({ offset: true }).optional(),
  ends_at: z.string().datetime({ offset: true }),
  sort_order: z.coerce.number().int().min(0).max(999).default(0),
  is_active: z.boolean().default(true),
});

export type UpsertBannerInput = z.infer<typeof upsertBannerSchema>;

export const upsertPromotionSchema = z.object({
  code: z
    .string()
    .trim()
    .min(3)
    .max(40)
    .transform((v) => v.toUpperCase()),
  title: z.string().trim().min(3).max(150),
  description: z.string().trim().min(3).max(500),
  branch_id: z.string().uuid().nullable().default(null),
  discount_type: z.enum(['percentage', 'fixed', 'free_shipping']),
  discount_value: z.coerce.number().min(0),
  min_purchase: z.coerce.number().min(0).default(0),
  starts_at: z.string().datetime({ offset: true }).optional(),
  ends_at: z.string().datetime({ offset: true }),
  is_active: z.boolean().default(true),
});

export type UpsertPromotionInput = z.infer<typeof upsertPromotionSchema>;

export const upsertVoucherSchema = z.object({
  code: z
    .string()
    .trim()
    .min(3)
    .max(40)
    .transform((v) => v.toUpperCase()),
  title: z.string().trim().min(3).max(150),
  description: z.string().trim().max(500).default(''),
  discount_type: z.enum(['fixed', 'percentage', 'free_shipping']),
  discount_value: z.coerce.number().min(0),
  min_purchase: z.coerce.number().min(0).default(0),
  quota: z.coerce.number().int().min(0).default(1000),
  points_cost: z.coerce.number().int().min(0).nullable().optional(),
  valid_until: z.string().datetime({ offset: true }),
  is_active: z.boolean().default(true),
});

export type UpsertVoucherInput = z.infer<typeof upsertVoucherSchema>;

export const updateTebusMurahSchema = z.object({
  product_id: z.string().uuid(),
  branch_id: z.string().uuid().nullable().default(null),
  required_min_spend: z.coerce.number().min(0),
  special_price: z.coerce.number().positive(),
  is_active: z.boolean().default(true),
});

export type UpdateTebusMurahInput = z.infer<typeof updateTebusMurahSchema>;

export const upsertProductSchema = z.object({
  sku: z.string().trim().min(3).max(64),
  name: z.string().trim().min(2).max(200),
  category: z.string().trim().min(2).max(80),
  unit: z.string().trim().min(1).max(40),
  description: z.string().trim().max(1000).default(''),
  image_url: z.string().trim().min(1).max(500),
  is_tebus_murah: z.boolean().default(false),
  tebus_murah_min_spend: z.coerce.number().min(0).nullable().default(50000),
  promo_price: z.coerce.number().positive().nullable().optional(),
  base_price: z.coerce.number().positive().optional(),
});

export type UpsertProductInput = z.infer<typeof upsertProductSchema>;
