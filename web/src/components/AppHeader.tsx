import { useEffect, useRef, useState, type FormEvent, type RefObject } from 'react';
import { motion } from 'framer-motion';
import { Bell, ChevronDown, Heart, Lock, ScanBarcode, Search, ShoppingCart, X } from 'lucide-react';
import type { Branch } from '../data/seed';
import { LOGO_IMAGE } from '../data/seed';
import { quick, spring, tap } from '../lib/motion';
import type { Fulfillment, Screen } from '../types';

const NAV: Array<{ id: Screen; label: string }> = [
  { id: 'home', label: 'Beranda' },
  { id: 'belanja', label: 'Belanja' },
  { id: 'promo', label: 'Promo' },
  { id: 'orders', label: 'Pesanan' },
  { id: 'account', label: 'Akun' },
];

const TITLE: Record<Screen, string> = {
  home: 'Beranda',
  belanja: 'Belanja',
  promo: 'Promo',
  orders: 'Riwayat Pesanan',
  account: 'Akun',
  checkout: 'Checkout',
};

const METHOD_LABEL: Record<Fulfillment, string> = {
  delivery: 'Antar ke Alamat',
  pickup: 'Ambil di Toko',
};

interface HeaderSearchProps {
  variant: 'main' | 'overlay';
  query: string;
  label: string;
  onQueryChange: (value: string) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
}

function HeaderSearch({ variant, query, label, onQueryChange, onSubmit }: HeaderSearchProps) {
  return (
    <form className={`head-search head-search--${variant}`} role="search" onSubmit={onSubmit}>
      <Search className="head-search-ico" size={17} strokeWidth={1.75} aria-hidden="true" />
      <input
        type="search"
        placeholder="Cari kebutuhan harian, sayur, daging..."
        aria-label={label}
        autoComplete="off"
        value={query}
        onChange={(event) => onQueryChange(event.target.value)}
      />
      {query ? (
        <button
          className="head-search-clear"
          type="button"
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => onQueryChange('')}
          aria-label="Hapus pencarian"
        >
          <X size={15} strokeWidth={1.75} aria-hidden="true" />
        </button>
      ) : null}
    </form>
  );
}

interface StickySearchProps {
  anchorRef: RefObject<HTMLDivElement | null>;
  query: string;
  cartCount: number;
  onQueryChange: (value: string) => void;
  onSearch: (value: string) => void;
  onOpenCart: () => void;
}

/**
 * Bilah pencarian yang muncul saat header utama tergulir keluar. Opasitasnya
 * mengikuti scroll: 0 tepat di puncak halaman, naik proporsional begitu
 * digulir, dan penuh saat tepi bawah kolom pencarian utama menyentuh tepi atas
 * layar. `pointer-events-none` + `inert` selama tak terlihat.
 */
function StickySearch({
  anchorRef,
  query,
  cartCount,
  onQueryChange,
  onSearch,
  onOpenCart,
}: StickySearchProps) {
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
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onSearch(query);
  };

  return (
    <div
      className="head-overlay"
      style={{ opacity: progress, pointerEvents: active ? 'auto' : 'none' }}
      aria-hidden={!active}
      inert={!active}
    >
      <div className="app-container head-overlay-row">
        <HeaderSearch
          variant="overlay"
          query={query}
          label="Cari produk cepat"
          onQueryChange={onQueryChange}
          onSubmit={submit}
        />
        <motion.button
          className="head-cart"
          type="button"
          onClick={onOpenCart}
          aria-label={`Buka keranjang, ${cartCount} item`}
          whileTap={tap}
          transition={quick}
        >
          <ShoppingCart size={19} strokeWidth={1.75} aria-hidden="true" />
          {cartCount > 0 ? <span className="head-cart-badge tabular">{cartCount}</span> : null}
        </motion.button>
      </div>
    </div>
  );
}

interface AppHeaderProps {
  branch: Branch;
  branchLocked: boolean;
  screen: Screen;
  fulfillment: Fulfillment;
  query: string;
  cartCount: number;
  onQueryChange: (value: string) => void;
  onSearch: (value: string) => void;
  onOpenCart: () => void;
  onOpenBranch: () => void;
  onOpenNotices: () => void;
  onOpenScan: () => void;
  onOpenFavorites: () => void;
  onNavigate: (screen: Screen) => void;
}

export default function AppHeader({
  branch,
  branchLocked,
  screen,
  fulfillment,
  query,
  cartCount,
  onQueryChange,
  onSearch,
  onOpenCart,
  onOpenBranch,
  onOpenNotices,
  onOpenScan,
  onOpenFavorites,
  onNavigate,
}: AppHeaderProps) {
  const isHome = screen === 'home';
  const searchRowRef = useRef<HTMLDivElement>(null);
  const submitSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onSearch(query);
  };

  return (
    <header className={isHome ? 'app-head app-head--home' : 'app-head'}>
      <div className="app-container head-row">
        {isHome ? (
          <motion.button
            className="branch-btn"
            type="button"
            onClick={onOpenBranch}
            aria-label={
              branchLocked
                ? `Cabang terkunci. Aktif ${branch.name}, ${branch.city}, ${METHOD_LABEL[fulfillment]}. Kosongkan keranjang untuk pindah cabang`
                : `Ganti cabang dan metode. Aktif ${branch.name}, ${branch.city}, ${METHOD_LABEL[fulfillment]}`
            }
            whileTap={{ scale: 0.98 }}
            transition={quick}
          >
            <img className="brand-logo" src={LOGO_IMAGE} alt="" />
            <span className="branch-txt">
              <span className="branch-top">
                <span className="branch-name">{branch.name}</span>
                {branchLocked ? (
                  <Lock size={12} strokeWidth={1.75} aria-hidden="true" />
                ) : (
                  <ChevronDown size={13} strokeWidth={1.75} aria-hidden="true" />
                )}
              </span>
              <span className="branch-sub">
                {METHOD_LABEL[fulfillment]} · {branch.city}
                <span className="branch-hours">
                  {' · Buka '}
                  <span className="tabular">{branch.hours}</span>
                </span>
              </span>
            </span>
          </motion.button>
        ) : (
          <h1 className="head-title">{TITLE[screen]}</h1>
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
              className="head-act"
              type="button"
              onClick={onOpenScan}
              aria-label="Pindai barcode produk"
              title="Scan barcode"
              whileTap={tap}
              transition={quick}
            >
              <ScanBarcode size={18} strokeWidth={1.75} aria-hidden="true" />
            </motion.button>
            <motion.button
              className="head-act"
              type="button"
              onClick={onOpenFavorites}
              aria-label="Buka favorit dan belanja rutin"
              title="Favorit & belanja rutin"
              whileTap={tap}
              transition={quick}
            >
              <Heart size={18} strokeWidth={1.75} aria-hidden="true" />
            </motion.button>
            <motion.button
              className="head-act"
              type="button"
              onClick={onOpenNotices}
              aria-label="Buka notifikasi"
              whileTap={tap}
              transition={quick}
            >
              <Bell size={18} strokeWidth={1.75} aria-hidden="true" />
            </motion.button>
          </div>
        ) : null}
      </div>

      {isHome ? (
        <>
          <div className="app-container head-search-row" ref={searchRowRef}>
            <HeaderSearch
              variant="main"
              query={query}
              label="Cari produk di cabang aktif"
              onQueryChange={onQueryChange}
              onSubmit={submitSearch}
            />
          </div>
          <StickySearch
            anchorRef={searchRowRef}
            query={query}
            cartCount={cartCount}
            onQueryChange={onQueryChange}
            onSearch={onSearch}
            onOpenCart={onOpenCart}
          />
        </>
      ) : null}
    </header>
  );
}
