import { motion } from 'framer-motion';
import { Home, Receipt, ShoppingBasket, Tag, User } from 'lucide-react';
import { quick, spring, tap } from '../lib/motion';
import type { Screen } from '../types';

const ITEMS = [
  { id: 'home', label: 'Beranda', Icon: Home },
  { id: 'belanja', label: 'Belanja', Icon: ShoppingBasket },
  { id: 'promo', label: 'Promo', Icon: Tag },
  { id: 'orders', label: 'Pesanan', Icon: Receipt },
  { id: 'account', label: 'Akun', Icon: User },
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
            <span className="nav-ico">
              {active ? (
                <motion.span
                  className="nav-active-bg"
                  layoutId="bottom-nav-active"
                  transition={spring}
                />
              ) : null}
              <Icon size={19} aria-hidden="true" />
            </span>
            <span>{label}</span>
          </motion.button>
        );
      })}
    </nav>
  );
}
