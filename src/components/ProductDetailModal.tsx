import { useEffect, useState } from 'react';
import { Award, Minus, PackageCheck, Plus, ShieldCheck, X } from 'lucide-react';
import { useFreshStore } from '../state/FreshStoreContext';
import type { CatalogProduct } from '../types/freshgroup';
import { formatRupiah } from '../utils/commerce';
import { ProductImage } from './ProductImage';

interface ProductDetailModalProps {
  product: CatalogProduct | null;
  onClose: () => void;
}

export function ProductDetailModal({ product, onClose }: ProductDetailModalProps) {
  const { cartItems, activeBranch, addToCart, updateCartQty, updateCartNotes, pushToast } =
    useFreshStore();

  const existingItem = product
    ? cartItems.find((i) => i.productId === product.id)
    : undefined;

  const [notes, setNotes] = useState(existingItem?.notes ?? '');

  useEffect(() => {
    setNotes(existingItem?.notes ?? '');
  }, [product?.id, existingItem?.notes]);

  useEffect(() => {
    if (!product) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [product, onClose]);

  if (!product) return null;

  const qty = existingItem?.qty ?? 0;
  const isOutOfStock = product.stockQty <= 0;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="pdp-modal-title"
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#0F172A]/60 sm:items-center"
      onClick={onClose}
    >
      <div
        className="flex max-h-[90vh] w-full max-w-[412px] flex-col overflow-hidden rounded-t-2xl border border-[#E2E8F0] bg-white sm:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top bar */}
        <div className="flex items-center justify-between border-b border-[#E2E8F0] px-4 py-2.5">
          <span className="font-mono-code text-xs font-semibold text-[#475569]">
            {product.sku} · {product.barcode}
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup detail produk"
            className="-mr-2 flex h-11 w-11 items-center justify-center rounded-lg text-[#475569] hover:bg-[#F1F5F9] hover:text-[#0F172A]"
          >
            <X className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-4">
          <div className="relative overflow-hidden rounded-xl border border-[#E2E8F0] bg-[#F1F5F9]">
            <ProductImage
              src={product.imageUrl}
              alt={product.name}
              className="aspect-[4/3] w-full object-cover"
            />
            {product.discountPercent > 0 && (
              <span className="tabular-nums absolute top-2.5 left-2.5 rounded bg-[#C2410C] px-2 py-0.5 text-xs font-bold text-white">
                Hemat {product.discountPercent}%
              </span>
            )}
          </div>

          <div className="mt-3">
            <p className="text-xs font-medium text-[#475569]">
              {product.category} · {product.unit} ·{' '}
              <span className={isOutOfStock ? 'font-bold text-[#DC2626]' : 'font-semibold text-[#059669]'}>
                {isOutOfStock ? 'Stok Habis' : `Tersedia ${product.stockQty} di ${activeBranch.branchCode}`}
              </span>
            </p>
            <h2 id="pdp-modal-title" className="font-display mt-1 text-lg font-bold leading-snug text-[#0F172A]">
              {product.name}
            </h2>

            <div className="mt-2 flex items-baseline gap-2">
              <span className="tabular-nums font-display text-xl font-bold text-[#0F172A]">
                {formatRupiah(product.effectivePrice)}
              </span>
              {product.promoPrice !== null && (
                <span className="tabular-nums text-sm text-[#475569] line-through">
                  {formatRupiah(product.basePrice)}
                </span>
              )}
            </div>

            <p className="mt-2 flex items-center gap-1.5 text-xs font-semibold text-[#78350F]">
              <Award className="h-4 w-4 text-[#B45309]" strokeWidth={1.75} aria-hidden="true" />
              <span className="tabular-nums">+{product.pointsReward} Fresh Poin per item</span>
            </p>
          </div>

          <div className="mt-3 space-y-2 border-t border-[#E2E8F0] pt-3">
            <p className="text-xs leading-relaxed text-[#475569]">{product.description}</p>
            <div className="flex items-start gap-2 rounded-lg bg-[#ECFDF5] p-2.5 text-xs text-[#065F46]">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#059669]" strokeWidth={1.75} aria-hidden="true" />
              <span>{product.freshnessNote}</span>
            </div>
          </div>

          {!isOutOfStock && (
            <div className="mt-3 border-t border-[#E2E8F0] pt-3">
              <label htmlFor="pdp-notes-input" className="block text-xs font-bold text-[#0F172A]">
                Catatan untuk Picker Toko (Opsional)
              </label>
              <input
                id="pdp-notes-input"
                type="text"
                value={notes}
                onChange={(e) => {
                  setNotes(e.target.value);
                  if (qty > 0) updateCartNotes(product.id, e.target.value);
                }}
                placeholder="Contoh: Pilih kemasan utuh atau buah agak matang"
                className="mt-1.5 h-11 w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 text-xs text-[#0F172A] placeholder:text-[#475569] focus:border-[#059669] focus:bg-white"
              />
            </div>
          )}
        </div>

        {/* Sticky Bottom CTA */}
        <div className="border-t border-[#E2E8F0] bg-white p-3">
          {isOutOfStock ? (
            <button
              type="button"
              disabled
              className="flex min-h-[48px] w-full cursor-not-allowed items-center justify-center rounded-xl bg-[#F1F5F9] text-sm font-bold text-[#475569]"
            >
              Stok Kosong di {activeBranch.name}
            </button>
          ) : qty === 0 ? (
            <button
              type="button"
              onClick={() => {
                addToCart(product.id, 1, notes);
                pushToast('success', 'Ditambahkan ke Keranjang', `${product.name} (${product.unit})`);
                onClose();
              }}
              className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#059669] px-4 text-sm font-bold text-white hover:bg-[#047857]"
            >
              <PackageCheck className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
              <span className="tabular-nums">
                Tambah ke Keranjang · {formatRupiah(product.effectivePrice)}
              </span>
            </button>
          ) : (
            <div className="flex items-center gap-3">
              <div className="flex min-h-[48px] flex-1 items-center justify-between rounded-xl border border-[#059669] bg-[#ECFDF5] p-1">
                <button
                  type="button"
                  onClick={() => updateCartQty(product.id, qty - 1)}
                  aria-label="Kurangi jumlah"
                  className="flex h-10 w-10 items-center justify-center rounded-lg bg-white text-[#047857]"
                >
                  <Minus className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                </button>
                <span className="tabular-nums text-sm font-bold text-[#065F46]">{qty} di keranjang</span>
                <button
                  type="button"
                  onClick={() => addToCart(product.id, 1, notes)}
                  aria-label="Tambah jumlah"
                  className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#059669] text-white"
                >
                  <Plus className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                </button>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="min-h-[48px] rounded-xl bg-[#0F172A] px-4 text-xs font-bold text-white hover:bg-[#1E293B]"
              >
                Selesai
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
