import { BarChart3, ShoppingBag, Store } from 'lucide-react';
import { useFreshStore } from '../state/FreshStoreContext';

export function DemoModeBar() {
  const { mode, setMode, orders, adminBranchId } = useFreshStore();

  const branchActiveQueueCount = orders.filter(
    (o) =>
      o.branchId === adminBranchId &&
      o.status !== 'completed' &&
      o.status !== 'cancelled'
  ).length;

  return (
    <div
      role="region"
      aria-label="Pengalih Peran Aplikasi Fresh Group"
      className="sticky top-0 z-40 w-full border-b border-[#0F172A]/10 bg-[#0F172A] text-white"
    >
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-2 py-1.5 sm:px-4">
        <div className="hidden min-w-0 items-center gap-2 sm:flex">
          <span className="font-display truncate text-sm font-bold tracking-tight text-white">
            Fresh Group
          </span>
          <span className="text-xs text-[#CBD5E1]" aria-hidden="true">
            ·
          </span>
          <span className="hidden truncate text-xs text-[#CBD5E1] md:inline">
            Jambi · Palembang · Tanggerang
          </span>
        </div>

        <div
          role="group"
          aria-label="Pilih Peran Demo"
          className="mx-auto flex w-full max-w-[400px] items-center gap-1 rounded-lg bg-[#1E293B] p-0.5 sm:mx-0 sm:w-auto sm:max-w-none"
        >
          <button
            type="button"
            onClick={() => setMode('customer')}
            aria-pressed={mode === 'customer'}
            className={`flex min-h-[36px] flex-1 items-center justify-center gap-1 whitespace-nowrap rounded-md px-2 text-[11px] font-semibold transition-colors duration-150 sm:flex-none sm:gap-1.5 sm:px-2.5 sm:text-xs ${
              mode === 'customer'
                ? 'bg-[#047857] text-white'
                : 'text-[#CBD5E1] hover:bg-[#334155] hover:text-white'
            }`}
          >
            <ShoppingBag className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
            <span>Pelanggan</span>
          </button>

          <button
            type="button"
            onClick={() => setMode('branch_admin')}
            aria-pressed={mode === 'branch_admin'}
            className={`flex min-h-[36px] flex-1 items-center justify-center gap-1 whitespace-nowrap rounded-md px-2 text-[11px] font-semibold transition-colors duration-150 sm:flex-none sm:gap-1.5 sm:px-2.5 sm:text-xs ${
              mode === 'branch_admin'
                ? 'bg-[#F59E0B] text-[#0F172A]'
                : 'text-[#CBD5E1] hover:bg-[#334155] hover:text-white'
            }`}
          >
            <Store className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
            <span>Admin Cabang</span>
            {branchActiveQueueCount > 0 && (
              <span
                className={`tabular-nums rounded px-1 py-0.5 text-[10px] font-bold leading-none ${
                  mode === 'branch_admin'
                    ? 'bg-[#0F172A] text-white'
                    : 'bg-[#F59E0B] text-[#0F172A]'
                }`}
              >
                {branchActiveQueueCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setMode('owner')}
            aria-pressed={mode === 'owner'}
            className={`flex min-h-[36px] flex-1 items-center justify-center gap-1 whitespace-nowrap rounded-md px-2 text-[11px] font-semibold transition-colors duration-150 sm:flex-none sm:gap-1.5 sm:px-2.5 sm:text-xs ${
              mode === 'owner'
                ? 'bg-white text-[#0F172A]'
                : 'text-[#CBD5E1] hover:bg-[#334155] hover:text-white'
            }`}
          >
            <BarChart3 className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
            <span>Owner (HQ)</span>
          </button>
        </div>
      </div>
    </div>
  );
}
