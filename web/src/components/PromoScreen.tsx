import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Check,
  ChevronDown,
  ChevronRight,
  Copy,
  Gift,
  Info,
  Percent,
  Tag,
  Ticket,
  X,
} from 'lucide-react';
import type { Branch, Product } from '../data/seed';
import type { ApiAvailableVoucher, ApiPromotion } from '../lib/api';
import { discountPercent, money } from '../lib/format';
import { quick, spring, tap } from '../lib/motion';
import { useMemberStore } from '../state/MemberStore';
import StaggeredProductGrid from './StaggeredProductGrid';

export type PromoTab = 'special' | 'tebus' | 'voucher';
type PromoSort = 'recommended' | 'biggest_discount' | 'cheapest';

const TABS = [
  { id: 'special', label: 'Harga Spesial', Icon: Percent },
  { id: 'tebus', label: 'Tebus Murah', Icon: Gift },
  { id: 'voucher', label: 'Voucher', Icon: Ticket },
] as const;

interface PromoScreenProps {
  branch: Branch;
  products?: readonly Product[];
  tebusProducts?: readonly Product[];
  promotions?: readonly ApiPromotion[];
  claimableVouchers?: readonly ApiAvailableVoucher[];
  onClaimVoucher?: (code: string) => Promise<void>;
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

export default function PromoScreen({
  branch,
  products = [],
  tebusProducts = [],
  promotions = [],
  claimableVouchers = [],
  onClaimVoucher,
  loading = false,
  error = null,
  onRetry,
  cart,
  availability,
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
  const memberStore = useMemberStore();
  const [tab, setTab] = useState<PromoTab>(initialTab);
  const [sortBy, setSortBy] = useState<PromoSort>('recommended');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [claimingCode, setClaimingCode] = useState<string | null>(null);
  const [termsOpen, setTermsOpen] = useState(false);
  const [expandedThreshold, setExpandedThreshold] = useState<number | null>(50000);

  const rawPromoProducts = useMemo(
    () => products.filter((product) => product.price < product.base),
    [products],
  );

  const promoCategories = useMemo(() => {
    const seen = new Map<string, string>();
    for (const product of rawPromoProducts) {
      if (!seen.has(product.cat)) {
        seen.set(product.cat, product.catLabel || product.cat);
      }
    }
    return Array.from(seen.entries()).map(([cat, label]) => ({ cat, label }));
  }, [rawPromoProducts]);

  const promoProducts = useMemo(() => {
    const activeCat =
      selectedCategory === 'all' || promoCategories.some((item) => item.cat === selectedCategory)
        ? selectedCategory
        : 'all';
    const filtered =
      activeCat === 'all'
        ? [...rawPromoProducts]
        : rawPromoProducts.filter((product) => product.cat === activeCat);
    if (sortBy === 'cheapest') {
      return filtered.sort((a, b) => a.price - b.price);
    }
    if (sortBy === 'biggest_discount') {
      return filtered.sort((a, b) => discountPercent(b) - discountPercent(a));
    }
    return filtered.sort((a, b) => {
      const jsmDiff = Number(Boolean(b.jsm)) - Number(Boolean(a.jsm));
      if (jsmDiff !== 0) return jsmDiff;
      return discountPercent(b) - discountPercent(a);
    });
  }, [rawPromoProducts, promoCategories, selectedCategory, sortBy]);

  const maxDiscount =
    rawPromoProducts.length > 0 ? Math.max(...rawPromoProducts.map(discountPercent)) : 0;

  const monthEndLabel = formatEndOfCurrentMonth();
  const displayVouchers = memberStore.vouchers;
  const unclaimedVouchers = useMemo(
    () => claimableVouchers.filter((cv) => !cv.claimed),
    [claimableVouchers],
  );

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

  const tebusThresholds = useMemo(() => {
    if (tebusProducts.length === 0) return [];
    const grouped = new Map<number, Product[]>();
    for (const item of tebusProducts) {
      const min = item.tebusMinSpend ?? branch.tebusMin ?? 50000;
      const list = grouped.get(min) ?? [];
      list.push(item);
      grouped.set(min, list);
    }
    return Array.from(grouped.entries())
      .sort(([a], [b]) => a - b)
      .map(([minSpend, items]) => ({
        minSpend,
        label: minSpend > 0 ? `Min. Belanja ${money(minSpend)}` : 'Tanpa Minimum Belanja',
        items,
      }));
  }, [tebusProducts, branch.tebusMin]);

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
          <button
            type="button"
            className="promo-compact-banner promo-compact-banner--clickable"
            onClick={() => setTermsOpen(true)}
            aria-label="Buka detail dan syarat ketentuan Harga Spesial"
          >
            <div className="promo-compact-copy">
              <span className="promo-compact-ico" aria-hidden="true">
                <Tag size={15} strokeWidth={1.75} />
              </span>
              <div className="promo-compact-text">
                <strong>Harga Spesial {branch.name}</strong>
                <p className="tabular-num">{promoProducts.length} produk diskon · Lihat S&amp;K</p>
              </div>
            </div>
            <div className="promo-compact-right">
              {maxDiscount > 0 ? (
                <span className="promo-pill tabular-num">Hemat s.d. {maxDiscount}%</span>
              ) : null}
              <ChevronRight size={16} strokeWidth={1.75} aria-hidden="true" />
            </div>
          </button>

          {promotions.length > 0 ? (
            <div
              className="promo-strip-row no-scrollbar"
              role="region"
              aria-label="Program promo aktif"
            >
              {promotions.map((promo) => {
                const badgeLabel =
                  promo.discount_type === 'free_shipping'
                    ? 'Gratis ongkir'
                    : promo.branch_id
                      ? 'Promo cabang'
                      : 'Promo gerai';
                const valueLabel =
                  promo.discount_type === 'free_shipping'
                    ? 'Gratis'
                    : promo.discount_type === 'percentage'
                      ? `${promo.discount_value}%`
                      : money(promo.discount_value);
                return (
                  <article className="promo-strip-card" key={promo.id}>
                    <div className="promo-strip-head">
                      <span className="promo-strip-badge">{badgeLabel}</span>
                      <span className="promo-strip-scope">
                        {promo.branch_id ? branch.name : 'Semua Cabang'}
                      </span>
                    </div>
                    <div className="promo-strip-body">
                      <strong className="promo-strip-title">{promo.title}</strong>
                      <span className="promo-strip-val tabular-num">{valueLabel}</span>
                    </div>
                    <p className="promo-strip-meta tabular-num">
                      {promo.min_purchase > 0
                        ? `Min. belanja ${money(promo.min_purchase)}`
                        : promo.description}
                    </p>
                  </article>
                );
              })}
            </div>
          ) : null}

          <div
            className="search-sort-pills no-scrollbar"
            role="group"
            aria-label="Urutkan produk Harga Spesial"
          >
            <button
              type="button"
              className={`search-sort-pill${sortBy === 'recommended' ? ' is-active' : ''}`}
              aria-pressed={sortBy === 'recommended'}
              onClick={() => setSortBy('recommended')}
            >
              Rekomendasi
            </button>
            <button
              type="button"
              className={`search-sort-pill${sortBy === 'biggest_discount' ? ' is-active' : ''}`}
              aria-pressed={sortBy === 'biggest_discount'}
              onClick={() => setSortBy('biggest_discount')}
            >
              Diskon Terbesar
            </button>
            <button
              type="button"
              className={`search-sort-pill${sortBy === 'cheapest' ? ' is-active' : ''}`}
              aria-pressed={sortBy === 'cheapest'}
              onClick={() => setSortBy('cheapest')}
            >
              Termurah
            </button>
          </div>

          {promoCategories.length > 1 ? (
            <div
              className="promo-cat-pills no-scrollbar"
              role="group"
              aria-label="Filter kategori promo"
            >
              <button
                type="button"
                className={`promo-cat-pill${selectedCategory === 'all' ? ' is-active' : ''}`}
                aria-pressed={selectedCategory === 'all'}
                onClick={() => setSelectedCategory('all')}
              >
                Semua ({rawPromoProducts.length})
              </button>
              {promoCategories.map(({ cat, label }) => (
                <button
                  key={cat}
                  type="button"
                  className={`promo-cat-pill${selectedCategory === cat ? ' is-active' : ''}`}
                  aria-pressed={selectedCategory === cat}
                  onClick={() => setSelectedCategory(cat)}
                >
                  {label}
                </button>
              ))}
            </div>
          ) : null}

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
              gridKey={`${branch.id}:promo:special:${sortBy}:${selectedCategory}`}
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
                  Subtotal reguler <span className="tabular-num">{money(subtotal)}</span> · Maks. 1
                  barang per transaksi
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
            <div className="tebus-accordion-stack">
              {tebusThresholds.map((tier) => {
                const isExpanded = expandedThreshold === tier.minSpend;
                const tierUnlocked = subtotal >= tier.minSpend;
                const tierRemaining = Math.max(0, tier.minSpend - subtotal);
                const previews = tier.items.slice(0, 3);
                const extraCount = Math.max(0, tier.items.length - 3);
                return (
                  <article
                    key={tier.minSpend}
                    className={`tebus-tier-card${isExpanded ? ' is-open' : ''}`}
                  >
                    <button
                      type="button"
                      className="tebus-tier-trigger"
                      aria-expanded={isExpanded}
                      onClick={() =>
                        setExpandedThreshold((current) =>
                          current === tier.minSpend ? null : tier.minSpend,
                        )
                      }
                    >
                      <div className="tebus-tier-head-left">
                        <strong className="tabular-num">{tier.label}</strong>
                        <span
                          className={`tebus-tier-status tabular-num${tierUnlocked ? ' is-open' : ''}`}
                        >
                          {tierUnlocked ? 'Syarat terpenuhi' : `Kurang ${money(tierRemaining)}`}
                        </span>
                      </div>

                      <div className="tebus-tier-thumbs" aria-hidden="true">
                        {previews.map((item) => (
                          <img
                            key={item.id}
                            src={item.img}
                            alt=""
                            width={34}
                            height={34}
                            className="tebus-tier-thumb"
                            decoding="async"
                          />
                        ))}
                        {extraCount > 0 ? (
                          <span className="tebus-tier-more tabular-num">+{extraCount}</span>
                        ) : null}
                        <ChevronDown
                          size={16}
                          strokeWidth={1.75}
                          className={`tebus-tier-chev${isExpanded ? ' is-open' : ''}`}
                        />
                      </div>
                    </button>

                    {isExpanded ? (
                      <div className="tebus-tier-body">
                        <div className="p-grid promo-grid">
                          {(() => {
                            const selectedTebusId =
                              tebusProducts.find((item) => (cart[item.id] ?? 0) > 0)?.id ?? null;
                            return tier.items.map((item) => {
                              const isOut = availability[item.id] === false;
                              const isSelected = selectedTebusId === item.id;
                              const hasOtherSelected = selectedTebusId !== null && !isSelected;
                              const pct = discountPercent(item);
                              return (
                                <article key={item.id} className="p-card tebus-promo-card">
                                  <div className="p-card-top">
                                    <div className="p-media">
                                      <img
                                        src={item.img}
                                        alt={item.name}
                                        width={160}
                                        height={160}
                                        decoding="async"
                                      />
                                      {pct > 0 ? (
                                        <span className="p-badge-disc tabular-num">-{pct}%</span>
                                      ) : null}
                                    </div>
                                    <h3 className="p-name">{item.name}</h3>
                                  </div>
                                  <div className="p-card-bottom">
                                    <div className="p-price">
                                      <strong className="tabular-num">{money(item.price)}</strong>
                                      {item.price < item.base ? (
                                        <s className="tabular-num">{money(item.base)}</s>
                                      ) : null}
                                    </div>
                                    {isOut ? (
                                      <button
                                        type="button"
                                        className="btn-add is-soldout-btn"
                                        disabled
                                      >
                                        Stok habis
                                      </button>
                                    ) : !tierUnlocked ? (
                                      <button
                                        type="button"
                                        className="btn-add tebus-card-locked-btn"
                                        disabled
                                        aria-label={`Tebus ${item.name}, butuh tambahan belanja ${money(tierRemaining)}`}
                                      >
                                        + Tebus
                                      </button>
                                    ) : isSelected ? (
                                      <div className="fco-tebus-selected-bar">
                                        <span className="fco-tebus-selected-pill tabular-num">
                                          Terpilih (1/1)
                                        </span>
                                        <button
                                          type="button"
                                          className="fco-tebus-remove-btn"
                                          onClick={() => onDec(item.id)}
                                          aria-label={`Hapus ${item.name} dari Tebus Murah`}
                                        >
                                          Hapus
                                        </button>
                                      </div>
                                    ) : hasOtherSelected ? (
                                      <button
                                        type="button"
                                        className="btn-add fco-offer-swap-btn"
                                        onClick={() => onAdd(item.id)}
                                      >
                                        Ganti
                                      </button>
                                    ) : (
                                      <button
                                        type="button"
                                        className="btn-add"
                                        onClick={() => onAdd(item.id)}
                                      >
                                        + Tebus
                                      </button>
                                    )}
                                  </div>
                                </article>
                              );
                            });
                          })()}
                        </div>
                      </div>
                    ) : null}
                  </article>
                );
              })}
            </div>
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
                <p>Salin kode promo untuk checkout atau kasir toko</p>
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

          <div className="fvch-list">
            {unclaimedVouchers.length === 0 && displayVouchers.length === 0 ? (
              <div className="empty-card">
                <p>Belum ada voucher aktif saat ini.</p>
              </div>
            ) : null}
            {unclaimedVouchers.map((cv) => {
              const isShipping = cv.discount_type === 'free_shipping';
              const isPercent = cv.discount_type === 'percentage';
              return (
                <article className="fvch-ticket voucher-ticket-edge" key={`claim-${cv.id}`}>
                  <div
                    className={`fvch-stub ${isShipping ? 'fvch-stub--app' : 'fvch-stub--store'}`}
                  >
                    <span className="fvch-stub-kicker">
                      {isShipping ? 'Ongkir' : isPercent ? 'Diskon' : 'Potongan'}
                    </span>
                    <strong className="fvch-stub-val tabular-num">
                      {isShipping
                        ? 'Gratis'
                        : isPercent
                          ? `${cv.discount_value}%`
                          : money(cv.discount_value)}
                    </strong>
                  </div>

                  <div className="fvch-ticket-body">
                    <div className="fvch-ticket-top">
                      <div className="fvch-ticket-badges">
                        <span className="fvch-code-chip mono">{cv.code}</span>
                        <span className="fvch-branch-tag">Tersedia diklaim</span>
                      </div>
                      <h3>{cv.title}</h3>
                      <span className="fvch-ticket-meta tabular-num">
                        {cv.min_purchase > 0
                          ? `Min. belanja ${money(cv.min_purchase)}`
                          : 'Tanpa minimum belanja'}
                      </span>
                    </div>

                    <div className="fvch-ticket-foot">
                      <span className="fvch-ticket-exp tabular-num">
                        s.d.{' '}
                        {new Date(cv.valid_until).toLocaleDateString('id-ID', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </span>
                      <div className="fvch-ticket-actions">
                        {onClaimVoucher ? (
                          <motion.button
                            className="fvch-btn-use"
                            type="button"
                            disabled={claimingCode === cv.code}
                            onClick={() => {
                              setClaimingCode(cv.code);
                              void onClaimVoucher(cv.code).finally(() => setClaimingCode(null));
                            }}
                            whileTap={tap}
                            transition={quick}
                          >
                            <span>{claimingCode === cv.code ? 'Mengklaim...' : 'Klaim'}</span>
                          </motion.button>
                        ) : null}
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}

            {displayVouchers.map((voucher) => (
              <article className="fvch-ticket voucher-ticket-edge" key={voucher.code}>
                <div
                  className={`fvch-stub ${voucher.kind === 'shipping' ? 'fvch-stub--app' : 'fvch-stub--store'}`}
                >
                  <span className="fvch-stub-kicker">
                    {voucher.kind === 'shipping'
                      ? 'Ongkir'
                      : voucher.kind === 'percentage'
                        ? 'Diskon'
                        : 'Potongan'}
                  </span>
                  <strong className="fvch-stub-val tabular-num">
                    {voucher.kind === 'shipping'
                      ? 'Gratis'
                      : voucher.kind === 'percentage'
                        ? `${voucher.value}%`
                        : money(voucher.value)}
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
                        onClick={() => void copyVoucher(voucher.code)}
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
        </section>
      </div>

      <AnimatePresence>
        {termsOpen ? (
          <div
            key="promo-terms-sheet"
            className="sheet-layer"
            role="dialog"
            aria-modal="true"
            aria-labelledby="promo-terms-title"
          >
            <button
              type="button"
              className="sheet-scrim"
              aria-label="Tutup syarat dan ketentuan promo"
              onClick={() => setTermsOpen(false)}
            />
            <motion.div
              className="sheet-panel promo-terms-sheet"
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 20 }}
              transition={spring}
            >
              <span className="sheet-grab" aria-hidden="true" />
              <div className="promo-terms-head">
                <div className="promo-terms-title-row">
                  <Info size={18} strokeWidth={1.75} aria-hidden="true" />
                  <h2 id="promo-terms-title">Detail & Syarat Ketentuan Promo</h2>
                </div>
                <button
                  type="button"
                  className="pd-icon-btn"
                  onClick={() => setTermsOpen(false)}
                  aria-label="Tutup"
                >
                  <X size={18} strokeWidth={1.75} aria-hidden="true" />
                </button>
              </div>
              <div className="promo-terms-body">
                <p>
                  Program <strong>Harga Spesial {branch.name}</strong> berlaku hingga{' '}
                  <span className="tabular-num">{monthEndLabel}</span> untuk transaksi Pesan Antar,
                  Ambil di Toko, maupun pembelanjaan langsung di gerai.
                </p>
                <ul className="promo-terms-list">
                  <li>
                    Potongan harga langsung memotong harga satuan produk sesuai stok aktif di{' '}
                    {branch.name}.
                  </li>
                  <li>
                    Promo dapat digabung dengan voucher potongan belanja (
                    <strong>FRESHHEMAT10</strong>) atau gratis ongkir (<strong>ONGKIRGRATIS</strong>
                    ) selama syarat minimal belanja terpenuhi.
                  </li>
                  <li>
                    Member Fresh tetap memperoleh Fresh Poin penuh dan bonus 2x poin akhir pekan
                    (Jumat sampai Minggu) untuk pembelanjaan minimal Rp 50.000.
                  </li>
                </ul>
              </div>
              <button
                type="button"
                className="btn-primary promo-terms-cta"
                onClick={() => setTermsOpen(false)}
              >
                Mengerti
              </button>
            </motion.div>
          </div>
        ) : null}
      </AnimatePresence>
    </main>
  );
}
