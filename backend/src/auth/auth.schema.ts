import { z } from 'zod';

export function normalizePhone(value: string): string | null {
  const digits = value.replace(/\D/g, '');
  const local = digits.startsWith('62') ? `0${digits.slice(2)}` : digits;
  return /^08\d{8,11}$/.test(local) ? local : null;
}

export function maskPhone(phone: string): string {
  if (phone.length < 8) return phone;
  return `${phone.slice(0, 4)}-****-${phone.slice(-4)}`;
}

export const phoneNumberSchema = z
  .string()
  .trim()
  .min(1, 'Nomor WhatsApp wajib diisi.')
  .max(20, 'Nomor WhatsApp terlalu panjang.')
  .transform((value, ctx) => {
    const normalized = normalizePhone(value);
    if (!normalized) {
      ctx.addIssue({
        code: 'custom',
        message: 'Nomor WhatsApp Indonesia tidak valid. Contoh: 081274001122.',
      });
      return z.NEVER;
    }
    return normalized;
  });

export const fullNameSchema = z
  .string()
  .trim()
  .min(2, 'Nama lengkap minimal 2 karakter.')
  .max(80, 'Nama lengkap maksimal 80 karakter.');

export const passwordSchema = z
  .string()
  .min(6, 'Kata sandi minimal 6 karakter.')
  .max(128, 'Kata sandi maksimal 128 karakter.');

export const registerSchema = z.object({
  fullName: fullNameSchema,
  phoneNumber: phoneNumberSchema,
  password: passwordSchema,
});

export const loginSchema = z.object({
  phoneNumber: phoneNumberSchema,
  password: z
    .string()
    .min(1, 'Kata sandi wajib diisi.')
    .max(128, 'Kata sandi maksimal 128 karakter.'),
});

export const changePasswordSchema = z
  .object({
    currentPassword: z
      .string()
      .min(1, 'Kata sandi saat ini wajib diisi.')
      .max(128, 'Kata sandi saat ini terlalu panjang.'),
    newPassword: passwordSchema,
  })
  .refine((data) => data.currentPassword !== data.newPassword, {
    path: ['newPassword'],
    message: 'Kata sandi baru harus berbeda dari kata sandi saat ini.',
  });

const MEMBER_CODE_PATTERN = /^FG[A-Z0-9-]{4,18}$/;

export function maskMemberCode(code: string): string {
  const upper = code.trim().toUpperCase();
  if (upper.length <= 6) return upper;
  return `${upper.slice(0, 3)}-****-${upper.slice(-4)}`;
}

export const checkAccountSchema = z.object({
  identifier: z
    .string()
    .trim()
    .min(1, 'Nomor WhatsApp atau nomor member wajib diisi.')
    .max(32, 'Nomor WhatsApp atau nomor member terlalu panjang.')
    .transform((value, ctx) => {
      const normalizedPhone = normalizePhone(value);
      if (normalizedPhone) {
        return {
          channel: 'phone' as const,
          normalizedIdentifier: normalizedPhone,
          maskedIdentifier: maskPhone(normalizedPhone),
        };
      }
      const upper = value.toUpperCase();
      if (MEMBER_CODE_PATTERN.test(upper)) {
        return {
          channel: 'member_code' as const,
          normalizedIdentifier: upper,
          maskedIdentifier: maskMemberCode(upper),
        };
      }
      ctx.addIssue({
        code: 'custom',
        message: 'Gunakan nomor WhatsApp Indonesia (08...) atau nomor member (FG-...).',
      });
      return z.NEVER;
    }),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;
export type CheckAccountInput = z.infer<typeof checkAccountSchema>;
