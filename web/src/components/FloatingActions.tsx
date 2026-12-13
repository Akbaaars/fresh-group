import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { ChevronRight, PackageCheck, Percent, ShoppingCart } from 'lucide-react';
import { fetchStorefrontSettings } from '../lib/api';
import { money } from '../lib/format';
import { useFlyToCart } from '../lib/flyToCart';
import { quick, tap } from '../lib/motion';

export interface ActiveOrderBarInfo {
  orderNumber: string;
  statusLabel: string;
  etaLabel: string;
}

interface FloatingActionsProps {
  cartCount: number;
  freeShip: number;
  tebusMin: number;
  showCartFab?: boolean;
  showPromoTicker: boolean;
  activeOrder?: ActiveOrderBarInfo | null;
  onCheckout: () => void;
  onOpenPromo: () => void;
  onOpenOrders?: () => void;
}

export default function FloatingActions({
  cartCount,
  freeShip,
  tebusMin,
  showCartFab = true,
  showPromoTicker,
  activeOrder = null,
  onCheckout,
  onOpenPromo,
  onOpenOrders,
}: FloatingActionsProps) {
  const { registerCartTarget, landingPulseTick } = useFlyToCart();
  const [bouncing, setBouncing] = useState(false);
  const [cmsTickerText, setCmsTickerText] = useState<string | null>(null);

  /* Eksklusif 1 bilah bawah di Beranda: strip pesanan aktif ATAU pita promo */
  const showActiveOrderStrip = showPromoTicker && Boolean(activeOrder);
  const showExclusivePromoBar = showPromoTicker && !activeOrder;
  const hasBottomBar = showActiveOrderStrip || showExclusivePromoBar;

  useEffect(() => {
    if (!showExclusivePromoBar) return;
    let active = true;
    fetchStorefrontSettings()
      .then((res) => {
        if (!active) return;
        const clean = res.ticker_text?.trim();
        if (clean) setCmsTickerText(clean);
      })
      .catch(() => {
        // Gunakan teks bawaan bila pengaturan belum dimuat
      });
    return () => {
      active = false;
    };
  }, [showExclusivePromoBar]);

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
      {showCartFab ? (
        <motion.button
          ref={registerCartTarget}
          type="button"
          className={`floating-cart-fab float-cart float-cart--shimmer${hasBottomBar ? ' is-above-ticker' : ''}`}
          onClick={onCheckout}
          aria-label={
            cartCount > 0 ? `Buka keranjang belanja, ${cartCount} barang` : 'Buka keranjang belanja'
          }
          animate={bouncing ? { scale: [1, 1.16, 1] } : { scale: 1 }}
          transition={{ duration: 0.18, ease: [0.2, 0, 0, 1] }}
          whileTap={tap}
        >
          <ShoppingCart size={22} strokeWidth={1.75} aria-hidden="true" />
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
      ) : null}

      {showActiveOrderStrip && activeOrder ? (
        <div className="floating-bottom-dock floating-bottom-dock--ticker" aria-live="polite">
          <div className="floating-bottom-inner">
            <button
              type="button"
              className="sticky-order-strip"
              onClick={onOpenOrders ?? onOpenPromo}
              aria-label={`Pantau pesanan aktif ${activeOrder.orderNumber}, ${activeOrder.statusLabel}`}
            >
              <span className="sticky-promo-ticker-icon" aria-hidden="true">
                <PackageCheck size={18} strokeWidth={1.75} />
              </span>
              <span className="sticky-promo-ticker-copy">
                <strong className="sticky-promo-ticker-title">
                  {activeOrder.statusLabel} · {activeOrder.orderNumber}
                </strong>
                <span className="sticky-promo-ticker-sub">{activeOrder.etaLabel}</span>
              </span>
              <span className="sticky-promo-ticker-cta sticky-order-strip-cta">
                <span>Lacak</span>
                <ChevronRight size={14} strokeWidth={1.75} aria-hidden="true" />
              </span>
            </button>
          </div>
        </div>
      ) : showExclusivePromoBar ? (
        <div className="floating-bottom-dock floating-bottom-dock--ticker" aria-live="polite">
          <div className="floating-bottom-inner">
            <div className="sticky-promo-ticker" role="region" aria-label="Info promo gerai">
              <div className="sticky-promo-ticker-inner">
                <span className="sticky-promo-ticker-icon" aria-hidden="true">
                  <Percent size={18} strokeWidth={1.75} />
                </span>
                <div className="sticky-promo-ticker-copy">
                  <strong className="sticky-promo-ticker-title">
                    {cmsTickerText ?? 'Gratis ongkir & harga super hari ini'}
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
