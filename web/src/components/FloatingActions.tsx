import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, ShoppingBag } from 'lucide-react';
import { money } from '../lib/format';
import { quick, spring, tap } from '../lib/motion';

interface FloatingActionsProps {
  cartCount: number;
  cartSubtotal?: number;
  freeShip?: number;
  tebusMin?: number;
  onCheckout: () => void;
  onOpenPromo?: () => void;
}

export default function FloatingActions({
  cartCount,
  cartSubtotal = 0,
  freeShip = 75000,
  tebusMin = 50000,
  onCheckout,
  onOpenPromo,
}: FloatingActionsProps) {
  return (
    <div className="floating-bottom-dock" aria-live="polite">
      <div className="floating-bottom-inner">
        <AnimatePresence mode="wait" initial={false}>
          {cartCount > 0 ? (
            <motion.button
              key="floating-cart-bar"
              className="floating-cart-bar"
              type="button"
              onClick={onCheckout}
              aria-label={`Buka keranjang, ${cartCount} barang, total ${money(cartSubtotal)}`}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 12 }}
              transition={spring}
              whileTap={tap}
            >
              <span className="floating-cart-left">
                <span className="floating-cart-badge tabular-num">{cartCount}</span>
                <span className="floating-cart-meta">
                  <span className="tabular-num">{cartCount} barang di keranjang</span>
                  <strong className="tabular-num">{money(cartSubtotal)}</strong>
                </span>
              </span>
              <span className="floating-cart-cta">
                <ShoppingBag size={14} strokeWidth={1.75} aria-hidden="true" />
                <span>Lihat Keranjang</span>
                <ArrowRight size={14} strokeWidth={1.75} aria-hidden="true" />
              </span>
            </motion.button>
          ) : (
            <motion.button
              key="sticky-promo-ticker"
              className="sticky-promo-ticker"
              type="button"
              onClick={onOpenPromo ?? onCheckout}
              aria-label="Lihat promo gratis ongkir dan tebus murah"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 10 }}
              transition={quick}
              whileTap={tap}
            >
              <span className="sticky-promo-ticker-text">
                <span className="sticky-promo-ticker-dot" aria-hidden="true" />
                <span>
                  Gratis ongkir min. <span className="tabular-num">{money(freeShip)}</span> · Tebus
                  murah mulai <span className="tabular-num">{money(tebusMin)}</span>
                </span>
              </span>
              <span className="sticky-promo-ticker-cta">
                <span>Promo</span>
                <ArrowRight size={13} strokeWidth={1.75} aria-hidden="true" />
              </span>
            </motion.button>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
