import React from 'react';
import { ShoppingBag, Download, MapPin, ChevronDown, Building2 } from 'lucide-react';
import { AppMode, Branch, CustomerTab, OwnerTab, Region } from '../types/freshgroup';

interface TopBarProps {
  mode: AppMode;
  customerTab: CustomerTab;
  onSelectCustomerTab: (tab: CustomerTab) => void;
  ownerTab: OwnerTab;
  onSelectOwnerTab: (tab: OwnerTab) => void;
  cartItemCount: number;
  onOpenCart: () => void;
  onExportCsv: () => void;
  activeBranch: Branch;
  activeRegion: Region;
  onOpenBranchSelector: () => void;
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
  activeBranch,
  activeRegion,
  onOpenBranchSelector,
}) => {
  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-stone-200">
      <div className="max-w-7xl mx-auto px-4 md:px-6 h-14 md:h-16 flex items-center justify-between gap-2 md:gap-6">
        {mode === 'customer' ? (
          <button
            type="button"
            onClick={onOpenBranchSelector}
            aria-label={`Ganti cabang. Aktif: ${activeBranch.name}, ${activeRegion.name}`}
            className="flex items-center gap-2 min-w-0 text-left cursor-pointer rounded-xl px-1.5 py-1 -ml-1.5 hover:bg-stone-50 transition-colors min-h-[44px]"
          >
            <span className="w-8 h-8 rounded-lg bg-fresh-50 text-fresh-700 flex items-center justify-center shrink-0">
              <MapPin className="w-4 h-4" aria-hidden="true" />
            </span>
            <span className="min-w-0">
              <span className="flex items-center gap-1 text-[11px] text-stone-500 leading-none">
                <span className="truncate max-w-[34vw] md:max-w-none">{activeRegion.name}</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums shrink-0">{activeBranch.distanceKm} km</span>
                <span aria-hidden="true">·</span>
                <span className="text-fresh-700 font-semibold shrink-0">Buka</span>
              </span>
              <span className="flex items-center gap-1 mt-0.5">
                <span className="text-sm font-semibold text-stone-900 truncate max-w-[56vw] md:max-w-[280px]">
                  {activeBranch.name}
                </span>
                <ChevronDown className="w-4 h-4 text-stone-400 shrink-0" aria-hidden="true" />
              </span>
            </span>
          </button>
        ) : (
          <div className="flex items-center gap-2 min-w-0">
            <span className="w-8 h-8 rounded-lg bg-stone-100 text-stone-700 flex items-center justify-center shrink-0">
              <Building2 className="w-4 h-4" aria-hidden="true" />
            </span>
            <span className="min-w-0">
              <span className="block text-[11px] text-stone-500 leading-none">Owner HQ</span>
              <span className="block text-sm font-semibold text-stone-900 mt-0.5 truncate">
                Semua Cabang
              </span>
            </span>
          </div>
        )}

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
                      ? 'border-fresh-600 text-fresh-700 font-semibold'
                      : 'border-transparent text-stone-600 hover:text-stone-900'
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
                      ? 'border-fresh-600 text-fresh-700 font-semibold'
                      : 'border-transparent text-stone-600 hover:text-stone-900'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>
        )}

        <div className="flex items-center gap-2 shrink-0">
          {mode === 'customer' ? (
            <button
              type="button"
              onClick={onOpenCart}
              aria-label={`Buka Keranjang (${cartItemCount} item)`}
              className="inline-flex items-center gap-1.5 md:gap-2 px-3 md:px-4 py-2 rounded-lg bg-fresh-600 hover:bg-fresh-700 text-white text-xs md:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[40px]"
            >
              <ShoppingBag className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span className="hidden sm:inline">Keranjang</span>
              <span className="font-mono-code tabular-nums">({cartItemCount})</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onExportCsv}
              className="inline-flex items-center gap-1.5 md:gap-2 px-3 md:px-4 py-2 rounded-lg bg-stone-900 hover:bg-stone-800 text-white text-xs md:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[40px]"
            >
              <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span className="sm:hidden">CSV</span>
              <span className="hidden sm:inline">Unduh Laporan CSV</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
};
