import { z } from 'zod';
import { VOUCHERS } from '../../data/seed';
import { money } from '../../lib/format';

export const voucherWalletItemSchema = z.object({
  id: z.string().min(1),
  code: z.string().min(3).max(32),
  title: z.string().min(2),
  description: z.string().min(2),
  kind: z.enum(['fixed', 'shipping']),
  value: z.number().nonnegative(),
  minSpend: z.number().nonnegative(),
  validUntil: z.string().min(2),
  status: z.enum(['active', 'used']),
  usedAt: z.string().optional(),
  terms: z.array(z.string()).min(1),
  source: z.enum(['bawaan', 'tukar_poin']),
});

export type VoucherWalletItem = z.infer<typeof voucherWalletItemSchema>;

const STORAGE_KEY = 'fresh-group.voucher-wallet.v1';

function buildDefaultTerms(kind: 'fixed' | 'shipping', minSpend: number): string[] {
  if (kind === 'shipping') {
    return [
      'Berlaku untuk pesanan dengan metode Antar ke alamat.',
      minSpend > 0
        ? `Minimal belanja ${money(minSpend)} sebelum ongkos kirim.`
        : 'Berlaku tanpa minimal belanja.',
      'Dapat digunakan satu kali per transaksi yang memenuhi syarat.',
    ];
  }
  return [
    minSpend > 0
      ? `Berlaku untuk minimal belanja ${money(minSpend)} di cabang aktif.`
      : 'Berlaku tanpa minimal belanja di semua cabang aktif.',
    'Berlaku untuk pesanan Antar ke alamat maupun Ambil di toko.',
    'Tidak dapat digabungkan dengan kode voucher lain dalam satu pesanan.',
  ];
}

export const DEFAULT_WALLET_VOUCHERS: VoucherWalletItem[] = [
  ...VOUCHERS.map((voucher, index) => ({
    id: `vw-bawaan-${index + 1}`,
    code: voucher.code,
    title: voucher.title,
    description: voucher.description,
    kind: voucher.kind,
    value: voucher.value,
    minSpend: voucher.minSpend,
    validUntil: voucher.validUntil,
    status: 'active' as const,
    terms: buildDefaultTerms(voucher.kind, voucher.minSpend),
    source: 'bawaan' as const,
  })),
  {
    id: 'vw-riwayat-1',
    code: 'HEMATFRESH5',
    title: 'Potongan Belanja Rp 5.000',
    description: 'Voucher belanja harian yang telah digunakan pada transaksi sebelumnya.',
    kind: 'fixed',
    value: 5000,
    minSpend: 40000,
    validUntil: '30 November 2026',
    status: 'used',
    usedAt: '28 November 2026',
    terms: buildDefaultTerms('fixed', 40000),
    source: 'bawaan',
  },
];

export function loadVoucherWallet(): VoucherWalletItem[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_WALLET_VOUCHERS;
    const parsed = z.array(voucherWalletItemSchema).min(1).safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : DEFAULT_WALLET_VOUCHERS;
  } catch {
    return DEFAULT_WALLET_VOUCHERS;
  }
}

export function saveVoucherWallet(vouchers: readonly VoucherWalletItem[]): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(vouchers));
  } catch {
    // Abaikan jika penyimpanan lokal dibatasi browser.
  }
}
