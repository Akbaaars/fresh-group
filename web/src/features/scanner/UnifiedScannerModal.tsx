import { useEffect, useState, type FormEvent } from 'react';
import { motion } from 'framer-motion';
import { Check, Copy, Plus, QrCode, ScanBarcode, ScanLine, SunMedium, X } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import Barcode from '../../components/Barcode';
import type { Branch, Product } from '../../data/seed';
import { LOGO_IMAGE, PRODUCTS } from '../../data/seed';
import { money } from '../../lib/format';
import { quick, spring, tap } from '../../lib/motion';
import {
  displayMemberName,
  memberTierLabel,
  normalizeMemberTier,
  type SessionMember,
} from '../../lib/session';

export type ScannerTab = 'price' | 'member';

interface UnifiedScannerModalProps {
  initialTab?: ScannerTab;
  branch: Branch;
  availability: Record<string, boolean>;
  member: SessionMember | null;
  onAdd: (id: string) => void;
  onLogin: () => void;
  onToast: (message: string) => void;
  onClose: () => void;
}

const SAMPLE_PRODUCTS = PRODUCTS.slice(0, 4);

export default function UnifiedScannerModal({
  initialTab = 'price',
  branch,
  availability,
  member,
  onAdd,
  onLogin,
  onToast,
  onClose,
}: UnifiedScannerModalProps) {
  const [tab, setTab] = useState<ScannerTab>(initialTab);
  const [code, setCode] = useState('');
  const [addedId, setAddedId] = useState<string | null>(null);
  const [copiedMemberCode, setCopiedMemberCode] = useState(false);
  const [brightMode, setBrightMode] = useState(true);

  const trimmed = code.trim();
  const matched = trimmed
    ? PRODUCTS.find(
        (product) =>
          product.barcode === trimmed || product.sku.toLowerCase() === trimmed.toLowerCase(),
      )
    : undefined;
  const soldOut = matched ? availability[matched.id] === false : false;

  const tierCode = normalizeMemberTier(member?.tier);
  const tierLabel =
    tierCode === 'GOLD' ? 'PRIORITY GOLD' : memberTierLabel(member?.tier).toUpperCase();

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
    if (!member) return;
    try {
      await navigator.clipboard.writeText(member.memberCode);
      setCopiedMemberCode(true);
      onToast(`Nomor member ${member.memberCode} disalin.`);
    } catch {
      onToast(`Nomor member Anda: ${member.memberCode}`);
    }
  };

  return (
    <div className="sheet-layer">
      <motion.button
        className="sheet-scrim"
        type="button"
        onClick={onClose}
        aria-label="Tutup pemindai"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.18 }}
      />
      <motion.div
        className="sheet-panel feature-sheet-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="unified-scanner-title"
        initial={{ y: 36, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 28, opacity: 0 }}
        transition={spring}
      >
        <div className="sheet-grab" aria-hidden="true" />
        <div className="sheet-head">
          <div>
            <h2 id="unified-scanner-title">
              {tab === 'price' ? 'Cek Harga Produk' : 'Kartu Member Kasir'}
            </h2>
            <p>
              {tab === 'price'
                ? `Arahkan atau masukkan nomor barcode kemasan untuk memeriksa harga di ${branch.name}.`
                : 'Tunjukkan QR Code atau Barcode ini kepada kasir untuk mencatat poin belanja Anda.'}
            </p>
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
                  <ScanBarcode size={34} strokeWidth={1.5} className="feature-vf-icon" />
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
                    <img src={matched.img} alt={matched.name} />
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
                    <button
                      className="btn-primary feature-scan-add"
                      type="button"
                      disabled={soldOut}
                      onClick={() => handleAddProduct(matched)}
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
                    </button>
                  </article>
                ) : (
                  <p className="scan-miss">
                    Barcode <span className="mono">{trimmed}</span> tidak ditemukan di katalog{' '}
                    {branch.name}.
                  </p>
                )}
              </div>

              <p className="suggest-label scan-label">
                Pintasan barcode dari katalog {branch.name}
              </p>
              <div className="scan-samples">
                {SAMPLE_PRODUCTS.map((product) => (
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
                    <img src={LOGO_IMAGE} alt="" />
                  </span>
                  <div className="kasir-band-text">
                    <strong>Fresh Swalayan</strong>
                    <span>Kartu Member Kasir</span>
                  </div>
                  <span
                    className={`kasir-level ${tierCode === 'SILVER' ? 'kasir-level--silver' : 'kasir-level--gold'}`}
                  >
                    {tierLabel}
                  </span>
                </div>
                <div className="kasir-body">
                  <p className="kasir-name">{displayMemberName(member.name)}</p>
                  <div className="feature-member-code-row">
                    <span className="kasir-code mono">{member.memberCode}</span>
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
                  </div>
                  <div className="kasir-scan">
                    <div className="kasir-qr">
                      <QRCodeSVG
                        value={member.memberCode}
                        size={148}
                        level="M"
                        marginSize={0}
                        bgColor="var(--surface)"
                        fgColor="var(--text)"
                        role="img"
                        aria-label={`QR member ${member.memberCode}`}
                      />
                    </div>
                    <Barcode value={member.memberCode} />
                  </div>
                  <p className="kasir-scan-hint">
                    Tingkatkan kecerahan layar perangkat Anda saat kartu dipindai di kasir toko
                    fisik.
                  </p>
                  <div className="kasir-stats">
                    <div>
                      <span>Fresh Poin</span>
                      <strong className="tabular">{member.points.toLocaleString('id-ID')}</strong>
                    </div>
                    <div>
                      <span>Voucher Aktif</span>
                      <strong className="tabular">{member.voucherCount ?? 0}</strong>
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
      </motion.div>
    </div>
  );
}
