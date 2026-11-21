import React from 'react';
import { ShoppingBag, ChevronRight } from 'lucide-react';
import { formatRupiah } from '../utils/commerce';

interface MobileCartBarProps {
  itemCount: number;
  subtotal: number;
  onOpen: () => void;
}

export const MobileCartBar: React.FC<MobileCartBarProps> = ({
  itemCount,
  subtotal,
  onOpen,
}) => {
  if (itemCount === 0) return null;

  return (
    <div className="md:hidden fixed left-3 right-3 bottom-[calc(3.5rem+env(safe-area-inset-bottom)+0.5rem)] z-30">
      <button
        type="button"
        onClick={onOpen}
        aria-label={`Buka keranjang, ${itemCount} item, subtotal ${formatRupiah(subtotal)}`}
        className="w-full flex items-center justify-between gap-3 rounded-xl bg-stone-900 hover:bg-stone-800 text-white pl-4 pr-2 py-2 shadow-lg cursor-pointer min-h-[52px]"
      >
        <span className="flex items-center gap-2 text-base font-semibold">
          <span className="relative shrink-0">
            <ShoppingBag className="w-5 h-5" aria-hidden="true" />
            <span className="absolute -top-1.5 -right-2 min-w-[18px] h-[18px] px-1 rounded-full bg-promo-600 text-white text-[11px] font-semibold flex items-center justify-center tabular-nums">
              {itemCount}
            </span>
          </span>
          <span className="tabular-nums">{formatRupiah(subtotal)}</span>
        </span>
        <span className="inline-flex items-center gap-1 rounded-lg bg-fresh-500 px-3 py-2 text-sm font-semibold text-stone-950 shrink-0">
          Lanjut Bayar
          <ChevronRight className="w-4 h-4" aria-hidden="true" />
        </span>
      </button>
    </div>
  );
};
