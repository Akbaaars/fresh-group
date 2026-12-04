import { z } from 'zod';
import { BRANCHES, PRODUCTS, TEBUS_PRODUCTS, type Branch, type Product } from '../../data/seed';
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

const cancellationRecordSchema = z.object({
  orderId: z.string().min(1),
  reason: z.string().min(3),
  note: z.string(),
  cancelledAt: z.string().min(2),
});

const reviewRecordSchema = z.object({
  orderId: z.string().min(1),
  rating: z.number().int().min(1).max(5),
  comment: z.string().min(5),
  submittedAt: z.string().min(2),
});

const CANCELLATIONS_PREFIX = 'fresh-group.order-cancellations.v2:';
const REVIEWS_PREFIX = 'fresh-group.order-reviews.v2:';

export function loadOrderCancellations(userId: string): Record<string, OrderCancellationRecord> {
  try {
    const raw = window.localStorage.getItem(`${CANCELLATIONS_PREFIX}${userId}`);
    if (!raw) return {};
    const parsed = z.record(z.string(), cancellationRecordSchema).safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : {};
  } catch {
    return {};
  }
}

export function saveOrderCancellations(
  userId: string,
  records: Record<string, OrderCancellationRecord>,
): void {
  try {
    window.localStorage.setItem(`${CANCELLATIONS_PREFIX}${userId}`, JSON.stringify(records));
  } catch {
    // Abaikan jika penyimpanan lokal dibatasi browser.
  }
}

export function loadOrderReviews(userId: string): Record<string, OrderReviewRecord> {
  try {
    const raw = window.localStorage.getItem(`${REVIEWS_PREFIX}${userId}`);
    if (!raw) return {};
    const parsed = z.record(z.string(), reviewRecordSchema).safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : {};
  } catch {
    return {};
  }
}

export function saveOrderReviews(
  userId: string,
  records: Record<string, OrderReviewRecord>,
): void {
  try {
    window.localStorage.setItem(`${REVIEWS_PREFIX}${userId}`, JSON.stringify(records));
  } catch {
    // Abaikan jika penyimpanan lokal dibatasi browser.
  }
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

const ALL_CATALOG_PRODUCTS: readonly Product[] = [...PRODUCTS, ...TEBUS_PRODUCTS];

export function resolveCatalogProduct(
  apiProductId: string,
  fallbackName?: string,
): Product | undefined {
  const slug = productSlug(apiProductId);
  if (slug) {
    const bySlug = ALL_CATALOG_PRODUCTS.find(
      (product) => product.id === slug || product.sku === slug,
    );
    if (bySlug) return bySlug;
  }
  const direct = ALL_CATALOG_PRODUCTS.find(
    (product) => product.id === apiProductId || product.sku === apiProductId,
  );
  if (direct) return direct;
  if (fallbackName) {
    const target = fallbackName.trim().toLowerCase();
    return ALL_CATALOG_PRODUCTS.find((product) => product.name.trim().toLowerCase() === target);
  }
  return undefined;
}

export function resolveOrderBranch(
  branches: readonly Branch[],
  branchId?: string,
  branchName?: string,
): Branch | undefined {
  const pool = branches.length > 0 ? branches : BRANCHES;
  if (branchId) {
    const matchedById = resolveBranchById(pool, branchId);
    if (matchedById) return matchedById;
  }
  if (branchName) {
    const normalized = branchName.trim().toLowerCase();
    return pool.find(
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
