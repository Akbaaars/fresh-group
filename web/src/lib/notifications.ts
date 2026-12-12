import type { Branch, Product } from '../data/seed';
import type { VoucherWalletItem } from '../features/vouchers/schema';
import type { ApiOrder } from './api';
import { discountPercent, money } from './format';
import type { SessionMember } from './session';

export type NotificationCategory = 'orders' | 'promo';
export type NotificationTarget = 'orders' | 'promo' | 'vouchers' | 'missions' | 'points';

export interface AppNotification {
  id: string;
  category: NotificationCategory;
  title: string;
  body: string;
  timeLabel: string;
  target: NotificationTarget;
  accent: 'fresh' | 'loyalty' | 'promo';
}

const READ_NOTICES_PREFIX = 'fresh-group.read-notices.v1:';

const ORDER_STATUS_COPY: Record<string, { title: string; detail: string }> = {
  pending: {
    title: 'Menunggu konfirmasi gerai',
    detail: 'Pesanan Anda sudah diterima dan segera diproses tim cabang.',
  },
  confirmed: {
    title: 'Pesanan dikonfirmasi',
    detail: 'Tim toko mulai menyiapkan belanjaan Anda.',
  },
  preparing: {
    title: 'Pesanan sedang disiapkan',
    detail: 'Produk pilihan Anda sedang diperiksa kesegarannya oleh staf cabang.',
  },
  packing: {
    title: 'Pesanan sedang dikemas',
    detail: 'Produk pilihan Anda sedang diperiksa kesegarannya sebelum dikirim.',
  },
  ready_pickup: {
    title: 'Pesanan siap diambil di gerai',
    detail: 'Tunjukkan nomor pesanan atau QR Member Anda di loket pengambilan gerai.',
  },
  ready_for_pickup: {
    title: 'Pesanan siap diambil',
    detail: 'Tunjukkan nomor pesanan Anda di loket pengambilan gerai.',
  },
  delivering: {
    title: 'Kurir sedang menuju lokasi Anda',
    detail: 'Pantau pengiriman pesanan Anda di halaman Pesanan.',
  },
  out_for_delivery: {
    title: 'Kurir sedang menuju lokasi Anda',
    detail: 'Pantau pengiriman pesanan Anda di halaman Pesanan.',
  },
  completed: {
    title: 'Pesanan selesai',
    detail: 'Terima kasih telah berbelanja di Fresh Swalayan.',
  },
  cancelled: {
    title: 'Pesanan dibatalkan',
    detail: 'Lihat rincian pembatalan pada riwayat pesanan Anda.',
  },
};

function formatShortDate(iso: string): string {
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return 'Terbaru';
  return parsed.toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function readStorageKey(accountKey: string): string {
  const safe = accountKey.trim() || 'guest';
  return `${READ_NOTICES_PREFIX}${safe}`;
}

export function loadReadNotificationIds(accountKey: string): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(readStorageKey(accountKey));
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return Array.from(
      new Set(
        parsed.filter((entry): entry is string => typeof entry === 'string' && entry.trim() !== ''),
      ),
    );
  } catch {
    return [];
  }
}

export function saveReadNotificationIds(accountKey: string, ids: readonly string[]): void {
  if (typeof window === 'undefined') return;
  try {
    const unique = Array.from(new Set(ids.filter((entry) => entry.trim().length > 0)));
    window.localStorage.setItem(readStorageKey(accountKey), JSON.stringify(unique));
  } catch {
    // Abaikan jika penyimpanan browser terbatas
  }
}

export function buildLiveNotifications(params: {
  branch: Branch;
  member: SessionMember;
  orders: readonly ApiOrder[];
  products: readonly Product[];
  vouchers: readonly VoucherWalletItem[];
}): AppNotification[] {
  const { branch, member, orders, products, vouchers } = params;
  const list: AppNotification[] = [];

  // 1. Pesanan & Akun — dari GET /v1/orders & GET /v1/me
  const sortedOrders = [...orders]
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
    .slice(0, 4);

  for (const order of sortedOrders) {
    const statusInfo = ORDER_STATUS_COPY[order.order_status] ?? {
      title: 'Pembaruan status pesanan',
      detail: 'Ketuk untuk memeriksa status terbaru pesanan Anda.',
    };
    list.push({
      id: `order:${order.id}:${order.order_status}`,
      category: 'orders',
      title: `${statusInfo.title} · ${order.order_number}`,
      body: `${statusInfo.detail} Total ${money(order.grand_total)}.`,
      timeLabel: formatShortDate(order.created_at),
      target: 'orders',
      accent: order.order_status === 'cancelled' ? 'promo' : 'fresh',
    });
  }

  const stampCount = Math.min(4, Math.max(0, member.stamp ?? orders.length));
  list.push({
    id: `account:mission:${stampCount}`,
    category: 'orders',
    title:
      stampCount >= 4
        ? 'Misi Belanja selesai, bonus 500 Poin siap diklaim'
        : `Misi Belanja: ${stampCount}/4 stempel terkumpul`,
    body:
      stampCount >= 4
        ? 'Buka halaman Misi Belanja untuk mengklaim tambahan 500 Fresh Poin.'
        : 'Selesaikan transaksi berikutnya untuk melengkapi stempel dan meraih bonus 500 Fresh Poin.',
    timeLabel: 'Akun Member',
    target: 'missions',
    accent: 'fresh',
  });

  if (member.points > 0) {
    list.push({
      id: `account:points:${member.points}`,
      category: 'orders',
      title: `Saldo Fresh Poin Anda ${member.points.toLocaleString('id-ID')} poin`,
      body: 'Tukarkan Fresh Poin menjadi voucher potongan belanja langsung di aplikasi.',
      timeLabel: 'Fresh Poin',
      target: 'points',
      accent: 'loyalty',
    });
  }

  // 2. Promo & Voucher — dari katalog cabang aktif & GET /v1/vouchers
  const promoProducts = products
    .filter((product) => product.price < product.base)
    .sort((a, b) => discountPercent(b) - discountPercent(a));

  if (promoProducts.length > 0) {
    const topPromo = promoProducts[0];
    const maxPct = topPromo ? discountPercent(topPromo) : 0;
    list.push({
      id: `promo:branch:${branch.id}:count:${promoProducts.length}:top:${topPromo?.id ?? 'none'}`,
      category: 'promo',
      title: `Hemat hingga ${maxPct}% di ${branch.name}`,
      body: topPromo
        ? `${promoProducts.length} produk sedang harga spesial, termasuk ${topPromo.name} jadi ${money(topPromo.price)}.`
        : `${promoProducts.length} produk pilihan sedang harga spesial hari ini.`,
      timeLabel: 'Promo Aktif',
      target: 'promo',
      accent: 'promo',
    });
  }

  list.push({
    id: `promo:freeship:${branch.id}:${branch.freeShip}`,
    category: 'promo',
    title: `Gratis ongkir min. ${money(branch.freeShip)}`,
    body: `Berlaku untuk pengantaran dari ${branch.name}, ${branch.city}.`,
    timeLabel: branch.name,
    target: 'promo',
    accent: 'fresh',
  });

  const activeVouchers = vouchers.filter((voucher) => voucher.status === 'active').slice(0, 3);
  for (const voucher of activeVouchers) {
    list.push({
      id: `voucher:${voucher.id}:${voucher.code}`,
      category: 'promo',
      title: `Voucher ${voucher.title} siap dipakai`,
      body: `Gunakan kode ${voucher.code} saat checkout. Min. belanja ${money(voucher.minSpend)}.`,
      timeLabel: `Berlaku s.d. ${voucher.validUntil}`,
      target: 'vouchers',
      accent: 'loyalty',
    });
  }

  return list;
}
