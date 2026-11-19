import React, { useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Truck,
  Store,
  QrCode,
  Search,
  ScanBarcode,
  Plus,
  Minus,
  MessageSquareText,
  Ticket,
  Coins,
  Package,
  Clock,
  Apple,
  Wheat,
  Fish,
  Milk,
  Percent,
  LayoutGrid,
  ShieldCheck,
} from 'lucide-react';
import {
  Branch,
  CartItem,
  CatalogProduct,
  FulfillmentType,
  MemberProfile,
  ProductCategory,
  Region,
} from '../types/freshgroup';
import { HERO_BANNER_IMAGE } from '../data/seedData';
import { formatRupiah } from '../utils/commerce';

interface CustomerHomeProps {
  activeRegion: Region;
  activeBranch: Branch;
  fulfillmentType: FulfillmentType;
  onChangeFulfillmentType: (type: FulfillmentType) => void;
  onOpenQrModal: () => void;
  onOpenBarcodeScanner: () => void;
  onOpenAccount: () => void;
  member: MemberProfile;
  voucherCount: number;
  products: CatalogProduct[];
  cart: CartItem[];
  onAddToCart: (productId: string, isTebusMurahItem: boolean) => void;
  onUpdateQty: (productId: string, delta: number) => void;
  onUpdateNote: (productId: string, notes: string) => void;
  onlyPromoJsm: boolean;
  onTogglePromoJsm: (val: boolean) => void;
  selectedCategory: ProductCategory;
  onSelectCategory: (cat: ProductCategory) => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
}

type CategoryTileLabel = ProductCategory | 'Promo JSM';

interface CategoryTile {
  label: CategoryTileLabel;
  Icon: React.FC<{ className?: string; strokeWidth?: number }>;
  tone: string;
  hot?: boolean;
}

const CATEGORY_TILES: CategoryTile[] = [
  { label: 'Sayur & Buah', Icon: Apple, tone: 'text-fresh-700' },
  { label: 'Sembako', Icon: Wheat, tone: 'text-fresh-700' },
  { label: 'Daging & Ikan', Icon: Fish, tone: 'text-fresh-700' },
  { label: 'Susu & Sarapan', Icon: Milk, tone: 'text-fresh-700' },
  { label: 'Promo JSM', Icon: Percent, tone: 'text-promo-600', hot: true },
  { label: 'Semua', Icon: LayoutGrid, tone: 'text-stone-600' },
];

const ProductImage: React.FC<{ src: string; alt: string }> = ({ src, alt }) => {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div className="w-full h-full bg-stone-100 flex flex-col items-center justify-center p-4 text-stone-400">
        <Package className="w-8 h-8 mb-1.5" aria-hidden="true" />
        <span className="text-xs text-center font-medium text-stone-500 line-clamp-2">{alt}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      width={600}
      height={600}
      loading="lazy"
      decoding="async"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className="w-full h-full object-cover transition-transform duration-200 group-hover:scale-[1.03]"
    />
  );
};

export const CustomerHome: React.FC<CustomerHomeProps> = ({
  activeRegion,
  activeBranch,
  fulfillmentType,
  onChangeFulfillmentType,
  onOpenQrModal,
  onOpenBarcodeScanner,
  onOpenAccount,
  member,
  voucherCount,
  products,
  cart,
  onAddToCart,
  onUpdateQty,
  onUpdateNote,
  onlyPromoJsm,
  onTogglePromoJsm,
  selectedCategory,
  onSelectCategory,
  searchQuery,
  onSearchChange,
}) => {
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [heroFailed, setHeroFailed] = useState(false);
  const [heroSlide, setHeroSlide] = useState(0);

  const heroSlides = [
    {
      kicker: `Fresh Group ${activeRegion.name} · Gratis Ongkir min. ${formatRupiah(
        activeBranch.freeShippingThreshold
      )}`,
      title: 'Belanja Harian Segar & Terjangkau, Langsung dari Cabang Terdekat',
      note: `Tebus Murah terbuka mulai ${formatRupiah(activeBranch.tebusMurahThreshold)}`,
    },
    {
      kicker: 'Promo Akhir Pekan (JSM) · Hemat s.d. 22% di Semua Cabang',
      title: 'Sembako, Buah Segar & Protein Pilihan Harga Grosir Harian',
      note: `Berlaku untuk Delivery & Pick-up di ${activeBranch.name}`,
    },
    {
      kicker: 'Member Lintas Kota · Jambi, Palembang & Tangerang',
      title: 'Satu Kartu QR Member untuk Belanja Online & Kasir Fisik',
      note: 'Kumpulkan Fresh Poin & tukarkan jadi potongan langsung saat checkout',
    },
  ];
  const activeSlide = heroSlides[heroSlide % heroSlides.length];

  const cartByProduct = new Map<string, CartItem>();
  for (const item of cart) {
    cartByProduct.set(item.productId, item);
  }

  return (
    <div className="max-w-7xl mx-auto px-4 md:px-6 pt-4 pb-32 md:pb-16 space-y-6">
      {/* Compact Fulfillment Mode */}
      <section
        aria-label="Metode Pengambilan Pesanan"
        className="flex items-center justify-between gap-3"
      >
        <p className="hidden sm:block text-xs text-stone-500">
          Pemenuhan pesanan di{' '}
          <span className="font-semibold text-stone-700">{activeBranch.name}</span>
        </p>
        <div
          role="group"
          aria-label="Metode Pengambilan Pesanan"
          className="grid grid-cols-2 gap-1.5 p-1 bg-fresh-50 border border-fresh-100 rounded-xl w-full sm:w-auto shrink-0"
        >
          <button
            type="button"
            onClick={() => onChangeFulfillmentType('delivery')}
            className={`inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-lg text-xs md:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap min-h-[40px] ${
              fulfillmentType === 'delivery'
                ? 'bg-white text-fresh-700 shadow-sm'
                : 'text-stone-600 hover:text-stone-900'
            }`}
          >
            <Truck className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Antar ke Alamat</span>
          </button>
          <button
            type="button"
            onClick={() => onChangeFulfillmentType('pickup')}
            className={`inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-lg text-xs md:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap min-h-[40px] ${
              fulfillmentType === 'pickup'
                ? 'bg-white text-fresh-700 shadow-sm'
                : 'text-stone-600 hover:text-stone-900'
            }`}
          >
            <Store className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Ambil di Toko</span>
          </button>
        </div>
      </section>

      {/* Loyalty Wallet + Hero Promo */}
      <section className="flex flex-col gap-4">
        {/* Hero Banner Carousel */}
        <div
          aria-roledescription="carousel"
          aria-label="Sorotan Promo Fresh Group"
          className="order-2 relative rounded-2xl overflow-hidden bg-fresh-950 min-h-[240px] md:min-h-[320px] flex items-end"
        >
          {!heroFailed && (
            <img
              src={HERO_BANNER_IMAGE}
              alt="Suasana rak buah dan sayuran segar di Fresh Group Swalayan"
              width={1200}
              height={675}
              fetchPriority="high"
              decoding="async"
              referrerPolicy="no-referrer"
              onError={() => setHeroFailed(true)}
              className="absolute inset-0 w-full h-full object-cover"
            />
          )}
          <div
            className="absolute inset-0 bg-gradient-to-t from-stone-950/95 via-stone-950/75 to-stone-950/55"
            aria-hidden="true"
          />
          <div className="relative z-10 p-6 md:p-8 w-full flex flex-col justify-end text-white">
            <span className="inline-flex w-fit items-center rounded bg-brand-500 px-2 py-0.5 text-[11px] font-semibold text-stone-950">
              Spesial {activeRegion.name}
            </span>
            <p className="text-xs md:text-sm font-semibold text-fresh-300 mt-2">
              {onlyPromoJsm ? 'Katalog Promo Akhir Pekan (JSM)' : activeSlide.kicker}
            </p>
            <h1 className="text-2xl md:text-3xl font-bold tracking-tight mt-1.5 text-balance leading-tight max-w-2xl">
              {activeSlide.title}
            </h1>
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => onTogglePromoJsm(!onlyPromoJsm)}
                  className="px-4 py-2.5 rounded-lg bg-fresh-500 hover:bg-fresh-400 text-stone-950 font-semibold text-sm transition-colors cursor-pointer whitespace-nowrap min-h-[44px]"
                >
                  {onlyPromoJsm ? 'Tampilkan Semua Produk' : 'Lihat Promo JSM'}
                </button>
                <span className="text-xs text-stone-200 tabular-nums">{activeSlide.note}</span>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-xs font-mono-code tabular-nums text-stone-200">
                  {(heroSlide % heroSlides.length) + 1}/{heroSlides.length}
                </span>
                <button
                  type="button"
                  aria-label="Slide promo sebelumnya"
                  onClick={() =>
                    setHeroSlide((s) => (s - 1 + heroSlides.length) % heroSlides.length)
                  }
                  className="w-10 h-10 rounded-lg bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition-colors cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  aria-label="Slide promo berikutnya"
                  onClick={() => setHeroSlide((s) => (s + 1) % heroSlides.length)}
                  className="w-10 h-10 rounded-lg bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition-colors cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Omnichannel Loyalty Wallet Bar */}
        <div className="order-1 bg-white border border-stone-200 rounded-2xl p-4 md:p-5 flex flex-col md:flex-row md:items-center gap-4 md:gap-6">
          <div className="md:w-60 shrink-0 min-w-0">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-fresh-700 truncate">
                {member.tier}
                <span className="hidden sm:inline"> · Lintas Kota</span>
              </span>
              <span className="hidden sm:inline font-mono-code text-[11px] text-stone-400 whitespace-nowrap">
                {member.memberCode}
              </span>
            </div>
            <h2 className="text-lg font-semibold text-stone-900 mt-1 truncate">{member.name}</h2>
            <p className="sm:hidden font-mono-code text-[11px] text-stone-400 mt-0.5">
              {member.memberCode}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2 md:flex md:flex-1 md:items-center md:justify-between md:gap-8 border-t md:border-t-0 md:border-l border-stone-100 pt-3.5 md:pt-0 md:pl-6">
              <div className="flex items-center gap-2 min-w-0">
                <span className="w-8 h-8 rounded-full bg-brand-50 text-brand-700 flex items-center justify-center shrink-0">
                  <Coins className="w-4 h-4" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <p className="text-[11px] text-stone-500 leading-none">Poin</p>
                  <p className="text-base font-semibold text-stone-900 tabular-nums leading-tight mt-0.5 whitespace-nowrap">
                    {member.pointsBalance.toLocaleString('id-ID')}
                  </p>
                  <p className="text-[10px] text-stone-500 tabular-nums leading-none mt-0.5 whitespace-nowrap">
                    ≈ {formatRupiah(member.pointsBalance)}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 min-w-0">
                <span className="w-8 h-8 rounded-full bg-stone-100 text-stone-600 flex items-center justify-center shrink-0">
                  <Ticket className="w-4 h-4" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <p className="text-[11px] text-stone-500 leading-none">Voucher</p>
                  <p className="text-base font-semibold text-stone-900 tabular-nums leading-tight mt-0.5">
                    {voucherCount}
                  </p>
                  <button
                    type="button"
                    onClick={onOpenAccount}
                    className="text-[10px] font-semibold text-fresh-700 hover:underline cursor-pointer leading-none mt-0.5 whitespace-nowrap"
                  >
                    Riwayat
                  </button>
                </div>
              </div>
              <button
                type="button"
                onClick={onOpenQrModal}
                className="col-span-2 md:col-auto w-full md:w-auto flex flex-row md:flex-col items-center justify-center gap-2 md:gap-1 rounded-xl bg-fresh-600 px-3 md:px-2.5 py-2.5 md:py-2 text-white hover:bg-fresh-700 transition-colors cursor-pointer min-h-[44px] md:min-h-[48px] shrink-0"
              >
                <QrCode className="w-5 h-5" aria-hidden="true" />
                <span className="text-[11px] md:text-[10px] font-semibold leading-none">QR Kasir</span>
              </button>
          </div>
        </div>
      </section>

      {/* Category Icon Grid */}
      <section
        aria-label="Kategori Pilihan"
        id="kategori-pilihan"
        className="space-y-3 scroll-mt-20"
      >
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-base md:text-lg font-semibold text-stone-900">
            Kategori Pilihan
          </h2>
          <button
            type="button"
            onClick={() => {
              onSelectCategory('Semua');
              onTogglePromoJsm(true);
            }}
            className="text-xs md:text-sm font-semibold text-fresh-700 hover:underline cursor-pointer"
          >
            Lihat Promo
          </button>
        </div>
        <div className="grid grid-cols-4 md:grid-cols-6 gap-2 md:gap-3">
          {CATEGORY_TILES.map(({ label, Icon, tone, hot }) => {
            const isPromoTile = label === 'Promo JSM';
            const active = isPromoTile
              ? onlyPromoJsm
              : !onlyPromoJsm && selectedCategory === label;

            return (
              <button
                key={label}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  if (isPromoTile) {
                    onSelectCategory('Semua');
                    onTogglePromoJsm(!onlyPromoJsm);
                    return;
                  }
                  onSelectCategory(label as ProductCategory);
                  if (onlyPromoJsm) onTogglePromoJsm(false);
                }}
                className={`relative flex flex-col items-center gap-1.5 px-1.5 py-2.5 rounded-2xl border transition-colors cursor-pointer min-h-[84px] ${
                  active
                    ? 'bg-fresh-50 border-fresh-300'
                    : 'bg-white border-stone-200 hover:border-fresh-300 hover:bg-stone-50'
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`relative w-11 h-11 rounded-2xl flex items-center justify-center ${
                    active ? 'bg-white' : 'bg-stone-50'
                  }`}
                >
                  {hot && (
                    <span className="absolute -top-1 -right-1 bg-promo-600 text-white text-[8px] font-semibold px-1 rounded leading-tight">
                      HOT
                    </span>
                  )}
                  <Icon className={`w-5 h-5 md:w-6 md:h-6 ${tone}`} strokeWidth={1.75} />
                </span>
                <span
                  className={`text-[11px] leading-tight text-center font-medium ${
                    active ? 'text-fresh-800' : 'text-stone-600'
                  }`}
                >
                  {label}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Search, Barcode Scan & Category Filter Toolbar */}
      <section aria-label="Pencarian dan Filter Katalog" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base md:text-lg font-semibold text-stone-900">
            {onlyPromoJsm ? 'Promo JSM Hari Ini' : `Katalog Cabang ${activeRegion.name}`}
          </h2>
          <div className="inline-flex items-center gap-1.5 text-xs font-medium text-stone-600 tabular-nums">
            <Clock className="w-3.5 h-3.5 text-fresh-700" aria-hidden="true" />
            <span>Promo JSM Akhir Pekan · Buka {activeBranch.hours}</span>
          </div>
        </div>

        <div className="flex flex-col md:flex-row md:items-center gap-3">
          <div className="flex items-center gap-2 w-full md:max-w-xl">
            <div className="relative flex-1">
              <Search
                className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Cari beras, minyak goreng, buah, telur..."
                aria-label="Cari produk di cabang ini"
                className="w-full pl-10 pr-4 py-2.5 bg-white border border-stone-200 rounded-xl text-sm text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-fresh-600 focus:ring-2 focus:ring-fresh-600/15 min-h-[44px]"
              />
            </div>
            <button
              type="button"
              onClick={onOpenBarcodeScanner}
              aria-label="Scan barcode produk"
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 bg-white border border-stone-200 hover:border-fresh-500 rounded-xl text-xs font-semibold text-stone-800 cursor-pointer shrink-0 min-h-[44px]"
            >
              <ScanBarcode className="w-4 h-4 text-fresh-700" aria-hidden="true" />
              <span className="hidden sm:inline">Scan</span>
            </button>
          </div>
        </div>

        {/* Product Grid */}
        {products.length === 0 ? (
          <div className="bg-white border border-stone-200 rounded-2xl p-10 text-center">
            <p className="text-base font-semibold text-stone-900">
              Produk tidak ditemukan di cabang {activeBranch.name}
            </p>
            <p className="text-sm text-stone-500 mt-1">
              Coba ubah kata kunci pencarian atau pilih kategori Semua.
            </p>
            <button
              type="button"
              onClick={() => {
                onSearchChange('');
                onSelectCategory('Semua');
                onTogglePromoJsm(false);
              }}
              className="mt-4 px-4 py-2 rounded-lg bg-fresh-600 text-white text-sm font-semibold hover:bg-fresh-700 cursor-pointer"
            >
              Reset Filter Katalog
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3.5 md:gap-5">
            {products.map((product) => {
              const cartItem = cartByProduct.get(product.id);
              const qty = cartItem?.qty ?? 0;
              const isEditingNote = editingNoteId === product.id;

              return (
                <article
                  key={product.id}
                  className="group bg-white border border-stone-200 rounded-2xl overflow-hidden flex flex-col justify-between transition-[transform,box-shadow] duration-200 hover:-translate-y-0.5 hover:shadow-md"
                >
                  <div>
                    <div className="relative aspect-square bg-stone-100 overflow-hidden">
                      <ProductImage src={product.imageUrl} alt={product.name} />
                      {product.discountPercent > 0 && (
                        <span className="absolute top-2.5 left-2.5 bg-promo-600 text-white text-xs font-semibold px-2 py-0.5 rounded-md tabular-nums">
                          -{product.discountPercent}%
                        </span>
                      )}
                    </div>

                    <div className="p-3.5 md:p-4">
                      {/* Unboxed metadata line */}
                      <p className="text-xs text-stone-500 truncate">
                        {product.category} · {product.unit}
                      </p>

                      <h3 className="text-sm md:text-base font-semibold text-stone-900 mt-1 line-clamp-2 min-h-[2.5rem]">
                        {product.name}
                      </h3>

                      {/* Price & Points */}
                      <div className="mt-2.5">
                        {product.promoPrice !== null ? (
                          <p className="text-xs text-stone-400 line-through tabular-nums">
                            {formatRupiah(product.basePrice)}
                          </p>
                        ) : (
                          <p className="text-xs text-stone-400">Harga cabang {activeRegion.name}</p>
                        )}
                        <div className="flex items-baseline justify-between gap-2 mt-0.5">
                          <span
                            className={`text-base md:text-lg font-semibold tabular-nums ${
                              product.promoPrice !== null ? 'text-promo-600' : 'text-stone-900'
                            }`}
                          >
                            {formatRupiah(product.effectivePrice)}
                          </span>
                          <span className="text-xs font-semibold text-brand-700 tabular-nums shrink-0">
                            +{product.pointsReward} Poin
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="px-3.5 pb-3.5 md:px-4 md:pb-4 space-y-2">
                    {!product.isAvailable ? (
                      <button
                        type="button"
                        disabled
                        className="w-full py-2 px-3 rounded-xl bg-stone-100 text-stone-500 text-xs font-semibold cursor-not-allowed min-h-[40px]"
                      >
                        Stok Habis di Cabang Ini
                      </button>
                    ) : qty === 0 ? (
                      <button
                        type="button"
                        onClick={() => onAddToCart(product.id, false)}
                        aria-label={`Tambah ${product.name} ke keranjang`}
                        className="w-full inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-fresh-50 hover:bg-fresh-600 text-fresh-700 hover:text-white text-xs md:text-sm font-semibold transition-colors cursor-pointer min-h-[40px]"
                      >
                        <Plus className="w-4 h-4" aria-hidden="true" />
                        <span>Tambah</span>
                      </button>
                    ) : (
                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-1 bg-fresh-50 border border-fresh-200 rounded-xl p-1">
                          <button
                            type="button"
                            onClick={() => onUpdateQty(product.id, -1)}
                            aria-label={`Kurangi jumlah ${product.name}`}
                            className="w-10 h-10 rounded-lg bg-white text-fresh-700 hover:bg-fresh-100 flex items-center justify-center cursor-pointer"
                          >
                            <Minus className="w-4 h-4" />
                          </button>
                          <span className="text-sm font-semibold text-fresh-900 tabular-nums">
                            {qty}
                          </span>
                          <button
                            type="button"
                            onClick={() => onUpdateQty(product.id, 1)}
                            aria-label={`Tambah jumlah ${product.name}`}
                            className="w-10 h-10 rounded-lg bg-fresh-600 text-white hover:bg-fresh-700 flex items-center justify-center cursor-pointer"
                          >
                            <Plus className="w-4 h-4" />
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() =>
                            setEditingNoteId(isEditingNote ? null : product.id)
                          }
                          className="w-full inline-flex items-center justify-center gap-1.5 text-xs font-medium text-stone-600 hover:text-fresh-700 py-1 cursor-pointer"
                        >
                          <MessageSquareText className="w-3.5 h-3.5" aria-hidden="true" />
                          <span className="truncate">
                            {cartItem?.notes ? `Catatan: ${cartItem.notes}` : 'Tambah Catatan Item'}
                          </span>
                        </button>

                        {isEditingNote && (
                          <input
                            type="text"
                            value={cartItem?.notes ?? ''}
                            onChange={(e) => onUpdateNote(product.id, e.target.value)}
                            placeholder="Misal: pilih yang masih segar"
                            aria-label={`Catatan untuk ${product.name}`}
                            className="w-full px-2.5 py-1.5 text-xs bg-white border border-stone-300 rounded-lg focus:outline-none focus:border-fresh-600"
                          />
                        )}
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Fresh Quality Guarantee Banner */}
      <section
        aria-label="Jaminan Mutu Fresh Group"
        className="rounded-2xl bg-fresh-50 border border-fresh-100 p-4 flex items-start gap-3"
      >
        <span className="w-10 h-10 rounded-full bg-fresh-600 text-white flex items-center justify-center shrink-0">
          <ShieldCheck className="w-5 h-5" aria-hidden="true" />
        </span>
        <div>
          <h2 className="text-sm font-semibold text-fresh-900">
            Garansi 100% Segar Hari Ini
          </h2>
          <p className="text-xs text-stone-600 leading-snug mt-1">
            Dipetik langsung dari petani lokal {activeRegion.name} & mitra Fresh Swalayan
            terpercaya. Ganti baru jika sayur atau buah tidak segar.
          </p>
        </div>
      </section>
    </div>
  );
};
