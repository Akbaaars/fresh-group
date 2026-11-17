import React from 'react';
import { ShoppingBag, Download } from 'lucide-react';
import { AppMode, CustomerTab, OwnerTab } from '../types/freshgroup';

interface TopBarProps {
  mode: AppMode;
  customerTab: CustomerTab;
  onSelectCustomerTab: (tab: CustomerTab) => void;
  ownerTab: OwnerTab;
  onSelectOwnerTab: (tab: OwnerTab) => void;
  cartItemCount: number;
  onOpenCart: () => void;
  onExportCsv: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  mode,
  customerTab,
  onSelectCustomerTab,
  ownerTab,
  onSelectOwnerTab,
  cartItemCount,
  onOpenCart,
  onExportCsv,
}) => {
  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 md:px-6 h-14 md:h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-element Brand Wordmark */}
        <button
          type="button"
          onClick={() =>
            mode === 'customer' ? onSelectCustomerTab('home') : onSelectOwnerTab('overview')
          }
          className="text-lg md:text-xl font-extrabold tracking-tight text-emerald-700 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-emerald-600 rounded"
        >
          Fresh Group
        </button>

        {/* Zone 2: Clean single-line navigation links */}
        {mode === 'customer' ? (
          <nav
            aria-label="Navigasi Pelanggan"
            className="hidden md:flex items-center gap-6 text-sm font-medium"
          >
            {(
              [
                { id: 'home', label: 'Beranda' },
                { id: 'promo', label: 'Promo JSM' },
                { id: 'orders', label: 'Pesanan' },
                { id: 'account', label: 'Akun Member' },
              ] as const
            ).map((item) => {
              const active = customerTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectCustomerTab(item.id)}
                  className={`py-1.5 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'border-emerald-600 text-emerald-700 font-semibold'
                      : 'border-transparent text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>
        ) : (
          <nav
            aria-label="Navigasi Eksekutif & Kasir"
            className="hidden md:flex items-center gap-6 text-sm font-medium"
          >
            {(
              [
                { id: 'overview', label: 'Analitik Pusat' },
                { id: 'cashier', label: 'Antrean Kasir' },
                { id: 'inventory', label: 'Stok & Harga' },
                { id: 'pos_audit', label: 'POS & Audit' },
              ] as const
            ).map((item) => {
              const active = ownerTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectOwnerTab(item.id)}
                  className={`py-1.5 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'border-emerald-600 text-emerald-700 font-semibold'
                      : 'border-transparent text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>
        )}

        {/* Zone 3: Single Primary Action */}
        <div className="flex items-center shrink-0">
          {mode === 'customer' ? (
            <button
              type="button"
              onClick={onOpenCart}
              aria-label={`Buka Keranjang (${cartItemCount} item)`}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[40px]"
            >
              <ShoppingBag className="w-4 h-4" aria-hidden="true" />
              <span>Keranjang</span>
              <span className="font-mono-code tabular-nums">({cartItemCount})</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onExportCsv}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[40px]"
            >
              <Download className="w-4 h-4" aria-hidden="true" />
              <span>Unduh Laporan CSV</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
};
