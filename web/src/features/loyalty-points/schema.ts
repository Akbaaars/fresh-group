import { z } from 'zod';
import type { ApiPointMutation } from '../../lib/api';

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

export interface PointMutation {
  id: string;
  type: 'earn' | 'redeem';
  amount: number;
  dateLabel: string;
  title: string;
  description: string;
}

function formatIndoDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });
}

/** Memetakan mutasi ledger poin dari PostgreSQL ke format kartu riwayat. */
export function pointMutationFromApi(api: ApiPointMutation): PointMutation {
  return {
    id: api.id,
    type: api.type,
    amount: api.amount,
    dateLabel: formatIndoDate(api.created_at),
    title: api.title,
    description: api.description,
  };
}
