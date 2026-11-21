import React from 'react';
import { ArrowLeftRight } from 'lucide-react';
import { AppMode } from '../types/freshgroup';

interface FloatingRoleSwitcherProps {
  mode: AppMode;
  onToggleMode: () => void;
  pendingOrdersCount: number;
  hasCartBar: boolean;
}

export const FloatingRoleSwitcher: React.FC<FloatingRoleSwitcherProps> = ({
  mode,
  onToggleMode,
  pendingOrdersCount,
  hasCartBar,
}) => {
  return (
    <div
      className={`fixed z-40 right-3 md:right-6 ${
        hasCartBar
          ? 'bottom-[calc(3.5rem+env(safe-area-inset-bottom)+4.25rem)] md:bottom-6'
          : 'bottom-[calc(3.5rem+env(safe-area-inset-bottom)+0.75rem)] md:bottom-6'
      }`}
    >
      <button
        type="button"
        onClick={onToggleMode}
        className={`inline-flex items-center gap-2 px-3 md:px-4 py-2 md:py-2.5 rounded-full font-semibold text-xs md:text-sm shadow-lg transition-transform active:scale-[0.98] cursor-pointer whitespace-nowrap border min-h-[44px] ${
          mode === 'customer'
            ? 'bg-stone-900 hover:bg-stone-800 text-white border-stone-700'
            : 'bg-fresh-600 hover:bg-fresh-700 text-white border-fresh-500'
        }`}
      >
        <span className="w-1.5 h-1.5 rounded-full bg-brand-400 shrink-0" aria-hidden="true" />
        <span className="md:hidden">
          Mode: {mode === 'customer' ? 'Owner' : 'Pembeli'}
        </span>
        <span className="hidden md:inline">
          {mode === 'customer' ? 'Switch ke Mode Owner' : 'Switch ke Mode Pembeli'}
        </span>
        {mode === 'customer' && pendingOrdersCount > 0 && (
          <span className="font-mono-code tabular-nums text-brand-300 font-semibold">
            · {pendingOrdersCount}
          </span>
        )}
        <ArrowLeftRight className="w-4 h-4 shrink-0" aria-hidden="true" />
      </button>
    </div>
  );
};
