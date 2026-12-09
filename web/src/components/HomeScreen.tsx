import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Bell,
  ChevronDown,
  ChevronRight,
  Clock,
  Heart,
  MapPin,
  QrCode,
  ScanBarcode,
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
import { CATEGORY_ASSETS } from '../lib/assets';
import { discountPercent, money } from '../lib/format';
import { quick, smooth, spring, tap } from '../lib/motion';
import type { SessionMember } from '../lib/session';
import { useMemberStore } from '../state/MemberStore';
import type { SavedAddress } from '../features/user-settings/schema';
import type { Fulfillment, Screen } from '../types';
import ProductCard from './ProductCard';
import type { PromoTab } from './PromoScreen';
import StaggeredProductGrid from './StaggeredProductGrid';

interface OfficialCategory {
  key: string;
  label: string;
  subtitle: string;
  imageSrc: string;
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
  Sembako: 'Beras & minyak',
  'Buah Segar': 'Segar harian',
};

const OFFICIAL_CATEGORIES: OfficialCategory[] = PRODUCT_CATEGORIES.map(({ code, name, label }) => ({
  key: name,
  label,
  subtitle: SPOTLIGHT_SUBTITLES[label] ?? 'Pilihan harian',
  imageSrc: CATEGORY_ASSETS[code],
  spotlight: label === 'Sembako' || label === 'Buah Segar',
}));

type StickyOpacityStep = 0 | 0.25 | 0.5 | 0.75 | 1;

function getStickyOpacityStep(scrollY: number): StickyOpacityStep {
  if (scrollY <= 0) return 0;
  if (scrollY <= 10) return 0.25;
  if (scrollY <= 20) return 0.5;
  if (scrollY <= 30) return 0.75;
  return 1;
}

interface HomeScreenProps {
  branch: Branch;
  fulfillment: Fulfillment;
  shoppingMethodConfirmed?: boolean;
  primaryAddress?: SavedAddress | null;
  products?: readonly Product[];
  loading?: boolean;
  error?: string | null;
  onRetry?: () => void;
  cart: Record<string, number>;
  availability: Record<string, boolean>;
  savedIds: ReadonlySet<string>;
  savedCount: number;
  unreadNoticeCount: number;
  searchQuery?: string;
  member: SessionMember | null;
  onAdd: (id: string) => void;
  onDec: (id: string) => void;
  onToggleSave: (product: Product) => void;
  onSelectProduct?: (product: Product) => void;
  onOpenBranch?: () => void;
  onOpenSearch?: () => void;
  onOpenScan?: () => void;
  onOpenFavorites?: () => void;
  onOpenNotices?: () => void;
  onOpenMember: () => void;
  onOpenMembership?: () => void;
  onOpenMissions?: () => void;
  onOpenPoints?: () => void;
  onOpenVouchers?: () => void;
  onLogin: () => void;
  onNavigate: (screen: Screen) => void;
  onOpenPromoTab?: (tab: PromoTab) => void;
  onCategory: (category: string) => void;
  tourHighlight?: 'header' | 'loyalty' | 'promo' | null;
}

export default function HomeScreen({
  branch,
  fulfillment,
  shoppingMethodConfirmed = false,
  primaryAddress = null,
  products = [],
  loading = false,
  error = null,
  onRetry,
  cart,
  availability,
  savedIds,
  savedCount,
  unreadNoticeCount,
  searchQuery = '',
  member,
  onAdd,
  onDec,
  onToggleSave,
  onSelectProduct,
  onOpenBranch,
  onOpenSearch,
  onOpenScan,
  onOpenFavorites,
  onOpenNotices,
  onOpenMember,
  onOpenMembership,
  onOpenMissions,
  onOpenPoints,
  onOpenVouchers,
  onLogin,
  onNavigate,
  onOpenPromoTab,
  onCategory,
  tourHighlight = null,
}: HomeScreenProps) {
  const store = useMemberStore();
  const [activeStage, setActiveStage] = useState<HomeStageId>('untukmu');
  const [placeholderIndex, setPlaceholderIndex] = useState(0);
  const [stickyOpacity, setStickyOpacity] = useState<StickyOpacityStep>(0);

  const mainRef = useRef<HTMLElement | null>(null);

  const theme = HOME_STAGE_THEMES[activeStage];
  const branchStatus = getBranchOperationalStatus(branch);
  const isRedStage = activeStage === 'harga-super';

  useEffect(() => {
    const timer = window.setInterval(() => {
      setPlaceholderIndex((current) => (current + 1) % SEARCH_PLACEHOLDERS.length);
    }, 3200);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    let raf = 0;

    const findScrollParent = (node: HTMLElement | null): HTMLElement | null => {
      let current = node?.parentElement ?? null;
      while (current && current !== document.body && current !== document.documentElement) {
        const overflowY = window.getComputedStyle(current).overflowY;
        if (overflowY === 'auto' || overflowY === 'scroll') {
          return current;
        }
        current = current.parentElement;
      }
      return null;
    };

    const scrollContainer = findScrollParent(mainRef.current);

    const getScrollY = () =>
      Math.max(
        window.scrollY || 0,
        document.documentElement.scrollTop || 0,
        document.body.scrollTop || 0,
        mainRef.current?.scrollTop || 0,
        scrollContainer?.scrollTop || 0,
      );

    const syncOpacity = () => {
      raf = 0;
      const nextStep = getStickyOpacityStep(getScrollY());
      setStickyOpacity((current) => (current === nextStep ? current : nextStep));
    };

    const onScroll = () => {
      if (raf) return;
      raf = window.requestAnimationFrame(syncOpacity);
    };

    syncOpacity();
    window.addEventListener('scroll', onScroll, { passive: true });
    scrollContainer?.addEventListener('scroll', onScroll, { passive: true });

    return () => {
      if (raf) window.cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onScroll);
      scrollContainer?.removeEventListener('scroll', onScroll);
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
    const discounted = products.filter((item) => item.price < item.base);
    if (discounted.length >= 4) return discounted.slice(0, 4);
    const seen = new Set(discounted.map((item) => item.id));
    const fallback = products.filter((item) => !seen.has(item.id));
    return [...discounted, ...fallback].slice(0, 4);
  }, [activeStage, products]);

  const getMiniCardRibbon = (item: Product, index: number): string => {
    const pct = discountPercent(item);

    if (activeStage === 'segar-hari-ini') {
      return theme.miniCardRibbons[index] ?? 'Segar Pagi';
    }

    if (activeStage === 'harga-super' || activeStage === 'untukmu') {
      return pct > 0 ? `Diskon ${pct}%` : (theme.miniCardRibbons[index] ?? 'Hemat 12%');
    }

    return pct > 0 ? `Hemat ${pct}%` : (theme.miniCardRibbons[index] ?? 'Brand Resmi');
  };

  const superPriceProducts = useMemo(
    () => products.filter((item) => item.price < item.base).slice(0, 8),
    [products],
  );
  const stapleProducts = useMemo(() => {
    const staples = products.filter(
      (item) => item.catLabel === 'Sembako' || item.catLabel === 'Susu & Minum',
    );
    return (staples.length >= 6 ? staples : products).slice(0, 6);
  }, [products]);
  const freshMorningProducts = useMemo(() => {
    const fresh = products.filter(
      (item) => item.catLabel === 'Buah Segar' || item.catLabel === 'Sayuran',
    );
    return (fresh.length >= 6 ? fresh : products.slice(6)).slice(0, 6);
  }, [products]);

  const spotlightCats = OFFICIAL_CATEGORIES.filter((cat) => cat.spotlight);
  const compactCats = OFFICIAL_CATEGORIES.filter((cat) => !cat.spotlight);
  const activePlaceholder = SEARCH_PLACEHOLDERS[placeholderIndex] ?? SEARCH_PLACEHOLDERS[0] ?? '';
  const trimmedSearchQuery = searchQuery.trim();
  const stickyInteractive = stickyOpacity >= 0.5;
  const headerBadgeTone = isRedStage ? 'fstage-icon-badge--gold' : 'fstage-icon-badge--promo';
  const headerBtnClass = `fstage-icon-btn${theme.isLightStage ? ' fstage-icon-btn--on-light' : ''}`;

  const openPromoSection = (tab: PromoTab) => {
    if (onOpenPromoTab) {
      onOpenPromoTab(tab);
      return;
    }
    onNavigate('promo');
  };

  const renderSearchBar = (ariaLabel: string, variant: 'top' | 'sticky') => (
    <motion.button
      type="button"
      className={`fstage-search-oval${variant === 'sticky' ? ' fstage-search-oval--sticky' : ''}`}
      onClick={onOpenSearch ?? (() => onNavigate('search'))}
      aria-label={ariaLabel}
      whileTap={tap}
      transition={quick}
    >
      <Search className="fstage-search-ico" size={16} strokeWidth={1.75} aria-hidden="true" />
      <span className="fstage-search-ticker">
        {trimmedSearchQuery ? (
          <span className="fstage-search-value">{trimmedSearchQuery}</span>
        ) : (
          <AnimatePresence initial={false}>
            <motion.span
              key={activePlaceholder}
              className="fstage-search-placeholder"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={smooth}
            >
              {activePlaceholder}
            </motion.span>
          </AnimatePresence>
        )}
      </span>
    </motion.button>
  );

  return (
    <main className="app-main" ref={mainRef}>
      {/* Progressive 5-Step Sticky White Search Bar (Home Only) */}
      <div
        className="fstage-sticky-bar"
        style={{
          opacity: stickyOpacity,
          pointerEvents: stickyInteractive ? 'auto' : 'none',
          boxShadow:
            stickyOpacity > 0
              ? `0 4px 16px rgba(28, 25, 23, ${(0.08 * stickyOpacity).toFixed(4)})`
              : 'none',
        }}
        aria-hidden={!stickyInteractive}
        inert={!stickyInteractive}
      >
        <div className="fstage-sticky-inner">
          {renderSearchBar('Cari produk cepat di cabang aktif', 'sticky')}
          <motion.button
            type="button"
            className="fstage-sticky-bell"
            onClick={onOpenNotices}
            aria-label={
              unreadNoticeCount > 0
                ? `Buka notifikasi, ${unreadNoticeCount} belum dibaca`
                : 'Buka notifikasi'
            }
            whileTap={tap}
            transition={quick}
          >
            <Bell size={20} strokeWidth={1.75} aria-hidden="true" />
            {unreadNoticeCount > 0 ? (
              <span className="fstage-icon-badge fstage-icon-badge--promo tabular-num">
                {unreadNoticeCount > 9 ? '9+' : unreadNoticeCount}
              </span>
            ) : null}
          </motion.button>
        </div>
      </div>

      <section className="fstage" aria-label="Panggung utama Fresh Swalayan">
        {/* Band 1: Clean Sky / Gradient Area (Location + Bell, Search + Scan + Saved, Glass Wallet, 4 Sub-Tabs) */}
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
                className={`fstage-loc-btn${tourHighlight === 'header' ? ' is-tour-focus' : ''}`}
                onClick={onOpenBranch}
                aria-label={`Ubah cara belanja dan lokasi, ${branch.name}, ${branchStatus.label} ${branchStatus.hoursLabel}`}
              >
                <span className="fstage-loc-pin" aria-hidden="true">
                  <MapPin size={18} strokeWidth={1.75} />
                </span>
                <span className="fstage-loc-copy">
                  <span className="fstage-loc-eyebrow">
                    {!shoppingMethodConfirmed
                      ? 'Belanja dari gerai:'
                      : fulfillment === 'delivery'
                        ? 'Pesan antar ke:'
                        : 'Ambil di toko:'}
                  </span>
                  <span className="fstage-loc-name">
                    <span>
                      {shoppingMethodConfirmed && fulfillment === 'delivery' && primaryAddress
                        ? primaryAddress.label
                        : branch.name}
                    </span>
                    <ChevronDown size={15} strokeWidth={1.75} aria-hidden="true" />
                  </span>
                  <span className="fstage-loc-address">
                    {shoppingMethodConfirmed && fulfillment === 'delivery' && primaryAddress
                      ? `${primaryAddress.streetDetail}, ${primaryAddress.city}`
                      : branch.address}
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

              <motion.button
                type="button"
                className={headerBtnClass}
                onClick={onOpenNotices}
                aria-label={
                  unreadNoticeCount > 0
                    ? `Buka notifikasi, ${unreadNoticeCount} belum dibaca`
                    : 'Buka notifikasi'
                }
                whileTap={tap}
                transition={quick}
              >
                <Bell size={20} strokeWidth={1.75} aria-hidden="true" />
                {unreadNoticeCount > 0 ? (
                  <span className={`fstage-icon-badge ${headerBadgeTone} tabular-num`}>
                    {unreadNoticeCount > 9 ? '9+' : unreadNoticeCount}
                  </span>
                ) : null}
              </motion.button>
            </header>

            <div className="fstage-search-row">
              <div className="fstage-search-slot">
                {renderSearchBar('Cari produk di cabang aktif', 'top')}
              </div>

              <motion.button
                type="button"
                className={headerBtnClass}
                onClick={onOpenScan}
                aria-label="Pindai barcode produk"
                title="Pindai produk"
                whileTap={tap}
                transition={quick}
              >
                <ScanBarcode size={20} strokeWidth={1.75} aria-hidden="true" />
              </motion.button>

              <motion.button
                type="button"
                className={headerBtnClass}
                onClick={onOpenFavorites}
                aria-label={
                  savedCount > 0
                    ? `Buka produk disimpan, ${savedCount} produk`
                    : 'Buka produk disimpan'
                }
                title="Produk disimpan"
                whileTap={tap}
                transition={quick}
              >
                <Heart size={20} strokeWidth={1.75} aria-hidden="true" />
                {savedCount > 0 ? (
                  <span className={`fstage-icon-badge ${headerBadgeTone} tabular-num`}>
                    {savedCount > 9 ? '9+' : savedCount}
                  </span>
                ) : null}
              </motion.button>
            </div>

            <section
              className={`fwallet-card${tourHighlight === 'loyalty' ? ' is-tour-focus' : ''}`}
              aria-label="Ringkasan member dan pintasan cepat"
            >
              <div className="fwallet-top">
                <span className="fwallet-greeting">
                  Hai, {member ? store.user.fullName : 'Member Fresh'}
                </span>
                {member ? (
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
                ) : (
                  <button type="button" className="fwallet-guest-btn" onClick={onLogin}>
                    Masuk / Daftar
                  </button>
                )}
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
            </button>
          </div>

          <div className="fcat-wrap">
            <div className="fcat-spot-grid">
              {spotlightCats.map(({ key, label, subtitle, imageSrc }) => (
                <button
                  key={key}
                  type="button"
                  className="fcat-spot-card"
                  onClick={() => onCategory(key)}
                  aria-label={`Kategori ${label}`}
                >
                  <span className="fcat-ico-box fcat-ico-box--spot">
                    <img
                      src={imageSrc}
                      alt=""
                      width={48}
                      height={48}
                      loading="lazy"
                      decoding="async"
                      className="fcat-img fcat-img--spot"
                    />
                  </span>
                  <span className="fcat-spot-copy">
                    <span className="fcat-spot-name">{label}</span>
                    <span className="fcat-spot-sub">{subtitle}</span>
                  </span>
                </button>
              ))}
            </div>

            <div className="fcat-compact-grid">
              {compactCats.map(({ key, label, imageSrc }) => (
                <button
                  key={key}
                  type="button"
                  className="fcat-compact-card"
                  onClick={() => onCategory(key)}
                  aria-label={`Kategori ${label}`}
                >
                  <span className="fcat-ico-box fcat-ico-box--compact">
                    <img
                      src={imageSrc}
                      alt=""
                      width={40}
                      height={40}
                      loading="lazy"
                      decoding="async"
                      className="fcat-img fcat-img--compact"
                    />
                  </span>
                  <span className="fcat-compact-label">{label}</span>
                </button>
              ))}
            </div>

            <div className="fcat-desktop-grid">
              {OFFICIAL_CATEGORIES.map(({ key, label, imageSrc }) => (
                <button
                  key={key}
                  type="button"
                  className="fcat-desktop-card"
                  onClick={() => onCategory(key)}
                  aria-label={`Kategori ${label}`}
                >
                  <span className="fcat-ico-box fcat-ico-box--spot">
                    <img
                      src={imageSrc}
                      alt=""
                      width={48}
                      height={48}
                      loading="lazy"
                      decoding="async"
                      className="fcat-img fcat-img--spot"
                    />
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
                  </button>
                </div>

                {loading && superPriceProducts.length === 0 ? (
                  <div
                    className="p-rail no-scrollbar"
                    role="status"
                    aria-label="Memuat promo hari ini"
                  >
                    {[0, 1, 2, 3].map((idx) => (
                      <div className="p-rail-item" key={idx} aria-hidden="true">
                        <div className="p-card p-card-skeleton">
                          <div className="p-card-top">
                            <div className="p-media p-sk-media" />
                            <span className="sk sk-line sk-w-90" />
                            <span className="sk sk-line sk-w-60" />
                          </div>
                          <div className="p-card-bottom">
                            <span className="sk sk-line sk-w-40" />
                            <span className="sk sk-btn" />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="p-rail no-scrollbar">
                    {superPriceProducts.map((product) => (
                      <div key={product.id} className="p-rail-item">
                        <ProductCard
                          product={product}
                          qty={cart[product.id] ?? 0}
                          soldOut={availability[product.id] === false}
                          isSaved={savedIds.has(product.id)}
                          onAdd={onAdd}
                          onDec={onDec}
                          onSelect={onSelectProduct}
                          onToggleSave={onToggleSave}
                        />
                      </div>
                    ))}
                  </div>
                )}
              </section>
            ) : null}

            {loading || stapleProducts.length > 0 ? (
              <section className="section" aria-labelledby="home-staple-title">
                <div className="sec-head">
                  <h2 id="home-staple-title">Kebutuhan pokok pilihan</h2>
                  <button className="text-link" type="button" onClick={() => onCategory('Semua')}>
                    Lihat semua
                  </button>
                </div>
                <StaggeredProductGrid
                  gridKey={`${branch.id}:home-staples`}
                  products={stapleProducts}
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
                  </button>
                </div>
                <StaggeredProductGrid
                  gridKey={`${branch.id}:home-fresh`}
                  products={freshMorningProducts}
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
