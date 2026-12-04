import { z } from 'zod';
import { MEMBER } from '../../data/seed';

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

const PROFILE_STORAGE_KEY = 'fresh-group.profile.v1';
const ADDRESSES_STORAGE_KEY = 'fresh-group.addresses.v1';

export const DEFAULT_USER_PROFILE: UserProfileData = {
  fullName: MEMBER.name,
  whatsapp: MEMBER.phone,
  email: '',
  birthDate: '1994-05-14',
};

export const DEFAULT_ADDRESSES: SavedAddress[] = [
  {
    id: 'addr-utama-1',
    label: 'Rumah',
    recipientName: MEMBER.name,
    whatsapp: MEMBER.phone,
    city: 'Jambi',
    streetDetail: MEMBER.address,
    isPrimary: true,
  },
  {
    id: 'addr-kantor-2',
    label: 'Kantor',
    recipientName: MEMBER.name,
    whatsapp: MEMBER.phone,
    city: 'Jambi',
    streetDetail: 'Jl. Jenderal Sudirman No. 48, Tambak Sari, Kec. Jambi Selatan, Kota Jambi',
    isPrimary: false,
  },
];

export function loadUserProfile(fallbackName?: string): UserProfileData {
  const initial: UserProfileData = {
    ...DEFAULT_USER_PROFILE,
    fullName: fallbackName?.trim() ? fallbackName.trim() : DEFAULT_USER_PROFILE.fullName,
  };
  try {
    const raw = window.localStorage.getItem(PROFILE_STORAGE_KEY);
    if (!raw) return initial;
    const parsed = userProfileSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : initial;
  } catch {
    return initial;
  }
}

export function saveUserProfile(profile: UserProfileData): void {
  try {
    window.localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profile));
  } catch {
    // Abaikan jika penyimpanan lokal dibatasi browser.
  }
}

export function loadSavedAddresses(): SavedAddress[] {
  try {
    const raw = window.localStorage.getItem(ADDRESSES_STORAGE_KEY);
    if (!raw) return DEFAULT_ADDRESSES;
    const parsed = z.array(addressSchema).min(1).safeParse(JSON.parse(raw));
    if (!parsed.success) return DEFAULT_ADDRESSES;
    const hasPrimary = parsed.data.some((item) => item.isPrimary);
    if (hasPrimary) return parsed.data;
    return parsed.data.map((item, index) => ({ ...item, isPrimary: index === 0 }));
  } catch {
    return DEFAULT_ADDRESSES;
  }
}

export function saveAddresses(addresses: readonly SavedAddress[]): void {
  try {
    window.localStorage.setItem(ADDRESSES_STORAGE_KEY, JSON.stringify(addresses));
  } catch {
    // Abaikan jika penyimpanan lokal dibatasi browser.
  }
}

const FALLBACK_PRIMARY_ADDRESS: SavedAddress = {
  id: 'addr-utama-1',
  label: 'Rumah',
  recipientName: MEMBER.name,
  whatsapp: MEMBER.phone,
  city: 'Jambi',
  streetDetail: MEMBER.address,
  isPrimary: true,
};

export function primaryAddressOf(addresses: readonly SavedAddress[]): SavedAddress {
  return addresses.find((item) => item.isPrimary) ?? addresses[0] ?? FALLBACK_PRIMARY_ADDRESS;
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
