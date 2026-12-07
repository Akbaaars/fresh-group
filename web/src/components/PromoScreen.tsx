import { useEffect, useState } from 'react';
import useEmblaCarousel from 'embla-carousel-react';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Check,
  Copy,
  Gift,
  Layers,
  Percent,
  Tag,
  Ticket,
  Truck,
  Zap,
} from 'lucide-react';
import type { Branch, Product, Voucher } from '../data/seed';
import { apiErrorMessage, fetchVouchers, type ApiVoucher } from '../lib/api';
import { dateLabel, discountPercent, money } from '../lib/format';
import { quick, spring, tap } from '../lib/motion';
import AnimatedNumber from './AnimatedNumber';
import { BentoGrid, BentoSkeleton, BentoTile } from './bento/BentoPrimitives';
import StaggeredProductGrid from './StaggeredProductGrid';

export type PromoTab = 'special' | 'tebus' | 'voucher';
type DealFilter = 'all' | 'bundle';

const TABS = [
  { id: 'special', label: 'Harga spesial', Icon: Percent },
  { id: 'tebus', label: 'Tebus murah', Icon: Gift },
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
  onSelectProduct,
  onShop,
  onOpenWallet,
  onToast,
}: PromoScreenProps) {
  const promoProducts = products.filter((product) => product.price < product.base);
  const bundleProducts = promoProducts.filter((product) => Boolean(product.grosir));
  const maxDiscount =
    promoProducts.length > 0 ? Math.max(...promoProducts.map(discountPercent)) : 0;
  const maxSaving =
    promoProducts.length > 0
      ? Math.max(...promoProducts.map((product) => product.base - product.price))
      : 0;

  const [tab, setTab] = useState<PromoTab>(initialTab);
  const [dealFilter, setDealFilter] = useState<DealFilter>('all');
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [vouchers, setVouchers] = useState<Voucher[]>([]);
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

  const visibleSpecialProducts =
    dealFilter === 'bundle' && bundleProducts.length > 0 ? bundleProducts : promoProducts;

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
        <section className="section" aria-label="Sorotan promo minggu ini">
          <BentoGrid className="promo-showcase-bento" ariaLabel="Pilihan promo cabang">
            <BentoTile
              tone="promo"
              highlight
              className={`promo-showcase-main promo-showcase-tile promo-showcase-tile--promo${tab === 'special' && dealFilter === 'all' ? ' is-selected' : ''}`}
              onClick={() => {
                setTab('special');
                setDealFilter('all');
              }}
              ariaPressed={tab === 'special' && dealFilter === 'all'}
              ariaLabel="Filter kampanye utama minggu ini"
            >
              <span className="promo-showcase-eyebrow promo-showcase-eyebrow--promo">
                <Zap size={13} strokeWidth={1.75} aria-hidden="true" />
                <span>Kampanye utama minggu ini</span>
              </span>
              <div>
                <h2 className="promo-showcase-title">
                  Harga spesial {branch.name}, hemat s.d. {maxDiscount}%
                </h2>
                <p className="promo-showcase-copy">
                  {promoProducts.length} produk kebutuhan harian turun harga, hemat maksimal{' '}
                  <span className="tabular">{money(maxSaving)}</span>.
                </p>
              </div>
              <div className="promo-showcase-foot">
                <span className="tabular">{promoProducts.length} produk diskon</span>
                <ArrowRight size={14} strokeWidth={1.75} aria-hidden="true" />
              </div>
            </BentoTile>

            <BentoTile
              tone="brand"
              highlight
              className={`promo-showcase-sub promo-showcase-tile promo-showcase-tile--brand${tab === 'tebus' ? ' is-selected' : ''}`}
              onClick={() => setTab('tebus')}
              ariaPressed={tab === 'tebus'}
              ariaLabel="Filter promo Tebus murah"
            >
              <span className="promo-showcase-eyebrow promo-showcase-eyebrow--brand">
                <Gift size={13} strokeWidth={1.75} aria-hidden="true" />
                <span>Tebus murah</span>
              </span>
              <div>
                <h3 className="promo-showcase-title">Produk tebus pilihan</h3>
                <p className="promo-showcase-copy tabular">Min. belanja {money(branch.tebusMin)}</p>
              </div>
              <div className="promo-showcase-foot">
                <span className="tabular">{tebusProducts.length} item</span>
                <ArrowRight size={13} strokeWidth={1.75} aria-hidden="true" />
              </div>
            </BentoTile>

            <BentoTile
              tone="fresh"
              className={`promo-showcase-sub promo-showcase-tile${tab === 'special' && dealFilter === 'bundle' ? ' is-selected' : ''}`}
              onClick={() => {
                setTab('special');
                setDealFilter(dealFilter === 'bundle' ? 'all' : 'bundle');
              }}
              ariaPressed={tab === 'special' && dealFilter === 'bundle'}
              ariaLabel="Filter paket hemat pembelian banyak"
            >
              <span className="promo-showcase-eyebrow promo-showcase-eyebrow--fresh">
                <Layers size={13} strokeWidth={1.75} aria-hidden="true" />
                <span>Paket hemat</span>
              </span>
              <div>
                <h3 className="promo-showcase-title">Beli banyak lebih hemat</h3>
                <p className="promo-showcase-copy">Harga grosir untuk stok rumah tangga</p>
              </div>
              <div className="promo-showcase-foot">
                <span className="tabular">{bundleProducts.length} produk</span>
                <ArrowRight size={13} strokeWidth={1.75} aria-hidden="true" />
              </div>
            </BentoTile>
          </BentoGrid>
        </section>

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
            <span>Voucher aktif</span>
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
              onClick={() => {
                setTab(id);
                if (id === 'special') setDealFilter('all');
              }}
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
          <div className="promo-head">
            <div>
              <h2>{dealFilter === 'bundle' ? 'Paket hemat pembelian banyak' : 'Harga spesial'}</h2>
              <p>
                {visibleSpecialProducts.length} produk dengan harga promo di {branch.name}.
              </p>
            </div>
            {dealFilter === 'bundle' ? (
              <button type="button" className="text-link" onClick={() => setDealFilter('all')}>
                Tampilkan semua promo
              </button>
            ) : (
              <span className="promo-pill">Diskon s.d. {maxDiscount}%</span>
            )}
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
          ) : loading || visibleSpecialProducts.length > 0 ? (
            <StaggeredProductGrid
              gridKey={`${branch.id}:promo:${dealFilter}`}
              className="p-grid promo-grid"
              products={visibleSpecialProducts}
              cart={cart}
              availability={availability}
              onAdd={onAdd}
              onDec={onDec}
              onSelectProduct={onSelectProduct}
              showTier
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
          <div className="promo-head">
            <div>
              <h2>Tebus murah</h2>
              <p>
                Harga tebus di {branch.name} setelah syarat belanja terpenuhi. Tersedia di keranjang
                maupun kasir toko.
              </p>
            </div>
            <span className="promo-pill">{tebusProducts.length} item</span>
          </div>

          <motion.div
            className={`tebus-status${unlocked ? ' is-open' : ''}`}
            layout
            transition={spring}
          >
            <div className="tebus-status-head">
              <span className="tebus-status-ico">
                <Gift size={17} strokeWidth={1.75} aria-hidden="true" />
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
                    <Check size={11} strokeWidth={1.75} aria-hidden="true" />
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
              aria-label="Progres syarat Tebus murah"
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
                ? `Syarat terpenuhi. Anda bisa langsung menambah item tebus di keranjang atau kasir ${branch.name}.`
                : `Tambah belanja ${money(remaining)} lagi untuk membuka harga tebus.`}
            </p>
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
          ) : loading ? (
            <div className="voucher-skeleton-grid" role="status" aria-label="Memuat Tebus Murah">
              <BentoSkeleton height={120} />
              <BentoSkeleton height={120} />
            </div>
          ) : tebusProducts.length === 0 ? (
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
            </div>
          ) : (
            <div className="tebus-carousel-viewport" ref={tebusEmblaRef}>
              <div className="tebus-list tebus-carousel-track">
                {tebusProducts.map((product) => (
                  <motion.article
                    className={`tebus-item tebus-carousel-slide${onSelectProduct ? ' is-clickable' : ''}`}
                    key={product.id}
                    onClick={onSelectProduct ? () => onSelectProduct(product) : undefined}
                    whileTap={tap}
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
                      <span className="tebus-tag">Tebus murah</span>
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
          )}

          <motion.button
            className="btn-primary tebus-cta"
            type="button"
            onClick={onShop}
            whileTap={tap}
            transition={quick}
          >
            {unlocked ? 'Belanja kebutuhan lain' : 'Lengkapi belanja'}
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
              <h2>Voucher belanja</h2>
              <p>Pilih dari dompet voucher atau salin kode untuk dipakai saat checkout.</p>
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
                  Dompet voucher
                </motion.button>
              ) : null}
            </div>
          </div>

          {voucherError ? (
            <div className="fapi-error-card" role="alert">
              <h3>Voucher belum dapat ditampilkan</h3>
              <p>{voucherError}</p>
              <button
                className="btn-primary"
                type="button"
                onClick={() => setVoucherAttempt((attempt) => attempt + 1)}
              >
                Muat ulang
              </button>
            </div>
          ) : voucherLoading ? (
            <div
              className="voucher-skeleton-grid"
              role="status"
              aria-label="Menyiapkan daftar voucher"
            >
              <BentoSkeleton height={120} />
              <BentoSkeleton height={120} />
            </div>
          ) : vouchers.length === 0 ? (
            <div className="fbrand-empty" role="status">
              <img
                src="/assets/empty/staff-fresh-empty.webp"
                alt="Belum ada voucher aktif"
                className="fbrand-empty-img"
                width={148}
                height={148}
                decoding="async"
              />
              <h3>Belum ada voucher aktif</h3>
              <p>Voucher yang tersimpan di akun Anda akan muncul di sini.</p>
            </div>
          ) : (
            <div className="voucher-list">
              {vouchers.map((voucher) => (
                <article className="voucher-card" key={voucher.code}>
                  <span className="voucher-side">
                    {voucher.kind === 'fixed' ? (
                      <Tag size={17} strokeWidth={1.75} aria-hidden="true" />
                    ) : (
                      <Truck size={17} strokeWidth={1.75} aria-hidden="true" />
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
                        <Check size={14} strokeWidth={1.75} aria-hidden="true" />
                        Tersalin
                      </>
                    ) : (
                      <>
                        <Copy size={14} strokeWidth={1.75} aria-hidden="true" />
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
