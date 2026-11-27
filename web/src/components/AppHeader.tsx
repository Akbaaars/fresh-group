import { motion } from 'framer-motion';
import { Bell, ChevronDown, Lock } from 'lucide-react';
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

interface AppHeaderProps {
  branch: Branch;
  branchLocked: boolean;
  screen: Screen;
  fulfillment: Fulfillment;
  onOpenBranch: () => void;
  onOpenNotices: () => void;
  onNavigate: (screen: Screen) => void;
}

export default function AppHeader({
  branch,
  branchLocked,
  screen,
  fulfillment,
  onOpenBranch,
  onOpenNotices,
  onNavigate,
}: AppHeaderProps) {
  return (
    <header className={screen === 'home' ? 'app-head app-head--home' : 'app-head'}>
      <div className="app-container head-row">
        {screen === 'home' ? (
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
                  <Lock size={12} strokeWidth={2} aria-hidden="true" />
                ) : (
                  <ChevronDown size={13} aria-hidden="true" />
                )}
              </span>
              <span className="branch-sub">
                {METHOD_LABEL[fulfillment]} · {branch.city}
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

        {screen === 'home' ? (
          <motion.button
            className="bell-btn"
            type="button"
            onClick={onOpenNotices}
            aria-label="Buka notifikasi"
            whileTap={tap}
            transition={quick}
          >
            <Bell size={19} strokeWidth={1.75} aria-hidden="true" />
          </motion.button>
        ) : null}
      </div>
    </header>
  );
}
