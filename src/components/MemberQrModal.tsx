import React, { useEffect, useMemo, useState } from 'react';
import { Sun, X, Check } from 'lucide-react';
import { MemberProfile } from '../types/freshgroup';
import { formatRupiah } from '../utils/commerce';

interface MemberQrModalProps {
  isOpen: boolean;
  onClose: () => void;
  member: MemberProfile;
  activeBranchName: string;
}

// Deterministic 21x21 QR matrix generator seeded from memberCode
function buildQrMatrix(seed: string): boolean[][] {
  const size = 21;
  const grid: boolean[][] = Array.from({ length: size }, () => Array(size).fill(false));

  const placeFinder = (rowOffset: number, colOffset: number) => {
    for (let r = 0; r < 7; r++) {
      for (let c = 0; c < 7; c++) {
        const isBorder = r === 0 || r === 6 || c === 0 || c === 6;
        const isCenter = r >= 2 && r <= 4 && c >= 2 && c <= 4;
        grid[rowOffset + r][colOffset + c] = isBorder || isCenter;
      }
    }
  };

  placeFinder(0, 0);
  placeFinder(0, size - 7);
  placeFinder(size - 7, 0);

  let hash = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }

  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const inTopLeft = r < 8 && c < 8;
      const inTopRight = r < 8 && c >= size - 8;
      const inBottomLeft = r >= size - 8 && c < 8;
      if (inTopLeft || inTopRight || inBottomLeft) continue;

      if (r === 6 || c === 6) {
        grid[r][c] = (r + c) % 2 === 0;
        continue;
      }

      hash ^= (r * 31 + c * 17) & 0xff;
      hash = Math.imul(hash, 16777619);
      grid[r][c] = (hash & 1) === 1;
    }
  }
  return grid;
}

function buildBarcodeBars(code: string): number[] {
  const widths: number[] = [2, 1, 2, 1];
  for (let i = 0; i < code.length; i++) {
    const ch = code.charCodeAt(i);
    widths.push(((ch >> 1) % 3) + 1);
    widths.push(((ch >> 3) % 2) + 1);
    widths.push(((ch >> 5) % 3) + 1);
    widths.push(1);
  }
  widths.push(2, 1, 2);
  return widths;
}

export const MemberQrModal: React.FC<MemberQrModalProps> = ({
  isOpen,
  onClose,
  member,
  activeBranchName,
}) => {
  const [brightMode, setBrightMode] = useState(true);

  const matrix = useMemo(() => buildQrMatrix(member.memberCode), [member.memberCode]);
  const barcodeWidths = useMemo(() => buildBarcodeBars(member.memberCode), [member.memberCode]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  let barX = 0;
  const totalBarWidth = barcodeWidths.reduce((a, b) => a + b, 0);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="qr-member-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm"
    >
      <div
        className={`w-full max-w-md rounded-2xl border p-6 transition-colors ${
          brightMode
            ? 'bg-white border-slate-200 text-slate-900'
            : 'bg-slate-900 border-slate-700 text-white'
        }`}
      >
        <div className="flex items-start justify-between gap-4 mb-5">
          <div>
            <p
              className={`text-xs font-medium ${
                brightMode ? 'text-emerald-700' : 'text-emerald-400'
              }`}
            >
              Kartu Member Omnichannel · {member.tier}
            </p>
            <h2 id="qr-member-title" className="text-xl font-bold mt-0.5">
              {member.name}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup Kartu QR Member"
            className={`min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg border transition-colors cursor-pointer ${
              brightMode
                ? 'border-slate-200 text-slate-600 hover:bg-slate-100'
                : 'border-slate-700 text-slate-300 hover:bg-slate-800'
            }`}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5 text-center text-slate-900">
          {/* QR Code SVG */}
          <div className="inline-block p-3 bg-white border border-slate-200 rounded-xl">
            <svg
              width="168"
              height="168"
              viewBox="0 0 21 21"
              role="img"
              aria-label={`QR Code Member ${member.memberCode}`}
              shapeRendering="crispEdges"
            >
              <rect width="21" height="21" fill="#ffffff" />
              {matrix.map((row, r) =>
                row.map((filled, c) =>
                  filled ? (
                    <rect key={`${r}-${c}`} x={c} y={r} width="1" height="1" fill="#0f172a" />
                  ) : null
                )
              )}
            </svg>
          </div>

          {/* 1D Barcode SVG for physical cashier laser scanners */}
          <div className="mt-4 pt-4 border-t border-slate-100">
            <svg
              className="mx-auto w-full max-w-[260px] h-12"
              viewBox={`0 0 ${totalBarWidth} 40`}
              preserveAspectRatio="none"
              role="img"
              aria-label={`Barcode 1D ${member.memberCode}`}
            >
              {barcodeWidths.map((w, idx) => {
                const x = barX;
                barX += w;
                return idx % 2 === 0 ? (
                  <rect key={idx} x={x} y={0} width={w} height={40} fill="#0f172a" />
                ) : null;
              })}
            </svg>
            <p className="font-mono-code text-sm font-semibold tracking-widest text-slate-800 mt-2">
              {member.memberCode}
            </p>
          </div>
        </div>

        <div className="mt-4 flex items-center justify-between text-sm">
          <div>
            <p className={brightMode ? 'text-slate-500' : 'text-slate-400'}>Saldo Fresh Poin</p>
            <p className="font-bold text-amber-600 tabular-nums text-base">
              {member.pointsBalance.toLocaleString('id-ID')} Poin (
              {formatRupiah(member.pointsBalance)})
            </p>
          </div>
          <button
            type="button"
            onClick={() => setBrightMode((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
              brightMode
                ? 'bg-amber-50 border-amber-200 text-amber-800'
                : 'bg-slate-800 border-slate-700 text-slate-200'
            }`}
          >
            <Sun className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{brightMode ? 'Layar Terang Aktif' : 'Terangkan Layar'}</span>
          </button>
        </div>

        <p
          className={`mt-4 pt-3 border-t text-xs flex items-center gap-1.5 ${
            brightMode
              ? 'border-slate-100 text-slate-500'
              : 'border-slate-800 text-slate-400'
          }`}
        >
          <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" aria-hidden="true" />
          <span>
            Berlaku di kasir fisik Jambi, Palembang, & Kaliwungu (aktif: {activeBranchName})
          </span>
        </p>
      </div>
    </div>
  );
};
