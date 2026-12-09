import { z } from 'zod';
import type { ApiMemberAddress } from '../../lib/api';
import { displayMemberName, type SessionMember } from '../../lib/session';

export const userProfileSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, 'Nama lengkap minimal 2 karakter.')
    .max(80, 'Nama lengkap maksimal 80 karakter.'),
  whatsapp: z
    .string()
    .trim()
    .regex(/^(\+62|62|0)[0-9\-\s]{8,16}$/, 'Masukkan nomor WhatsApp Indonesia yang valid.'),
  email: z
    .string()
    .trim()
    .refine((value) => value === '' || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value), {
      message: 'Format alamat email belum sesuai.',
    }),
  birthDate: z
    .string()
    .trim()
    .refine((value) => value === '' || /^\d{4}-\d{2}-\d{2}$/.test(value), {
      message: 'Pilih tanggal lahir yang valid.',
    }),
  gender: z.enum(['', 'Laki-laki', 'Perempuan']).optional().default(''),
});

export type UserProfileData = z.infer<typeof userProfileSchema>;

export const addressSchema = z.object({
  id: z.string().min(1),
  label: z
    .string()
    .trim()
    .min(2, 'Label alamat minimal 2 karakter.')
    .max(30, 'Label alamat maksimal 30 karakter.'),
  recipientName: z
    .string()
    .trim()
    .min(2, 'Nama penerima minimal 2 karakter.')
    .max(80, 'Nama penerima maksimal 80 karakter.'),
  whatsapp: z
    .string()
    .trim()
    .regex(/^(\+62|62|0)[0-9\-\s]{8,16}$/, 'Masukkan nomor WhatsApp penerima yang valid.'),
  city: z.string().trim().min(2, 'Kota wajib diisi.').max(60, 'Nama kota terlalu panjang.'),
  streetDetail: z
    .string()
    .trim()
    .min(8, 'Detail jalan dan patokan minimal 8 karakter.')
    .max(240, 'Detail alamat maksimal 240 karakter.'),
  isPrimary: z.boolean(),
});

export type SavedAddress = z.infer<typeof addressSchema>;

export const addressInputSchema = addressSchema.omit({ id: true, isPrimary: true });

export type AddressInput = z.infer<typeof addressInputSchema>;

/** Membangun data profil awal langsung dari akun sesi yang sedang login (tanpa data akun lain). */
export function profileFromSessionMember(member: SessionMember): UserProfileData {
  return {
    fullName: displayMemberName(member.name),
    whatsapp: member.phoneNumber?.trim() || '',
    email: member.email?.trim() || '',
    birthDate: member.birthDate?.trim() || '',
    gender: '',
  };
}

/** Memetakan alamat dari API PostgreSQL ke bentuk UI. */
export function addressFromApi(api: ApiMemberAddress): SavedAddress {
  return {
    id: api.id,
    label: api.label,
    recipientName: api.recipient_name,
    whatsapp: api.whatsapp,
    city: api.city,
    streetDetail: api.street_detail,
    isPrimary: api.is_primary,
  };
}

export function primaryAddressOf(addresses: readonly SavedAddress[]): SavedAddress | undefined {
  return addresses.find((item) => item.isPrimary) ?? addresses[0];
}

export const changePasswordFormSchema = z
  .object({
    currentPassword: z
      .string()
      .min(1, 'Kata sandi saat ini wajib diisi.')
      .max(128, 'Kata sandi saat ini terlalu panjang.'),
    newPassword: z
      .string()
      .min(6, 'Kata sandi baru minimal 6 karakter.')
      .max(128, 'Kata sandi baru maksimal 128 karakter.'),
    confirmPassword: z.string().min(1, 'Konfirmasi kata sandi baru wajib diisi.'),
  })
  .refine((data) => data.currentPassword !== data.newPassword, {
    path: ['newPassword'],
    message: 'Kata sandi baru harus berbeda dari kata sandi saat ini.',
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Konfirmasi kata sandi belum sama.',
  });

export type ChangePasswordFormData = z.infer<typeof changePasswordFormSchema>;
