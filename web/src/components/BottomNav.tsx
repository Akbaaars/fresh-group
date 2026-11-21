import { Home, Receipt, ShoppingBasket, Tag, User } from 'lucide-react';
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
      {ITEMS.map(({ id, label, Icon }) => (
        <button
          key={id}
          type="button"
          className={screen === id ? 'is-active' : ''}
          aria-current={screen === id ? 'page' : undefined}
          onClick={() => onNavigate(id)}
        >
          <span className="nav-ico">
            <Icon size={19} aria-hidden="true" />
          </span>
          <span>{label}</span>
        </button>
      ))}
    </nav>
  );
}
