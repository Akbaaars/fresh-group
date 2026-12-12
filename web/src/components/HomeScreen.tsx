import { useEffect, useMemo, useRef, useState, type RefObject } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Bell,
  ChevronDown,
  ChevronRight,
  Clock,
  Heart,
  MapPin,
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
  type StageMiniCardItem,
} from '../config/homeStages';
import { getBranchOperationalStatus } from '../core/branch-logic';
import type { Branch, Product } from '../data/seed';
import { fetchPublicBanners } from '../lib/api';
import { PRODUCT_CATEGORIES } from '../data/product-catalog';
import { CATEGORY_ASSETS } from '../lib/assets';
import { money } from '../lib/format';
import { quick, tap } from '../lib/motion';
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

interface HomeBannerSlide {
  id: string;
  title: string;
  imageSrc: string;
  actionType: 'special' | 'voucher' | 'points' | 'fresh' | 'belanja' | 'checkout';
}

const HOME_PROMO_BANNERS: readonly HomeBannerSlide[] = [
  {
    id: 'banner-untukmu',
    title: 'Promo pilihan untukmu di Fresh Swalayan',
    imageSrc: '/assets/banners/banner-untukmu.webp',
    actionType: 'special',
  },
  {
    id: 'banner-harga-super',
    title: 'Harga super hemat kebutuhan pokok harian',
    imageSrc: '/assets/banners/banner-harga-super.webp',
    actionType: 'special',
  },
  {
    id: 'banner-brand-pilihan',
    title: 'Bonus poin dan promo khusus brand pilihan',
    imageSrc: '/assets/banners/banner-brand-pilihan.webp',
    actionType: 'points',
  },
  {
    id: 'banner-segar-hari-ini',
    title: 'Buah dan sayur segar dipetik setiap pagi',
    imageSrc: '/assets/banners/banner-segar-hari-ini.webp',
    actionType: 'fresh',
  },
];

interface FolderTabCurveOverlayProps {
  containerRef: RefObject<HTMLDivElement | null>;
  activeButtonRef: RefObject<HTMLButtonElement | null>;
  activeKey: string;
  variant: HomeStageId | 'sticky';
}

interface MeasuredTabBounds {
  w: number;
  h: number;
  x1: number;
  x2: number;
}

function FolderTabCurveOverlay({
  containerRef,
  activeButtonRef,
  activeKey,
  variant,
}: FolderTabCurveOverlayProps) {
  const [bounds, setBounds] = useState<MeasuredTabBounds | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    const activeBtn = activeButtonRef.current;
    if (!container || !activeBtn) return;

    const measure = () => {
      const cRect = container.getBoundingClientRect();
      const bRect = activeBtn.getBoundingClientRect();
      const w = Math.round(cRect.width * 10) / 10;
      const h = Math.round(cRect.height * 10) / 10;
      if (w <= 0 || h <= 0) return;
      const x1 = Math.max(0, Math.round((bRect.left - cRect.left) * 10) / 10);
      const x2 = Math.min(w, Math.round((bRect.right - cRect.left) * 10) / 10);
      setBounds((prev) =>
        prev && prev.w === w && prev.h === h && prev.x1 === x1 && prev.x2 === x2
          ? prev
          : { w, h, x1, x2 },
      );
    };

    const rafId = window.requestAnimationFrame(measure);
    const observer =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => {
            measure();
          })
        : null;

    observer?.observe(container);
    observer?.observe(activeBtn);
    window.addEventListener('resize', measure, { passive: true });

    return () => {
      window.cancelAnimationFrame(rafId);
      observer?.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [containerRef, activeButtonRef, activeKey]);

  if (!bounds) return null;

  const { w, h, x1, x2 } = bounds;
  const yBottom = h - 0.75;
  const yTop = 1;
  const rt = Math.min(12, Math.max(0, (x2 - x1) / 2));
  const rbL = Math.min(9, Math.max(0, x1));
  const rbR = Math.min(9, Math.max(0, w - x2));

  const strokePath = [
    `M 0 ${yBottom}`,
    `L ${x1 - rbL} ${yBottom}`,
    `Q ${x1} ${yBottom} ${x1} ${yBottom - rbL}`,
    `L ${x1} ${yTop + rt}`,
    `Q ${x1} ${yTop} ${x1 + rt} ${yTop}`,
    `L ${x2 - rt} ${yTop}`,
    `Q ${x2} ${yTop} ${x2} ${yTop + rt}`,
    `L ${x2} ${yBottom - rbR}`,
    `Q ${x2} ${yBottom} ${x2 + rbR} ${yBottom}`,
    `L ${w} ${yBottom}`,
  ].join(' ');

  const fillPath = [
    `M ${x1 - rbL} ${h}`,
    `L ${x1 - rbL} ${yBottom}`,
    `Q ${x1} ${yBottom} ${x1} ${yBottom - rbL}`,
    `L ${x1} ${yTop + rt}`,
    `Q ${x1} ${yTop} ${x1 + rt} ${yTop}`,
    `L ${x2 - rt} ${yTop}`,
    `Q ${x2} ${yTop} ${x2} ${yTop + rt}`,
    `L ${x2} ${yBottom - rbR}`,
    `Q ${x2} ${yBottom} ${x2 + rbR} ${yBottom}`,
    `L ${x2 + rbR} ${h}`,
    'Z',
  ].join(' ');

  const isDarkStage = variant === 'harga-super' || variant === 'brand-pilihan';
  const isLightSkyStage = variant === 'segar-hari-ini';
  const strokeColor = isDarkStage
    ? 'rgba(255, 255, 255, 0.78)'
    : isLightSkyStage
      ? 'rgba(255, 255, 255, 0.92)'
      : 'var(--border-strong)';
  const gradId = `fstage-tab-fill-${variant}`;

  return (
    <svg aria-hidden="true" className="fstage-tab-curve-svg" viewBox={`0 0 ${w} ${h}`}>
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
          {isDarkStage ? (
            <>
              <stop offset="0%" stopColor="var(--bg-canvas)" stopOpacity="0.22" />
              <stop offset="75%" stopColor="var(--bg-canvas)" stopOpacity="0.06" />
              <stop offset="100%" stopColor="var(--bg-canvas)" stopOpacity="0" />
            </>
          ) : isLightSkyStage ? (
            <>
              <stop offset="0%" stopColor="var(--bg-canvas)" stopOpacity="0.65" />
              <stop offset="80%" stopColor="var(--bg-canvas)" stopOpacity="0.46" />
              <stop offset="100%" stopColor="var(--bg-canvas)" stopOpacity="0.26" />
            </>
          ) : (
            <>
              <stop offset="0%" stopColor="var(--fresh-50)" stopOpacity="0.92" />
              <stop offset="72%" stopColor="var(--bg-canvas)" stopOpacity="0.96" />
              <stop offset="100%" stopColor="var(--bg-canvas)" stopOpacity="1" />
            </>
          )}
        </linearGradient>
      </defs>
      <path d={fillPath} fill={`url(#${gradId})`} stroke="none" />
      <path
        d={strokePath}
        fill="none"
        stroke={strokeColor}
        strokeWidth={1.25}
        strokeLinecap="square"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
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
  const [courierPlayKey, setCourierPlayKey] = useState(0);
  const [placeholderIndex, setPlaceholderIndex] = useState(0);
  const [stickySearchActive, setStickySearchActive] = useState(false);
  const [stickyTabsActive, setStickyTabsActive] = useState(false);
  const [activeBannerIdx, setActiveBannerIdx] = useState(0);
  const [cmsBanners, setCmsBanners] = useState<HomeBannerSlide[] | null>(null);
  const bannerSlides: readonly HomeBannerSlide[] =
    cmsBanners && cmsBanners.length > 0 ? cmsBanners : HOME_PROMO_BANNERS;
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false,
  );

  const mainRef = useRef<HTMLElement | null>(null);
  const searchRowRef = useRef<HTMLDivElement | null>(null);
  const tabsRowRef = useRef<HTMLDivElement | null>(null);
  const activeStageBtnRef = useRef<HTMLButtonElement | null>(null);
  const stickySearchWrapRef = useRef<HTMLDivElement | null>(null);
  const stickyTabsWrapRef = useRef<HTMLDivElement | null>(null);
  const activeStickyBtnRef = useRef<HTMLButtonElement | null>(null);
  const bannerTrackRef = useRef<HTMLDivElement | null>(null);
  const bannerAutoStopRef = useRef(false);

  const theme = HOME_STAGE_THEMES[activeStage];
  const branchStatus = getBranchOperationalStatus(branch);
  const isRedStage = activeStage === 'harga-super';
  const pointsDisplay = member ? store.pointsBalance.toLocaleString('id-ID') : '0';
  const missionDisplay = `${member ? store.missions.completedStamps : 0}/${store.missions.totalStamps}`;

  const handleStageSelect = (stageId: HomeStageId) => {
    setActiveStage(stageId);
    if (stageId === 'untukmu') {
      setCourierPlayKey((current) => current + 1);
    }
  };

  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const syncMotion = () => setPrefersReducedMotion(query.matches);
    query.addEventListener('change', syncMotion);
    return () => query.removeEventListener('change', syncMotion);
  }, []);

  /* Rolling placeholder: 1500ms tahan + 500ms transisi vertikal (total 2000ms) */
  useEffect(() => {
    if (prefersReducedMotion) return;
    const timer = window.setInterval(() => {
      setPlaceholderIndex((current) => (current + 1) % SEARCH_PLACEHOLDERS.length);
    }, 2000);
    return () => window.clearInterval(timer);
  }, [prefersReducedMotion]);

  useEffect(() => {
    let active = true;
    void fetchPublicBanners()
      .then((res) => {
        if (!active) return;
        const mapped: HomeBannerSlide[] = res.banners
          .filter((b) => b.image_url.trim().length > 0)
          .sort((a, b) => a.sort_order - b.sort_order)
          .map((b) => ({
            id: b.id,
            title: b.title,
            imageSrc: b.image_url,
            actionType:
              b.target_path === '/checkout'
                ? 'checkout'
                : b.target_path === '/belanja'
                  ? 'belanja'
                  : b.target_path === '/voucher'
                    ? 'voucher'
                    : 'special',
          }));
        if (mapped.length > 0) {
          setCmsBanners(mapped);
          setActiveBannerIdx(0);
        }
      })
      .catch(() => {
        // Fallback ke HOME_PROMO_BANNERS jika API banner tidak tersedia
      });
    return () => {
      active = false;
    };
  }, []);

  /* Auto-scroll carousel 3000ms — otomatis berhenti saat disentuh */
  useEffect(() => {
    if (prefersReducedMotion || bannerSlides.length <= 1) return;
    const timer = window.setInterval(() => {
      if (bannerAutoStopRef.current) return;
      setActiveBannerIdx((current) => {
        const next = (current + 1) % bannerSlides.length;
        const track = bannerTrackRef.current;
        const slideEl = track?.children[next] as HTMLElement | undefined;
        if (track && slideEl) {
          track.scrollTo({ left: slideEl.offsetLeft, behavior: 'smooth' });
        }
        return next;
      });
    }, 3000);
    return () => window.clearInterval(timer);
  }, [prefersReducedMotion, bannerSlides.length]);

  useEffect(() => {
    let raf = 0;
    let initialSearchTop = 64;
    const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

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

    const syncStickyHeader = () => {
      raf = 0;
      const scrollY = getScrollY();
      const prefersReduced = reducedMotionQuery.matches;

      const searchRowEl = searchRowRef.current;
      const tabsRowEl = tabsRowRef.current;
      const stickySearchEl = stickySearchWrapRef.current;
      const stickyTabsEl = stickyTabsWrapRef.current;

      if (searchRowEl) {
        const rectTop = searchRowEl.getBoundingClientRect().top;
        if (scrollY <= 0 && rectTop > 0) {
          initialSearchTop = rectTop;
        }
      }

      const searchTop = searchRowEl
        ? searchRowEl.getBoundingClientRect().top
        : initialSearchTop - scrollY;
      const rawSearchP =
        scrollY <= 0
          ? 0
          : Math.min(
              1,
              Math.max(0, (initialSearchTop - searchTop) / Math.max(40, initialSearchTop)),
            );
      const searchP = prefersReduced ? (rawSearchP >= 0.45 ? 1 : 0) : rawSearchP;

      const searchH = stickySearchEl?.offsetHeight || 52;
      const tabsTop = tabsRowEl ? tabsRowEl.getBoundingClientRect().top : searchH + 60;
      const rawTabsP =
        tabsTop > searchH + 10 ? 0 : Math.min(1, Math.max(0, (searchH + 10 - tabsTop) / 36));
      const tabsP = prefersReduced ? (rawTabsP >= 0.45 ? 1 : 0) : rawTabsP;

      const nextSearchActive = searchP >= 0.45;
      const nextTabsActive = tabsP >= 0.45;

      if (stickySearchEl) {
        stickySearchEl.style.opacity = String(searchP);
        stickySearchEl.style.transform = prefersReduced
          ? 'none'
          : `translate3d(0, ${(1 - searchP) * -8}px, 0)`;
        stickySearchEl.style.pointerEvents = nextSearchActive ? 'auto' : 'none';
        stickySearchEl.style.boxShadow =
          searchP > 0 && tabsP <= 0.2
            ? `0 2px 10px rgba(28, 25, 23, ${(0.06 * searchP).toFixed(4)})`
            : 'none';
      }

      if (stickyTabsEl) {
        stickyTabsEl.style.opacity = String(tabsP);
        stickyTabsEl.style.transform = prefersReduced
          ? 'none'
          : `translate3d(0, ${(1 - tabsP) * -100}%, 0)`;
        stickyTabsEl.style.pointerEvents = nextTabsActive ? 'auto' : 'none';
      }

      setStickySearchActive((current) =>
        current === nextSearchActive ? current : nextSearchActive,
      );
      setStickyTabsActive((current) => (current === nextTabsActive ? current : nextTabsActive));
    };

    const onScroll = () => {
      if (raf) return;
      raf = window.requestAnimationFrame(syncStickyHeader);
    };

    const observer =
      typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver(
            () => {
              onScroll();
            },
            { threshold: [0, 0.25, 0.5, 0.75, 1], rootMargin: '-52px 0px 0px 0px' },
          )
        : null;

    if (observer) {
      if (searchRowRef.current) observer.observe(searchRowRef.current);
      if (tabsRowRef.current) observer.observe(tabsRowRef.current);
    }

    syncStickyHeader();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    scrollContainer?.addEventListener('scroll', onScroll, { passive: true });

    return () => {
      if (raf) window.cancelAnimationFrame(raf);
      observer?.disconnect();
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      scrollContainer?.removeEventListener('scroll', onScroll);
    };
  }, []);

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
  const headerBadgeTone = isRedStage ? 'fstage-icon-badge--gold' : 'fstage-icon-badge--promo';
  const headerBtnClass = `fstage-icon-btn fstage-icon-btn--box${theme.isLightStage ? ' fstage-icon-btn--on-light' : ''}`;

  const openPromoSection = (tab: PromoTab) => {
    if (onOpenPromoTab) {
      onOpenPromoTab(tab);
      return;
    }
    onNavigate('promo');
  };

  const handleMiniCardClick = (card: StageMiniCardItem) => {
    if (card.targetCategory) {
      onCategory(card.targetCategory);
      return;
    }
    openPromoSection(card.targetPromoTab ?? 'special');
  };

  const triggerBannerAction = (action: HomeBannerSlide['actionType']) => {
    if (action === 'voucher') {
      if (onOpenVouchers) {
        onOpenVouchers();
        return;
      }
      openPromoSection('voucher');
      return;
    }
    if (action === 'points') {
      if (onOpenPoints) {
        onOpenPoints();
        return;
      }
      onOpenMember();
      return;
    }
    if (action === 'checkout') {
      onNavigate('checkout');
      return;
    }
    if (action === 'belanja') {
      onNavigate('belanja');
      return;
    }
    if (action === 'fresh') {
      onCategory('Buah Segar');
      return;
    }
    openPromoSection('special');
  };

  const stopBannerAuto = () => {
    bannerAutoStopRef.current = true;
  };

  const jumpToBanner = (index: number) => {
    bannerAutoStopRef.current = true;
    setActiveBannerIdx(index);
    const track = bannerTrackRef.current;
    const slideEl = track?.children[index] as HTMLElement | undefined;
    if (track && slideEl) {
      track.scrollTo({
        left: slideEl.offsetLeft,
        behavior: prefersReducedMotion ? 'auto' : 'smooth',
      });
    }
  };

  const handleBannerScroll = () => {
    const track = bannerTrackRef.current;
    if (!track) return;
    let closestIdx = 0;
    let smallestDiff = Number.POSITIVE_INFINITY;
    for (let i = 0; i < track.children.length; i += 1) {
      const el = track.children[i] as HTMLElement | undefined;
      if (!el) continue;
      const diff = Math.abs(el.offsetLeft - track.scrollLeft);
      if (diff < smallestDiff) {
        smallestDiff = diff;
        closestIdx = i;
      }
    }
    setActiveBannerIdx((current) => (current === closestIdx ? current : closestIdx));
  };

  const renderSearchBar = (ariaLabel: string, variant: 'top' | 'sticky') => (
    <motion.button
      type="button"
      className={`fstage-search-box${variant === 'sticky' ? ' fstage-search-box--sticky' : ''}`}
      onClick={onOpenSearch ?? (() => onNavigate('search'))}
      aria-label={ariaLabel}
      whileTap={tap}
      transition={quick}
    >
      <Search className="fstage-search-ico" size={18} strokeWidth={1.75} aria-hidden="true" />
      <span className="fstage-search-ticker">
        {trimmedSearchQuery ? (
          <span className="fstage-search-value">{trimmedSearchQuery}</span>
        ) : prefersReducedMotion ? (
          <span className="fstage-search-placeholder">{activePlaceholder}</span>
        ) : (
          <AnimatePresence mode="wait" initial={false}>
            <motion.span
              key={activePlaceholder}
              className="fstage-search-placeholder"
              initial={{ opacity: 0, y: '100%' }}
              animate={{ opacity: 1, y: '0%' }}
              exit={{ opacity: 0, y: '-100%' }}
              transition={{ duration: 0.24, ease: [0.2, 0, 0, 1] }}
            >
              {activePlaceholder}
            </motion.span>
          </AnimatePresence>
        )}
      </span>
    </motion.button>
  );

  return (
    <main className="app-main fhome-main" ref={mainRef}>
      {/* Sticky Overlay 2 Tahap: Baris 1 Cari + Lonceng, Baris 2 Folder Tab Kompak 4 Kolom */}
      <div className="fstage-sticky-bar">
        <div
          ref={stickySearchWrapRef}
          className={`fstage-sticky-search-row${stickySearchActive ? ' is-active' : ''}`}
          aria-hidden={!stickySearchActive}
          inert={!stickySearchActive}
        >
          <div className="fstage-sticky-inner">
            {renderSearchBar('Cari produk cepat di cabang aktif', 'sticky')}
            <motion.button
              type="button"
              className="fstage-sticky-bell"
              onClick={onOpenNotices}
              aria-label={
                unreadNoticeCount > 0
                  ? `Notifikasi, ${unreadNoticeCount} belum dibaca`
                  : 'Notifikasi'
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

        <div className="fstage-sticky-tabs-clip">
          <div
            ref={stickyTabsWrapRef}
            className={`fstage-sticky-tabs-row fstage-sticky-subtabs fstage-sticky-folder-bar${stickyTabsActive ? ' is-active' : ''}`}
            role="tablist"
            aria-label="Pintasan tema beranda"
            aria-hidden={!stickyTabsActive}
            inert={!stickyTabsActive}
          >
            <FolderTabCurveOverlay
              containerRef={stickyTabsWrapRef}
              activeButtonRef={activeStickyBtnRef}
              activeKey={activeStage}
              variant="sticky"
            />
            <div className="fstage-sticky-folder-grid">
              {HOME_STAGE_ORDER.map((stageId) => {
                const stageItem = HOME_STAGE_THEMES[stageId];
                const isActive = activeStage === stageId;
                return (
                  <button
                    key={`sticky-${stageId}`}
                    ref={isActive ? activeStickyBtnRef : undefined}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    className={`fstage-sticky-folder-tab${isActive ? ' is-active' : ''}`}
                    onClick={() => handleStageSelect(stageId)}
                  >
                    <img
                      src={stageItem.iconSrc}
                      alt=""
                      width={16}
                      height={16}
                      loading="lazy"
                      decoding="async"
                      className="fstage-sticky-folder-ico"
                    />
                    <span className="fstage-sticky-folder-lbl">{stageItem.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Kanvas Panggung Tunggal Tanpa Pita Putih Pemutus */}
      <section
        className={`fstage fstage-unified fstage-unified--${activeStage}${theme.isLightStage ? ' is-light-stage' : ''}`}
        aria-label="Panggung utama Fresh Swalayan"
      >
        <div className="fstage-unified-bg" aria-hidden="true">
          {theme.fullBgImage ? (
            <img
              key={activeStage}
              className="fstage-unified-bg-img"
              src={theme.fullBgImage}
              alt=""
              width={780}
              height={1040}
              loading="eager"
              decoding="async"
              fetchPriority="high"
            />
          ) : null}
        </div>

        <div className="app-container fstage-unified-inner">
          {/* Baris 1: Gerai & Notifikasi (Padat 3 baris) */}
          <header className="fstage-topbar fstage-topbar--compact">
            <button
              type="button"
              className={`fstage-loc-btn${theme.isLightStage ? ' is-on-light' : ''}${tourHighlight === 'header' ? ' is-tour-focus' : ''}`}
              onClick={onOpenBranch}
              aria-label={`Ubah cara belanja dan lokasi, ${branch.name}, ${branchStatus.label} ${branchStatus.hoursLabel}`}
            >
              <span className="fstage-loc-pin" aria-hidden="true">
                <MapPin size={17} strokeWidth={1.75} />
              </span>
              <span className="fstage-loc-copy">
                <span className="fstage-loc-eyebrow">
                  {!shoppingMethodConfirmed
                    ? 'Ambil di toko:'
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

            <nav
              className={`fstage-desktop-nav${theme.isLightStage ? ' is-on-light' : ''}`}
              aria-label="Navigasi utama"
            >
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
              className={`fstage-icon-btn fstage-bell-btn${theme.isLightStage ? ' fstage-icon-btn--on-light' : ''}`}
              onClick={onOpenNotices}
              aria-label="Notifikasi"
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

          {/* Baris 2: Kotak Pencarian 40px radius 8px + 2 Tombol Kotak 40x40px */}
          <div ref={searchRowRef} className="fstage-search-row fstage-search-row--compact">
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
              <ScanBarcode size={19} strokeWidth={1.75} aria-hidden="true" />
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
              <Heart size={19} strokeWidth={1.75} aria-hidden="true" />
              {savedCount > 0 ? (
                <span className={`fstage-icon-badge ${headerBadgeTone} tabular-num`}>
                  {savedCount > 9 ? '9+' : savedCount}
                </span>
              ) : null}
            </motion.button>
          </div>

          {/* Baris 3: Compact Loyalty Card (~84px) dengan Label di Atas + [Ikon Angka] di Bawah */}
          <section
            className={`fwallet-card fwallet-card--compact${tourHighlight === 'loyalty' ? ' is-tour-focus' : ''}`}
            aria-label="Ringkasan member dan pintasan cepat"
          >
            <div className="fwallet-top fwallet-top--glass">
              <span className="fwallet-greeting">
                Hai, {member ? store.user.fullName : 'Member Fresh'}
              </span>
              <div className="fwallet-top-right">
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
                      width={18}
                      height={18}
                      loading="eager"
                      decoding="async"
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
            </div>

            <div className="fwallet-metrics fwallet-metrics--dense">
              <button
                type="button"
                className="fwallet-metric-cell"
                onClick={onOpenPoints ?? onOpenMember}
                aria-label={`Fresh Poin, saldo ${pointsDisplay} poin`}
              >
                <span className="fwallet-metric-top-lbl">Fresh Poin</span>
                <span className="fwallet-metric-val-row">
                  <img
                    src="/assets/headers/coins-fresh-poin.webp"
                    alt=""
                    width={17}
                    height={17}
                    decoding="async"
                    className="fwallet-metric-sm-ico"
                  />
                  <strong className="fwallet-metric-num tabular-num">{pointsDisplay}</strong>
                </span>
              </button>

              <button
                type="button"
                className="fwallet-metric-cell"
                onClick={onOpenVouchers ?? (() => openPromoSection('voucher'))}
                aria-label={`Voucher, tersedia ${store.voucherCount} voucher`}
              >
                <span className="fwallet-metric-top-lbl">Voucher</span>
                <span className="fwallet-metric-val-row">
                  <img
                    src="/assets/headers/tickets-voucher.webp"
                    alt=""
                    width={17}
                    height={17}
                    decoding="async"
                    className="fwallet-metric-sm-ico"
                  />
                  <strong className="fwallet-metric-num tabular-num">{store.voucherCount}</strong>
                </span>
              </button>

              <button
                type="button"
                className="fwallet-metric-cell"
                onClick={onOpenMissions ?? (() => onNavigate('account'))}
                aria-label={`Misi belanja, ${missionDisplay} stempel`}
              >
                <span className="fwallet-metric-top-lbl">Misi</span>
                <span className="fwallet-metric-val-row">
                  <img
                    src="/assets/icon-misi-stamp.webp"
                    alt=""
                    width={17}
                    height={17}
                    decoding="async"
                    className="fwallet-metric-sm-ico"
                  />
                  <strong className="fwallet-metric-num tabular-num">{missionDisplay}</strong>
                </span>
              </button>

              <button
                type="button"
                className="fwallet-metric-cell"
                onClick={onOpenMember}
                aria-label="Pindai QR Member di kasir"
              >
                <span className="fwallet-metric-top-lbl">QR Member</span>
                <span className="fwallet-metric-val-row">
                  <img
                    src="/assets/icon-qr-member.webp"
                    alt=""
                    width={17}
                    height={17}
                    decoding="async"
                    className="fwallet-metric-sm-ico"
                  />
                  <strong className="fwallet-metric-num">Pindai</strong>
                </span>
              </button>
            </div>
          </section>
        </div>

        {/* 4 Folder Sub-Tab Tipis 1.25px, Simetris & Penuh Ujung-ke-Ujung */}
        <div
          ref={tabsRowRef}
          className={`fstage-tabs fstage-folder-tabs fstage-folder-tabs--${activeStage}`}
          role="tablist"
          aria-label="Tema promo beranda"
        >
          <FolderTabCurveOverlay
            containerRef={tabsRowRef}
            activeButtonRef={activeStageBtnRef}
            activeKey={activeStage}
            variant={activeStage}
          />
          <div className="fstage-folder-tabs-grid">
            {HOME_STAGE_ORDER.map((stageId) => {
              const stageItem = HOME_STAGE_THEMES[stageId];
              const isActive = activeStage === stageId;
              return (
                <button
                  key={stageId}
                  ref={isActive ? activeStageBtnRef : undefined}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  className={`fstage-folder-tab${isActive ? ' is-active' : ''}`}
                  onClick={() => handleStageSelect(stageId)}
                >
                  <img
                    className="fstage-folder-tab-ico"
                    src={stageItem.iconSrc}
                    alt=""
                    width={22}
                    height={22}
                    loading="eager"
                    decoding="async"
                    fetchPriority="high"
                  />
                  <span className="fstage-folder-tab-lbl">{stageItem.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Konten Unik Per Sub-Tab */}
        {activeStage === 'untukmu' ? (
          <div key={`courier-${courierPlayKey}`} className="fstage-courier-strip">
            <div className="app-container fstage-courier-inner">
              <div className="fstage-courier-copy">
                <p className="fstage-courier-text">
                  <span>Bebas Ongkir, Voucher Berlimpah,</span>
                  <span>Fresh Poin Terus Bertambah</span>
                </p>
              </div>
              <img
                src="/assets/courier-untukmu.webp"
                alt="Kurir pengantaran Fresh Swalayan"
                width={120}
                height={62}
                loading="eager"
                decoding="async"
                fetchPriority="high"
                className="fstage-courier-img"
              />
            </div>
          </div>
        ) : theme.wordmarkSrc && theme.miniCards ? (
          <div className="app-container fstage-promo-body">
            <div className="fstage-wordmark-wrap">
              <img
                src={theme.wordmarkSrc}
                alt={theme.wordmarkAlt ?? theme.label}
                height={theme.wordmarkHeight ?? 46}
                loading="eager"
                decoding="async"
                fetchPriority="high"
                className={`fstage-wordmark-img fstage-wordmark-img--${activeStage}`}
              />
            </div>

            <div className="fstage-pastel-grid">
              {theme.miniCards.map((card) => (
                <button
                  key={card.id}
                  type="button"
                  className={`fstage-pastel-card fstage-pastel-card--${theme.miniCardVariant ?? 'super'}`}
                  onClick={() => handleMiniCardClick(card)}
                  aria-label={`${card.title}, ${card.ribbon}`}
                >
                  <span className="fstage-pastel-title">{card.title}</span>
                  <span className="fstage-pastel-media">
                    <img
                      src={card.imageSrc}
                      alt=""
                      width={120}
                      height={104}
                      loading="eager"
                      decoding="async"
                      className="fstage-pastel-img"
                    />
                  </span>
                  <span className="fstage-pastel-ribbon">{card.ribbon}</span>
                </button>
              ))}
            </div>
          </div>
        ) : null}
      </section>

      {/* Carousel 4 Banner Promo Utama (21:9 Center-Peek + Auto-scroll 3000ms) */}
      <section className="fhome-banner-section" aria-label="Promo unggulan Fresh Swalayan">
        <div
          ref={bannerTrackRef}
          className="fhome-banner-peek no-scrollbar"
          onScroll={handleBannerScroll}
          onTouchStart={stopBannerAuto}
          onPointerDown={stopBannerAuto}
          aria-roledescription="carousel"
          aria-label="Banner promo Fresh Swalayan"
        >
          {bannerSlides.map((slide, idx) => (
            <button
              key={slide.id}
              type="button"
              className="fhome-banner-peek-slide"
              onClick={() => triggerBannerAction(slide.actionType)}
              aria-label={slide.title}
            >
              <img
                src={slide.imageSrc}
                alt={slide.title}
                width={1080}
                height={463}
                loading={idx === 0 ? 'eager' : 'lazy'}
                fetchPriority={idx === 0 ? 'high' : undefined}
                decoding="async"
                className="fhome-banner-peek-img"
              />
            </button>
          ))}
        </div>

        <div className="app-container">
          <div className="fhome-banner-footer fhome-banner-footer--compact">
            <div className="fhome-banner-dots" role="tablist" aria-label="Indikator slide promo">
              {bannerSlides.map((slide, idx) => {
                const isActive = idx === activeBannerIdx;
                return (
                  <button
                    key={`dot-${slide.id}`}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    aria-label={`Tampilkan banner ${idx + 1} dari ${bannerSlides.length}: ${slide.title}`}
                    className={`fhome-banner-dot${isActive ? ' is-active' : ''}`}
                    onClick={() => jumpToBanner(idx)}
                  >
                    <span className="fhome-banner-dot-pill" />
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              className="text-link fhome-banner-all"
              onClick={() => openPromoSection('special')}
            >
              Lihat semua promo
            </button>
          </div>
        </div>
      </section>

      <div className="app-container">
        <div className="trust-row" aria-label="Layanan Fresh Swalayan">
          <span>
            <Truck size={13} strokeWidth={1.75} aria-hidden="true" />
            Gratis ongkir min. <strong className="tabular-num">{money(branch.freeShip)}</strong>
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

        {/* 7 Kategori Resmi 3D */}
        <section className="section" aria-labelledby="cat-title">
          <div className="sec-head">
            <h2 id="cat-title">Kategori belanja</h2>
            <button className="text-link" type="button" onClick={() => onCategory('Semua')}>
              Lihat semua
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
                  <span className="fcat-ico-box fcat-ico-box--uniform">
                    <img
                      src={imageSrc}
                      alt=""
                      width={36}
                      height={36}
                      loading="lazy"
                      decoding="async"
                      className="fcat-img"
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
                  <span className="fcat-ico-box fcat-ico-box--uniform">
                    <img
                      src={imageSrc}
                      alt=""
                      width={36}
                      height={36}
                      loading="lazy"
                      decoding="async"
                      className="fcat-img"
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
                  <span className="fcat-ico-box fcat-ico-box--uniform">
                    <img
                      src={imageSrc}
                      alt=""
                      width={36}
                      height={36}
                      loading="lazy"
                      decoding="async"
                      className="fcat-img"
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
              loading="lazy"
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
              <section className="section fhome-shelf-section" aria-labelledby="home-super-title">
                <div className="sec-head">
                  <h2 id="home-super-title">Harga super hari ini</h2>
                  <button
                    className="text-link"
                    type="button"
                    onClick={() => openPromoSection('special')}
                  >
                    Lihat semua
                  </button>
                </div>

                {loading && superPriceProducts.length === 0 ? (
                  <div
                    className="p-rail fhome-shelf-rail no-scrollbar"
                    role="status"
                    aria-label="Memuat promo hari ini"
                  >
                    {[0, 1, 2, 3].map((idx) => (
                      <div className="p-rail-item fhome-shelf-item" key={idx} aria-hidden="true">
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
                  <div className="p-rail fhome-shelf-rail no-scrollbar">
                    {superPriceProducts.map((product) => (
                      <div key={product.id} className="p-rail-item fhome-shelf-item">
                        <ProductCard
                          product={product}
                          qty={cart[product.id] ?? 0}
                          soldOut={availability[product.id] === false}
                          isSaved={savedIds.has(product.id)}
                          compact
                          actionLabel="+ Beli"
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
