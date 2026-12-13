import { useEffect, useRef, useState, type RefObject } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, Bell, ChevronDown, Heart, Lock, ScanLine, Search } from 'lucide-react';
import { getBranchDisplayDistance, getBranchOperationalStatus } from '../core/branch-logic';
import type { Branch } from '../data/seed';
import type { Coordinates } from '../lib/geo';
import { quick, spring, tap } from '../lib/motion';
import type { Screen } from '../types';
import { BrandLogo } from './BrandLogo';

const NAV: Array<{ id: Screen; label: string }> = [
  { id: 'home', label: 'Beranda' },
  { id: 'belanja', label: 'Belanja' },
  { id: 'promo', label: 'Promo' },
  { id: 'orders', label: 'Pesanan' },
  { id: 'account', label: 'Akun' },
];

const TITLE: Record<Screen, string> = {
  home: 'Beranda',
  search: 'Pencarian',
  belanja: 'Belanja',
  promo: 'Promo',
  orders: 'Riwayat Pesanan',
  account: 'Akun',
  checkout: 'Checkout',
  product: 'Detail Produk',
};

interface HeaderSearchProps {
  variant: 'main' | 'overlay';
  label: string;
  onOpen: () => void;
}

function HeaderSearch({ variant, label, onOpen }: HeaderSearchProps) {
  return (
    <motion.button
      className={`head-search head-search--${variant}`}
      type="button"
      onClick={onOpen}
      aria-label={label}
      whileTap={tap}
      transition={quick}
    >
      <Search className="head-search-ico" size={15} strokeWidth={1.75} aria-hidden="true" />
      <span className="head-search-text">Cari beras, minyak goreng, sayur segar...</span>
    </motion.button>
  );
}

interface StickySearchProps {
  anchorRef: RefObject<HTMLDivElement | null>;
  onOpenSearch: () => void;
  onOpenNotices: () => void;
}

function StickySearch({ anchorRef, onOpenSearch, onOpenNotices }: StickySearchProps) {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const row = anchorRef.current;
    if (!row) return;
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let frame = 0;
    let startBottom = row.getBoundingClientRect().bottom + window.scrollY;

    const sync = () => {
      frame = 0;
      const bottom = row.getBoundingClientRect().bottom;
      const raw = startBottom > 0 ? (startBottom - bottom) / startBottom : 0;
      const next = raw <= 0 ? 0 : raw >= 1 ? 1 : raw;
      const value = reduceMotion.matches ? (next > 0 ? 1 : 0) : next;
      setProgress((current) => (current === value ? current : value));
    };

    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(sync);
    };

    const remeasure = () => {
      startBottom = row.getBoundingClientRect().bottom + window.scrollY;
      schedule();
    };

    frame = requestAnimationFrame(sync);
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', remeasure);
    reduceMotion.addEventListener('change', schedule);

    return () => {
      if (frame) cancelAnimationFrame(frame);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', remeasure);
      reduceMotion.removeEventListener('change', schedule);
    };
  }, [anchorRef]);

  const active = progress > 0;
  const offsetY = (1 - progress) * -8;

  return (
    <div
      className="head-overlay"
      style={{
        opacity: progress,
        transform: `translateY(${offsetY}px)`,
        pointerEvents: active ? 'auto' : 'none',
      }}
      aria-hidden={!active}
      inert={!active}
    >
      <div className="app-container head-overlay-row">
        <HeaderSearch variant="overlay" label="Cari produk cepat" onOpen={onOpenSearch} />
        <motion.button
          className="head-act head-search-act head-overlay-act"
          type="button"
          onClick={onOpenNotices}
          aria-label="Buka notifikasi"
          whileTap={tap}
          transition={quick}
        >
          <Bell size={17} strokeWidth={1.75} fill="currentColor" aria-hidden="true" />
        </motion.button>
      </div>
    </div>
  );
}

interface AppHeaderProps {
  branch: Branch;
  userCoords?: Coordinates | null;
  cartCount?: number;
  screen: Screen;
  onBack?: () => void;
  onOpenSearch: () => void;
  onOpenBranch: () => void;
  onOpenNotices: () => void;
  onOpenScan: () => void;
  onOpenFavorites: () => void;
  onNavigate: (screen: Screen) => void;
}

export default function AppHeader({
  branch,
  userCoords = null,
  cartCount = 0,
  screen,
  onBack,
  onOpenSearch,
  onOpenBranch,
  onOpenNotices,
  onOpenScan,
  onOpenFavorites,
  onNavigate,
}: AppHeaderProps) {
  const isHome = screen === 'home';
  const isAccount = screen === 'account';
  const isBranchLocked = cartCount > 0;
  const searchRowRef = useRef<HTMLDivElement>(null);
  const status = getBranchOperationalStatus(branch);
  const distanceLabel = getBranchDisplayDistance(branch, userCoords);

  return (
    <header
      className={`app-head${isHome ? ' app-head--home' : ''}${isAccount ? ' app-head--account' : ''}`}
    >
      <div className="app-container head-row">
        {isHome ? (
          <motion.button
            className={`branch-btn${isBranchLocked ? ' is-branch-locked' : ''}`}
            type="button"
            onClick={onOpenBranch}
            title={
              isBranchLocked
                ? `Cabang terkunci karena keranjang berisi ${cartCount} item. Ketuk untuk melihat opsi ganti cabang.`
                : `Ganti cabang aktif (${branch.name})`
            }
            aria-label={
              isBranchLocked
                ? `Cabang terkunci karena keranjang berisi ${cartCount} item. Aktif ${branch.name}, ${branch.city}, ${distanceLabel}, ${status.label} ${status.hoursLabel}`
                : `Ganti cabang. Aktif ${branch.name}, ${branch.city}, ${distanceLabel}, ${status.label} ${status.hoursLabel}`
            }
            whileTap={{ scale: 0.98 }}
            transition={quick}
          >
            <span className="head-brand-badge" aria-hidden="true">
              <BrandLogo variant="lockup" size="sm" className="head-brand-logo" />
            </span>
            <span className="branch-txt">
              <span className="branch-top">
                <span className="branch-name">{branch.name}</span>
                <span className="branch-switch-pill">
                  <span>{isBranchLocked ? 'Terkunci' : 'Ganti'}</span>
                  {isBranchLocked ? (
                    <Lock size={12} strokeWidth={1.75} aria-hidden="true" />
                  ) : (
                    <ChevronDown size={12} strokeWidth={1.75} aria-hidden="true" />
                  )}
                </span>
              </span>
              <span className="branch-sub">
                <span className="tabular">{distanceLabel}</span>
                <span aria-hidden="true"> · </span>
                <span className={`branch-open-state${status.isOpen ? ' is-open' : ''}`}>
                  {status.label}
                </span>
                <span className="branch-hours tabular"> {status.hoursLabel}</span>
              </span>
            </span>
          </motion.button>
        ) : (
          <div className="head-title-group">
            {onBack ? (
              <button type="button" className="head-back-btn" onClick={onBack} aria-label="Kembali">
                <ArrowLeft size={20} strokeWidth={1.75} aria-hidden="true" />
              </button>
            ) : null}
            <h1 className="head-title">{TITLE[screen]}</h1>
          </div>
        )}

        <nav className="app-nav" aria-label="Navigasi utama">
          {NAV.map((item) => (
            <motion.button
              key={item.id}
              type="button"
              className={screen === item.id ? 'is-active' : ''}
              aria-current={screen === item.id ? 'page' : undefined}
              onClick={() => onNavigate(item.id)}
              whileTap={tap}
              transition={quick}
            >
              {item.label}
              {screen === item.id ? (
                <motion.span
                  className="nav-underline"
                  layoutId="head-nav-underline"
                  transition={spring}
                />
              ) : null}
            </motion.button>
          ))}
        </nav>

        {isHome ? (
          <div className="head-actions">
            <motion.button
              className="head-act head-notif"
              type="button"
              onClick={onOpenNotices}
              aria-label="Buka notifikasi"
              whileTap={tap}
              transition={quick}
            >
              <Bell size={20} strokeWidth={1.75} fill="currentColor" aria-hidden="true" />
            </motion.button>
          </div>
        ) : null}
      </div>

      {isHome ? (
        <>
          <div className="app-container head-search-row" ref={searchRowRef}>
            <HeaderSearch
              variant="main"
              label="Cari produk di cabang aktif"
              onOpen={onOpenSearch}
            />
            <motion.button
              className="head-act head-search-act"
              type="button"
              onClick={onOpenScan}
              aria-label="Pindai barcode produk"
              title="Scan barcode"
              whileTap={tap}
              transition={quick}
            >
              <ScanLine size={18} strokeWidth={1.75} aria-hidden="true" />
            </motion.button>
            <motion.button
              className="head-act head-search-act"
              type="button"
              onClick={onOpenFavorites}
              aria-label="Buka favorit dan belanja rutin"
              title="Favorit & belanja rutin"
              whileTap={tap}
              transition={quick}
            >
              <Heart size={18} strokeWidth={1.75} fill="currentColor" aria-hidden="true" />
            </motion.button>
          </div>
          <StickySearch
            anchorRef={searchRowRef}
            onOpenSearch={onOpenSearch}
            onOpenNotices={onOpenNotices}
          />
        </>
      ) : null}
    </header>
  );
}
