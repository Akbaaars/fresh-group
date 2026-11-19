import React, { useState } from 'react';
import {
  MapPin,
  ChevronDown,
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
  onOpenBranchSelector: () => void;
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

const CATEGORIES: ProductCategory[] = [
  'Semua',
  'Sayur & Buah',
  'Sembako',
  'Daging & Ikan',
  'Susu & Sarapan',
];

const ProductImage: React.FC<{ src: string; alt: string }> = ({ src, alt }) => {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div className="w-full h-full bg-slate-100 flex flex-col items-center justify-center p-4 text-slate-400">
        <Package className="w-8 h-8 mb-1.5" aria-hidden="true" />
        <span className="text-xs text-center font-medium text-slate-500 line-clamp-2">{alt}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      width={600}
      height={450}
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
  onOpenBranchSelector,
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
    <div className="max-w-7xl mx-auto px-4 md:px-6 pt-4 pb-24 md:pb-16 space-y-6">
      {/* Workspace Location & Fulfillment Bar */}
      <section
        aria-label="Lokasi Cabang dan Metode Pengambilan"
        className="bg-white border border-slate-200 rounded-2xl p-3 md:p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3"
      >
        <button
          type="button"
          onClick={onOpenBranchSelector}
          className="flex items-center gap-3 text-left group cursor-pointer min-h-[44px]"
        >
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
            <MapPin className="w-5 h-5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-xs text-slate-500">
              <span>{activeRegion.name}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{activeBranch.distanceKm} km</span>
              <span aria-hidden="true">·</span>
              <span className="text-emerald-700 font-medium">Buka</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="text-sm md:text-base font-bold text-slate-900 truncate">
                {activeBranch.name}
              </span>
              <ChevronDown
                className="w-4 h-4 text-slate-400 group-hover:text-emerald-700 shrink-0"
                aria-hidden="true"
              />
            </div>
          </div>
        </button>

        {/* Segmented Fulfillment Toggle */}
        <div
          role="group"
          aria-label="Metode Pengambilan Pesanan"
          className="grid grid-cols-2 gap-1.5 p-1 bg-slate-100 rounded-xl lg:w-auto shrink-0"
        >
          <button
            type="button"
            onClick={() => onChangeFulfillmentType('delivery')}
            className={`inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-lg text-xs md:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap min-h-[40px] ${
              fulfillmentType === 'delivery'
                ? 'bg-white text-emerald-700 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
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
                ? 'bg-white text-emerald-700 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Store className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Ambil di Toko</span>
          </button>
        </div>
      </section>

      {/* Hero Split: Editorial Promo Focal Anchor + Omnichannel Loyalty Wallet */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Hero Banner Carousel (8 cols) */}
        <div
          aria-roledescription="carousel"
          aria-label="Sorotan Promo Fresh Group"
          className="lg:col-span-8 relative rounded-2xl overflow-hidden bg-emerald-950 min-h-[240px] md:min-h-[320px] flex items-end"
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
            className="absolute inset-0 bg-gradient-to-t from-slate-950/95 via-slate-950/75 to-slate-950/55"
            aria-hidden="true"
          />
          <div className="relative z-10 p-6 md:p-8 w-full flex flex-col justify-end text-white">
            <p className="text-xs md:text-sm font-semibold text-emerald-300">
              {onlyPromoJsm ? 'Katalog Promo Akhir Pekan (JSM)' : activeSlide.kicker}
            </p>
            <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight mt-1.5 text-balance leading-tight max-w-2xl">
              {activeSlide.title}
            </h1>
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => onTogglePromoJsm(!onlyPromoJsm)}
                  className="px-4 py-2.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm transition-colors cursor-pointer whitespace-nowrap min-h-[44px]"
                >
                  {onlyPromoJsm ? 'Tampilkan Semua Produk' : 'Lihat Promo JSM'}
                </button>
                <span className="text-xs text-slate-200 tabular-nums">{activeSlide.note}</span>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-xs font-mono-code tabular-nums text-slate-200">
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

        {/* Omnichannel Loyalty Wallet Card (4 cols) */}
        <div className="lg:col-span-4 bg-white border border-slate-200 rounded-2xl p-5 md:p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-emerald-700">
                {member.tier} · Lintas Kota
              </span>
              <span className="font-mono-code text-xs text-slate-500">{member.memberCode}</span>
            </div>
            <h2 className="text-lg font-bold text-slate-900 mt-1">{member.name}</h2>

            <div className="mt-4 md:mt-5 grid grid-cols-2 gap-4 pt-3.5 md:pt-4 border-t border-slate-100">
              <div>
                <div className="flex items-center gap-1.5 text-xs text-slate-500">
                  <Coins className="w-3.5 h-3.5 text-amber-500" aria-hidden="true" />
                  <span>Fresh Poin</span>
                </div>
                <p className="text-xl font-extrabold text-slate-900 tabular-nums mt-1">
                  {member.pointsBalance.toLocaleString('id-ID')}
                </p>
                <p className="text-xs text-slate-500 tabular-nums">
                  Setara {formatRupiah(member.pointsBalance)}
                </p>
              </div>
              <div>
                <div className="flex items-center gap-1.5 text-xs text-slate-500">
                  <Ticket className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
                  <span>Voucher Aktif</span>
                </div>
                <p className="text-xl font-extrabold text-slate-900 tabular-nums mt-1">
                  {voucherCount}
                </p>
                <button
                  type="button"
                  onClick={onOpenAccount}
                  className="text-xs font-semibold text-emerald-700 hover:underline cursor-pointer mt-0.5"
                >
                  Lihat Riwayat Poin
                </button>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onOpenQrModal}
            className="mt-4 md:mt-5 w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold transition-colors cursor-pointer min-h-[44px]"
          >
            <QrCode className="w-4 h-4" aria-hidden="true" />
            <span>Tampilkan QR Member Kasir</span>
          </button>
        </div>
      </section>

      {/* Search, Barcode Scan & Category Filter Toolbar */}
      <section aria-label="Pencarian dan Filter Katalog" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base md:text-lg font-extrabold text-slate-900">
            {onlyPromoJsm ? 'Promo JSM Hari Ini' : `Katalog Cabang ${activeRegion.name}`}
          </h2>
          <div className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 tabular-nums">
            <Clock className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
            <span>Promo JSM Akhir Pekan · Buka {activeBranch.hours}</span>
          </div>
        </div>

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-center gap-2 flex-1 max-w-lg">
            <div className="relative flex-1">
              <Search
                className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Cari beras, minyak goreng, buah, telur..."
                aria-label="Cari produk di cabang ini"
                className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/15 min-h-[44px]"
              />
            </div>
            <button
              type="button"
              onClick={onOpenBarcodeScanner}
              aria-label="Scan barcode produk"
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 bg-white border border-slate-200 hover:border-emerald-500 rounded-xl text-xs font-semibold text-slate-800 cursor-pointer shrink-0 min-h-[44px]"
            >
              <ScanBarcode className="w-4 h-4 text-emerald-700" aria-hidden="true" />
              <span className="hidden sm:inline">Scan</span>
            </button>
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1 md:pb-0">
            {CATEGORIES.map((cat) => {
              const active = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => onSelectCategory(cat)}
                  className={`px-3.5 py-2 rounded-lg text-xs md:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[40px] ${
                    active
                      ? 'bg-emerald-600 text-white'
                      : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        </div>

        {/* Product Grid */}
        {products.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center">
            <p className="text-base font-semibold text-slate-900">
              Produk tidak ditemukan di cabang {activeBranch.name}
            </p>
            <p className="text-sm text-slate-500 mt-1">
              Coba ubah kata kunci pencarian atau pilih kategori Semua.
            </p>
            <button
              type="button"
              onClick={() => {
                onSearchChange('');
                onSelectCategory('Semua');
                onTogglePromoJsm(false);
              }}
              className="mt-4 px-4 py-2 rounded-lg bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 cursor-pointer"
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
                  className="group bg-white border border-slate-200 rounded-2xl overflow-hidden flex flex-col justify-between transition-[transform,box-shadow] duration-200 hover:-translate-y-0.5 hover:shadow-md"
                >
                  <div>
                    <div className="relative aspect-[4/3] bg-slate-100 overflow-hidden">
                      <ProductImage src={product.imageUrl} alt={product.name} />
                      {product.discountPercent > 0 && (
                        <span className="absolute top-2.5 left-2.5 bg-orange-600 text-white text-xs font-bold px-2 py-0.5 rounded-md tabular-nums">
                          -{product.discountPercent}%
                        </span>
                      )}
                    </div>

                    <div className="p-3.5 md:p-4">
                      {/* Unboxed metadata line */}
                      <p className="text-xs text-slate-500 truncate">
                        {product.category} · {product.unit}
                      </p>

                      <h3 className="text-sm md:text-base font-semibold text-slate-900 mt-1 line-clamp-2 min-h-[2.5rem]">
                        {product.name}
                      </h3>

                      {/* Price & Points */}
                      <div className="mt-2.5">
                        {product.promoPrice !== null ? (
                          <p className="text-xs text-slate-400 line-through tabular-nums">
                            {formatRupiah(product.basePrice)}
                          </p>
                        ) : (
                          <p className="text-xs text-slate-400">Harga cabang {activeRegion.name}</p>
                        )}
                        <div className="flex items-baseline justify-between gap-2 mt-0.5">
                          <span className="text-base md:text-lg font-extrabold text-slate-900 tabular-nums">
                            {formatRupiah(product.effectivePrice)}
                          </span>
                          <span className="text-xs font-semibold text-amber-600 tabular-nums shrink-0">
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
                        className="w-full py-2 px-3 rounded-xl bg-slate-100 text-slate-500 text-xs font-semibold cursor-not-allowed min-h-[40px]"
                      >
                        Stok Habis di Cabang Ini
                      </button>
                    ) : qty === 0 ? (
                      <button
                        type="button"
                        onClick={() => onAddToCart(product.id, false)}
                        aria-label={`Tambah ${product.name} ke keranjang`}
                        className="w-full inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs md:text-sm font-semibold transition-colors cursor-pointer min-h-[40px]"
                      >
                        <Plus className="w-4 h-4" aria-hidden="true" />
                        <span>Tambah</span>
                      </button>
                    ) : (
                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-1 bg-emerald-50 border border-emerald-200 rounded-xl p-1">
                          <button
                            type="button"
                            onClick={() => onUpdateQty(product.id, -1)}
                            aria-label={`Kurangi jumlah ${product.name}`}
                            className="w-10 h-10 rounded-lg bg-white text-emerald-700 hover:bg-emerald-100 flex items-center justify-center cursor-pointer"
                          >
                            <Minus className="w-4 h-4" />
                          </button>
                          <span className="text-sm font-bold text-emerald-900 tabular-nums">
                            {qty}
                          </span>
                          <button
                            type="button"
                            onClick={() => onUpdateQty(product.id, 1)}
                            aria-label={`Tambah jumlah ${product.name}`}
                            className="w-10 h-10 rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 flex items-center justify-center cursor-pointer"
                          >
                            <Plus className="w-4 h-4" />
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() =>
                            setEditingNoteId(isEditingNote ? null : product.id)
                          }
                          className="w-full inline-flex items-center justify-center gap-1.5 text-xs font-medium text-slate-600 hover:text-emerald-700 py-1 cursor-pointer"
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
                            className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-emerald-600"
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
    </div>
  );
};
