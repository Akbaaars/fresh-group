import React, { useState } from 'react';
import { MessageSquareText, Minus, Package, Plus } from 'lucide-react';
import { CartItem, CatalogProduct } from '../types/freshgroup';
import { formatRupiah } from '../utils/commerce';

interface ProductCardProps {
  product: CatalogProduct;
  cartItem?: CartItem;
  isEditingNote: boolean;
  onToggleNote: () => void;
  onAddToCart: () => void;
  onUpdateQty: (delta: number) => void;
  onUpdateNote: (notes: string) => void;
  variant?: 'default' | 'promo';
  locked?: boolean;
  lockedLabel?: string;
}

const ProductImage: React.FC<{ src: string; alt: string }> = ({ src, alt }) => {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div className="w-full h-full bg-stone-100 flex flex-col items-center justify-center p-4 text-stone-400">
        <Package className="w-8 h-8 mb-1.5" strokeWidth={1.75} aria-hidden="true" />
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

export const ProductCard: React.FC<ProductCardProps> = ({
  product,
  cartItem,
  isEditingNote,
  onToggleNote,
  onAddToCart,
  onUpdateQty,
  onUpdateNote,
  variant = 'default',
  locked = false,
  lockedLabel = 'Terkunci',
}) => {
  const qty = cartItem?.qty ?? 0;
  const maxQty = product.isTebusMurah ? 1 : 99;
  const savings =
    product.promoPrice !== null ? Math.max(0, product.basePrice - product.effectivePrice) : 0;

  return (
    <article
      className={`group bg-white border rounded-2xl overflow-hidden flex flex-col justify-between transition-[transform,box-shadow] duration-200 hover:-translate-y-0.5 hover:shadow-md ${
        variant === 'promo' ? 'border-promo-200' : 'border-stone-200'
      }`}
    >
      <div>
        <div className="relative aspect-square bg-stone-100 overflow-hidden">
          <ProductImage src={product.imageUrl} alt={product.name} />
          {product.discountPercent > 0 && (
            <span className="absolute top-2.5 left-2.5 bg-promo-600 text-white text-xs font-semibold px-2 py-0.5 rounded-md tabular-nums">
              -{product.discountPercent}%
            </span>
          )}
          {variant === 'promo' && product.isPromoJsm && (
            <span className="absolute top-2.5 right-2.5 bg-white/95 text-promo-700 text-[11px] font-semibold px-2 py-0.5 rounded-md">
              JSM
            </span>
          )}
        </div>

        <div className="p-3.5 md:p-4">
          <p className="text-xs text-stone-500 truncate">
            {product.category} · {product.unit}
          </p>

          <h3 className="text-sm md:text-base font-semibold text-stone-900 mt-1 line-clamp-2 min-h-[2.5rem]">
            {product.name}
          </h3>

          <div className="mt-2.5">
            {product.promoPrice !== null ? (
              <p className="text-xs text-stone-400 line-through tabular-nums">
                {formatRupiah(product.basePrice)}
              </p>
            ) : (
              <p className="text-xs text-stone-400">Harga cabang</p>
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
            {variant === 'promo' && savings > 0 && (
              <p className="text-[11px] font-semibold text-fresh-700 tabular-nums mt-1">
                Hemat {formatRupiah(savings)}
              </p>
            )}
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
          locked ? (
            <button
              type="button"
              disabled
              className="w-full py-2 px-3 rounded-xl bg-brand-50 border border-brand-200 text-brand-800 text-xs font-semibold cursor-not-allowed min-h-[40px]"
            >
              {lockedLabel}
            </button>
          ) : (
            <button
              type="button"
              onClick={onAddToCart}
              aria-label={`Tambah ${product.name} ke keranjang`}
              className="w-full inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-fresh-50 hover:bg-fresh-600 text-fresh-700 hover:text-white text-xs md:text-sm font-semibold transition-colors cursor-pointer min-h-[40px]"
            >
              <Plus className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
              <span>Tambah</span>
            </button>
          )
        ) : (
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-1 bg-fresh-50 border border-fresh-200 rounded-xl p-1">
              <button
                type="button"
                onClick={() => onUpdateQty(-1)}
                aria-label={`Kurangi jumlah ${product.name}`}
                className="w-10 h-10 rounded-lg bg-white text-fresh-700 hover:bg-fresh-100 flex items-center justify-center cursor-pointer"
              >
                <Minus className="w-4 h-4" strokeWidth={1.75} />
              </button>
              <span className="text-sm font-semibold text-fresh-900 tabular-nums">{qty}</span>
              <button
                type="button"
                onClick={() => onUpdateQty(1)}
                disabled={qty >= maxQty}
                aria-label={`Tambah jumlah ${product.name}`}
                className="w-10 h-10 rounded-lg bg-fresh-600 text-white hover:bg-fresh-700 disabled:bg-stone-200 disabled:text-stone-500 flex items-center justify-center cursor-pointer disabled:cursor-not-allowed"
              >
                <Plus className="w-4 h-4" strokeWidth={1.75} />
              </button>
            </div>

            <button
              type="button"
              onClick={onToggleNote}
              className="w-full inline-flex items-center justify-center gap-1.5 text-xs font-medium text-stone-600 hover:text-fresh-700 py-1 cursor-pointer"
            >
              <MessageSquareText className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
              <span className="truncate">
                {cartItem?.notes ? `Catatan: ${cartItem.notes}` : 'Tambah Catatan Item'}
              </span>
            </button>

            {isEditingNote && (
              <input
                type="text"
                value={cartItem?.notes ?? ''}
                onChange={(e) => onUpdateNote(e.target.value)}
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
};
