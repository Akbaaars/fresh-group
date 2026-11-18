import { Check, Copy, Plus, Sparkles, Tag, Ticket } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useFreshStore } from '../state/FreshStoreContext';
import type { CatalogProduct } from '../types/freshgroup';
import { calculateCartSummary, formatRupiah } from '../utils/commerce';
import { ProductImage } from './ProductImage';

interface CustomerPromoViewProps {
  onSelectProduct: (product: CatalogProduct) => void;
  onOpenCartWithVoucher: (voucherCode: string) => void;
}

export function CustomerPromoView({
  onSelectProduct,
  onOpenCartWithVoucher,
}: CustomerPromoViewProps) {
  const {
    catalog,
    cartItems,
    activeBranch,
    vouchers,
    member,
    addToCart,
    pushToast,
    setCustomerTab,
  } = useFreshStore();

  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const summary = useMemo(
    () =>
      calculateCartSummary({
        cartItems,
        catalog,
        branch: activeBranch,
        fulfillmentType: 'delivery',
        voucher: null,
        usePoints: false,
        availablePoints: member.pointsBalance,
      }),
    [activeBranch, cartItems, catalog, member.pointsBalance]
  );

  const jsmProducts = useMemo(
    () => catalog.filter((p) => p.isPromoJsm && !p.isTebusMurah),
    [catalog]
  );

  const tebusMurahProducts = useMemo(
    () => catalog.filter((p) => p.isTebusMurah),
    [catalog]
  );

  const handleCopyCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
    } catch {
      // Clipboard fallback ignored cleanly
    }
    setCopiedCode(code);
    pushToast('success', `Kode ${code} Disalin`, 'Gunakan di Laci Keranjang saat checkout.');
    window.setTimeout(() => setCopiedCode(null), 2000);
  };

  return (
    <div className="space-y-4 px-3 pt-3 pb-6">
      {/* Header Promo */}
      <section className="rounded-xl border border-[#EA580C]/30 bg-[#FFF7ED] p-3.5">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="flex items-center gap-1.5 text-xs font-bold text-[#9A3412]">
              <Tag className="h-4 w-4 text-[#C2410C]" strokeWidth={1.75} aria-hidden="true" />
              <span>Promo JSM & Tebus Murah</span>
            </p>
            <h1 className="font-display mt-1 text-base font-bold text-[#0F172A]">
              Hemat Akhir Pekan di {activeBranch.name}
            </h1>
            <p className="mt-0.5 text-xs text-[#7C2D12]">
              Harga khusus cabang aktif · Syarat Tebus Murah min.{' '}
              <span className="tabular-nums font-bold">
                {formatRupiah(activeBranch.tebusMurahThreshold)}
              </span>
            </p>
          </div>
        </div>
      </section>

      {/* Tebus Murah Section */}
      <section aria-labelledby="promo-tebus-heading" className="space-y-2.5">
        <div className="flex items-center justify-between">
          <div>
            <h2 id="promo-tebus-heading" className="font-display text-sm font-bold text-[#0F172A]">
              Penawaran Tebus Murah
            </h2>
            <p className="tabular-nums text-xs text-[#475569]">
              {summary.tebusMurahUnlocked
                ? 'Syarat belanja terpenuhi — silakan tebus barang di bawah.'
                : `Tambah belanja reguler ${formatRupiah(summary.tebusMurahRemaining)} lagi untuk membuka.`}
            </p>
          </div>
          {!summary.tebusMurahUnlocked && (
            <button
              type="button"
              onClick={() => setCustomerTab('home')}
              className="min-h-[36px] shrink-0 rounded-lg bg-[#059669] px-2.5 py-1 text-xs font-bold text-white hover:bg-[#047857]"
            >
              Belanja Dulu
            </button>
          )}
        </div>

        <div className="space-y-2">
          {tebusMurahProducts.map((item) => {
            const isOutOfStock = item.stockQty <= 0;
            const locked = !summary.tebusMurahUnlocked;
            return (
              <div
                key={item.id}
                className="flex items-center gap-2.5 rounded-xl border border-[#E2E8F0] bg-white p-2.5"
              >
                <button
                  type="button"
                  onClick={() => onSelectProduct(item)}
                  className="h-16 w-20 shrink-0 overflow-hidden rounded-lg bg-[#F1F5F9]"
                >
                  <ProductImage
                    src={item.imageUrl}
                    alt={item.name}
                    className="h-full w-full object-cover"
                  />
                </button>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-bold text-[#0F172A]">{item.name}</p>
                  <p className="text-[11px] text-[#475569]">
                    {item.unit} · Stok {item.stockQty}
                  </p>
                  <div className="mt-1 flex items-baseline gap-1.5">
                    <span className="tabular-nums text-sm font-bold text-[#C2410C]">
                      {formatRupiah(item.effectivePrice)}
                    </span>
                    <span className="tabular-nums text-[11px] text-[#475569] line-through">
                      {formatRupiah(item.basePrice)}
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={locked || isOutOfStock}
                  onClick={() => {
                    addToCart(item.id, 1);
                    pushToast('success', 'Tebus Murah Ditambahkan', item.name);
                  }}
                  className={`flex min-h-[44px] shrink-0 items-center gap-1 rounded-lg px-3 text-xs font-bold transition-colors ${
                    locked || isOutOfStock
                      ? 'cursor-not-allowed border border-[#E2E8F0] bg-[#F1F5F9] text-[#475569]'
                      : 'bg-[#059669] text-white hover:bg-[#047857]'
                  }`}
                >
                  <Sparkles className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                  <span>{isOutOfStock ? 'Habis' : locked ? 'Terkunci' : 'Tebus'}</span>
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Voucher Cabang & Nasional */}
      <section aria-labelledby="promo-voucher-heading" className="space-y-2.5">
        <h2 id="promo-voucher-heading" className="font-display text-sm font-bold text-[#0F172A]">
          Voucher Belanja Aktif
        </h2>
        <div className="space-y-2">
          {vouchers.map((voucher) => {
            const isRegionMatch =
              voucher.regionCode === null || voucher.regionCode === activeBranch.regionCode;
            const isCopied = copiedCode === voucher.code;

            return (
              <div
                key={voucher.code}
                className={`rounded-xl border p-3 ${
                  isRegionMatch
                    ? 'border-[#E2E8F0] bg-white'
                    : 'border-[#E2E8F0] bg-[#F8FAFC] opacity-80'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <Ticket className="h-4 w-4 text-[#059669]" strokeWidth={1.75} aria-hidden="true" />
                      <span className="font-mono-code text-xs font-bold text-[#0F172A]">
                        {voucher.code}
                      </span>
                      <span className="text-[11px] font-semibold text-[#475569]">
                        · {voucher.regionCode ? `Khusus ${voucher.regionCode}` : 'Semua Kota'}
                      </span>
                    </div>
                    <p className="mt-1 text-xs font-bold text-[#0F172A]">{voucher.title}</p>
                    <p className="mt-0.5 text-[11px] text-[#475569]">{voucher.subtitle}</p>
                  </div>
                </div>

                <div className="mt-2.5 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleCopyCode(voucher.code)}
                    className="flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 text-xs font-semibold text-[#0F172A] hover:bg-[#F1F5F9]"
                  >
                    {isCopied ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-[#059669]" strokeWidth={2} aria-hidden="true" />
                        <span>Tersalin</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                        <span>Salin Kode</span>
                      </>
                    )}
                  </button>

                  {isRegionMatch && cartItems.length > 0 && (
                    <button
                      type="button"
                      onClick={() => onOpenCartWithVoucher(voucher.code)}
                      className="flex min-h-[40px] flex-1 items-center justify-center rounded-lg bg-[#059669] px-3 text-xs font-bold text-white hover:bg-[#047857]"
                    >
                      Pakai di Keranjang
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Grid Produk Promo JSM */}
      <section aria-labelledby="promo-jsm-heading" className="space-y-2.5">
        <h2 id="promo-jsm-heading" className="font-display text-sm font-bold text-[#0F172A]">
          Produk Promo JSM Minggu Ini
        </h2>
        <div className="grid grid-cols-2 gap-2.5">
          {jsmProducts.map((product) => {
            const isOutOfStock = product.stockQty <= 0;
            return (
              <article
                key={product.id}
                className="flex flex-col justify-between rounded-xl border border-[#E2E8F0] bg-white p-2.5"
              >
                <div>
                  <button
                    type="button"
                    onClick={() => onSelectProduct(product)}
                    className="relative block w-full overflow-hidden rounded-lg bg-[#F1F5F9]"
                  >
                    <ProductImage
                      src={product.imageUrl}
                      alt={product.name}
                      className="aspect-[4/3] w-full object-cover"
                    />
                    {product.discountPercent > 0 && (
                      <span className="tabular-nums absolute top-1.5 left-1.5 rounded bg-[#C2410C] px-1.5 py-0.5 text-[10px] font-bold text-white">
                        -{product.discountPercent}%
                      </span>
                    )}
                  </button>
                  <p className="mt-2 text-[11px] text-[#475569]">{product.unit}</p>
                  <button
                    type="button"
                    onClick={() => onSelectProduct(product)}
                    className="mt-0.5 block text-left text-xs font-bold text-[#0F172A] line-clamp-2"
                  >
                    {product.name}
                  </button>
                </div>
                <div className="mt-2">
                  {product.promoPrice !== null && (
                    <p className="tabular-nums text-[11px] text-[#475569] line-through">
                      {formatRupiah(product.basePrice)}
                    </p>
                  )}
                  <p className="tabular-nums text-sm font-bold text-[#0F172A]">
                    {formatRupiah(product.effectivePrice)}
                  </p>
                  <button
                    type="button"
                    disabled={isOutOfStock}
                    onClick={() => addToCart(product.id, 1)}
                    className={`mt-2 flex min-h-[44px] w-full items-center justify-center gap-1 rounded-lg px-2 text-xs font-bold ${
                      isOutOfStock
                        ? 'cursor-not-allowed bg-[#F1F5F9] text-[#475569]'
                        : 'bg-[#059669] text-white hover:bg-[#047857]'
                    }`}
                  >
                    <Plus className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                    <span>{isOutOfStock ? 'Habis' : 'Tambah'}</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}
