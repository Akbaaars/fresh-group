import { useEffect, useState, type FormEvent } from 'react';
import { motion } from 'framer-motion';
import { Check, Copy, Plus, QrCode, ScanBarcode, ScanLine, SunMedium, X } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import AnimatedNumber from '../../components/AnimatedNumber';
import Barcode from '../../components/Barcode';
import DraggableBottomSheet, {
  SheetDescription,
  SheetTitle,
} from '../../components/DraggableBottomSheet';
import type { Branch, Product } from '../../data/seed';
import { LOGO_IMAGE } from '../../data/seed';
import { money } from '../../lib/format';
import { quick, spring, tap } from '../../lib/motion';
import { normalizeMemberTier, type SessionMember } from '../../lib/session';
import { useMemberStore } from '../../state/MemberStore';

export type ScannerTab = 'price' | 'member';

interface UnifiedScannerModalProps {
  initialTab?: ScannerTab;
  branch: Branch;
  products?: readonly Product[];
  availability: Record<string, boolean>;
  member: SessionMember | null;
  onAdd: (id: string) => void;
  onLogin: () => void;
  onToast: (message: string) => void;
  onClose: () => void;
}

export default function UnifiedScannerModal({
  initialTab = 'price',
  branch,
  products = [],
  availability,
  member,
  onAdd,
  onLogin,
  onToast,
  onClose,
}: UnifiedScannerModalProps) {
  const memberStore = useMemberStore();
  const [tab, setTab] = useState<ScannerTab>(initialTab);
  const [code, setCode] = useState('');
  const [addedId, setAddedId] = useState<string | null>(null);
  const [copiedMemberCode, setCopiedMemberCode] = useState(false);
  const [brightMode, setBrightMode] = useState(true);

  const sampleProducts = products.slice(0, 4);
  const trimmed = code.trim();
  const matched = trimmed
    ? products.find(
        (product) =>
          product.barcode === trimmed || product.sku.toLowerCase() === trimmed.toLowerCase(),
      )
    : undefined;
  const soldOut = matched ? availability[matched.id] === false : false;

  const tierCode = normalizeMemberTier(member?.tier);
  const syncedMemberName = memberStore.user.fullName;
  const syncedMemberCode =
    memberStore.user.memberCode && memberStore.user.memberCode !== '-'
      ? memberStore.user.memberCode
      : member?.memberCode?.trim() && member.memberCode.trim() !== '-'
        ? member.memberCode.trim()
        : member?.id
          ? `FG-${member.id
              .replace(/[^A-Za-z0-9]/g, '')
              .slice(0, 8)
              .toUpperCase()}`
          : '';
  const syncedTierLabel = memberStore.user.tierLabel;
  const syncedPoints = memberStore.pointsBalance;
  const syncedVoucherCount = memberStore.voucherCount;

  useEffect(() => {
    if (!copiedMemberCode) return;
    const timer = window.setTimeout(() => setCopiedMemberCode(false), 2000);
    return () => window.clearTimeout(timer);
  }, [copiedMemberCode]);

  const handleAddProduct = (product: Product) => {
    onAdd(product.id);
    setAddedId(product.id);
    onToast(`${product.name} ditambahkan ke keranjang.`);
  };

  const handlePriceSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (matched && !soldOut) {
      handleAddProduct(matched);
    }
  };

  const copyMemberCode = async () => {
    try {
      await navigator.clipboard.writeText(syncedMemberCode);
      setCopiedMemberCode(true);
      onToast(`Nomor member ${syncedMemberCode} disalin.`);
    } catch {
      onToast(`Nomor member Anda: ${syncedMemberCode}`);
    }
  };

  return (
    <DraggableBottomSheet
      onClose={onClose}
      ariaLabelledBy="unified-scanner-title"
      panelClassName="feature-sheet-panel"
    >
      <div className="sheet-head">
        <div>
          <SheetTitle asChild>
            <h2 id="unified-scanner-title">
              {tab === 'price' ? 'Cek Harga Produk' : 'Kartu Member Kasir'}
            </h2>
          </SheetTitle>
          <SheetDescription asChild>
            <p>
              {tab === 'price'
                ? `Arahkan atau masukkan nomor barcode kemasan untuk memeriksa harga di ${branch.name}.`
                : 'Tunjukkan QR Code atau Barcode ini kepada kasir untuk mencatat poin belanja Anda.'}
            </p>
          </SheetDescription>
        </div>
        <button className="icon-btn" type="button" onClick={onClose} aria-label="Tutup">
          <X size={18} aria-hidden="true" />
        </button>
      </div>

      <div className="sheet-body feature-sheet-body">
        <div className="seg" role="tablist" aria-label="Mode pemindai">
          <motion.button
            type="button"
            role="tab"
            aria-selected={tab === 'price'}
            className={tab === 'price' ? 'is-active' : ''}
            whileTap={tap}
            transition={quick}
            onClick={() => setTab('price')}
          >
            {tab === 'price' ? (
              <motion.span className="tab-ind" layoutId="scanner-mode-tab" transition={spring} />
            ) : null}
            <ScanLine size={14} strokeWidth={1.75} aria-hidden="true" />
            <span>Cek Harga Produk</span>
          </motion.button>
          <motion.button
            type="button"
            role="tab"
            aria-selected={tab === 'member'}
            className={tab === 'member' ? 'is-active' : ''}
            whileTap={tap}
            transition={quick}
            onClick={() => setTab('member')}
          >
            {tab === 'member' ? (
              <motion.span className="tab-ind" layoutId="scanner-mode-tab" transition={spring} />
            ) : null}
            <QrCode size={14} strokeWidth={1.75} aria-hidden="true" />
            <span>Kartu Member Kasir</span>
          </motion.button>
        </div>

        {tab === 'price' ? (
          <div className="feature-scanner-pane">
            <div className="feature-viewfinder" aria-hidden="true">
              <div className="feature-viewfinder-frame">
                <span className="feature-corner tl" />
                <span className="feature-corner tr" />
                <span className="feature-corner bl" />
                <span className="feature-corner br" />
                <span className="feature-laser" />
                <ScanBarcode size={34} strokeWidth={1.75} className="feature-vf-icon" />
                <small>Area bidik barcode kemasan di {branch.name}</small>
              </div>
            </div>

            <form className="scan-form" onSubmit={handlePriceSubmit}>
              <label className="field-label" htmlFor="scanner-barcode-input">
                Nomor barcode kemasan
              </label>
              <div className="scan-row">
                <input
                  id="scanner-barcode-input"
                  className="field-input mono scan-input"
                  type="text"
                  inputMode="text"
                  autoComplete="off"
                  placeholder="Contoh: 8992741956012"
                  value={code}
                  onChange={(event) => {
                    setCode(event.target.value);
                    setAddedId(null);
                  }}
                />
                {code ? (
                  <button
                    className="feature-btn-ghost"
                    type="button"
                    onClick={() => {
                      setCode('');
                      setAddedId(null);
                    }}
                  >
                    Hapus
                  </button>
                ) : null}
              </div>
            </form>

            <div className="scan-result" aria-live="polite">
              {!trimmed ? (
                <p className="scan-idle">
                  <ScanBarcode size={16} strokeWidth={1.75} aria-hidden="true" />
                  Hasil harga cabang {branch.name} akan muncul di sini.
                </p>
              ) : matched ? (
                <article className="feature-scan-card">
                  <img src={matched.img} alt={matched.name} width={64} height={64} />
                  <div className="feature-scan-copy">
                    <strong>{matched.name}</strong>
                    <small>
                      <span className="mono">{matched.barcode ?? matched.sku}</span> ·{' '}
                      {matched.unit}
                    </small>
                    <div className="feature-scan-prices">
                      <strong className="tabular">{money(matched.price)}</strong>
                      {matched.price < matched.base ? (
                        <s className="tabular">{money(matched.base)}</s>
                      ) : null}
                    </div>
                    <span className={`scan-stock${soldOut ? ' is-out' : ''}`}>
                      {soldOut ? `Stok habis di ${branch.name}` : `Tersedia di ${branch.name}`}
                    </span>
                  </div>
                  <motion.button
                    className="btn-primary feature-scan-add"
                    type="button"
                    disabled={soldOut}
                    onClick={() => handleAddProduct(matched)}
                    whileTap={tap}
                    transition={quick}
                  >
                    {addedId === matched.id ? (
                      <>
                        <Check size={14} strokeWidth={1.75} aria-hidden="true" />
                        <span>Ditambah</span>
                      </>
                    ) : (
                      <>
                        <Plus size={14} strokeWidth={1.75} aria-hidden="true" />
                        <span>Keranjang</span>
                      </>
                    )}
                  </motion.button>
                </article>
              ) : (
                <p className="scan-miss">
                  Barcode <span className="mono">{trimmed}</span> tidak ditemukan di katalog{' '}
                  {branch.name}.
                </p>
              )}
            </div>

            <p className="suggest-label scan-label">Pintasan barcode dari katalog {branch.name}</p>
            <div className="scan-samples">
              {sampleProducts.map((product) => (
                <button
                  key={product.id}
                  className="scan-sample"
                  type="button"
                  onClick={() => {
                    setCode(product.barcode ?? product.sku);
                    setAddedId(null);
                  }}
                >
                  <span className="mono">{product.barcode ?? product.sku}</span>
                  <small>{product.name}</small>
                </button>
              ))}
            </div>
          </div>
        ) : member ? (
          <div className={`feature-kasir-wrap${brightMode ? ' is-bright' : ''}`}>
            <div className="feature-brightness-bar">
              <span className="feature-brightness-note">
                <SunMedium size={15} strokeWidth={1.75} aria-hidden="true" />
                <span>
                  {brightMode
                    ? 'Mode layar terang aktif untuk pemindaian kasir'
                    : 'Aktifkan layar terang agar kasir mudah memindai'}
                </span>
              </span>
              <button
                type="button"
                className="feature-btn-ghost"
                onClick={() => setBrightMode((prev) => !prev)}
              >
                {brightMode ? 'Standar' : 'Terangkan'}
              </button>
            </div>

            <div className="kasir-card">
              <div
                className={`kasir-band ${tierCode === 'SILVER' ? 'kasir-band--silver' : 'kasir-band--gold'}`}
              >
                <span className="kasir-logo-pill">
                  <img src={LOGO_IMAGE} alt="" width={40} height={40} />
                </span>
                <div className="kasir-band-text">
                  <strong>Fresh Swalayan</strong>
                  <span>Kartu Member Kasir</span>
                </div>
                <span
                  className={`kasir-level fqr-tier-badge ${tierCode === 'SILVER' ? 'kasir-level--silver' : 'kasir-level--gold'}`}
                >
                  <img
                    src={memberStore.user.tierMascotSrc}
                    alt=""
                    className="fqr-tier-mascot"
                    width={18}
                    height={18}
                    decoding="async"
                  />
                  <span>{syncedTierLabel}</span>
                </span>
              </div>
              <div className="kasir-body">
                <p className="kasir-name">{syncedMemberName}</p>
                <div className="feature-member-code-row">
                  {syncedMemberCode ? (
                    <span className="kasir-code mono">{syncedMemberCode}</span>
                  ) : null}
                  {syncedMemberCode ? (
                    <button
                      type="button"
                      className="feature-copy-code-btn"
                      onClick={copyMemberCode}
                    >
                      {copiedMemberCode ? (
                        <>
                          <Check size={13} strokeWidth={1.75} aria-hidden="true" />
                          <span>Disalin</span>
                        </>
                      ) : (
                        <>
                          <Copy size={13} strokeWidth={1.75} aria-hidden="true" />
                          <span>Salin kode</span>
                        </>
                      )}
                    </button>
                  ) : null}
                </div>
                <div className="kasir-scan">
                  {syncedMemberCode ? (
                    <>
                      <div className="kasir-qr">
                        <QRCodeSVG
                          value={syncedMemberCode}
                          size={148}
                          level="M"
                          marginSize={0}
                          bgColor="var(--surface)"
                          fgColor="var(--text)"
                          role="img"
                          aria-label={`QR member ${syncedMemberCode}`}
                        />
                      </div>
                      <Barcode value={syncedMemberCode} />
                      <span className="kasir-barcode-code mono">{syncedMemberCode}</span>
                    </>
                  ) : null}
                </div>
                <p className="kasir-scan-hint">
                  Tingkatkan kecerahan layar perangkat Anda saat kartu dipindai di kasir toko fisik.
                </p>
                <div className="kasir-stats">
                  <div>
                    <span>Fresh Poin</span>
                    <strong className="tabular-num">
                      <AnimatedNumber value={syncedPoints} />
                    </strong>
                  </div>
                  <div>
                    <span>Voucher Aktif</span>
                    <strong className="tabular-num">{syncedVoucherCount}</strong>
                  </div>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="feature-empty-box">
            <QrCode size={24} strokeWidth={1.75} aria-hidden="true" />
            <h3>Kartu Member butuh akun aktif</h3>
            <p>Masuk dengan nomor WhatsApp Anda untuk menampilkan QR dan Barcode kasir.</p>
            <button className="btn-primary btn-block" type="button" onClick={onLogin}>
              Masuk sekarang
            </button>
          </div>
        )}
      </div>
    </DraggableBottomSheet>
  );
}
