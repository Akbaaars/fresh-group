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

const MEMBER_CODE_PATTERN = /^FG[A-Z0-9-]{4,18}$/;

export function maskMemberCode(code: string): string {
  const upper = code.trim().toUpperCase();
  if (upper.length <= 6) return upper;
  return `${upper.slice(0, 3)}-****-${upper.slice(-4)}`;
}

export const loginSchema = z
  .object({
    phoneNumber: z.string().trim().optional(),
    identifier: z.string().trim().optional(),
    password: z
      .string()
      .min(1, 'Kata sandi wajib diisi.')
      .max(128, 'Kata sandi maksimal 128 karakter.'),
  })
  .transform((data, ctx) => {
    const raw = (data.identifier ?? data.phoneNumber ?? '').trim();
    if (!raw) {
      ctx.addIssue({
        code: 'custom',
        path: ['identifier'],
        message: 'Nomor WhatsApp atau nomor member wajib diisi.',
      });
      return z.NEVER;
    }
    if (raw.length > 32) {
      ctx.addIssue({
        code: 'custom',
        path: ['identifier'],
        message: 'Nomor WhatsApp atau nomor member terlalu panjang.',
      });
      return z.NEVER;
    }

    const normalizedPhone = normalizePhone(raw);
    if (normalizedPhone) {
      return {
        channel: 'phone' as const,
        normalizedIdentifier: normalizedPhone,
        phoneNumber: normalizedPhone,
        password: data.password,
      };
    }

    const upper = raw.toUpperCase();
    if (MEMBER_CODE_PATTERN.test(upper)) {
      return {
        channel: 'member_code' as const,
        normalizedIdentifier: upper,
        phoneNumber: upper,
        password: data.password,
      };
    }

    ctx.addIssue({
      code: 'custom',
      path: data.identifier !== undefined ? ['identifier'] : ['phoneNumber'],
      message:
        data.identifier !== undefined
          ? 'Gunakan nomor WhatsApp Indonesia (08...) atau nomor member (FG-...).'
          : 'Nomor WhatsApp Indonesia tidak valid. Contoh: 081274001122.',
    });
    return z.NEVER;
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
export type LoginInput = {
  phoneNumber?: string;
  identifier?: string;
  channel?: 'phone' | 'member_code';
  normalizedIdentifier?: string;
  password: string;
};
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;
export type CheckAccountInput = z.infer<typeof checkAccountSchema>;
