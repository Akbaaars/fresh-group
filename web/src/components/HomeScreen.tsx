import { useEffect, useMemo, useState } from 'react';
import { type Icon as PhosphorIcon } from '@phosphor-icons/react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  ChevronDown,
  ChevronRight,
  Clock,
  MapPin,
  QrCode,
  Search,
  ShieldCheck,
  Truck,
} from 'lucide-react';
import {
  HOME_STAGE_ORDER,
  HOME_STAGE_THEMES,
  SEARCH_PLACEHOLDERS,
  type HomeStageId,
} from '../config/homeStages';
import { getBranchOperationalStatus } from '../core/branch-logic';
import type { Branch, Product } from '../data/seed';
import { PRODUCT_CATEGORIES } from '../data/product-catalog';
import { PRODUCT_CATEGORY_ICONS } from '../lib/categoryIcons';
import { discountPercent, money } from '../lib/format';
import { quick, smooth, spring, tap } from '../lib/motion';
import type { SessionMember } from '../lib/session';
import { useMemberStore } from '../state/MemberStore';
import type { Fulfillment, Screen } from '../types';
import type { PromoTab } from './PromoScreen';
import StaggeredProductGrid from './StaggeredProductGrid';

interface OfficialCategory {
  key: string;
  label: string;
  subtitle: string;
  Icon: PhosphorIcon;
  spotlight?: boolean;
}

const DESKTOP_NAV: ReadonlyArray<{ id: Screen; label: string }> = [
  { id: 'home', label: 'Beranda' },
  { id: 'belanja', label: 'Belanja' },
  { id: 'promo', label: 'Promo' },
  { id: 'orders', label: 'Pesanan' },
  { id: 'account', label: 'Akun' },
];

const SPOTLIGHT_SUBTITLES: Record<string, string> = {
  Sembako: 'Beras, minyak, gula',
  'Buah Segar': 'Segar setiap pagi',
};

const OFFICIAL_CATEGORIES: OfficialCategory[] = PRODUCT_CATEGORIES.map(({ code, name, label }) => ({
  key: name,
  label,
  subtitle: SPOTLIGHT_SUBTITLES[label] ?? 'Pilihan harian',
  Icon: PRODUCT_CATEGORY_ICONS[code],
  spotlight: label === 'Sembako' || label === 'Buah Segar',
}));

interface HomeScreenProps {
  branch: Branch;
  fulfillment: Fulfillment;
  products?: readonly Product[];
  loading?: boolean;
  error?: string | null;
  onRetry?: () => void;
  cart: Record<string, number>;
  availability: Record<string, boolean>;
  member: SessionMember | null;
  onAdd: (id: string) => void;
  onDec: (id: string) => void;
  onSelectProduct?: (product: Product) => void;
  onOpenBranch?: () => void;
  onOpenSearch?: () => void;
  onOpenMember: () => void;
  onOpenMembership?: () => void;
  onOpenMissions?: () => void;
  onOpenPoints?: () => void;
  onOpenVouchers?: () => void;
  onLogin: () => void;
  onNavigate: (screen: Screen) => void;
  onOpenPromoTab?: (tab: PromoTab) => void;
  onCategory: (category: string) => void;
}

export default function HomeScreen({
  branch,
  products = [],
  loading = false,
  error = null,
  onRetry,
  cart,
  availability,
  onAdd,
  onDec,
  onSelectProduct,
  onOpenBranch,
  onOpenSearch,
  onOpenMember,
  onOpenMembership,
  onOpenMissions,
  onOpenPoints,
  onOpenVouchers,
  onNavigate,
  onOpenPromoTab,
  onCategory,
}: HomeScreenProps) {
  const store = useMemberStore();
  const [activeStage, setActiveStage] = useState<HomeStageId>('untukmu');
  const [placeholderIndex, setPlaceholderIndex] = useState(0);
  const [searchSticky, setSearchSticky] = useState(false);

  const theme = HOME_STAGE_THEMES[activeStage];
  const branchStatus = getBranchOperationalStatus(branch);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setPlaceholderIndex((current) => (current + 1) % SEARCH_PLACEHOLDERS.length);
    }, 3200);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    let raf = 0;
    const handleScroll = () => {
      if (raf) return;
      raf = window.requestAnimationFrame(() => {
        raf = 0;
        const next = window.scrollY > 12;
        setSearchSticky((current) => (current === next ? current : next));
      });
    };
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      if (raf) window.cancelAnimationFrame(raf);
      window.removeEventListener('scroll', handleScroll);
    };
  }, []);

  const stageMiniProducts = useMemo(() => {
    if (activeStage === 'harga-super') {
      return [...products]
        .filter((item) => item.price < item.base)
        .sort((a, b) => discountPercent(b) - discountPercent(a))
        .slice(0, 4);
    }
    if (activeStage === 'segar-hari-ini') {
      const fresh = products.filter(
        (item) => item.catLabel === 'Buah Segar' || item.catLabel === 'Sayuran',
      );
      return (fresh.length >= 4 ? fresh : products).slice(0, 4);
    }
    if (activeStage === 'brand-pilihan') {
      const preferredBrands = ['Frisian Flag', 'Topi Koki', 'Vipco', 'Indomie'];
      const picked: Product[] = [];
      const usedBrands = new Set<string>();

      for (const targetBrand of preferredBrands) {
        const found = products.find(
          (item) => item.brand.toLowerCase() === targetBrand.toLowerCase(),
        );
        if (found) {
          picked.push(found);
          usedBrands.add(found.brand.toLowerCase());
        }
      }

      for (const item of products) {
        if (picked.length >= 4) break;
        const key = item.brand.toLowerCase();
        if (!usedBrands.has(key)) {
          picked.push(item);
          usedBrands.add(key);
        }
      }

      return picked.slice(0, 4);
    }
    return products.filter((item) => item.price < item.base).slice(0, 4);
  }, [activeStage, products]);

  const getMiniCardRibbon = (item: Product, index: number): string => {
    const pct = discountPercent(item);
    const saving = Math.max(0, item.base - item.price);

    if (activeStage === 'harga-super') {
      return pct > 0 ? `Diskon ${pct}%` : (theme.miniCardRibbons[index] ?? 'Harga Super');
    }

    if (activeStage === 'untukmu') {
      if (saving > 0) {
        return pct >= 15 ? `Hemat ${pct}%` : `Hemat ${money(saving)}`;
      }
      return theme.miniCardRibbons[index] ?? 'Stok Terlaris';
    }

    return theme.miniCardRibbons[index] ?? 'Harga Spesial';
  };

  const superPriceProducts = useMemo(
    () => products.filter((item) => item.price < item.base).slice(0, 4),
    [products],
  );
  const stapleProducts = useMemo(() => {
    const staples = products.filter(
      (item) => item.catLabel === 'Sembako' || item.catLabel === 'Susu & Minum',
    );
    return (staples.length >= 4 ? staples : products).slice(0, 4);
  }, [products]);
  const freshMorningProducts = useMemo(() => {
    const fresh = products.filter(
      (item) => item.catLabel === 'Buah Segar' || item.catLabel === 'Sayuran',
    );
    return (fresh.length >= 4 ? fresh : products.slice(4)).slice(0, 4);
  }, [products]);

  const spotlightCats = OFFICIAL_CATEGORIES.filter((cat) => cat.spotlight);
  const compactCats = OFFICIAL_CATEGORIES.filter((cat) => !cat.spotlight);
  const activePlaceholder = SEARCH_PLACEHOLDERS[placeholderIndex] ?? SEARCH_PLACEHOLDERS[0] ?? '';

  const openPromoSection = (tab: PromoTab) => {
    if (onOpenPromoTab) {
      onOpenPromoTab(tab);
      return;
    }
    onNavigate('promo');
  };

  const renderSearchBar = (ariaLabel: string) => (
    <motion.button
      type="button"
      className="fstage-search-oval"
      onClick={onOpenSearch ?? (() => onNavigate('search'))}
      aria-label={ariaLabel}
      whileTap={tap}
      transition={quick}
    >
      <Search className="fstage-search-ico" size={16} strokeWidth={1.75} aria-hidden="true" />
      <span className="fstage-search-ticker">
        <AnimatePresence mode="wait" initial={false}>
          <motion.span
            key={activePlaceholder}
            className="fstage-search-placeholder"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={smooth}
          >
            {activePlaceholder}
          </motion.span>
        </AnimatePresence>
      </span>
    </motion.button>
  );

  return (
    <main className="app-main">
      {searchSticky ? (
        <div className={`fstage-search-sticky ${theme.stickyClass}`}>
          <div className="app-container">
            {renderSearchBar('Cari produk cepat di cabang aktif')}
          </div>
        </div>
      ) : null}

      <section className="fstage" aria-label="Panggung utama Fresh Swalayan">
        {/* Band 1: Clean Sky / Gradient Area (Location + Search + Glass Wallet + 4 Sub-Tabs) */}
        <div className="fstage-top-band">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={`top-${theme.id}`}
              className={`fstage-top-bg ${theme.stageClass}`}
              initial={{ opacity: 0.45 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0.45 }}
              transition={{ duration: 0.22 }}
            >
              <div className="fstage-bg-texture stage-wave-texture" />
            </motion.div>
          </AnimatePresence>

          <div className="app-container fstage-inner">
            <header className="fstage-topbar">
              <button
                type="button"
                className="fstage-loc-btn"
                onClick={onOpenBranch}
                aria-label={`Ganti cabang aktif ${branch.name}, ${branchStatus.label} ${branchStatus.hoursLabel}`}
              >
                <span className="fstage-loc-pin" aria-hidden="true">
                  <MapPin size={14} strokeWidth={1.75} />
                </span>
                <span className="fstage-loc-copy">
                  <span className="fstage-loc-name">
                    <span>{branch.name}</span>
                    <ChevronDown size={15} strokeWidth={1.75} aria-hidden="true" />
                  </span>
                  <span className="fstage-loc-hours tabular-num">
                    {branchStatus.friendlyStatus}
                  </span>
                </span>
              </button>

              <nav className="fstage-desktop-nav" aria-label="Navigasi utama">
                {DESKTOP_NAV.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    className={item.id === 'home' ? 'is-active' : ''}
                    aria-current={item.id === 'home' ? 'page' : undefined}
                    onClick={() => onNavigate(item.id)}
                  >
                    {item.label}
                  </button>
                ))}
              </nav>
            </header>

            <div className="fstage-search-wrap">
              {renderSearchBar('Cari produk di cabang aktif')}
            </div>

            <section className="fwallet-card" aria-label="Ringkasan member dan pintasan cepat">
              <div className="fwallet-top">
                <span className="fwallet-greeting">Hai, {store.user.fullName}</span>
                <button
                  type="button"
                  className="fwallet-tier-btn"
                  onClick={onOpenMembership ?? (() => onNavigate('account'))}
                  aria-label={`Status keanggotaan ${store.user.tierLabel}`}
                >
                  <img
                    className="fwallet-tier-img"
                    src={store.user.tierMascotSrc}
                    alt=""
                    width={20}
                    height={20}
                    loading="eager"
                    fetchPriority="high"
                  />
                  <span>{store.user.tierLabel}</span>
                  <ChevronRight size={13} strokeWidth={1.75} aria-hidden="true" />
                </button>
              </div>

              <div className="fwallet-metrics">
                <button
                  type="button"
                  className="fwallet-metric-btn"
                  onClick={onOpenPoints ?? onOpenMember}
                >
                  <span className="fwallet-metric-val fwallet-metric-val--loyalty tabular-num">
                    {store.pointsBalance.toLocaleString('id-ID')}
                  </span>
                  <span className="fwallet-metric-lbl">Fresh Poin</span>
                </button>

                <button
                  type="button"
                  className="fwallet-metric-btn"
                  onClick={onOpenVouchers ?? (() => openPromoSection('voucher'))}
                >
                  <span className="fwallet-metric-val tabular-num">{store.voucherCount}</span>
                  <span className="fwallet-metric-lbl">Voucher</span>
                </button>

                <button
                  type="button"
                  className="fwallet-metric-btn"
                  onClick={onOpenMissions ?? (() => onNavigate('account'))}
                >
                  <span className="fwallet-metric-val fwallet-metric-val--fresh tabular-num">
                    {store.missions.completedStamps}/{store.missions.totalStamps}
                  </span>
                  <span className="fwallet-metric-lbl">Misi</span>
                </button>

                <button type="button" className="fwallet-metric-btn" onClick={onOpenMember}>
                  <span className="fwallet-metric-val fwallet-metric-val--fresh">
                    <QrCode size={15} strokeWidth={1.75} aria-hidden="true" />
                  </span>
                  <span className="fwallet-metric-lbl">QR Member</span>
                </button>
              </div>
            </section>

            <div className="fstage-tabs" role="tablist" aria-label="Tema promo beranda">
              {HOME_STAGE_ORDER.map((stageId) => {
                const stageItem = HOME_STAGE_THEMES[stageId];
                const isActive = activeStage === stageId;
                return (
                  <button
                    key={stageId}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    className={`fstage-tab${theme.isLightStage ? ' fstage-tab--on-light' : ''}${isActive ? ' is-active' : ''}`}
                    onClick={() => setActiveStage(stageId)}
                  >
                    {isActive ? (
                      <motion.span
                        layoutId="fstage-active-tab-bg"
                        className="fstage-tab-pill"
                        transition={spring}
                      />
                    ) : null}
                    <span className="fstage-tab-content">
                      <img
                        className="fstage-tab-ico"
                        src={stageItem.iconSrc}
                        alt=""
                        width={24}
                        height={24}
                        loading="eager"
                        fetchPriority="high"
                      />
                      <span>{stageItem.label}</span>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Band 2: Open Hero Stage Band (Stage Illustration + Headline + 4 Floating Cards, fading smoothly to white) */}
        <div className="fstage-hero-band">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={`hero-bg-${theme.id}`}
              className={`fstage-hero-bg ${theme.stageClass}`}
              initial={{ opacity: 0.4 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0.4 }}
              transition={{ duration: 0.22 }}
            >
              {activeStage === 'segar-hari-ini' ? (
                <div className="fstage-hero-art--segar" aria-hidden="true" />
              ) : theme.stageBgImage ? (
                <img
                  className="fstage-hero-art"
                  src={theme.stageBgImage}
                  alt=""
                  width={1200}
                  height={675}
                  loading="eager"
                  fetchPriority="high"
                />
              ) : null}
              <div
                className={`fstage-hero-scrim ${
                  activeStage === 'brand-pilihan'
                    ? 'fstage-hero-scrim--vip'
                    : theme.isLightStage
                      ? 'fstage-hero-scrim--light'
                      : 'fstage-hero-scrim--dark'
                }`}
              />
            </motion.div>
          </AnimatePresence>

          <div className="app-container fstage-inner">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={`hero-content-${theme.id}`}
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.22 }}
              >
                <div
                  className={`fstage-hero-head${theme.isLightStage ? ' fstage-hero-head--light' : ''}${activeStage === 'segar-hari-ini' ? ' fstage-hero-head--segar' : ''}`}
                >
                  <div className="fstage-hero-row">
                    <h1 className="fstage-hero-title">{theme.headline}</h1>
                    <button
                      type="button"
                      className="fstage-hero-link"
                      onClick={() =>
                        activeStage === 'segar-hari-ini'
                          ? onCategory('Buah Segar')
                          : openPromoSection('special')
                      }
                    >
                      <span>Lihat semua</span>
                      <ArrowRight size={13} strokeWidth={1.75} aria-hidden="true" />
                    </button>
                  </div>
                  <p className="fstage-hero-sub">{theme.subheadline}</p>
                </div>

                <div className="fstage-mini-grid">
                  {loading && stageMiniProducts.length === 0
                    ? [0, 1, 2, 3].map((slot) => (
                        <div
                          key={slot}
                          className="fstage-mini-card fstage-mini-sk"
                          aria-hidden="true"
                        >
                          <span className="sk fstage-mini-sk-media" />
                          <span className="sk fstage-mini-sk-ribbon" />
                          <span className="sk fstage-mini-sk-price" />
                        </div>
                      ))
                    : stageMiniProducts.map((item, index) => (
                        <button
                          key={item.id}
                          type="button"
                          className="fstage-mini-card"
                          onClick={() =>
                            onSelectProduct ? onSelectProduct(item) : openPromoSection('special')
                          }
                          aria-label={`${item.name}, ${money(item.price)}`}
                        >
                          <div className="fstage-mini-media">
                            <img
                              src={item.img}
                              alt={item.name}
                              width={160}
                              height={160}
                              loading="eager"
                            />
                          </div>
                          <span className={`fstage-mini-ribbon ${theme.ribbonClass}`}>
                            {getMiniCardRibbon(item, index)}
                          </span>
                          <span className="fstage-mini-price tabular-num">{money(item.price)}</span>
                        </button>
                      ))}
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </section>

      <div className="app-container">
        <div className="trust-row" aria-label="Layanan Fresh Swalayan">
          <span>
            <Truck size={13} strokeWidth={1.75} aria-hidden="true" />
            Gratis ongkir min. {money(branch.freeShip)}
          </span>
          <span>
            <ShieldCheck size={13} strokeWidth={1.75} aria-hidden="true" />
            Garansi segar hari ini
          </span>
          <span>
            <Clock size={13} strokeWidth={1.75} aria-hidden="true" />
            Siap diambil 30–60 menit
          </span>
        </div>

        <section className="section" aria-labelledby="cat-title">
          <div className="sec-head">
            <h2 id="cat-title">Kategori belanja</h2>
            <button className="text-link" type="button" onClick={() => onCategory('Semua')}>
              Semua produk
              <ArrowRight size={14} strokeWidth={1.75} aria-hidden="true" />
            </button>
          </div>

          <div className="fcat-wrap">
            <div className="fcat-spot-grid">
              {spotlightCats.map(({ key, label, subtitle, Icon }) => (
                <button
                  key={key}
                  type="button"
                  className="fcat-spot-card"
                  onClick={() => onCategory(key)}
                  aria-label={`Kategori ${label}`}
                >
                  <span className="fcat-ico-box">
                    <Icon size={22} weight="duotone" aria-hidden="true" />
                  </span>
                  <span className="fcat-spot-copy">
                    <span className="fcat-spot-name">{label}</span>
                    <span className="fcat-spot-sub">{subtitle}</span>
                  </span>
                </button>
              ))}
            </div>

            <div className="fcat-compact-grid">
              {compactCats.map(({ key, label, Icon }) => (
                <button
                  key={key}
                  type="button"
                  className="fcat-compact-card"
                  onClick={() => onCategory(key)}
                  aria-label={`Kategori ${label}`}
                >
                  <span className="fcat-ico-box">
                    <Icon size={21} weight="duotone" aria-hidden="true" />
                  </span>
                  <span className="fcat-compact-label">{label}</span>
                </button>
              ))}
            </div>

            <div className="fcat-desktop-grid">
              {OFFICIAL_CATEGORIES.map(({ key, label, Icon }) => (
                <button
                  key={key}
                  type="button"
                  className="fcat-desktop-card"
                  onClick={() => onCategory(key)}
                  aria-label={`Kategori ${label}`}
                >
                  <span className="fcat-ico-box">
                    <Icon size={22} weight="duotone" aria-hidden="true" />
                  </span>
                  <span className="fcat-compact-label">{label}</span>
                </button>
              ))}
            </div>
          </div>
        </section>

        {error ? (
          <section className="fapi-error-card" role="alert">
            <h3>Katalog {branch.name} belum dapat dimuat</h3>
            <p>{error}</p>
            {onRetry ? (
              <button className="btn-primary" type="button" onClick={onRetry}>
                Muat ulang
              </button>
            ) : null}
          </section>
        ) : !loading && products.length === 0 ? (
          <section className="fbrand-empty" role="status">
            <img
              src="/assets/empty/staff-fresh-empty.webp"
              alt="Katalog cabang belum tersedia"
              className="fbrand-empty-img"
              width={148}
              height={148}
              decoding="async"
            />
            <h3>Belum ada produk di {branch.name}</h3>
            <p>
              Stok katalog untuk gerai ini sedang diperbarui. Coba muat ulang atau pilih cabang
              lain.
            </p>
            {onRetry ? (
              <button className="btn-primary" type="button" onClick={onRetry}>
                Muat ulang
              </button>
            ) : null}
          </section>
        ) : (
          <>
            {loading || superPriceProducts.length > 0 ? (
              <section className="section" aria-labelledby="home-super-title">
                <div className="sec-head">
                  <h2 id="home-super-title">Harga super hari ini</h2>
                  <button
                    className="text-link"
                    type="button"
                    onClick={() => openPromoSection('special')}
                  >
                    Semua promo
                    <ArrowRight size={14} strokeWidth={1.75} aria-hidden="true" />
                  </button>
                </div>
                <StaggeredProductGrid
                  gridKey={`${branch.id}:home-super`}
                  products={superPriceProducts}
                  cart={cart}
                  availability={availability}
                  onAdd={onAdd}
                  onDec={onDec}
                  onSelectProduct={onSelectProduct}
                  skeletonCount={4}
                  loading={loading}
                />
              </section>
            ) : null}

            {loading || stapleProducts.length > 0 ? (
              <section className="section" aria-labelledby="home-staple-title">
                <div className="sec-head">
                  <h2 id="home-staple-title">Kebutuhan pokok pilihan</h2>
                  <button className="text-link" type="button" onClick={() => onCategory('Semua')}>
                    Lihat semua
                    <ArrowRight size={14} strokeWidth={1.75} aria-hidden="true" />
                  </button>
                </div>
                <StaggeredProductGrid
                  gridKey={`${branch.id}:home-staples`}
                  products={stapleProducts}
                  cart={cart}
                  availability={availability}
                  onAdd={onAdd}
                  onDec={onDec}
                  onSelectProduct={onSelectProduct}
                  skeletonCount={4}
                  loading={loading}
                />
              </section>
            ) : null}

            {loading || freshMorningProducts.length > 0 ? (
              <section className="section" aria-labelledby="home-fresh-title">
                <div className="sec-head">
                  <h2 id="home-fresh-title">Segar setiap pagi</h2>
                  <button
                    className="text-link"
                    type="button"
                    onClick={() => onCategory('Buah Segar')}
                  >
                    Lihat semua
                    <ArrowRight size={14} strokeWidth={1.75} aria-hidden="true" />
                  </button>
                </div>
                <StaggeredProductGrid
                  gridKey={`${branch.id}:home-fresh`}
                  products={freshMorningProducts}
                  cart={cart}
                  availability={availability}
                  onAdd={onAdd}
                  onDec={onDec}
                  onSelectProduct={onSelectProduct}
                  skeletonCount={4}
                  loading={loading}
                />
              </section>
            ) : null}
          </>
        )}

        <section className="assurance" aria-label="Jaminan mutu">
          <span className="assurance-ico">
            <ShieldCheck size={19} strokeWidth={1.75} aria-hidden="true" />
          </span>
          <div>
            <strong>Garansi 100% segar hari ini</strong>
            <p>
              Sayur dan buah dipilih setiap pagi di cabang {branch.city}. Ganti baru jika tidak
              segar.
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}
