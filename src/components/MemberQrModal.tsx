import { useEffect, useMemo, useState } from 'react';
import { Award, Sun, X } from 'lucide-react';
import { useFreshStore } from '../state/FreshStoreContext';

interface MemberQrModalProps {
  isOpen: boolean;
  onClose: () => void;
}

function buildQrGrid(seed: string, size = 15): boolean[][] {
  const grid: boolean[][] = Array.from({ length: size }, () => Array(size).fill(false));

  const drawFinder = (r0: number, c0: number) => {
    for (let r = 0; r < 5; r++) {
      for (let c = 0; c < 5; c++) {
        const isBorder = r === 0 || r === 4 || c === 0 || c === 4;
        const isCenter = r === 2 && c === 2;
        grid[r0 + r][c0 + c] = isBorder || isCenter;
      }
    }
  };

  drawFinder(0, 0);
  drawFinder(0, size - 5);
  drawFinder(size - 5, 0);

  let hash = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }

  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const inTopLeft = r < 6 && c < 6;
      const inTopRight = r < 6 && c >= size - 6;
      const inBottomLeft = r >= size - 6 && c < 6;
      if (inTopLeft || inTopRight || inBottomLeft) continue;

      hash ^= r * 31 + c * 17;
      hash = Math.imul(hash, 16777619);
      grid[r][c] = (hash >>> 0) % 2 === 0;
    }
  }

  return grid;
}

export function MemberQrModal({ isOpen, onClose }: MemberQrModalProps) {
  const { member, activeBranch } = useFreshStore();
  const [highBrightness, setHighBrightness] = useState(true);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  const qrMatrix = useMemo(() => buildQrGrid(member.memberCode, 15), [member.memberCode]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="member-qr-title"
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#0F172A]/75 sm:items-center"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[412px] overflow-hidden rounded-t-2xl border border-[#E2E8F0] bg-white sm:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between bg-[#059669] px-4 py-3 text-white">
          <div className="flex items-center gap-2">
            <Award className="h-5 w-5 text-[#FDE68A]" strokeWidth={2} aria-hidden="true" />
            <div>
              <h2 id="member-qr-title" className="font-display text-sm font-bold">
                Kartu Member Kasir
              </h2>
              <p className="text-[11px] text-[#ECFDF5]">{activeBranch.name}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup kartu QR Member"
            className="-mr-2 flex h-11 w-11 items-center justify-center rounded-lg text-white hover:bg-[#047857]"
          >
            <X className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
          </button>
        </div>

        <div className={`p-5 text-center transition-colors ${highBrightness ? 'bg-white' : 'bg-[#F8FAFC]'}`}>
          <p className="text-xs font-bold text-[#0F172A]">{member.name}</p>
          <p className="tabular-nums mt-0.5 text-xs font-semibold text-[#B45309]">
            {member.tier} · {member.pointsBalance.toLocaleString('id-ID')} Fresh Poin
          </p>

          {/* Deterministic Pure SVG QR Matrix */}
          <div className="mx-auto mt-4 inline-block rounded-xl border-2 border-[#0F172A] bg-white p-3">
            <svg
              role="img"
              aria-label={`Kode QR Member ${member.memberCode}`}
              viewBox="0 0 150 150"
              className="h-40 w-40"
            >
              <rect width="150" height="150" fill="#FFFFFF" />
              {qrMatrix.map((row, rIdx) =>
                row.map((filled, cIdx) =>
                  filled ? (
                    <rect
                      key={`${rIdx}-${cIdx}`}
                      x={cIdx * 10}
                      y={rIdx * 10}
                      width="10"
                      height="10"
                      fill="#0F172A"
                    />
                  ) : null
                )
              )}
            </svg>
          </div>

          <p className="font-mono-code mt-3 text-base font-bold tracking-wider text-[#0F172A]">
            {member.memberCode}
          </p>
          <p className="mt-1 text-xs text-[#475569]">
            Tunjukkan kode ini ke kasir di Jambi, Palembang, atau Tanggerang untuk kumpulkan poin.
          </p>

          <button
            type="button"
            onClick={() => setHighBrightness((v) => !v)}
            className="mt-4 flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-[#F1F5F9] px-3 text-xs font-bold text-[#0F172A] hover:bg-[#E2E8F0]"
          >
            <Sun className="h-4 w-4 text-[#B45309]" strokeWidth={1.75} aria-hidden="true" />
            <span>{highBrightness ? 'Mode Kontras Maksimal Aktif' : 'Aktifkan Kontras Maksimal'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
