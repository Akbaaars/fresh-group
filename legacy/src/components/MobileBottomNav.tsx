import React from 'react';
import { Home, Tag, Receipt, User, LayoutDashboard, ClipboardList, Boxes, Shield } from 'lucide-react';
import { AppMode, CustomerTab, OwnerTab } from '../types/freshgroup';

interface MobileBottomNavProps {
  mode: AppMode;
  customerTab: CustomerTab;
  onSelectCustomerTab: (tab: CustomerTab) => void;
  ownerTab: OwnerTab;
  onSelectOwnerTab: (tab: OwnerTab) => void;
}

export const MobileBottomNav: React.FC<MobileBottomNavProps> = ({
  mode,
  customerTab,
  onSelectCustomerTab,
  ownerTab,
  onSelectOwnerTab,
}) => {
  if (mode === 'customer') {
    const items: { id: CustomerTab; label: string; Icon: React.FC<{ className?: string }> }[] = [
      { id: 'home', label: 'Beranda', Icon: Home },
      { id: 'promo', label: 'Promo', Icon: Tag },
      { id: 'orders', label: 'Pesanan', Icon: Receipt },
      { id: 'account', label: 'Akun', Icon: User },
    ];

    return (
      <nav
        aria-label="Navigasi Bawah Pelanggan"
        className="md:hidden fixed bottom-0 left-0 right-0 z-30 bg-white/95 backdrop-blur-md border-t border-stone-200 grid grid-cols-4 min-h-14 pb-[env(safe-area-inset-bottom)]"
      >
        {items.map(({ id, label, Icon }) => {
          const active = customerTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onSelectCustomerTab(id)}
              className={`flex flex-col items-center justify-center gap-0.5 cursor-pointer ${
                active ? 'text-fresh-700 font-semibold' : 'text-stone-500 font-medium'
              }`}
            >
              <Icon className="w-5 h-5" aria-hidden="true" />
              <span className="text-[11px] leading-none">{label}</span>
            </button>
          );
        })}
      </nav>
    );
  }

  const ownerItems: { id: OwnerTab; label: string; Icon: React.FC<{ className?: string }> }[] = [
    { id: 'overview', label: 'Analitik', Icon: LayoutDashboard },
    { id: 'cashier', label: 'Kasir', Icon: ClipboardList },
    { id: 'inventory', label: 'Stok', Icon: Boxes },
    { id: 'pos_audit', label: 'Audit', Icon: Shield },
  ];

  return (
    <nav
      aria-label="Navigasi Bawah Owner"
      className="md:hidden fixed bottom-0 left-0 right-0 z-30 bg-white/95 backdrop-blur-md border-t border-stone-200 grid grid-cols-4 min-h-14 pb-[env(safe-area-inset-bottom)]"
    >
      {ownerItems.map(({ id, label, Icon }) => {
        const active = ownerTab === id;
        return (
          <button
            key={id}
            type="button"
            onClick={() => onSelectOwnerTab(id)}
            className={`flex flex-col items-center justify-center gap-0.5 cursor-pointer ${
              active ? 'text-fresh-700 font-semibold' : 'text-stone-500 font-medium'
            }`}
          >
            <Icon className="w-5 h-5" aria-hidden="true" />
            <span className="text-[11px] leading-none">{label}</span>
          </button>
        );
      })}
    </nav>
  );
};
