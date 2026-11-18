import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Award,
  Beef,
  Check,
  CircleDollarSign,
  LayoutGrid,
  Leaf,
  Milk,
  Minus,
  PackageX,
  Plus,
  QrCode,
  SearchX,
  ShieldCheck,
  ShoppingBasket,
  Tag,
  Ticket,
  Wheat,
  Zap,
} from 'lucide-react';
import { HERO_BANNER_IMAGE } from '../data/seedData';
import { useFreshStore } from '../state/FreshStoreContext';
import type { CatalogProduct, ProductCategory } from '../types/freshgroup';
import { formatRupiah } from '../utils/commerce';
import { ProductImage } from './ProductImage';

interface CustomerHomeProps {
  searchQuery: string;
  onClearSearch: () => void;
  onSelectProduct: (product: CatalogProduct) => void;
  onOpenMemberQr: () => void;
  onOpenCart: () => void;
}

type HomeFilterKey = ProductCategory | 'PROMO_JSM' | 'TEBUS_MURAH';

interface CategoryTile {
  id: HomeFilterKey;
  label: string;
  Icon: typeof Leaf;
  boxClass: string;
  iconClass: string;
}

const CATEGORY_TILES: CategoryTile[] = [
  {
    id: 'Sayur & Buah',
    label: 'Sayur & Buah',
    Icon: Leaf,
    boxClass: 'bg-[#ECFDF5]',
    iconClass: 'text-[#059669]',
  },
  {
    id: 'Sembako',
    label: 'Sembako',
    Icon: Wheat,
    boxClass: 'bg-[#FFFBEB]',
    iconClass: 'text-[#B45309]',
  },
  {
    id: 'Daging & Ikan',
    label: 'Daging & Ikan',
    Icon: Beef,
    boxClass: 'bg-[#FFF7ED]',
    iconClass: 'text-[#C2410C]',
  },
  {
    id: 'Susu & Sarapan',
    label: 'Susu & Olahan',
    Icon: Milk,
    boxClass: 'bg-[#EFF6FF]',
    iconClass: 'text-[#1D4ED8]',
  },
  {
    id: 'PROMO_JSM',
    label: 'Promo JSM',
    Icon: Tag,
    boxClass: 'bg-[#FEF2F2]',
    iconClass: 'text-[#DC2626]',
  },
  {
    id: 'TEBUS_MURAH',
    label: 'Tebus Murah',
    Icon: Zap,
    boxClass: 'bg-[#FEFCE8]',
    iconClass: 'text-[#A16207]',
  },
  {
    id: 'Kebutuhan Harian',
    label: 'Kebutuhan Harian',
    Icon: ShoppingBasket,
    boxClass: 'bg-[#F5F3FF]',
    iconClass: 'text-[#6D28D9]',
  },
  {
    id: 'Semua',
    label: 'Semua Kategori',
    Icon: LayoutGrid,
    boxClass: 'bg-[#ECFDF5]',
    iconClass: 'text-[#047857]',
  },
];

export function CustomerHome({
  searchQuery,
  onClearSearch,
  onSelectProduct,
  onOpenMemberQr,
}: CustomerHomeProps) {
  const {
    catalog,
    cartItems,
    activeBranch,
    vouchers,
    member,
    addToCart,
    updateCartQty,
    setCustomerTab,
  } = useFreshStore();

  const [activeFilter, setActiveFilter] = useState<HomeFilterKey>('Semua');
  const [slideDirection, setSlideDirection] = useState<number>(1);
  const [heroSlide, setHeroSlide] = useState<0 | 1 | 2>(0);

  const handleSelectFilter = (nextFilter: HomeFilterKey) => {
    if (nextFilter === activeFilter) return;
    const currentIdx = CATEGORY_TILES.findIndex((t) => t.id === activeFilter);
    const nextIdx = CATEGORY_TILES.findIndex((t) => t.id === nextFilter);
    setSlideDirection(nextIdx >= currentIdx ? 1 : -1);
    setActiveFilter(nextFilter);
  };

  const categorySlideVariants = {
    enter: (direction: number) => ({
      x: direction > 0 ? 28 : -28,
      opacity: 0,
    }),
    center: {
      x: 0,
      opacity: 1,
    },
    exit: (direction: number) => ({
      x: direction > 0 ? -28 : 28,
      opacity: 0,
    }),
  };

  const cartQtyMap = useMemo(() => {
    const map = new Map<string, number>();
    for (const item of cartItems) {
      map.set(item.productId, item.qty);
    }
    return map;
  }, [cartItems]);

  const usableVoucherCount = useMemo(
    () =>
      vouchers.filter(
        (v) => v.regionCode === null || v.regionCode === activeBranch.regionCode
      ).length,
    [activeBranch.regionCode, vouchers]
  );

  const promoHighlights = useMemo(
    () => catalog.filter((p) => (p.promoPrice !== null || p.isPromoJsm) && !p.isTebusMurah),
    [catalog]
  );

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return catalog.filter((product) => {
      if (activeFilter === 'PROMO_JSM') {
        if (!product.isPromoJsm) return false;
      } else if (activeFilter === 'TEBUS_MURAH') {
        if (!product.isTebusMurah) return false;
      } else if (activeFilter !== 'Semua') {
        if (product.category !== activeFilter) return false;
      }

      if (!q) return true;
      return (
        product.name.toLowerCase().includes(q) ||
        product.category.toLowerCase().includes(q) ||
        product.sku.toLowerCase().includes(q) ||
        product.barcode.includes(q)
      );
    });
  }, [activeFilter, catalog, searchQuery]);

  const HERO_SLIDES = [
    {
      badge: 'PANEN SEGAR AKHIR PEKAN',
      title: 'Diskon s.d. 35%',
      subtitle: `Khusus Cabang ${activeBranch.name}`,
    },
    {
      badge: 'TEBUS MURAH MEMBER',
      title: 'Mulai Rp 11.500',
      subtitle: `Min. belanja ${formatRupiah(activeBranch.tebusMurahThreshold)} di cabang aktif`,
    },
    {
      badge: 'ANTAR CEPAT & PICK-UP',
      title: 'Gratis Ongkir Cabang',
      subtitle: `Berlaku untuk belanja min. ${formatRupiah(activeBranch.freeShippingThreshold)}`,
    },
  ] as const;

  const currentHero = HERO_SLIDES[heroSlide];

  const activeFilterLabel =
    CATEGORY_TILES.find((t) => t.id === activeFilter)?.label ?? 'Katalog Produk';

  return (
    <div className="space-y-4 px-3 pt-3 pb-6">
      {/* 1. Compact Loyalty & Voucher Summary Card */}
      <section
        aria-label="Ringkasan Poin, Voucher, dan QR Kasir"
        className="flex items-center justify-between gap-2 rounded-2xl border border-[#E2E8F0] bg-white p-2.5"
      >
        <button
          type="button"
          onClick={() => setCustomerTab('account')}
          className="flex min-h-[44px] min-w-0 flex-1 items-center gap-2 rounded-xl px-1 text-left hover:bg-[#F8FAFC]"
        >
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#FFFBEB] text-[#B45309]">
            <CircleDollarSign className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
          </span>
          <span className="min-w-0">
            <span className="tabular-nums block truncate text-xs font-bold text-[#0F172A]">
              {member.pointsBalance.toLocaleString('id-ID')}{' '}
              <span className="text-[#B45309]">Poin</span>
            </span>
            <span className="block truncate text-[11px] font-medium text-[#475569]">
              {member.tier}
            </span>
          </span>
        </button>

        <div className="h-7 w-px shrink-0 bg-[#E2E8F0]" aria-hidden="true" />

        <button
          type="button"
          onClick={() => setCustomerTab('promo')}
          className="flex min-h-[44px] min-w-0 flex-1 items-center gap-2 rounded-xl px-1 text-left hover:bg-[#F8FAFC]"
        >
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#ECFDF5] text-[#059669]">
            <Ticket className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
          </span>
          <span className="min-w-0">
            <span className="tabular-nums block truncate text-xs font-bold text-[#0F172A]">
              {usableVoucherCount} Voucher
            </span>
            <span className="block truncate text-[11px] font-bold text-[#C2410C]">
              Siap Pakai
            </span>
          </span>
        </button>

        <button
          type="button"
          onClick={onOpenMemberQr}
          aria-label="Buka QR Member Kasir"
          className="flex min-h-[48px] shrink-0 flex-col items-center justify-center rounded-xl border border-[#059669]/25 bg-[#ECFDF5] px-2.5 py-1 text-[#065F46] transition-colors hover:bg-[#D1FAE5]"
        >
          <QrCode className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
          <span className="mt-0.5 text-[10px] font-bold leading-none">QR Kasir</span>
        </button>
      </section>

      {/* 2. Hero Campaign Carousel */}
      {!searchQuery && (
        <section
          aria-label="Sorotan Promo Utama"
          className="relative overflow-hidden rounded-2xl border border-[#E2E8F0] bg-[#0F172A]"
        >
          <button
            type="button"
            onClick={() => setCustomerTab('promo')}
            className="relative block aspect-[2/1] w-full text-left"
          >
            <ProductImage
              src={HERO_BANNER_IMAGE}
              alt="Produk segar dan promo akhir pekan Fresh Group"
              className="h-full w-full object-cover"
              priority
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-r from-[#0F172A]/85 via-[#0F172A]/55 to-[#0F172A]/20"
            />
            <div className="absolute inset-0 flex flex-col justify-center p-4 text-white">
              <span className="inline-block w-fit rounded-md bg-[#F59E0B] px-2 py-0.5 text-[10px] font-bold tracking-wide text-[#0F172A]">
                {currentHero.badge}
              </span>
              <h1 className="font-display mt-1.5 text-xl font-bold leading-tight text-balance">
                {currentHero.title}
              </h1>
              <p className="mt-0.5 text-xs font-medium text-[#E2E8F0]">
                {currentHero.subtitle}
              </p>
            </div>
          </button>

          {/* Carousel Dots */}
          <div
            role="group"
            aria-label="Pilih slide banner promo"
            className="absolute right-3 bottom-2.5 flex items-center gap-1"
          >
            {([0, 1, 2] as const).map((idx) => (
              <button
                key={idx}
                type="button"
                aria-label={`Tampilkan banner ${idx + 1}`}
                aria-pressed={heroSlide === idx}
                onClick={() => setHeroSlide(idx)}
                className={`h-2 rounded-full transition-all ${
                  heroSlide === idx ? 'w-5 bg-white' : 'w-2 bg-white/50 hover:bg-white/80'
                }`}
              />
            ))}
          </div>
        </section>
      )}

      {/* 3. Kategori Pilihan (4 cols x 2 rows = 8 icon tiles, Alfagift/Astro/KlikIndomaret style) */}
      <section aria-labelledby="kategori-pilihan-heading">
        <div className="mb-2.5 flex items-center justify-between">
          <h2 id="kategori-pilihan-heading" className="font-display text-sm font-bold text-[#0F172A]">
            Kategori Pilihan
          </h2>
          <button
            type="button"
            onClick={() => handleSelectFilter('Semua')}
            className="min-h-[36px] px-1 text-xs font-bold text-[#059669] hover:text-[#047857]"
          >
            Semua
          </button>
        </div>

        <div
          role="tablist"
          aria-label="Kategori Pilihan"
          className="grid grid-cols-4 grid-rows-2 gap-x-2 gap-y-3"
        >
          {CATEGORY_TILES.map(({ id, label, Icon, boxClass, iconClass }) => {
            const isActive = activeFilter === id;
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => handleSelectFilter(id)}
                className="group flex flex-col items-center gap-1.5 text-center"
              >
                <span
                  className={`flex h-12 w-12 items-center justify-center rounded-2xl border transition-colors ${boxClass} ${iconClass} ${
                    isActive
                      ? 'border-[#059669] ring-2 ring-[#059669]/25'
                      : 'border-[#E2E8F0] group-hover:border-[#059669]/40'
                  }`}
                >
                  <Icon className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
                </span>
                <span
                  className={`text-[11px] leading-tight line-clamp-2 ${
                    isActive ? 'font-bold text-[#059669]' : 'font-medium text-[#0F172A]'
                  }`}
                >
                  {label}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* 4. Promo Hari Ini Horizontal Carousel (shown on default view) */}
      {!searchQuery && activeFilter === 'Semua' && promoHighlights.length > 0 && (
        <section aria-labelledby="promo-hari-ini-heading">
          <div className="mb-2 flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <Zap className="h-4 w-4 text-[#DC2626]" strokeWidth={2} aria-hidden="true" />
              <h2 id="promo-hari-ini-heading" className="font-display text-sm font-bold text-[#0F172A]">
                Promo Hari Ini
              </h2>
              <span className="rounded-md bg-[#FEF2F2] px-2 py-0.5 text-[11px] font-bold text-[#DC2626]">
                Hemat Cabang
              </span>
            </div>
            <button
              type="button"
              onClick={() => setCustomerTab('promo')}
              className="min-h-[36px] shrink-0 text-xs font-bold text-[#059669] hover:text-[#047857]"
            >
              Lihat Semua
            </button>
          </div>

          <div className="no-scrollbar -mx-3 flex snap-x snap-mandatory gap-2.5 overflow-x-auto px-3 pb-1">
            {promoHighlights.map((product) => {
              const qty = cartQtyMap.get(product.id) ?? 0;
              const isOutOfStock = product.stockQty <= 0;

              return (
                <article
                  key={product.id}
                  className="flex w-[152px] shrink-0 snap-start flex-col justify-between rounded-2xl border border-[#E2E8F0] bg-white p-2.5"
                >
                  <div>
                    <button
                      type="button"
                      onClick={() => onSelectProduct(product)}
                      className="relative block w-full overflow-hidden rounded-xl bg-[#F1F5F9]"
                    >
                      <ProductImage
                        src={product.imageUrl}
                        alt={product.name}
                        className={`aspect-[4/3] w-full object-cover ${
                          isOutOfStock ? 'opacity-50 grayscale' : ''
                        }`}
                      />
                      {product.discountPercent > 0 && !isOutOfStock && (
                        <span className="tabular-nums absolute top-1.5 left-1.5 rounded-md bg-[#DC2626] px-1.5 py-0.5 text-[10px] font-bold text-white">
                          -{product.discountPercent}%
                        </span>
                      )}
                      {product.category === 'Sayur & Buah' && !isOutOfStock && (
                        <span className="absolute bottom-1.5 left-1.5 rounded-md bg-[#047857] px-1.5 py-0.5 text-[10px] font-bold text-white">
                          Segar
                        </span>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => onSelectProduct(product)}
                      className="mt-2 block w-full text-left text-xs font-bold leading-snug text-[#0F172A] line-clamp-2 hover:text-[#059669]"
                    >
                      {product.name}
                    </button>
                    <p className="mt-0.5 text-[11px] text-[#475569]">{product.unit}</p>
                  </div>

                  <div className="mt-2">
                    {product.promoPrice !== null && (
                      <p className="tabular-nums text-[11px] text-[#475569] line-through">
                        {formatRupiah(product.basePrice)}
                      </p>
                    )}
                    <p className="tabular-nums text-sm font-bold text-[#DC2626]">
                      {formatRupiah(product.effectivePrice)}
                    </p>
                    <p className="tabular-nums mt-0.5 flex items-center gap-1 text-[11px] font-semibold text-[#B45309]">
                      <Award className="h-3 w-3 shrink-0" strokeWidth={2} aria-hidden="true" />
                      <span>+{product.pointsReward} Poin</span>
                    </p>

                    <div className="mt-2">
                      {isOutOfStock ? (
                        <button
                          type="button"
                          disabled
                          className="min-h-[40px] w-full cursor-not-allowed rounded-lg border border-[#E2E8F0] bg-[#F1F5F9] text-[11px] font-semibold text-[#475569]"
                        >
                          Stok Habis
                        </button>
                      ) : qty === 0 ? (
                        <button
                          type="button"
                          onClick={() => addToCart(product.id, 1)}
                          aria-label={`Tambah ${product.name}`}
                          className="flex min-h-[40px] w-full items-center justify-center gap-1 rounded-lg border border-[#059669]/40 bg-[#ECFDF5] text-xs font-bold text-[#047857] hover:bg-[#D1FAE5]"
                        >
                          <Plus className="h-3.5 w-3.5" strokeWidth={2.25} aria-hidden="true" />
                          <span>Tambah</span>
                        </button>
                      ) : (
                        <div className="flex min-h-[40px] w-full items-center justify-between rounded-lg border border-[#059669]/40 bg-[#ECFDF5] p-0.5">
                          <button
                            type="button"
                            onClick={() => updateCartQty(product.id, qty - 1)}
                            aria-label={`Kurangi ${product.name}`}
                            className="flex h-9 w-9 items-center justify-center rounded-md bg-white text-[#047857]"
                          >
                            <Minus className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
                          </button>
                          <span className="tabular-nums text-xs font-bold text-[#0F172A]">{qty}</span>
                          <button
                            type="button"
                            onClick={() => addToCart(product.id, 1)}
                            aria-label={`Tambah ${product.name}`}
                            className="flex h-9 w-9 items-center justify-center rounded-md bg-[#059669] text-white"
                          >
                            <Plus className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {/* 5. Katalog Produk Lengkap (2-Column Grid with Horizontal Category Slide Transition) */}
      <section aria-labelledby="katalog-produk-heading" className="overflow-hidden">
        <div className="mb-2 flex items-center justify-between gap-2">
          <div>
            <h2 id="katalog-produk-heading" className="font-display text-sm font-bold text-[#0F172A]">
              {searchQuery
                ? `Hasil "${searchQuery}"`
                : activeFilter === 'Semua'
                ? 'Katalog Lengkap Cabang'
                : activeFilterLabel}
            </h2>
            <p className="tabular-nums text-[11px] text-[#475569]">
              {filteredProducts.length} produk · Gratis ongkir min.{' '}
              {formatRupiah(activeBranch.freeShippingThreshold)}
            </p>
          </div>
          {activeFilter !== 'Semua' && (
            <button
              type="button"
              onClick={() => handleSelectFilter('Semua')}
              className="min-h-[36px] text-xs font-bold text-[#059669]"
            >
              Reset Filter
            </button>
          )}
        </div>

        <AnimatePresence mode="wait" initial={false} custom={slideDirection}>
          <motion.div
            key={activeFilter}
            custom={slideDirection}
            variants={categorySlideVariants}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
          >
        {filteredProducts.length === 0 ? (
          <div className="flex flex-col items-center rounded-2xl border border-[#E2E8F0] bg-white px-4 py-10 text-center">
            <SearchX className="h-9 w-9 text-[#475569]" strokeWidth={1.5} aria-hidden="true" />
            <p className="mt-2.5 text-sm font-bold text-[#0F172A]">Produk Tidak Ditemukan</p>
            <p className="mt-1 max-w-[260px] text-xs text-[#475569]">
              Coba kata kunci lain atau lihat semua kategori produk di {activeBranch.name}.
            </p>
            <button
              type="button"
              onClick={() => {
                onClearSearch();
                handleSelectFilter('Semua');
              }}
              className="mt-4 min-h-[44px] rounded-xl bg-[#059669] px-4 text-xs font-bold text-white hover:bg-[#047857]"
            >
              Tampilkan Semua Produk
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2.5">
            {filteredProducts.map((product) => {
              const qty = cartQtyMap.get(product.id) ?? 0;
              const isOutOfStock = product.stockQty <= 0;

              return (
                <article
                  key={product.id}
                  className="flex flex-col justify-between rounded-2xl border border-[#E2E8F0] bg-white p-2.5"
                >
                  <div>
                    <button
                      type="button"
                      onClick={() => onSelectProduct(product)}
                      className="relative block w-full overflow-hidden rounded-xl bg-[#F1F5F9]"
                    >
                      <ProductImage
                        src={product.imageUrl}
                        alt={product.name}
                        className={`aspect-[4/3] w-full object-cover ${
                          isOutOfStock ? 'opacity-50 grayscale' : ''
                        }`}
                      />
                      {product.discountPercent > 0 && !isOutOfStock && (
                        <span className="tabular-nums absolute top-1.5 left-1.5 rounded-md bg-[#DC2626] px-1.5 py-0.5 text-[10px] font-bold text-white">
                          -{product.discountPercent}%
                        </span>
                      )}
                      {isOutOfStock && (
                        <span className="absolute inset-x-1.5 bottom-1.5 flex items-center justify-center gap-1 rounded-md bg-[#0F172A]/85 px-2 py-1 text-[10px] font-bold text-white">
                          <PackageX className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                          <span>Stok Habis</span>
                        </span>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => onSelectProduct(product)}
                      className="mt-2 block w-full text-left text-xs font-bold leading-snug text-[#0F172A] line-clamp-2 hover:text-[#059669]"
                    >
                      {product.name}
                    </button>
                    <p className="mt-0.5 text-[11px] text-[#475569]">{product.unit}</p>
                  </div>

                  <div className="mt-2">
                    {product.promoPrice !== null ? (
                      <>
                        <p className="tabular-nums text-[11px] leading-none text-[#475569] line-through">
                          {formatRupiah(product.basePrice)}
                        </p>
                        <p className="tabular-nums mt-0.5 text-sm font-bold text-[#DC2626]">
                          {formatRupiah(product.effectivePrice)}
                        </p>
                      </>
                    ) : (
                      <p className="tabular-nums pt-3 text-sm font-bold text-[#0F172A]">
                        {formatRupiah(product.effectivePrice)}
                      </p>
                    )}

                    <div className="mt-2">
                      {isOutOfStock ? (
                        <button
                          type="button"
                          disabled
                          className="min-h-[44px] w-full cursor-not-allowed rounded-xl border border-[#E2E8F0] bg-[#F1F5F9] text-xs font-semibold text-[#475569]"
                        >
                          Stok Kosong
                        </button>
                      ) : qty === 0 ? (
                        <button
                          type="button"
                          onClick={() => addToCart(product.id, 1)}
                          aria-label={`Tambah ${product.name}`}
                          className="flex min-h-[44px] w-full items-center justify-center gap-1 rounded-xl border border-[#059669]/40 bg-[#ECFDF5] text-xs font-bold text-[#047857] hover:bg-[#D1FAE5]"
                        >
                          <Plus className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                          <span>Tambah</span>
                        </button>
                      ) : (
                        <div className="flex min-h-[44px] w-full items-center justify-between rounded-xl border border-[#059669]/40 bg-[#ECFDF5] p-0.5">
                          <button
                            type="button"
                            onClick={() => updateCartQty(product.id, qty - 1)}
                            aria-label={`Kurangi ${product.name}`}
                            className="flex h-10 w-10 items-center justify-center rounded-lg bg-white text-[#047857]"
                          >
                            <Minus className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                          </button>
                          <span className="tabular-nums flex items-center gap-1 text-xs font-bold text-[#0F172A]">
                            <Check className="h-3.5 w-3.5 text-[#059669]" strokeWidth={2.25} aria-hidden="true" />
                            {qty}
                          </span>
                          <button
                            type="button"
                            onClick={() => addToCart(product.id, 1)}
                            aria-label={`Tambah ${product.name}`}
                            className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#059669] text-white"
                          >
                            <Plus className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
          </motion.div>
        </AnimatePresence>
      </section>

      {/* 6. Jaminan Pasti Segar & Asli Trust Card */}
      <section
        aria-label="Jaminan Kesegaran Produk"
        className="flex items-start gap-3 rounded-2xl border border-[#059669]/20 bg-[#ECFDF5] p-3.5"
      >
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#059669] text-white">
          <ShieldCheck className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <h3 className="text-xs font-bold text-[#0F172A]">Jaminan Pasti Segar & Asli</h3>
          <p className="mt-0.5 text-[11px] leading-relaxed text-[#065F46]">
            Sayur layu atau produk cacat? Toko ganti 100% tanpa ribet saat pesanan tiba.
          </p>
        </div>
      </section>
    </div>
  );
}
