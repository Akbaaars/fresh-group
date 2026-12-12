import type { ApiVoucher } from '../../lib/api';
import { money } from '../../lib/format';

export interface VoucherWalletItem {
  id: string;
  code: string;
  title: string;
  description: string;
  kind: 'fixed' | 'percentage' | 'shipping';
  value: number;
  minSpend: number;
  validUntil: string;
  status: 'active' | 'used';
  usedAt?: string;
  terms: string[];
  source: 'bawaan' | 'tukar_poin';
}

function buildVoucherTerms(
  kind: 'fixed' | 'percentage' | 'shipping',
  minSpend: number,
  source: 'bawaan' | 'tukar_poin',
): string[] {
  const base =
    kind === 'shipping'
      ? [
          'Berlaku untuk pesanan dengan metode Antar ke alamat.',
          minSpend > 0
            ? `Minimal belanja ${money(minSpend)} sebelum ongkos kirim.`
            : 'Berlaku tanpa minimal belanja.',
        ]
      : [
          minSpend > 0
            ? `Berlaku untuk minimal belanja ${money(minSpend)} di cabang aktif.`
            : 'Berlaku tanpa minimal belanja di semua cabang aktif.',
          'Berlaku untuk pesanan Antar ke alamat maupun Ambil di toko.',
        ];
  return [
    ...base,
    source === 'tukar_poin'
      ? 'Hasil penukaran Fresh Poin, dapat dipakai satu kali saat checkout.'
      : 'Tidak dapat digabungkan dengan kode voucher lain dalam satu pesanan.',
  ];
}

function formatVoucherDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });
}

/** Memetakan voucher milik akun (`user_vouchers`) dari PostgreSQL ke dompet voucher UI. */
export function voucherFromApi(api: ApiVoucher): VoucherWalletItem {
  const kind: 'fixed' | 'percentage' | 'shipping' =
    api.discount_type === 'free_shipping'
      ? 'shipping'
      : api.discount_type === 'percentage'
        ? 'percentage'
        : 'fixed';
  const source: 'bawaan' | 'tukar_poin' = api.source === 'tukar_poin' ? 'tukar_poin' : 'bawaan';
  const status: 'active' | 'used' = api.status === 'available' ? 'active' : 'used';
  return {
    id: api.id,
    code: api.code,
    title: api.title,
    description: api.description || 'Voucher belanja akun member Fresh Swalayan.',
    kind,
    value: api.discount_value,
    minSpend: api.min_purchase,
    validUntil: formatVoucherDate(api.valid_until),
    status,
    usedAt: api.used_at ? formatVoucherDate(api.used_at) : undefined,
    terms: buildVoucherTerms(kind, api.min_purchase, source),
    source,
  };
}
