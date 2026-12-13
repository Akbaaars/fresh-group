import { z } from 'zod';

const SAFE_IMAGE_URL_REGEX =
  /^(?:\/[^\s]*|https?:\/\/[^\s]+|data:image\/(?:png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+)$/i;

const safeImageUrlSchema = z
  .string()
  .trim()
  .max(350_000, 'Ukuran gambar banner terlalu besar (maksimal ~250 KB).')
  .refine((val) => val === '' || SAFE_IMAGE_URL_REGEX.test(val), {
    message: 'URL gambar harus berupa path lokal, HTTP/HTTPS, atau data gambar PNG/JPG/WebP.',
  });

export const upsertBannerSchema = z.object({
  title: z.string().trim().min(3, 'Judul banner minimal 3 karakter.').max(150),
  subtitle: z.string().trim().max(240).default(''),
  badge: z.string().trim().max(60).default(''),
  image_url: safeImageUrlSchema.default(''),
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
  barcode: z
    .string()
    .trim()
    .max(64)
    .transform((v) => (v === '' ? null : v))
    .nullable()
    .optional(),
  name: z.string().trim().min(2).max(200),
  category: z.string().trim().min(2).max(80),
  unit: z.string().trim().min(1).max(40),
  description: z.string().trim().max(1000).default(''),
  image_url: safeImageUrlSchema.refine((val) => val.length > 0, {
    message: 'URL atau foto produk wajib diisi.',
  }),
  is_tebus_murah: z.boolean().default(false),
  tebus_murah_min_spend: z.coerce.number().min(0).nullable().default(50000),
  promo_price: z.coerce.number().positive().nullable().optional(),
  base_price: z.coerce.number().positive().optional(),
  apply_price_to_all_branches: z.boolean().default(false),
});

export type UpsertProductInput = z.infer<typeof upsertProductSchema>;

export const createBranchSchema = z.object({
  branch_code: z
    .string()
    .trim()
    .min(3, 'Kode cabang minimal 3 karakter.')
    .max(32)
    .regex(/^[A-Za-z0-9-]+$/, 'Kode cabang hanya boleh berisi huruf, angka, dan tanda hubung.')
    .transform((v) => v.toUpperCase()),
  name: z.string().trim().min(3, 'Nama gerai minimal 3 karakter.').max(150),
  city: z.string().trim().min(2, 'Kota wajib diisi.').max(100),
  province: z.string().trim().min(2, 'Provinsi wajib diisi.').max(100),
  address: z.string().trim().min(8, 'Alamat lengkap minimal 8 karakter.').max(500),
  latitude: z.coerce.number().min(-90).max(90),
  longitude: z.coerce.number().min(-180).max(180),
  delivery_fee: z.coerce.number().min(0).default(10000),
  free_shipping_min: z.coerce.number().min(0).default(85000),
  whatsapp: z.string().trim().max(24).nullable().optional(),
  operational_hours: z.record(z.string(), z.string()).default({ 'Senin-Minggu': '08:00-21:00' }),
  is_online_open: z.boolean().default(true),
  catalog_source_branch_id: z.string().uuid().nullable().optional(),
});

export type CreateBranchInput = z.infer<typeof createBranchSchema>;

export const updateBranchSchema = z.object({
  name: z.string().trim().min(3, 'Nama gerai minimal 3 karakter.').max(150),
  city: z.string().trim().min(2, 'Kota wajib diisi.').max(100),
  province: z.string().trim().min(2, 'Provinsi wajib diisi.').max(100),
  address: z.string().trim().min(8, 'Alamat lengkap minimal 8 karakter.').max(500),
  latitude: z.coerce.number().min(-90).max(90),
  longitude: z.coerce.number().min(-180).max(180),
  delivery_fee: z.coerce.number().min(0).default(10000),
  free_shipping_min: z.coerce.number().min(0).default(85000),
  whatsapp: z.string().trim().max(24).nullable().optional(),
  operational_hours: z.record(z.string(), z.string()).default({ 'Senin-Minggu': '08:00-21:00' }),
  is_online_open: z.boolean().optional(),
  is_active: z.boolean().optional(),
});

export type UpdateBranchInput = z.infer<typeof updateBranchSchema>;

export const updateBranchOnlineSchema = z.object({
  is_online_open: z.boolean(),
});

export type UpdateBranchOnlineInput = z.infer<typeof updateBranchOnlineSchema>;

export const hqOrdersQuerySchema = z.object({
  branch_id: z.string().uuid().optional(),
  limit: z.coerce.number().int().min(1).max(200).default(100),
});

export type HqOrdersQuery = z.infer<typeof hqOrdersQuerySchema>;

export const hqUpdateOrderStatusSchema = z.object({
  status: z.enum(['preparing', 'delivering', 'ready_pickup', 'completed', 'cancelled']),
  note: z.string().trim().max(240).optional(),
});

export type HqUpdateOrderStatusInput = z.infer<typeof hqUpdateOrderStatusSchema>;

export const hqUpdateInventorySchema = z
  .object({
    stock_qty: z.coerce.number().int().min(0).max(100_000).optional(),
    is_available: z.boolean().optional(),
    base_price: z.coerce.number().positive().optional(),
    promo_price: z.coerce.number().positive().nullable().optional(),
  })
  .refine(
    (data) =>
      data.stock_qty !== undefined ||
      data.is_available !== undefined ||
      data.base_price !== undefined ||
      data.promo_price !== undefined,
    {
      message: 'Minimal satu kolom inventori atau harga wajib diisi.',
    },
  );

export type HqUpdateInventoryInput = z.infer<typeof hqUpdateInventorySchema>;

export const updateStorefrontSettingsSchema = z.object({
  ticker_text: z.string().trim().min(3, 'Teks ticker minimal 3 karakter.').max(300),
});

export type UpdateStorefrontSettingsInput = z.infer<typeof updateStorefrontSettingsSchema>;

export const staffRoleSchema = z.enum(['branch_admin', 'courier', 'hq_admin']);

const staffPhoneSchema = z
  .string()
  .trim()
  .transform((val) => {
    const digits = val.replace(/\D/g, '');
    if (digits.startsWith('62')) return `0${digits.slice(2)}`;
    return digits;
  })
  .refine((val) => /^08\d{8,12}$/.test(val), {
    message: 'Nomor WhatsApp harus format Indonesia yang valid (contoh: 0812xxxxxxxx).',
  });

export const createStaffSchema = z
  .object({
    full_name: z.string().trim().min(2, 'Nama lengkap minimal 2 karakter.').max(120),
    phone_number: staffPhoneSchema,
    password: z.string().min(6, 'Kata sandi minimal 6 karakter.').max(128),
    role: staffRoleSchema,
    assigned_branch_id: z.string().uuid('ID cabang tidak valid.').nullable().default(null),
  })
  .superRefine((data, ctx) => {
    if ((data.role === 'branch_admin' || data.role === 'courier') && !data.assigned_branch_id) {
      ctx.addIssue({
        code: 'custom',
        path: ['assigned_branch_id'],
        message: 'Cabang tugas wajib dipilih untuk Admin Cabang dan Kurir.',
      });
    }
    if (data.role === 'hq_admin' && data.assigned_branch_id !== null) {
      ctx.addIssue({
        code: 'custom',
        path: ['assigned_branch_id'],
        message: 'Admin Pusat HQ tidak terikat pada satu cabang.',
      });
    }
  });

export type CreateStaffInput = z.infer<typeof createStaffSchema>;

export const updateStaffSchema = z
  .object({
    full_name: z.string().trim().min(2, 'Nama lengkap minimal 2 karakter.').max(120),
    phone_number: staffPhoneSchema,
    role: staffRoleSchema,
    assigned_branch_id: z.string().uuid('ID cabang tidak valid.').nullable().default(null),
    new_password: z.string().min(6, 'Kata sandi baru minimal 6 karakter.').max(128).optional(),
  })
  .superRefine((data, ctx) => {
    if ((data.role === 'branch_admin' || data.role === 'courier') && !data.assigned_branch_id) {
      ctx.addIssue({
        code: 'custom',
        path: ['assigned_branch_id'],
        message: 'Cabang tugas wajib dipilih untuk Admin Cabang dan Kurir.',
      });
    }
    if (data.role === 'hq_admin' && data.assigned_branch_id !== null) {
      ctx.addIssue({
        code: 'custom',
        path: ['assigned_branch_id'],
        message: 'Admin Pusat HQ tidak terikat pada satu cabang.',
      });
    }
  });

export type UpdateStaffInput = z.infer<typeof updateStaffSchema>;
