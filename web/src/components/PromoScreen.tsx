import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Check, Copy, Gift, Percent, Tag, Ticket } from 'lucide-react';
import type { Branch, Product, Voucher } from '../data/seed';
import { fetchVouchers, type ApiVoucher } from '../lib/api';
import { dateLabel, discountPercent, money } from '../lib/format';
import { quick, spring, tap } from '../lib/motion';
import { BentoSkeleton } from './bento/BentoPrimitives';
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
  tebusProducts?: readonly Product[];
  loading?: boolean;
  error?: string | null;
  onRetry?: () => void;
  cart: Record<string, number>;
  availability: Record<string, boolean>;
  token?: string | null;
  initialTab?: PromoTab;
  onAdd: (id: string) => void;
  onDec: (id: string) => void;
  savedIds?: ReadonlySet<string>;
  onToggleSave?: (product: Product) => void;
  onSelectProduct?: (product: Product) => void;
  onShop: () => void;
  onOpenWallet?: () => void;
  onToast: (message: string) => void;
}

function formatEndOfCurrentMonth(): string {
  const now = new Date();
  const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0);
  return lastDay.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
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
  products = [],
  tebusProducts = [],
  loading = false,
  error = null,
  onRetry,
  cart,
  availability,
  token = null,
  initialTab = 'special',
  onAdd,
  onDec,
  savedIds,
  onToggleSave,
  onSelectProduct,
  onShop,
  onOpenWallet,
  onToast,
}: PromoScreenProps) {
  const promoProducts = products.filter((product) => product.price < product.base);
  const maxDiscount =
    promoProducts.length > 0 ? Math.max(...promoProducts.map(discountPercent)) : 0;

  const [tab, setTab] = useState<PromoTab>(initialTab);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [vouchers, setVouchers] = useState<Voucher[]>([]);
  const [voucherLoading, setVoucherLoading] = useState(Boolean(token));

  useEffect(() => {
    if (!token) return;
    let active = true;
    const load = async () => {
      setVoucherLoading(true);
      try {
        const result = await fetchVouchers(token);
        if (active) setVouchers(result.vouchers.map(toVoucher));
      } catch {
        if (active) setVouchers([]);
      } finally {
        if (active) setVoucherLoading(false);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, [token]);

  const monthEndLabel = formatEndOfCurrentMonth();
  const branchPromoVouchers: Voucher[] = [
    {
      code: 'FRESHHEMAT10',
      title: 'Potongan Belanja Rp 10.000',
      description: `Berlaku untuk belanja kebutuhan harian di ${branch.name}`,
      minSpend: 100000,
      validUntil: monthEndLabel,
      kind: 'fixed',
      value: 10000,
    },
    {
      code: 'ONGKIRFRESH',
      title: 'Gratis Ongkir Kurir Toko',
      description: `Bebas ongkos kirim mulai belanja ${money(branch.freeShip)}`,
      minSpend: branch.freeShip,
      validUntil: monthEndLabel,
      kind: 'shipping',
      value: branch.deliveryFee,
    },
  ];
  const displayVouchers = vouchers.length > 0 ? vouchers : branchPromoVouchers;
  const useTwoColSpecial =
    promoProducts.length === 2 ||
    promoProducts.length === 4 ||
    (promoProducts.length > 0 && promoProducts.length % 3 === 1);

  const subtotal = products.reduce(
    (sum, product) => sum + (cart[product.id] ?? 0) * product.price,
    0,
  );
  const tebusMinimum = branch.tebusMin || 50000;
  const remaining = Math.max(0, tebusMinimum - subtotal);
  const unlocked = subtotal >= tebusMinimum;
  const progress = Math.min(100, Math.round((subtotal / tebusMinimum) * 100));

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
              <Icon size={15} strokeWidth={1.75} aria-hidden="true" />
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
          <div className="promo-compact-banner" role="region" aria-label="Sorotan Harga Spesial">
            <div className="promo-compact-copy">
              <span className="promo-compact-ico" aria-hidden="true">
                <Tag size={15} strokeWidth={1.75} />
              </span>
              <div className="promo-compact-text">
                <strong>Harga Spesial {branch.name}</strong>
                <p className="tabular-num">{promoProducts.length} produk sedang diskon</p>
              </div>
            </div>
            {maxDiscount > 0 ? (
              <span className="promo-pill tabular-num">Hemat s.d. {maxDiscount}%</span>
            ) : null}
          </div>

          {error ? (
            <div className="fapi-error-card" role="alert">
              <h3>Promo {branch.name} belum dapat dimuat</h3>
              <p>{error}</p>
              {onRetry ? (
                <button className="btn-primary" type="button" onClick={onRetry}>
                  Muat ulang
                </button>
              ) : null}
            </div>
          ) : loading || promoProducts.length > 0 ? (
            <StaggeredProductGrid
              gridKey={`${branch.id}:promo:special`}
              className={`p-grid promo-grid${useTwoColSpecial ? ' p-grid--two' : ''}`}
              products={promoProducts}
              cart={cart}
              availability={availability}
              savedIds={savedIds}
              onAdd={onAdd}
              onDec={onDec}
              onSelectProduct={onSelectProduct}
              onToggleSave={onToggleSave}
              skeletonCount={6}
              loading={loading}
            />
          ) : (
            <div className="fbrand-empty" role="status">
              <img
                src="/assets/empty/staff-fresh-empty.webp"
                alt="Belum ada produk promo"
                className="fbrand-empty-img"
                width={148}
                height={148}
                decoding="async"
              />
              <h3>Belum ada promo spesial saat ini</h3>
              <p>Jelajahi katalog reguler {branch.name} untuk kebutuhan harian Anda.</p>
              <button className="btn-primary" type="button" onClick={onShop}>
                Lihat semua produk
              </button>
            </div>
          )}
        </section>

        <section
          className="shop-panel"
          id="promo-panel-tebus"
          role="tabpanel"
          aria-labelledby="promo-tab-tebus"
          hidden={tab !== 'tebus'}
        >
          <motion.div
            className={`tebus-status${unlocked ? ' is-open' : ''}`}
            layout
            transition={spring}
          >
            <div className="tebus-status-head">
              <span className="tebus-status-ico">
                <Gift size={16} strokeWidth={1.75} aria-hidden="true" />
              </span>
              <div className="tebus-status-main">
                <span>Syarat belanja Tebus Murah</span>
                <strong className="tabular-num">{money(branch.tebusMin)}</strong>
                <p>
                  Subtotal keranjang <span className="tabular-num">{money(subtotal)}</span>
                </p>
              </div>
              <span className={`tebus-state tabular-num${unlocked ? ' is-open' : ''}`}>
                {unlocked ? (
                  <>
                    <Check size={11} strokeWidth={1.75} aria-hidden="true" />
                    Terpenuhi
                  </>
                ) : (
                  `Kurang ${money(remaining)}`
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
          </motion.div>

          {error ? (
            <div className="fapi-error-card" role="alert">
              <h3>Produk Tebus Murah belum dapat dimuat</h3>
              <p>{error}</p>
              {onRetry ? (
                <button className="btn-primary" type="button" onClick={onRetry}>
                  Muat ulang
                </button>
              ) : null}
            </div>
          ) : loading || tebusProducts.length > 0 ? (
            <StaggeredProductGrid
              gridKey={`${branch.id}:promo:tebus`}
              className="p-grid promo-grid"
              products={tebusProducts}
              cart={cart}
              availability={availability}
              savedIds={savedIds}
              onAdd={onAdd}
              onDec={onDec}
              onSelectProduct={onSelectProduct}
              onToggleSave={onToggleSave}
              actionLabel="+ Tebus"
              locked={!unlocked}
              onLockedClick={() =>
                onToast(`Tambah belanja ${money(remaining)} lagi untuk membuka Tebus Murah.`)
              }
              skeletonCount={6}
              loading={loading}
            />
          ) : (
            <div className="fbrand-empty" role="status">
              <img
                src="/assets/empty/staff-fresh-empty.webp"
                alt="Belum ada promo Tebus Murah"
                className="fbrand-empty-img"
                width={148}
                height={148}
                decoding="async"
              />
              <h3>Belum ada item Tebus Murah</h3>
              <p>Promo Tebus Murah di {branch.name} akan muncul di sini saat periode aktif.</p>
              <button className="btn-primary" type="button" onClick={onShop}>
                Lihat semua produk
              </button>
            </div>
          )}
        </section>

        <section
          className="shop-panel"
          id="promo-panel-voucher"
          role="tabpanel"
          aria-labelledby="promo-tab-voucher"
          hidden={tab !== 'voucher'}
        >
          <div className="promo-compact-banner" role="region" aria-label="Dompet Voucher">
            <div className="promo-compact-copy">
              <span className="promo-compact-ico" aria-hidden="true">
                <Ticket size={15} strokeWidth={1.75} />
              </span>
              <div className="promo-compact-text">
                <strong>Voucher belanja</strong>
                <p>Salin kode promo untuk checkout</p>
              </div>
            </div>
            {onOpenWallet ? (
              <motion.button
                className="feature-btn-ghost"
                type="button"
                onClick={onOpenWallet}
                whileTap={tap}
                transition={quick}
              >
                Dompet
              </motion.button>
            ) : null}
          </div>

          {voucherLoading ? (
            <div
              className="voucher-skeleton-grid"
              role="status"
              aria-label="Menyiapkan daftar voucher"
            >
              <BentoSkeleton height={118} />
              <BentoSkeleton height={118} />
            </div>
          ) : (
            <div className="fvch-list">
              {displayVouchers.map((voucher) => (
                <article className="fvch-ticket voucher-ticket-edge" key={voucher.code}>
                  <div
                    className={`fvch-stub ${voucher.kind === 'shipping' ? 'fvch-stub--app' : 'fvch-stub--store'}`}
                  >
                    <span className="fvch-stub-kicker">
                      {voucher.kind === 'shipping' ? 'Ongkir' : 'Potongan'}
                    </span>
                    <strong className="fvch-stub-val tabular-num">
                      {voucher.kind === 'shipping' ? 'Gratis' : money(voucher.value)}
                    </strong>
                  </div>

                  <div className="fvch-ticket-body">
                    <div className="fvch-ticket-top">
                      <div className="fvch-ticket-badges">
                        <span className="fvch-code-chip mono">{voucher.code}</span>
                        <span className="fvch-branch-tag">{branch.name}</span>
                      </div>
                      <h3>{voucher.title}</h3>
                      <span className="fvch-ticket-meta tabular-num">
                        {voucher.minSpend > 0
                          ? `Min. belanja ${money(voucher.minSpend)}`
                          : 'Tanpa minimum belanja'}
                      </span>
                    </div>

                    <div className="fvch-ticket-foot">
                      <span className="fvch-ticket-exp tabular-num">s.d. {voucher.validUntil}</span>
                      <div className="fvch-ticket-actions">
                        <motion.button
                          className="fvch-btn-use"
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
                              <Check size={13} strokeWidth={1.75} aria-hidden="true" />
                              <span>Tersalin</span>
                            </>
                          ) : (
                            <>
                              <Copy size={13} strokeWidth={1.75} aria-hidden="true" />
                              <span>Salin</span>
                            </>
                          )}
                        </motion.button>
                      </div>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
