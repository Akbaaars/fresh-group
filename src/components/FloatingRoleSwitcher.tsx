import React from 'react';
import { ArrowLeftRight } from 'lucide-react';
import { AppMode } from '../types/freshgroup';

interface FloatingRoleSwitcherProps {
  mode: AppMode;
  onToggleMode: () => void;
  pendingOrdersCount: number;
}

export const FloatingRoleSwitcher: React.FC<FloatingRoleSwitcherProps> = ({
  mode,
  onToggleMode,
  pendingOrdersCount,
}) => {
  return (
    <div className="hidden md:block fixed bottom-6 right-6 z-40">
      <button
        type="button"
        onClick={onToggleMode}
        className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl font-semibold text-sm shadow-lg transition-transform active:scale-[0.98] cursor-pointer whitespace-nowrap border min-h-[44px] ${
          mode === 'customer'
            ? 'bg-slate-900 hover:bg-slate-800 text-white border-slate-700'
            : 'bg-emerald-600 hover:bg-emerald-700 text-white border-emerald-500'
        }`}
      >
        <ArrowLeftRight className="w-4 h-4 shrink-0" aria-hidden="true" />
        <span>
          {mode === 'customer' ? 'Switch ke Mode Owner' : 'Switch ke Mode Pembeli'}
        </span>
        {mode === 'customer' && pendingOrdersCount > 0 && (
          <span className="font-mono-code tabular-nums text-amber-300 font-bold">
            · {pendingOrdersCount}
          </span>
        )}
      </button>
    </div>
  );
};
