import { z } from 'zod';
import type { Branch, Product } from '../../data/seed';
import { productSlug, resolveBranchById } from '../../lib/mapping';

export const CANCEL_REASONS = [
  'Ingin mengubah alamat atau jadwal pengantaran',
  'Ingin menambah atau mengurangi daftar barang',
  'Berubah pikiran atau salah pilih cabang',
  'Menemukan kebutuhan mendesak di toko fisik',
] as const;

export const cancelOrderSchema = z.object({
  reason: z.string().trim().min(3, 'Pilih salah satu alasan pembatalan pesanan Anda.'),
  note: z.string().trim().max(160, 'Catatan tambahan maksimal 160 karakter.'),
});

export type CancelOrderInput = z.infer<typeof cancelOrderSchema>;

export const orderReviewSchema = z.object({
  rating: z
    .number()
    .int()
    .min(1, 'Pilih minimal 1 bintang untuk menilai pesanan Anda.')
    .max(5, 'Nilai ulasan maksimal 5 bintang.'),
  comment: z
    .string()
    .trim()
    .min(5, 'Tuliskan ulasan singkat minimal 5 karakter.')
    .max(240, 'Ulasan maksimal 240 karakter.'),
});

export type OrderReviewInput = z.infer<typeof orderReviewSchema>;

export interface OrderCancellationRecord {
  orderId: string;
  reason: string;
  note: string;
  cancelledAt: string;
}

export interface OrderReviewRecord {
  orderId: string;
  rating: number;
  comment: string;
  submittedAt: string;
}

export function formatOrderDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  const datePart = date.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
  const timePart = date
    .toLocaleTimeString('id-ID', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    })
    .replace(':', '.');
  return `${datePart} · ${timePart} WIB`;
}

export function resolveCatalogProduct(
  apiProductId: string,
  catalog: readonly Product[],
  fallbackName?: string,
): Product | undefined {
  const direct = catalog.find(
    (product) => product.id === apiProductId || product.sku === apiProductId,
  );
  if (direct) return direct;
  const slug = productSlug(apiProductId);
  if (slug) {
    const bySlug = catalog.find((product) => product.id === slug || product.sku === slug);
    if (bySlug) return bySlug;
  }
  if (fallbackName) {
    const target = fallbackName.trim().toLowerCase();
    return catalog.find((product) => product.name.trim().toLowerCase() === target);
  }
  return undefined;
}

export function resolveOrderBranch(
  branches: readonly Branch[],
  branchId?: string,
  branchName?: string,
): Branch | undefined {
  if (branchId) {
    const matchedById = resolveBranchById(branches, branchId);
    if (matchedById) return matchedById;
  }
  if (branchName) {
    const normalized = branchName.trim().toLowerCase();
    return branches.find(
      (branch) =>
        branch.name.toLowerCase() === normalized ||
        normalized.includes(branch.name.toLowerCase()) ||
        branch.name.toLowerCase().includes(normalized),
    );
  }
  return undefined;
}

export function buildBranchWhatsAppUrl(
  whatsapp: string | undefined,
  orderNumber: string,
): string | null {
  if (!whatsapp) return null;
  const digits = whatsapp.replace(/\D/g, '');
  if (!digits) return null;
  const normalized = digits.startsWith('0')
    ? `62${digits.slice(1)}`
    : digits.startsWith('62')
      ? digits
      : `62${digits}`;
  const text = encodeURIComponent(
    `Halo tim Fresh Swalayan, saya ingin menanyakan pesanan ${orderNumber}.`,
  );
  return `https://wa.me/${normalized}?text=${text}`;
}
