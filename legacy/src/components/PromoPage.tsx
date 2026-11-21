import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  BadgePercent,
  CalendarDays,
  Clock,
  MapPin,
  Percent,
  ScanBarcode,
  Search,
  Store,
  Tag,
  Ticket,
  Timer,
  Truck,
} from 'lucide-react';
import {
  Branch,
  CartItem,
  CatalogProduct,
  FulfillmentType,
  ProductCategory,
  PromoCampaign,
  Region,
  Voucher,
} from '../types/freshgroup';
import { HERO_BANNER_IMAGE } from '../data/seedData';
import { formatRupiah } from '../utils/commerce';
import { ProductCard } from './ProductCard';

interface PromoPageProps {
  activeRegion: Region;
  activeBranch: Branch;
  fulfillmentType: FulfillmentType;
  onChangeFulfillmentType: (type: FulfillmentType) => void;
  campaign: PromoCampaign;
  products: CatalogProduct[];
  vouchers: Voucher[];
  cart: CartItem[];
  selectedVoucherCode: string | null;
  onApplyVoucher: (code: string) => void;
  onAddToCart: (productId: string, isTebusMurahItem: boolean) => void;
  onUpdateQty: (productId: string, delta: number) => void;
  onUpdateNote: (productId: string, notes: string) => void;
  onOpenBranchSelector: () => void;
  onOpenBarcodeScanner: () => void;
  tebusUnlocked: boolean;
  tebusRemaining: number;
  tebusThreshold: number;
}

type PromoFilter = 'Semua' | ProductCategory;
type PromoSort = 'discount' | 'price';

const CATEGORY_ORDER: ProductCategory[] = [
  'Sayur & Buah',
  'Sembako',
  'Daging & Ikan',
  'Susu & Sarapan',
  'Kebutuhan Harian',
];

const DATE_FORMATTER = new Intl.DateTimeFormat('id-ID', {
  timeZone: 'Asia/Jakarta',
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
});

const TIME_FORMATTER = new Intl.DateTimeFormat('id-ID', {
  timeZone: 'Asia/Jakarta',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
});

function useCountdown(targetIso: string): {
  expired: boolean;
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
} {
  const target = new Date(targetIso).getTime();
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const diff = Math.max(0, target - now);
  return {
    expired: diff === 0,
    days: Math.floor(diff / 86_400_000),
    hours: Math.floor((diff % 86_400_000) / 3_600_000),
    minutes: Math.floor((diff % 3_600_000) / 60_000),
    seconds: Math.floor((diff % 60_000) / 1000),
  };
}

const CountdownBox: React.FC<{ value: number; label: string }> = ({ value, label }) => (
  <div className="min-w-[52px] rounded-xl bg-white/10 border border-white/15 px-2.5 py-2 text-center">
    <p className="text-lg font-semibold tabular-nums leading-none">
      {String(value).padStart(2, '0')}
    </p>
    <p className="text-[10px] text-stone-300 mt-1 leading-none">{label}</p>
  </div>
);

const CampaignCountdown: React.FC<{
  endsAt: string;
  endTimeLabel: string;
  periodLabel: string;
}> = ({ endsAt, endTimeLabel, periodLabel }) => {
  const countdown = useCountdown(endsAt);

  return (
    <div>
      <p className="text-[11px] text-stone-300 mb-1.5">
        {countdown.expired ? 'Periode promo telah berakhir' : `Berakhir ${endTimeLabel} WIB`}
      </p>
      {countdown.expired ? (
        <span className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 border border-white/15 px-3 py-2 text-xs font-semibold">
          <CalendarDays className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
          {periodLabel}
        </span>
      ) : (
        <div className="flex items-center gap-1.5" role="group" aria-label="Sisa waktu promo">
          <CountdownBox value={countdown.days} label="Hari" />
          <CountdownBox value={countdown.hours} label="Jam" />
          <CountdownBox value={countdown.minutes} label="Menit" />
          <CountdownBox value={countdown.seconds} label="Detik" />
        </div>
      )}
    </div>
  );
};

export const PromoPage: React.FC<PromoPageProps> = ({
  activeRegion,
  activeBranch,
  fulfillmentType,
  onChangeFulfillmentType,
  campaign,
  products,
  vouchers,
  cart,
  selectedVoucherCode,
  onApplyVoucher,
  onAddToCart,
  onUpdateQty,
  onUpdateNote,
  onOpenBranchSelector,
  onOpenBarcodeScanner,
  tebusUnlocked,
  tebusRemaining,
  tebusThreshold,
}) => {
  const [filter, setFilter] = useState<PromoFilter>('Semua');
  const [sort, setSort] = useState<PromoSort>('discount');
  const [query, setQuery] = useState('');
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);

  const cartByProduct = useMemo(() => {
    const map = new Map<string, CartItem>();
    for (const item of cart) map.set(item.productId, item);
    return map;
  }, [cart]);

  const jsmProducts = useMemo(() => products.filter((p) => p.isPromoJsm), [products]);
  const tebusProducts = useMemo(() => products.filter((p) => p.isTebusMurah), [products]);

  const categoryFacets = useMemo(() => {
    const counts = new Map<ProductCategory, number>();
    for (const product of jsmProducts) {
      counts.set(product.category, (counts.get(product.category) ?? 0) + 1);
    }
    return CATEGORY_ORDER.filter((category) => (counts.get(category) ?? 0) > 0).map(
      (category) => ({ category, count: counts.get(category) ?? 0 })
    );
  }, [jsmProducts]);

  const eligibleVouchers = useMemo(
    () =>
      vouchers.filter(
        (voucher) => voucher.regionCode === null || voucher.regionCode === activeBranch.regionCode
      ),
    [vouchers, activeBranch.regionCode]
  );

  const maxDiscount = useMemo(
    () => jsmProducts.reduce((max, product) => Math.max(max, product.discountPercent), 0),
    [jsmProducts]
  );

  const visibleProducts = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    const filtered = jsmProducts.filter((product) => {
      if (filter !== 'Semua' && product.category !== filter) return false;
      if (!normalizedQuery) return true;
      return (
        product.name.toLowerCase().includes(normalizedQuery) ||
        product.category.toLowerCase().includes(normalizedQuery) ||
        product.unit.toLowerCase().includes(normalizedQuery)
      );
    });

    return filtered.sort((a, b) =>
      sort === 'discount'
        ? b.discountPercent - a.discountPercent
        : a.effectivePrice - b.effectivePrice
    );
  }, [jsmProducts, filter, query, sort]);

  const periodLabel = `${DATE_FORMATTER.format(new Date(campaign.startsAt))} – ${DATE_FORMATTER.format(
    new Date(campaign.endsAt)
  )}`;
  const endTimeLabel = TIME_FORMATTER.format(new Date(campaign.endsAt)).replace('.', ':');
  const tebusProgressPct = Math.min(
    100,
    Math.round(((tebusThreshold - tebusRemaining) / Math.max(1, tebusThreshold)) * 100)
  );

  const scrollToCatalog = () => {
    document.getElementById('promo-katalog')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const renderProduct = (product: CatalogProduct, variant: 'default' | 'promo', locked = false) => {
    const cartItem = cartByProduct.get(product.id);
    return (
      <ProductCard
        key={product.id}
        product={product}
        cartItem={cartItem}
        variant={variant}
        locked={locked}
        lockedLabel={`Terkunci · kurang ${formatRupiah(tebusRemaining)}`}
        isEditingNote={editingNoteId === product.id}
        onToggleNote={() =>
          setEditingNoteId((current) => (current === product.id ? null : product.id))
        }
        onAddToCart={() => onAddToCart(product.id, product.isTebusMurah)}
        onUpdateQty={(delta) => onUpdateQty(product.id, delta)}
        onUpdateNote={(notes) => onUpdateNote(product.id, notes)}
      />
    );
  };

  return (
    <div className="max-w-7xl mx-auto px-4 md:px-6 pt-4 pb-32 md:pb-16 space-y-6">
      <section
        aria-label="Kampanye Promo JSM"
        className="relative overflow-hidden rounded-2xl bg-fresh-950 text-white min-h-[320px] flex items-end"
      >
        <img
          src={HERO_BANNER_IMAGE}
          alt="Rak buah dan sayuran segar Fresh Group"
          width={1200}
          height={675}
          fetchPriority="high"
          decoding="async"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div
          className="absolute inset-0 bg-gradient-to-t from-stone-950/95 via-stone-950/80 to-stone-950/45"
          aria-hidden="true"
        />
        <div className="relative z-10 p-5 md:p-8 w-full">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded bg-brand-500 px-2 py-0.5 text-[11px] font-semibold text-stone-950">
              <Percent className="w-3 h-3" strokeWidth={1.75} aria-hidden="true" />
              KAMPANYE {campaign.code}
            </span>
            <span className="inline-flex items-center gap-1 rounded border border-white/25 px-2 py-0.5 text-[11px] font-medium text-stone-200">
              <Clock className="w-3 h-3" strokeWidth={1.75} aria-hidden="true" />
              {activeBranch.hours}
            </span>
          </div>

          <p className="text-xs md:text-sm font-semibold text-fresh-300 mt-3">{campaign.kicker}</p>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight mt-1.5 text-balance leading-tight max-w-2xl">
            {campaign.name} di {activeRegion.name}
          </h1>
          <p className="text-xs md:text-sm text-stone-200 leading-relaxed mt-2 max-w-2xl">
            {campaign.description}
          </p>

          <div className="mt-5 flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4">
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={scrollToCatalog}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-fresh-500 hover:bg-fresh-400 text-stone-950 font-semibold text-sm transition-colors cursor-pointer min-h-[44px]"
              >
                <span>Lihat katalog promo</span>
                <ArrowRight className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={onOpenBranchSelector}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-lg border border-white/30 bg-white/10 hover:bg-white/20 text-white text-sm font-semibold transition-colors cursor-pointer min-h-[44px]"
              >
                <MapPin className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                <span className="truncate max-w-[180px]">{activeBranch.name}</span>
              </button>
            </div>

            <CampaignCountdown
              endsAt={campaign.endsAt}
              endTimeLabel={endTimeLabel}
              periodLabel={periodLabel}
            />
          </div>
        </div>
      </section>

      <section aria-label="Ringkasan kampanye" className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white border border-stone-200 rounded-2xl p-4">
          <p className="text-xs text-stone-500">Produk JSM</p>
          <p className="text-xl font-semibold tabular-nums mt-1">{jsmProducts.length}</p>
          <p className="text-[11px] text-stone-500 mt-1">Harga khusus cabang aktif</p>
        </div>
        <div className="bg-white border border-stone-200 rounded-2xl p-4">
          <p className="text-xs text-stone-500">Hemat maksimum</p>
          <p className="text-xl font-semibold tabular-nums text-promo-600 mt-1">{maxDiscount}%</p>
          <p className="text-[11px] text-stone-500 mt-1">Dibanding harga normal</p>
        </div>
        <div className="bg-white border border-stone-200 rounded-2xl p-4">
          <p className="text-xs text-stone-500">Voucher aktif</p>
          <p className="text-xl font-semibold tabular-nums mt-1">{eligibleVouchers.length}</p>
          <p className="text-[11px] text-stone-500 mt-1">Berlaku di wilayah ini</p>
        </div>
        <div className="bg-white border border-stone-200 rounded-2xl p-4">
          <p className="text-xs text-stone-500">Periode</p>
          <p className="text-sm font-semibold mt-1">{periodLabel}</p>
          <p className="text-[11px] text-stone-500 mt-1">Berakhir {endTimeLabel} WIB</p>
        </div>
      </section>

      <section
        aria-label="Metode pengambilan dan voucher"
        className="bg-white border border-stone-200 rounded-2xl p-4 md:p-5 space-y-4"
      >
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-stone-900">Hemat tambahan</h2>
            <p className="text-xs text-stone-500 mt-0.5">
              Pilih metode pemenuhan lalu pakai voucher saat checkout.
            </p>
          </div>
          <div
            role="group"
            aria-label="Metode Pengambilan Pesanan"
            className="grid grid-cols-2 gap-1.5 p-1 bg-fresh-50 border border-fresh-100 rounded-xl w-full md:w-auto"
          >
            <button
              type="button"
              onClick={() => onChangeFulfillmentType('delivery')}
              className={`inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer min-h-[40px] ${
                fulfillmentType === 'delivery'
                  ? 'bg-white text-fresh-700 shadow-sm'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              <Truck className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
              Antar ke Alamat
            </button>
            <button
              type="button"
              onClick={() => onChangeFulfillmentType('pickup')}
              className={`inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer min-h-[40px] ${
                fulfillmentType === 'pickup'
                  ? 'bg-white text-fresh-700 shadow-sm'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              <Store className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
              Ambil di Toko
            </button>
          </div>
        </div>

        {eligibleVouchers.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {eligibleVouchers.map((voucher) => {
              const applied = selectedVoucherCode === voucher.code;
              return (
                <article
                  key={voucher.code}
                  className={`rounded-xl border p-3.5 flex items-center justify-between gap-3 ${
                    applied ? 'border-fresh-300 bg-fresh-50' : 'border-stone-200 bg-stone-50/60'
                  }`}
                >
                  <div className="min-w-0">
                    <p className="font-mono-code text-xs font-semibold text-fresh-800">
                      {voucher.code}
                    </p>
                    <p className="text-sm font-semibold text-stone-900 mt-1 truncate">
                      {voucher.title}
                    </p>
                    <p className="text-[11px] text-stone-500 mt-0.5">
                      {voucher.minPurchase > 0
                        ? `Min. belanja ${formatRupiah(voucher.minPurchase)}`
                        : 'Tanpa minimum belanja'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onApplyVoucher(voucher.code)}
                    disabled={applied}
                    className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold shrink-0 cursor-pointer disabled:cursor-default ${
                      applied
                        ? 'bg-white border border-fresh-200 text-fresh-700'
                        : 'bg-fresh-600 text-white hover:bg-fresh-700'
                    }`}
                  >
                    <Ticket className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
                    {applied ? 'Dipilih' : 'Pakai voucher'}
                  </button>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <section
        id="promo-katalog"
        aria-label="Katalog Promo JSM"
        className="space-y-4 scroll-mt-24"
      >
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <div>
            <h2 className="text-base md:text-lg font-semibold text-stone-900">
              Katalog Promo JSM
            </h2>
            <p className="text-xs text-stone-500 mt-0.5">
              {visibleProducts.length} produk promo di {activeBranch.name}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <label htmlFor="promo-sort" className="text-xs text-stone-500">
              Urutkan
            </label>
            <select
              id="promo-sort"
              value={sort}
              onChange={(e) => setSort(e.target.value as PromoSort)}
              className="px-3 py-2 text-xs font-semibold bg-white border border-stone-200 rounded-lg text-stone-800 focus:outline-none focus:border-fresh-600 cursor-pointer min-h-[40px]"
            >
              <option value="discount">Hemat terbesar</option>
              <option value="price">Harga terendah</option>
            </select>
          </div>
        </div>

        <div className="flex flex-col md:flex-row md:items-center gap-3">
          <div className="relative flex-1 md:max-w-xl">
            <Search
              className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              strokeWidth={1.75}
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari produk promo di cabang ini..."
              aria-label="Cari produk promo"
              className="w-full pl-10 pr-4 py-2.5 bg-white border border-stone-200 rounded-xl text-sm text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-fresh-600 focus:ring-2 focus:ring-fresh-600/15 min-h-[44px]"
            />
          </div>
          <button
            type="button"
            onClick={onOpenBarcodeScanner}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 bg-white border border-stone-200 hover:border-fresh-500 rounded-xl text-xs font-semibold text-stone-800 cursor-pointer min-h-[44px]"
          >
            <ScanBarcode className="w-4 h-4 text-fresh-700" strokeWidth={1.75} aria-hidden="true" />
            Scan barcode
          </button>
        </div>

        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
          <button
            type="button"
            aria-pressed={filter === 'Semua'}
            onClick={() => setFilter('Semua')}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border text-xs font-semibold whitespace-nowrap cursor-pointer min-h-[40px] ${
              filter === 'Semua'
                ? 'bg-fresh-600 border-fresh-600 text-white'
                : 'bg-white border-stone-200 text-stone-700 hover:border-fresh-300'
            }`}
          >
            Semua
            <span className="tabular-nums opacity-80">{jsmProducts.length}</span>
          </button>
          {categoryFacets.map(({ category, count }) => {
            const active = filter === category;
            return (
              <button
                key={category}
                type="button"
                aria-pressed={active}
                onClick={() => setFilter(category)}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border text-xs font-semibold whitespace-nowrap cursor-pointer min-h-[40px] ${
                  active
                    ? 'bg-fresh-600 border-fresh-600 text-white'
                    : 'bg-white border-stone-200 text-stone-700 hover:border-fresh-300'
                }`}
              >
                {category}
                <span className="tabular-nums opacity-80">{count}</span>
              </button>
            );
          })}
          <button
            type="button"
            onClick={() =>
              document
                .getElementById('promo-tebus-murah')
                ?.scrollIntoView({ behavior: 'smooth', block: 'start' })
            }
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-brand-200 bg-brand-50 text-brand-800 text-xs font-semibold whitespace-nowrap cursor-pointer min-h-[40px]"
          >
            <Tag className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
            Tebus Murah
          </button>
        </div>

        {visibleProducts.length === 0 ? (
          <div className="bg-white border border-stone-200 rounded-2xl p-10 text-center">
            <p className="text-base font-semibold text-stone-900">Produk promo tidak ditemukan</p>
            <p className="text-sm text-stone-500 mt-1">
              Coba kata kunci lain atau tampilkan semua kategori promo.
            </p>
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setFilter('Semua');
              }}
              className="mt-4 px-4 py-2 rounded-lg bg-fresh-600 text-white text-sm font-semibold hover:bg-fresh-700 cursor-pointer"
            >
              Reset filter promo
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3.5 md:gap-5">
            {visibleProducts.map((product) => renderProduct(product, 'promo'))}
          </div>
        )}
      </section>

      {tebusProducts.length > 0 && (
        <section
          id="promo-tebus-murah"
          aria-label="Tebus Murah"
          className="rounded-2xl border border-brand-200 bg-brand-50 p-4 md:p-6 space-y-4 scroll-mt-24"
        >
          <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-3">
            <div className="flex items-start gap-3">
              <span className="w-10 h-10 rounded-full bg-brand-700 text-white flex items-center justify-center shrink-0">
                <BadgePercent className="w-5 h-5" strokeWidth={1.75} aria-hidden="true" />
              </span>
              <div>
                <h2 className="text-base md:text-lg font-semibold text-brand-900">Tebus Murah</h2>
                <p className="text-xs text-brand-800 leading-relaxed mt-0.5">
                  {tebusUnlocked
                    ? 'Terbuka. Tambahkan satu unit produk pilihan ke keranjang.'
                    : `Tambah ${formatRupiah(
                        tebusRemaining
                      )} lagi untuk membuka harga Tebus Murah di ${activeBranch.name}.`}
                </p>
              </div>
            </div>
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-800 tabular-nums">
              <Timer className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
              Min. {formatRupiah(tebusThreshold)}
            </span>
          </div>

          <div
            role="progressbar"
            aria-label="Progres menuju Tebus Murah"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={tebusProgressPct}
            className="h-2 rounded-full bg-white overflow-hidden border border-brand-200"
          >
            <div
              className="h-full rounded-full bg-brand-700 transition-[width] duration-300"
              style={{ width: `${tebusProgressPct}%` }}
              aria-hidden="true"
            />
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 gap-3.5 md:gap-5">
            {tebusProducts.map((product) => renderProduct(product, 'default', !tebusUnlocked))}
          </div>
        </section>
      )}

      <section
        aria-label="Catatan kampanye"
        className="rounded-2xl border border-stone-200 bg-white p-4 flex items-start gap-3"
      >
        <span className="w-10 h-10 rounded-full bg-fresh-50 text-fresh-700 flex items-center justify-center shrink-0">
          <CalendarDays className="w-5 h-5" strokeWidth={1.75} aria-hidden="true" />
        </span>
        <div>
          <h2 className="text-sm font-semibold text-stone-900">Harga mengikuti cabang aktif</h2>
          <p className="text-xs text-stone-600 leading-snug mt-1">
            Kampanye {campaign.code} berlangsung {periodLabel} hingga {endTimeLabel} WIB. Stok,
            harga, dan ketersediaan produk mengikuti {activeBranch.name}.
          </p>
        </div>
      </section>
    </div>
  );
};
