import React, { useEffect, useState } from 'react';
import { MapPin, Clock, Phone, Check, X } from 'lucide-react';
import { Branch, Region, RegionCode } from '../types/freshgroup';
import { formatRupiah } from '../utils/commerce';

interface BranchSelectorModalProps {
  isOpen: boolean;
  onClose: () => void;
  regions: Region[];
  branches: Branch[];
  activeBranchId: string;
  onSelectBranch: (branchId: string) => void;
}

export const BranchSelectorModal: React.FC<BranchSelectorModalProps> = ({
  isOpen,
  onClose,
  regions,
  branches,
  activeBranchId,
  onSelectBranch,
}) => {
  const currentBranch = branches.find((b) => b.id === activeBranchId) ?? branches[0];
  const [selectedCity, setSelectedCity] = useState<RegionCode>(currentBranch.regionCode);

  useEffect(() => {
    if (!isOpen) return;
    setSelectedCity(currentBranch.regionCode);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, currentBranch.regionCode, onClose]);

  if (!isOpen) return null;

  const cityBranches = branches
    .filter((b) => b.regionCode === selectedCity)
    .sort((a, b) => a.distanceKm - b.distanceKm);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="branch-selector-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center p-3 md:p-5 bg-stone-950/55 backdrop-blur-sm"
    >
      <div className="w-full max-w-2xl max-h-[92vh] bg-white rounded-2xl border border-stone-200 flex flex-col overflow-hidden shadow-xl">
        <div className="px-5 md:px-6 py-4 border-b border-stone-200 flex items-center justify-between gap-4 shrink-0">
          <div>
            <h2 id="branch-selector-title" className="text-lg font-semibold text-stone-900">
              Pilih Kota &amp; Cabang Fresh Group
            </h2>
            <p className="text-xs text-stone-500 mt-0.5">
              Pilih kota lalu tentukan cabang Fresh Group yang ingin digunakan.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup pemilih cabang"
            className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg border border-stone-200 text-stone-600 hover:bg-stone-50 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-4 md:px-5 pt-4 shrink-0">
          <div className="grid grid-cols-3 gap-1.5 p-1 bg-stone-100 rounded-xl">
            {regions.map((region) => {
              const active = selectedCity === region.code;
              return (
                <button
                  key={region.id}
                  type="button"
                  onClick={() => setSelectedCity(region.code)}
                  className={`py-2 px-2.5 rounded-lg text-xs md:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-white text-fresh-700 shadow-sm'
                      : 'text-stone-600 hover:text-stone-900'
                  }`}
                >
                  {region.name}
                  {region.isHq ? ' (HQ)' : ''}
                </button>
              );
            })}
          </div>
        </div>

        <div className="p-4 md:p-5 space-y-3 overflow-y-auto flex-1">
          {cityBranches.map((branch) => {
            const isSelected = branch.id === activeBranchId;
            return (
              <button
                key={branch.id}
                type="button"
                onClick={() => {
                  onSelectBranch(branch.id);
                  onClose();
                }}
                className={`w-full text-left p-4 rounded-xl border transition-colors cursor-pointer flex items-start justify-between gap-4 ${
                  isSelected
                    ? 'border-fresh-600 bg-fresh-50/50'
                    : 'border-stone-200 bg-white hover:border-fresh-300 hover:bg-stone-50/60'
                }`}
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-stone-500">
                    <span className="font-mono-code font-medium text-stone-700">
                      {branch.branchCode}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{branch.distanceKm} km dari lokasi</span>
                    <span aria-hidden="true">·</span>
                    <span className="text-fresh-700 font-medium">Buka</span>
                  </div>
                  <h3 className="text-sm md:text-base font-semibold text-stone-900 mt-1">
                    {branch.name}
                  </h3>
                  <p className="text-xs text-stone-600 mt-1 flex items-start gap-1.5">
                    <MapPin
                      className="w-3.5 h-3.5 text-stone-400 shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <span>{branch.address}</span>
                  </p>
                  <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-stone-500 tabular-nums">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-stone-400" aria-hidden="true" />
                      {branch.hours}
                    </span>
                    {branch.whatsapp && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-1">
                          <Phone className="w-3.5 h-3.5 text-stone-400" aria-hidden="true" />
                          {branch.whatsapp}
                        </span>
                      </>
                    )}
                    <span aria-hidden="true">·</span>
                    <span>Gratis ongkir min. {formatRupiah(branch.freeShippingThreshold)}</span>
                  </div>
                </div>
                <div className="shrink-0 pt-1">
                  {isSelected ? (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-fresh-700">
                      <Check className="w-4 h-4" aria-hidden="true" />
                      Aktif
                    </span>
                  ) : (
                    <span className="text-xs font-semibold text-fresh-700">Pilih</span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
