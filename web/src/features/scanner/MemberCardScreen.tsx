import { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Check, Copy, Lock, QrCode, ScanBarcode, Sun, X } from 'lucide-react';
import { quick, spring, tap } from '../../lib/motion';
import type { SessionMember } from '../../lib/session';
import { useMemberStore } from '../../state/MemberStore';

export interface MemberCardScreenProps {
  member?: SessionMember;
  onToast: (message: string) => void;
  onClose: () => void;
}

type CodeMode = 'qr' | 'barcode';

const POINT_GUARD_STORAGE_KEY = 'fresh-group.point-redeem-guard.v1';

function readPointGuard(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    const raw = window.localStorage.getItem(POINT_GUARD_STORAGE_KEY);
    return raw === null ? true : raw === '1';
  } catch {
    return true;
  }
}

function writePointGuard(enabled: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(POINT_GUARD_STORAGE_KEY, enabled ? '1' : '0');
  } catch {
    // Abaikan jika penyimpanan dibatasi
  }
}

function buildDeterministicMatrix(seedText: string, size = 21): boolean[][] {
  let hash = 2166136261;
  for (let i = 0; i < seedText.length; i += 1) {
    hash ^= seedText.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }

  const grid: boolean[][] = Array.from({ length: size }, () =>
    Array.from({ length: size }, () => false),
  );

  const drawFinder = (r0: number, c0: number) => {
    for (let r = 0; r < 7; r += 1) {
      for (let c = 0; c < 7; c += 1) {
        const isBorder = r === 0 || r === 6 || c === 0 || c === 6;
        const isInner = r >= 2 && r <= 4 && c >= 2 && c <= 4;
        const row = grid[r0 + r];
        if (row) row[c0 + c] = isBorder || isInner;
      }
    }
  };

  drawFinder(0, 0);
  drawFinder(0, size - 7);
  drawFinder(size - 7, 0);

  for (let r = 0; r < size; r += 1) {
    for (let c = 0; c < size; c += 1) {
      const inTopLeft = r < 8 && c < 8;
      const inTopRight = r < 8 && c >= size - 8;
      const inBottomLeft = r >= size - 8 && c < 8;
      if (inTopLeft || inTopRight || inBottomLeft) continue;

      hash ^= (r * 31 + c * 17) & 0xff;
      hash = Math.imul(hash, 16777619);
      const row = grid[r];
      if (row) row[c] = (Math.abs(hash) + r + c) % 3 !== 0;
    }
  }

  return grid;
}

function buildBarcodeBars(seedText: string): Array<{ width: number; dark: boolean }> {
  const bars: Array<{ width: number; dark: boolean }> = [
    { width: 3, dark: true },
    { width: 2, dark: false },
    { width: 2, dark: true },
    { width: 2, dark: false },
  ];
  for (let i = 0; i < seedText.length; i += 1) {
    const code = seedText.charCodeAt(i);
    bars.push({ width: (code % 3) + 1, dark: true });
    bars.push({ width: ((code >> 2) % 2) + 1, dark: false });
    bars.push({ width: ((code >> 4) % 3) + 1, dark: true });
    bars.push({ width: 2, dark: false });
  }
  bars.push({ width: 3, dark: true }, { width: 2, dark: false }, { width: 2, dark: true });
  return bars;
}

export default function MemberCardScreen({ onToast, onClose }: MemberCardScreenProps) {
  const store = useMemberStore();
  const [mode, setMode] = useState<CodeMode>('qr');
  const [copied, setCopied] = useState(false);
  const [highBrightness, setHighBrightness] = useState(true);
  const [pointGuard, setPointGuard] = useState<boolean>(() => readPointGuard());

  const rawPhone = store.user.phone.trim();
  const phoneDisplay = rawPhone && rawPhone !== '-' ? rawPhone : 'Belum diatur';
  const rawMemberCode = store.user.memberCode.trim();
  const memberCode = rawMemberCode && rawMemberCode !== '-' ? rawMemberCode : 'Belum diatur';
  const pointsBalance = store.pointsBalance;

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const qrMatrix = useMemo(
    () => buildDeterministicMatrix(`${memberCode}:${pointGuard ? 'LOCK' : 'OPEN'}`, 21),
    [memberCode, pointGuard],
  );
  const barcodeBars = useMemo(() => buildBarcodeBars(memberCode), [memberCode]);

  const handleCopyMemberCode = async () => {
    const copyPayload =
      phoneDisplay !== 'Belum diatur' ? `${phoneDisplay} · ${memberCode}` : memberCode;
    try {
      await navigator.clipboard.writeText(memberCode);
      setCopied(true);
      onToast(`Kode member ${memberCode} disalin.`);
    } catch {
      onToast(`Identitas member: ${copyPayload}`);
    }
  };

  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(false), 2000);
    return () => window.clearTimeout(timer);
  }, [copied]);

  const handleToggleBrightness = () => {
    const next = !highBrightness;
    setHighBrightness(next);
    onToast(next ? 'Mode layar cerah kasir diaktifkan.' : 'Mode layar cerah kasir dimatikan.');
  };

  const handleToggleGuard = () => {
    const next = !pointGuard;
    setPointGuard(next);
    writePointGuard(next);
    onToast(
      next ? 'Pengaman redeem poin kasir diaktifkan.' : 'Pengaman redeem poin kasir dinonaktifkan.',
    );
  };

  return (
    <motion.div
      className={`floy-overlay fmcard-overlay mcard-overlay${highBrightness ? ' is-bright' : ''}`}
      role="dialog"
      aria-modal="true"
      aria-labelledby="member-card-title"
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 14 }}
      transition={spring}
    >
      <div className="fmcard-page mcard-page">
        {/* Toolbar Putih Mode Fokus (z-50) + tombol X >= 40x40px */}
        <header className="mcard-header fmcard-header">
          <div className="mcard-header-left">
            <button
              type="button"
              className="mcard-close-btn fmcard-close-btn"
              onClick={onClose}
              aria-label="Tutup Kartu Member"
            >
              <X size={20} strokeWidth={1.75} aria-hidden="true" />
            </button>
            <h1 id="member-card-title" className="mcard-header-title fmcard-header-title">
              Kartu Member
            </h1>
          </div>
        </header>

        <div className="fmcard-body mcard-body">
          {/* Header Ringkas: Judul + subteks kiri, /assets/icon-qr-member.webp (40x40px) kanan */}
          <section className="fmcard-profile-head" aria-label="Identitas Member">
            <div className="fmcard-profile-main">
              <h2>No. Handphone &amp; Barcode Member</h2>
              <p>Tunjukkan ke kasir sebelum transaksi untuk mencatat Fresh Poin Anda.</p>
            </div>
            <div className="fmcard-profile-icon-wrap" aria-hidden="true">
              <img
                src="/assets/icon-qr-member.webp"
                alt=""
                width={40}
                height={40}
                decoding="async"
                className="fmcard-header-qr-icon"
              />
            </div>
          </section>

          {/* Kotak Info Identitas (#FAFAF9, border 1px #E7E5E4, radius 10px) */}
          <section
            className="fmcard-id-strip fbox-recessed"
            aria-label="Nomor Handphone dan Kode Member"
          >
            <div className="fmcard-id-col">
              <span className="fmcard-id-label">Nomor WhatsApp &amp; Kode Member</span>
              <div className="fmcard-id-values">
                <strong className="tabular-num">{phoneDisplay}</strong>
                <span className="fmcard-id-dot" aria-hidden="true">
                  ·
                </span>
                <span className="fmcard-id-code mono tabular-num">{memberCode}</span>
              </div>
            </div>
            <motion.button
              type="button"
              className="fmcard-copy-btn"
              onClick={() => void handleCopyMemberCode()}
              whileTap={tap}
              transition={quick}
              aria-label={`Salin kode member ${memberCode}`}
            >
              {copied ? (
                <>
                  <Check size={14} strokeWidth={1.75} aria-hidden="true" />
                  <span>Disalin</span>
                </>
              ) : (
                <>
                  <Copy size={14} strokeWidth={1.75} aria-hidden="true" />
                  <span>Salin</span>
                </>
              )}
            </motion.button>
          </section>

          {/* 1 Kode Aktif Utuh di Atas Lipatan Layar + Toggle Pil QR Code | Barcode */}
          <section className="fmcard-code-stage fbox-elevated" aria-label="Kode pindai kasir">
            <div className="fmcard-code-canvas">
              {mode === 'qr' ? (
                <div className="fmcard-qr-wrap" role="img" aria-label={`QR Code ${memberCode}`}>
                  <svg
                    viewBox="0 0 21 21"
                    width="152"
                    height="152"
                    shapeRendering="crispEdges"
                    className="fmcard-qr-svg"
                  >
                    {qrMatrix.map((row, rIdx) =>
                      row.map((cell, cIdx) =>
                        cell ? (
                          <rect
                            key={`${rIdx}-${cIdx}`}
                            x={cIdx}
                            y={rIdx}
                            width={1}
                            height={1}
                            fill="currentColor"
                          />
                        ) : null,
                      ),
                    )}
                  </svg>
                </div>
              ) : (
                <div
                  className="fmcard-barcode-wrap"
                  role="img"
                  aria-label={`Barcode ${memberCode}`}
                >
                  <svg
                    viewBox={`0 0 ${barcodeBars.reduce((acc, b) => acc + b.width, 0)} 88`}
                    width="264"
                    height="112"
                    preserveAspectRatio="none"
                    shapeRendering="crispEdges"
                    className="fmcard-barcode-svg"
                  >
                    {(() => {
                      let xOffset = 0;
                      return barcodeBars.map((bar, idx) => {
                        const x = xOffset;
                        xOffset += bar.width;
                        return bar.dark ? (
                          <rect
                            key={idx}
                            x={x}
                            y={0}
                            width={bar.width}
                            height={88}
                            fill="currentColor"
                          />
                        ) : null;
                      });
                    })()}
                  </svg>
                </div>
              )}

              <strong className="fmcard-code-caption mono tabular-num">{memberCode}</strong>
            </div>

            <div
              className="mcard-mode-toggle fmcard-mode-toggle"
              role="tablist"
              aria-label="Pilih format kode kasir"
            >
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'qr'}
                className={`mcard-mode-btn fmcard-mode-btn${mode === 'qr' ? ' is-active' : ''}`}
                onClick={() => setMode('qr')}
              >
                <QrCode size={15} strokeWidth={1.75} aria-hidden="true" />
                <span>QR Code</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'barcode'}
                className={`mcard-mode-btn fmcard-mode-btn${mode === 'barcode' ? ' is-active' : ''}`}
                onClick={() => setMode('barcode')}
              >
                <ScanBarcode size={15} strokeWidth={1.75} aria-hidden="true" />
                <span>Barcode</span>
              </button>
            </div>
          </section>

          {/* Kontrol Kecerahan Layar Kasir: Aktifkan / Matikan */}
          <section
            className="mcard-brightness-card fmcard-brightness-card fbox-recessed"
            aria-label="Kecerahan layar kasir"
          >
            <div className="fmcard-security-copy">
              <div className="fmcard-security-title">
                <Sun size={16} strokeWidth={1.75} aria-hidden="true" />
                <strong>Kecerahan layar</strong>
              </div>
              <p className="mcard-security-desc">
                {highBrightness
                  ? 'Layar diperjelas agar kasir mudah memindai kode member.'
                  : 'Aktifkan untuk memperjelas tampilan kode saat dipindai kasir.'}
              </p>
            </div>
            <motion.button
              type="button"
              className={`fmcard-bright-action${highBrightness ? ' is-active' : ''}`}
              onClick={handleToggleBrightness}
              aria-pressed={highBrightness}
              whileTap={tap}
              transition={quick}
            >
              {highBrightness ? 'Matikan' : 'Aktifkan'}
            </motion.button>
          </section>

          {/* Baris Sakelar Pengaman Redeem Poin */}
          <section
            className="mcard-security-card fmcard-security-card fbox-recessed"
            aria-label="Pengaman redeem poin"
          >
            <div className="fmcard-security-copy">
              <div className="fmcard-security-title">
                <Lock size={16} strokeWidth={1.75} aria-hidden="true" />
                <strong>Pengaman redeem poin</strong>
                <span className={`fmcard-guard-status${pointGuard ? ' is-on' : ''}`}>
                  {pointGuard ? 'Aktif' : 'Nonaktif'}
                </span>
              </div>
              <p className="mcard-security-desc">
                {pointGuard
                  ? `Kasir akan meminta konfirmasi langsung sebelum memotong saldo ${pointsBalance.toLocaleString('id-ID')} Fresh Poin Anda.`
                  : `Poin dapat langsung dipotong di kasir tanpa konfirmasi tambahan.`}
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={pointGuard}
              aria-label="Pengaman redeem poin"
              className={`mcard-switch fmcard-switch${pointGuard ? ' is-on' : ''}`}
              onClick={handleToggleGuard}
            >
              <span className="mcard-switch-thumb fmcard-switch-thumb" />
            </button>
          </section>

          <motion.button
            type="button"
            className="btn-primary fmcard-done-btn"
            onClick={onClose}
            whileTap={tap}
            transition={quick}
          >
            Tutup
          </motion.button>
        </div>
      </div>
    </motion.div>
  );
}
