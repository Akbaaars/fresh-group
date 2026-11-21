import { ChevronDown, Coins, ShoppingCart } from 'lucide-react';
import type { Branch } from '../data/seed';
import { LOGO_IMAGE, MEMBER } from '../data/seed';
import type { Fulfillment, Screen } from '../types';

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
}

export default function AppHeader({
  branch,
  fulfillment,
  screen,
  cartCount,
  onOpenBranch,
  onNavigate,
  onCheckout,
}: AppHeaderProps) {
  const mode = fulfillment === 'delivery' ? 'Antar' : 'Ambil';

  return (
    <header className="app-head">
      <div className="app-container head-row">
        <button
          className="branch-btn"
          type="button"
          onClick={onOpenBranch}
          aria-label={`Ganti cabang dan metode. Aktif ${branch.name}, ${branch.city}, ${mode}`}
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
        </button>

        <nav className="app-nav" aria-label="Navigasi utama">
          {NAV.map((item) => (
            <button
              key={item.id}
              type="button"
              className={screen === item.id ? 'is-active' : ''}
              aria-current={screen === item.id ? 'page' : undefined}
              onClick={() => onNavigate(item.id)}
            >
              {item.label}
            </button>
          ))}
        </nav>

        <div className="head-actions">
          <span className="points-chip">
            <Coins size={14} aria-hidden="true" />
            {MEMBER.points.toLocaleString('id-ID')} poin
          </span>
          <button
            className="cart-btn"
            type="button"
            onClick={onCheckout}
            aria-label={`Buka keranjang, ${cartCount} item`}
          >
            <ShoppingCart size={17} aria-hidden="true" />
            <span className="cart-count tabular">{cartCount}</span>
            <span className="cart-text">Keranjang</span>
          </button>
        </div>
      </div>
    </header>
  );
}
