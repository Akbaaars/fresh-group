import { motion } from 'framer-motion';
import { ChevronDown, ShoppingCart } from 'lucide-react';
import type { Branch } from '../data/seed';
import { LOGO_IMAGE } from '../data/seed';
import { quick, spring, tap } from '../lib/motion';
import type { Fulfillment, Screen } from '../types';
import DemoSwitcher from './DemoSwitcher';

const NAV: Array<{ id: Screen; label: string }> = [
  { id: 'home', label: 'Beranda' },
  { id: 'belanja', label: 'Belanja' },
  { id: 'promo', label: 'Promo' },
  { id: 'orders', label: 'Pesanan' },
  { id: 'account', label: 'Akun' },
];

interface AppHeaderProps {
  branch: Branch;
  fulfillment: Fulfillment;
  screen: Screen;
  cartCount: number;
  onOpenBranch: () => void;
  onNavigate: (screen: Screen) => void;
  onCheckout: () => void;
  onOpenRoles: () => void;
}

export default function AppHeader({
  branch,
  fulfillment,
  screen,
  cartCount,
  onOpenBranch,
  onNavigate,
  onCheckout,
  onOpenRoles,
}: AppHeaderProps) {
  const mode = fulfillment === 'delivery' ? 'Antar' : 'Ambil';

  return (
    <header className="app-head">
      <div className="app-container head-row">
        <motion.button
          className="branch-btn"
          type="button"
          onClick={onOpenBranch}
          aria-label={`Ganti cabang dan metode. Aktif ${branch.name}, ${branch.city}, ${mode}`}
          whileTap={{ scale: 0.98 }}
          transition={quick}
        >
          <img className="brand-logo" src={LOGO_IMAGE} alt="" />
          <span className="branch-txt">
            <span className="branch-top">
              {branch.name}
              <ChevronDown size={13} aria-hidden="true" />
            </span>
            <span className="branch-sub">
              {branch.city} · {mode} · Buka {branch.hours}
            </span>
          </span>
        </motion.button>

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

        <div className="head-actions">
          {screen !== 'checkout' ? <DemoSwitcher onOpen={onOpenRoles} /> : null}
          <motion.button
            className="cart-btn"
            type="button"
            onClick={onCheckout}
            aria-label={`Buka keranjang, ${cartCount} item`}
            whileTap={tap}
            transition={quick}
          >
            <ShoppingCart size={17} aria-hidden="true" />
            <motion.span
              key={cartCount}
              className="cart-count tabular"
              initial={{ scale: 0.7, opacity: 0.4 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={spring}
            >
              {cartCount}
            </motion.span>
            <span className="cart-text">Keranjang</span>
          </motion.button>
        </div>
      </div>
    </header>
  );
}
