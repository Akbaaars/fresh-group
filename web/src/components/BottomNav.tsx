import { motion } from 'framer-motion';
import { House, Receipt, SealPercent, Storefront, UserCircle } from '@phosphor-icons/react';
import { quick, spring, tap } from '../lib/motion';
import type { Screen } from '../types';

const ITEMS = [
  { id: 'home', label: 'Beranda', Icon: House },
  { id: 'belanja', label: 'Belanja', Icon: Storefront },
  { id: 'promo', label: 'Promo', Icon: SealPercent },
  { id: 'orders', label: 'Pesanan', Icon: Receipt },
  { id: 'account', label: 'Akun', Icon: UserCircle },
] as const;

interface BottomNavProps {
  screen: Screen;
  onNavigate: (screen: Screen) => void;
}

export default function BottomNav({ screen, onNavigate }: BottomNavProps) {
  return (
    <nav className="bottom-nav" aria-label="Navigasi bawah">
      {ITEMS.map(({ id, label, Icon }) => {
        const active = screen === id;
        return (
          <motion.button
            key={id}
            type="button"
            className={active ? 'is-active' : ''}
            aria-current={active ? 'page' : undefined}
            onClick={() => onNavigate(id)}
            whileTap={tap}
            transition={quick}
          >
            {active ? (
              <motion.span
                className="nav-indicator"
                layoutId="bottom-nav-indicator"
                transition={spring}
              />
            ) : null}
            <span className="nav-ico">
              <Icon size={21} weight={active ? 'fill' : 'regular'} aria-hidden="true" />
            </span>
            <span>{label}</span>
          </motion.button>
        );
      })}
    </nav>
  );
}
