import React, { useEffect, useState } from 'react';
import { MapPin, Clock, Check, X } from 'lucide-react';
import { Branch, Region, RegionCode } from '../types/freshgroup';
import { formatRupiah } from '../utils/commerce';
import { BranchMapD3 } from './BranchMapD3';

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
  const [hoveredBranchId, setHoveredBranchId] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setSelectedCity(currentBranch.regionCode);
    setHoveredBranchId(null);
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
      className="fixed inset-0 z-50 flex items-center justify-center p-3 md:p-5 bg-slate-950/55 backdrop-blur-sm"
    >
      <div className="w-full max-w-4xl max-h-[92vh] bg-white rounded-2xl border border-slate-200 flex flex-col overflow-hidden shadow-xl">
        <div className="px-5 md:px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4 shrink-0">
          <div>
            <h2 id="branch-selector-title" className="text-lg font-bold text-slate-900">
              Pilih Kota &amp; Cabang Fresh Group
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Jelajahi peta distribusi layanan Jambi, Palembang, dan Kaliwungu atau pilih cabang langsung.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup pemilih cabang"
            className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Responsive Split Content: D3 Map + City Branch List */}
        <div className="grid grid-cols-1 lg:grid-cols-12 overflow-y-auto flex-1">
          {/* Left: Interactive D3 Geographic Map */}
          <div className="lg:col-span-6 p-4 md:p-5 border-b lg:border-b-0 lg:border-r border-slate-200 bg-slate-50/40">
            <BranchMapD3
              regions={regions}
              branches={branches}
              selectedCity={selectedCity}
              activeBranchId={activeBranchId}
              hoveredBranchId={hoveredBranchId}
              onHoverBranch={setHoveredBranchId}
              onSelectCity={setSelectedCity}
              onSelectBranch={(branchId) => {
                onSelectBranch(branchId);
                onClose();
              }}
            />
          </div>

          {/* Right: City Tabs & Branch Cards */}
          <div className="lg:col-span-6 flex flex-col min-h-0">
            <div className="px-4 md:px-5 pt-4 shrink-0">
              <div className="grid grid-cols-3 gap-1.5 p-1 bg-slate-100 rounded-xl">
                {regions.map((region) => {
                  const active = selectedCity === region.code;
                  return (
                    <button
                      key={region.id}
                      type="button"
                      onClick={() => setSelectedCity(region.code)}
                      className={`py-2 px-2.5 rounded-lg text-xs md:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                        active
                          ? 'bg-white text-emerald-700 shadow-sm'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {region.name}
                      {region.isHq ? ' (HQ)' : ''}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="p-4 md:p-5 space-y-3 lg:overflow-y-auto lg:max-h-[430px]">
              {cityBranches.map((branch) => {
                const isSelected = branch.id === activeBranchId;
                const isHovered = branch.id === hoveredBranchId;
                return (
                  <button
                    key={branch.id}
                    type="button"
                    onMouseEnter={() => setHoveredBranchId(branch.id)}
                    onMouseLeave={() => setHoveredBranchId(null)}
                    onClick={() => {
                      onSelectBranch(branch.id);
                      onClose();
                    }}
                    className={`w-full text-left p-4 rounded-xl border transition-colors cursor-pointer flex items-start justify-between gap-4 ${
                      isSelected
                        ? 'border-emerald-600 bg-emerald-50/50'
                        : isHovered
                        ? 'border-amber-400 bg-amber-50/30'
                        : 'border-slate-200 bg-white hover:border-emerald-300 hover:bg-slate-50/60'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500">
                        <span className="font-mono-code font-medium text-slate-700">
                          {branch.branchCode}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">{branch.distanceKm} km dari lokasi</span>
                        <span aria-hidden="true">·</span>
                        <span className="text-emerald-700 font-medium">Buka</span>
                      </div>
                      <h3 className="text-sm md:text-base font-bold text-slate-900 mt-1">
                        {branch.name}
                      </h3>
                      <p className="text-xs text-slate-600 mt-1 flex items-start gap-1.5">
                        <MapPin
                          className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5"
                          aria-hidden="true"
                        />
                        <span>{branch.address}</span>
                      </p>
                      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 tabular-nums">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
                          {branch.hours}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>Gratis ongkir min. {formatRupiah(branch.freeShippingThreshold)}</span>
                      </div>
                    </div>
                    <div className="shrink-0 pt-1">
                      {isSelected ? (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                          <Check className="w-4 h-4" aria-hidden="true" />
                          Aktif
                        </span>
                      ) : (
                        <span className="text-xs font-semibold text-emerald-700">Pilih</span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
