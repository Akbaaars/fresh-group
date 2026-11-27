import { motion } from 'framer-motion';
import { ChevronDown } from 'lucide-react';
import type { Branch } from '../data/seed';
import { LOGO_IMAGE } from '../data/seed';
import { quick, spring, tap } from '../lib/motion';
import type { Screen } from '../types';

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

interface AppHeaderProps {
  branch: Branch;
  screen: Screen;
  onOpenBranch: () => void;
  onNavigate: (screen: Screen) => void;
}

export default function AppHeader({ branch, screen, onOpenBranch, onNavigate }: AppHeaderProps) {
  return (
    <header className="app-head">
      <div className="app-container head-row">
        {screen === 'home' ? (
          <motion.button
            className="branch-btn"
            type="button"
            onClick={onOpenBranch}
            aria-label={`Ganti cabang. Aktif ${branch.name}, ${branch.city}`}
            whileTap={{ scale: 0.98 }}
            transition={quick}
          >
            <img className="brand-logo" src={LOGO_IMAGE} alt="" />
            <span className="branch-top">
              <span className="branch-name">{branch.name}</span>
              <ChevronDown size={13} aria-hidden="true" />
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
      </div>
    </header>
  );
}
