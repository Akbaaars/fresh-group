import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Percent, ShoppingBag } from 'lucide-react';
import { money } from '../lib/format';
import { useFlyToCart } from '../lib/flyToCart';
import { quick, tap } from '../lib/motion';

interface FloatingActionsProps {
  cartCount: number;
  freeShip: number;
  tebusMin: number;
  showPromoTicker: boolean;
  onCheckout: () => void;
  onOpenPromo: () => void;
}

export default function FloatingActions({
  cartCount,
  freeShip,
  tebusMin,
  showPromoTicker,
  onCheckout,
  onOpenPromo,
}: FloatingActionsProps) {
  const { registerCartTarget, landingPulseTick } = useFlyToCart();
  const [bouncing, setBouncing] = useState(false);

  useEffect(() => {
    if (landingPulseTick === 0) return;
    const rafId = window.requestAnimationFrame(() => {
      setBouncing(true);
    });
    const timer = window.setTimeout(() => {
      setBouncing(false);
    }, 200);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(timer);
    };
  }, [landingPulseTick]);

  return (
    <>
      <motion.button
        ref={registerCartTarget}
        type="button"
        className={`floating-cart-fab${showPromoTicker ? ' is-above-ticker' : ''}`}
        onClick={onCheckout}
        aria-label={
          cartCount > 0 ? `Buka keranjang belanja, ${cartCount} barang` : 'Buka keranjang belanja'
        }
        animate={bouncing ? { scale: [1, 1.16, 1] } : { scale: 1 }}
        transition={{ duration: 0.18, ease: [0.2, 0, 0, 1] }}
        whileTap={tap}
      >
        <ShoppingBag size={22} strokeWidth={1.9} aria-hidden="true" />
        {cartCount > 0 ? (
          <motion.span
            key={cartCount}
            className="floating-cart-fab-badge tabular-num"
            initial={{ scale: 0.72 }}
            animate={{ scale: 1 }}
            transition={quick}
          >
            {cartCount > 99 ? '99+' : cartCount}
          </motion.span>
        ) : null}
      </motion.button>

      {showPromoTicker ? (
        <div className="floating-bottom-dock floating-bottom-dock--ticker" aria-live="polite">
          <div className="floating-bottom-inner">
            <div className="sticky-promo-ticker" role="region" aria-label="Info promo gerai">
              <div className="sticky-promo-ticker-inner">
                <span className="sticky-promo-ticker-icon" aria-hidden="true">
                  <Percent size={18} strokeWidth={1.9} />
                </span>
                <div className="sticky-promo-ticker-copy">
                  <strong className="sticky-promo-ticker-title">
                    Gratis Ongkir &amp; Harga Super
                  </strong>
                  <span className="sticky-promo-ticker-sub tabular-num">
                    Min. belanja {money(freeShip)} · Tebus Murah mulai {money(tebusMin)}
                  </span>
                </div>
                <motion.button
                  type="button"
                  className="sticky-promo-ticker-cta"
                  onClick={onOpenPromo}
                  whileTap={tap}
                  transition={quick}
                >
                  Lihat
                </motion.button>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
