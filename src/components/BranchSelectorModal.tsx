import { useEffect, useState } from 'react';
import { Check, Clock, MapPin, Store, Truck, X } from 'lucide-react';
import { useFreshStore } from '../state/FreshStoreContext';
import type { RegionCode } from '../types/freshgroup';
import { formatRupiah } from '../utils/commerce';

interface BranchSelectorModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function BranchSelectorModal({ isOpen, onClose }: BranchSelectorModalProps) {
  const { regions, branches, activeBranch, cartCount, switchBranch } = useFreshStore();
  const [selectedRegion, setSelectedRegion] = useState<'ALL' | RegionCode>('ALL');

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const visibleBranches = branches.filter(
    (b) => selectedRegion === 'ALL' || b.regionCode === selectedRegion
  );

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="branch-modal-title"
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#0F172A]/60 sm:items-center"
      onClick={onClose}
    >
      <div
        className="flex max-h-[88vh] w-full max-w-[412px] flex-col overflow-hidden rounded-t-2xl border border-[#E2E8F0] bg-[#F1F5F9] sm:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#E2E8F0] bg-white px-4 py-3">
          <div>
            <h2 id="branch-modal-title" className="font-display text-base font-bold text-[#0F172A]">
              Pilih Cabang Fresh Group
            </h2>
            <p className="text-xs text-[#475569]">
              Jambi (HQ) · Palembang · Tanggerang
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup pemilih cabang"
            className="-mr-2 flex h-11 w-11 items-center justify-center rounded-lg text-[#475569] hover:bg-[#F1F5F9] hover:text-[#0F172A]"
          >
            <X className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
          </button>
        </div>

        {/* City Filter Tabs */}
        <div className="border-b border-[#E2E8F0] bg-white px-3 py-2">
          <div
            role="tablist"
            aria-label="Filter Kota Cabang"
            className="no-scrollbar flex items-center gap-1.5 overflow-x-auto"
          >
            <button
              type="button"
              role="tab"
              aria-selected={selectedRegion === 'ALL'}
              onClick={() => setSelectedRegion('ALL')}
              className={`min-h-[40px] shrink-0 rounded-lg border px-3 text-xs font-semibold ${
                selectedRegion === 'ALL'
                  ? 'border-[#059669] bg-[#059669] text-white'
                  : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#475569] hover:text-[#0F172A]'
              }`}
            >
              Semua ({branches.length})
            </button>
            {regions.map((region) => {
              const count = branches.filter((b) => b.regionCode === region.code).length;
              const active = selectedRegion === region.code;
              return (
                <button
                  key={region.code}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSelectedRegion(region.code)}
                  className={`min-h-[40px] shrink-0 whitespace-nowrap rounded-lg border px-3 text-xs font-semibold ${
                    active
                      ? 'border-[#059669] bg-[#059669] text-white'
                      : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#475569] hover:text-[#0F172A]'
                  }`}
                >
                  {region.name} ({count})
                </button>
              );
            })}
          </div>
          {cartCount > 0 && (
            <p className="mt-2 rounded-lg bg-[#FFFBEB] px-2.5 py-1.5 text-[11px] font-medium text-[#78350F]">
              Keranjang berisi {cartCount} barang. Stok item yang kosong di cabang baru akan disesuaikan otomatis.
            </p>
          )}
        </div>

        {/* Branch List */}
        <div className="flex-1 space-y-2 overflow-y-auto p-3">
          {visibleBranches.map((branch) => {
            const isSelected = branch.id === activeBranch.id;
            const region = regions.find((r) => r.code === branch.regionCode);

            return (
              <button
                key={branch.id}
                type="button"
                onClick={() => {
                  switchBranch(branch.id);
                  onClose();
                }}
                className={`w-full rounded-xl border p-3 text-left transition-colors ${
                  isSelected
                    ? 'border-[#059669] bg-[#ECFDF5]'
                    : 'border-[#E2E8F0] bg-white hover:border-[#059669]/60'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#475569]">
                      <span className="font-mono-code text-[#0F172A]">{branch.branchCode}</span>
                      <span aria-hidden="true">·</span>
                      <span>{region?.name}</span>
                      {region?.isHq && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-[#059669]">Pusat</span>
                        </>
                      )}
                    </div>
                    <p className="mt-0.5 text-sm font-bold text-[#0F172A]">{branch.name}</p>
                    <p className="mt-0.5 flex items-start gap-1 text-xs text-[#475569]">
                      <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                      <span>{branch.address}</span>
                    </p>
                  </div>

                  {isSelected ? (
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#059669] text-white">
                      <Check className="h-4 w-4" strokeWidth={2.25} aria-hidden="true" />
                    </span>
                  ) : (
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#F1F5F9] text-[#475569]">
                      <Store className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                    </span>
                  )}
                </div>

                <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-[#E2E8F0] pt-2 text-[11px] text-[#475569]">
                  <span className="tabular-nums inline-flex items-center gap-1 font-semibold text-[#0F172A]">
                    {branch.distanceKm} km
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3 w-3" strokeWidth={1.75} aria-hidden="true" />
                    {branch.hours}
                  </span>
                  <span className="tabular-nums inline-flex items-center gap-1 font-medium text-[#047857]">
                    <Truck className="h-3 w-3" strokeWidth={1.75} aria-hidden="true" />
                    Gratis ongkir ≥ {formatRupiah(branch.freeShippingThreshold)}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
