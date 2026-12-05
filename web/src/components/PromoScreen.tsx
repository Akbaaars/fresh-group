import { useEffect, useState } from 'react';
import useEmblaCarousel from 'embla-carousel-react';
import { motion } from 'framer-motion';
import { ArrowRight, Check, Copy, Gift, Percent, Tag, Ticket, Truck } from 'lucide-react';
import type { Branch, Product } from '../data/seed';
import { PRODUCTS, TEBUS_PRODUCTS, VOUCHERS, type Voucher } from '../data/seed';
import { apiErrorMessage, fetchVouchers, type ApiVoucher } from '../lib/api';
import { dateLabel, discountPercent, money } from '../lib/format';
import { quick, spring, tap } from '../lib/motion';
import AnimatedNumber from './AnimatedNumber';
import PromoHeroCarousel from './PromoHeroCarousel';
import StaggeredProductGrid from './StaggeredProductGrid';

export type PromoTab = 'special' | 'tebus' | 'voucher';

const TABS = [
  { id: 'special', label: 'Harga Spesial', Icon: Percent },
  { id: 'tebus', label: 'Tebus Murah', Icon: Gift },
  { id: 'voucher', label: 'Voucher', Icon: Ticket },
] as const;

interface PromoScreenProps {
  branch: Branch;
  products?: readonly Product[];
  cart: Record<string, number>;
  availability: Record<string, boolean>;
  token?: string | null;
  initialTab?: PromoTab;
  onAdd: (id: string) => void;
  onDec: (id: string) => void;
  onSelectProduct?: (product: Product) => void;
  onShop: () => void;
  onOpenWallet?: () => void;
  onToast: (message: string) => void;
}

function toVoucher(voucher: ApiVoucher): Voucher {
  return {
    code: voucher.code,
    title: voucher.title,
    description: voucher.description,
    minSpend: voucher.min_purchase,
    validUntil: dateLabel(voucher.valid_until),
    kind: voucher.discount_type === 'free_shipping' ? 'shipping' : 'fixed',
    value: voucher.discount_value,
  };
}

export default function PromoScreen({
  branch,
  products = PRODUCTS,
  cart,
  availability,
  token = null,
  initialTab = 'special',
  onAdd,
  onDec,
  onSelectProduct,
  onShop,
  onOpenWallet,
  onToast,
}: PromoScreenProps) {
  const promoProducts = products.filter((product) => product.price < product.base);
  const maxDiscount =
    promoProducts.length > 0 ? Math.max(...promoProducts.map(discountPercent)) : 0;
  const maxSaving =
    promoProducts.length > 0
      ? Math.max(...promoProducts.map((product) => product.base - product.price))
      : 0;
  const [tab, setTab] = useState<PromoTab>(initialTab);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [vouchers, setVouchers] = useState<Voucher[]>(token ? [] : VOUCHERS);
  const [voucherLoading, setVoucherLoading] = useState(Boolean(token));
  const [voucherError, setVoucherError] = useState<string | null>(null);
  const [voucherAttempt, setVoucherAttempt] = useState(0);
  const [tebusEmblaRef] = useEmblaCarousel({
    align: 'start',
    dragFree: true,
    containScroll: 'trimSnaps',
  });

  useEffect(() => {
    if (!token) return;
    let active = true;
    const load = async () => {
      setVoucherLoading(true);
      setVoucherError(null);
      try {
        const result = await fetchVouchers(token);
        if (active) setVouchers(result.vouchers.map(toVoucher));
      } catch (cause) {
        if (active) setVoucherError(apiErrorMessage(cause));
      } finally {
        if (active) setVoucherLoading(false);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, [token, voucherAttempt]);

  const subtotal = products.reduce(
    (sum, product) => sum + (cart[product.id] ?? 0) * product.price,
    0,
  );
  const remaining = Math.max(0, branch.tebusMin - subtotal);
  const unlocked = remaining === 0;
  const progress = Math.min(100, Math.round((subtotal / branch.tebusMin) * 100));

  const copyText = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      return true;
    } catch {
      const area = document.createElement('textarea');
      area.value = code;
      area.setAttribute('readonly', '');
      area.style.position = 'fixed';
      area.style.top = '-1000px';
      document.body.append(area);
      try {
        area.select();
        return document.execCommand('copy');
      } catch {
        return false;
      } finally {
        area.remove();
      }
    }
  };

  const copyVoucher = async (code: string) => {
    const copied = await copyText(code);
    if (copied) {
      setCopiedCode(code);
      onToast(`Kode ${code} disalin.`);
    } else {
      onToast(`Kode ${code} siap disalin manual.`);
    }
  };

  useEffect(() => {
    if (!copiedCode) return;
    const timer = window.setTimeout(() => setCopiedCode(null), 2000);
    return () => window.clearTimeout(timer);
  }, [copiedCode]);

  return (
    <main className="app-main">
      <div className="app-container">
        <PromoHeroCarousel
          branch={branch}
          promoCount={promoProducts.length}
          maxDiscount={maxDiscount}
          voucherCount={vouchers.length}
          onSelectTab={setTab}
        />

        <div className="promo-stats" role="group" aria-label="Ringkasan promo">
          <div className="promo-stat">
            <strong className="tabular">
              <AnimatedNumber value={promoProducts.length} />
            </strong>
            <span>Produk promo</span>
          </div>
          <div className="promo-stat is-promo">
            <strong className="tabular">
              <AnimatedNumber value={maxDiscount} prefix="-" suffix="%" />
            </strong>
            <span>Diskon maks.</span>
          </div>
          <div className="promo-stat">
            <strong className="tabular">
              <AnimatedNumber value={maxSaving} variant="currency" />
            </strong>
            <span>Hemat maks.</span>
          </div>
          <div className="promo-stat">
            <strong className="tabular">
              <AnimatedNumber value={vouchers.length} />
            </strong>
            <span>Kode voucher</span>
          </div>
        </div>

        <div className="promo-tabs" role="tablist" aria-label="Jenis promo">
          {TABS.map(({ id, label, Icon }) => (
            <motion.button
              key={id}
              id={`promo-tab-${id}`}
              type="button"
              role="tab"
              className={tab === id ? 'is-active' : ''}
              aria-selected={tab === id}
              aria-controls={`promo-panel-${id}`}
              onClick={() => setTab(id)}
              whileTap={tap}
              transition={quick}
            >
              {tab === id ? (
                <motion.span
                  className="tab-ind"
                  layoutId="promo-tab-indicator"
                  transition={spring}
                />
              ) : null}
              <Icon size={15} aria-hidden="true" />
              <span>{label}</span>
            </motion.button>
          ))}
        </div>

        <section
          className="shop-panel"
          id="promo-panel-special"
          role="tabpanel"
          aria-labelledby="promo-tab-special"
          hidden={tab !== 'special'}
        >
          <div className="promo-head">
            <div>
              <h2>Harga spesial</h2>
              <p>
                {promoProducts.length} produk dengan harga di bawah normal di {branch.name}.
              </p>
            </div>
            <span className="promo-pill">Diskon s.d. {maxDiscount}%</span>
          </div>

          <StaggeredProductGrid
            gridKey={`${branch.id}:promo`}
            className="p-grid promo-grid"
            products={promoProducts}
            cart={cart}
            availability={availability}
            onAdd={onAdd}
            onDec={onDec}
            onSelectProduct={onSelectProduct}
            showTier
            skeletonCount={6}
          />
        </section>

        <section
          className="shop-panel"
          id="promo-panel-tebus"
          role="tabpanel"
          aria-labelledby="promo-tab-tebus"
          hidden={tab !== 'tebus'}
        >
          <div className="promo-head">
            <div>
              <h2>Tebus Murah</h2>
              <p>
                Harga tebus di {branch.name} setelah syarat belanja terpenuhi. Ditukar di kasir
                dengan kartu member.
              </p>
            </div>
            <span className="promo-pill">{TEBUS_PRODUCTS.length} item</span>
          </div>

          <motion.div
            className={`tebus-status is-foil-shimmer${unlocked ? ' is-open' : ''}`}
            layout
            transition={spring}
          >
            <div className="tebus-status-head">
              <span className="tebus-status-ico">
                <Gift size={17} aria-hidden="true" />
              </span>
              <div className="tebus-status-main">
                <span>Syarat belanja</span>
                <strong className="tabular">{money(branch.tebusMin)}</strong>
                <p>
                  Subtotal keranjang <span className="tabular">{money(subtotal)}</span>
                </p>
              </div>
              <span className={`tebus-state${unlocked ? ' is-open' : ''}`}>
                {unlocked ? (
                  <>
                    <Check size={11} aria-hidden="true" />
                    Terpenuhi
                  </>
                ) : (
                  'Belum'
                )}
              </span>
            </div>
            <div
              className="tebus-bar"
              role="progressbar"
              aria-label="Progres syarat Tebus Murah"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={progress}
            >
              <motion.span
                initial={false}
                animate={{ width: `${progress}%` }}
                transition={spring}
              />
            </div>
            <p className="tebus-hint">
              {unlocked
                ? `Syarat terpenuhi. Tunjukkan kartu member di kasir ${branch.name}.`
                : `Kurang ${money(remaining)} lagi untuk membuka harga tebus.`}
            </p>
          </motion.div>

          <div className="tebus-carousel-viewport" ref={tebusEmblaRef}>
            <div className="tebus-list tebus-carousel-track">
              {TEBUS_PRODUCTS.map((product) => (
                <motion.article
                  className={`tebus-item tebus-carousel-slide${onSelectProduct ? ' is-clickable' : ''}`}
                  key={product.id}
                  onClick={onSelectProduct ? () => onSelectProduct(product) : undefined}
                  whileTap={{ scale: 0.98 }}
                  transition={quick}
                >
                  <img
                    src={product.img}
                    alt={product.name}
                    width={200}
                    height={200}
                    decoding="async"
                  />
                  <div className="tebus-item-main">
                    <span className="tebus-tag">Tebus di kasir</span>
                    <h3>{product.name}</h3>
                    <p>{product.unit}</p>
                  </div>
                  <div className="tebus-item-price">
                    <s className="tabular">{money(product.base)}</s>
                    <strong className="tabular">
                      <AnimatedNumber value={product.price} variant="currency" />
                    </strong>
                    <small>Hemat {money(product.base - product.price)}</small>
                  </div>
                </motion.article>
              ))}
            </div>
          </div>

          <motion.button
            className="btn-primary tebus-cta"
            type="button"
            onClick={onShop}
            whileTap={tap}
            transition={quick}
          >
            {unlocked ? 'Belanja kebutuhan lain' : 'Lengkapi belanja'}
            <ArrowRight size={15} aria-hidden="true" />
          </motion.button>
        </section>

        <section
          className="shop-panel"
          id="promo-panel-voucher"
          role="tabpanel"
          aria-labelledby="promo-tab-voucher"
          hidden={tab !== 'voucher'}
        >
          <div className="promo-head">
            <div>
              <h2>Voucher</h2>
              <p>Voucher akun Anda. Pilih dari dompet voucher atau salin kode saat checkout.</p>
            </div>
            <div className="feature-promo-actions">
              <span className="promo-pill">{vouchers.length} kode</span>
              {onOpenWallet ? (
                <motion.button
                  className="feature-btn-ghost"
                  type="button"
                  onClick={onOpenWallet}
                  whileTap={tap}
                  transition={quick}
                >
                  Dompet Voucher
                </motion.button>
              ) : null}
            </div>
          </div>

          {voucherError ? (
            <div className="orders-empty">
              <div className="orders-copy">
                <h2>Voucher belum dapat dimuat</h2>
                <p role="alert">{voucherError}</p>
                <button
                  className="btn-primary"
                  type="button"
                  onClick={() => setVoucherAttempt((attempt) => attempt + 1)}
                >
                  Coba lagi
                </button>
              </div>
            </div>
          ) : voucherLoading ? (
            <p className="voucher-status" role="status">
              Memuat voucher akun…
            </p>
          ) : vouchers.length === 0 ? (
            <div className="orders-empty">
              <div className="orders-copy">
                <h2>Belum ada voucher</h2>
                <p>Voucher yang tersimpan di akun Anda akan muncul di sini.</p>
              </div>
            </div>
          ) : (
            <div className="voucher-list">
              {vouchers.map((voucher) => (
                <article className="voucher-card" key={voucher.code}>
                  <span className="voucher-side">
                    {voucher.kind === 'fixed' ? (
                      <Tag size={17} aria-hidden="true" />
                    ) : (
                      <Truck size={17} aria-hidden="true" />
                    )}
                  </span>
                  <div className="voucher-main">
                    <div className="voucher-top">
                      <span className="voucher-code mono tabular">{voucher.code}</span>
                      <span className="voucher-kind">
                        {voucher.kind === 'fixed' ? 'Diskon' : 'Ongkir'}
                      </span>
                    </div>
                    <h3>{voucher.title}</h3>
                    <p>{voucher.description}</p>
                    <dl className="voucher-meta">
                      <div>
                        <dt>Minimum</dt>
                        <dd className="tabular">
                          {voucher.minSpend > 0 ? money(voucher.minSpend) : 'Tanpa minimum'}
                        </dd>
                      </div>
                      <div>
                        <dt>Berlaku s.d.</dt>
                        <dd>{voucher.validUntil}</dd>
                      </div>
                    </dl>
                  </div>
                  <motion.button
                    className="btn-copy"
                    type="button"
                    onClick={() => copyVoucher(voucher.code)}
                    aria-label={
                      copiedCode === voucher.code
                        ? `Kode ${voucher.code} tersalin`
                        : `Salin kode ${voucher.code}`
                    }
                    whileTap={tap}
                    transition={quick}
                  >
                    {copiedCode === voucher.code ? (
                      <>
                        <Check size={14} aria-hidden="true" />
                        Tersalin
                      </>
                    ) : (
                      <>
                        <Copy size={14} aria-hidden="true" />
                        Salin
                      </>
                    )}
                  </motion.button>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
