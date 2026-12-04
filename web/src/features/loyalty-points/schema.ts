import { z } from 'zod';

export interface RewardCatalogItem {
  id: string;
  codePrefix: string;
  title: string;
  description: string;
  pointsCost: number;
  kind: 'fixed' | 'shipping';
  value: number;
  minSpend: number;
}

export const REWARD_CATALOG: readonly RewardCatalogItem[] = [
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
    kind: 'shipping',
    value: 10000,
    minSpend: 0,
  },
];

export const redeemRewardSchema = z
  .object({
    rewardId: z.string().min(1, 'Pilihan reward tidak valid.'),
    pointsCost: z.number().int().positive('Biaya poin harus lebih dari nol.'),
    currentPoints: z.number().int().nonnegative('Saldo poin tidak valid.'),
  })
  .refine((data) => data.currentPoints >= data.pointsCost, {
    message: 'Saldo Fresh Poin Anda belum mencukupi untuk penukaran ini.',
    path: ['currentPoints'],
  });

export const pointMutationSchema = z.object({
  id: z.string().min(1),
  type: z.enum(['earn', 'redeem']),
  amount: z.number().int().positive(),
  dateLabel: z.string().min(2),
  title: z.string().min(2),
  description: z.string().min(2),
});

export type PointMutation = z.infer<typeof pointMutationSchema>;

const MUTATIONS_STORAGE_KEY = 'fresh-group.point-mutations.v1';

export const DEFAULT_POINT_MUTATIONS: PointMutation[] = [
  {
    id: 'pm-1',
    type: 'earn',
    amount: 103,
    dateLabel: '03 Desember 2026',
    title: 'Poin Belanja Toko · Fresh Ulu Palembang',
    description: 'Tambahan poin dari transaksi kasir QR Member.',
  },
  {
    id: 'pm-2',
    type: 'earn',
    amount: 420,
    dateLabel: '29 November 2026',
    title: 'Pesanan Aplikasi · Fresh One Mayang',
    description: 'Perolehan poin belanja kebutuhan rumah tangga.',
  },
  {
    id: 'pm-3',
    type: 'redeem',
    amount: 2500,
    dateLabel: '22 November 2026',
    title: 'Potongan Checkout · Aplikasi',
    description: 'Penggunaan saldo Fresh Poin untuk potongan pembayaran.',
  },
  {
    id: 'pm-4',
    type: 'earn',
    amount: 1200,
    dateLabel: '14 November 2026',
    title: 'Bonus Poin Member',
    description: 'Apresiasi transaksi rutin bulanan Fresh Group.',
  },
];

export function loadPointMutations(): PointMutation[] {
  try {
    const raw = window.localStorage.getItem(MUTATIONS_STORAGE_KEY);
    if (!raw) return DEFAULT_POINT_MUTATIONS;
    const parsed = z.array(pointMutationSchema).safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : DEFAULT_POINT_MUTATIONS;
  } catch {
    return DEFAULT_POINT_MUTATIONS;
  }
}

export function savePointMutations(mutations: readonly PointMutation[]): void {
  try {
    window.localStorage.setItem(MUTATIONS_STORAGE_KEY, JSON.stringify(mutations));
  } catch {
    // Abaikan jika penyimpanan lokal dibatasi browser.
  }
}
