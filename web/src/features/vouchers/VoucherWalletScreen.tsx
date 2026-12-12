import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  CalendarClock,
  Check,
  Coins,
  Copy,
  Info,
  Store,
  Tag,
  Ticket,
  X,
} from 'lucide-react';
import type { Branch } from '../../data/seed';
import { money } from '../../lib/format';
import { quick, spring, tap } from '../../lib/motion';
import { useMemberStore } from '../../state/MemberStore';
import type { VoucherWalletItem } from './schema';

interface VoucherWalletScreenProps {
  branch?: Branch;
  vouchers: readonly VoucherWalletItem[];
  appliedVoucherCode: string | null;
  onApplyVoucher: (voucher: VoucherWalletItem) => void;
  onOpenPointsExchange: () => void;
  onClose: () => void;
}

type VoucherChannelTab = 'app' | 'store';

function formatStubAmount(voucher: VoucherWalletItem): string {
  if (voucher.kind === 'shipping') return 'Gratis';
  if (voucher.kind === 'percentage') return `${voucher.value}%`;
  return money(voucher.value);
}

function formatEndOfCurrentMonth(): string {
  const now = new Date();
  const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0);
  return lastDay.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function buildBranchStorePromos(branch?: Branch): readonly VoucherWalletItem[] {
  const branchName = branch?.name ?? 'Fresh Swalayan';
  const freeShipMin = branch?.freeShip ?? 150000;
  const validUntil = formatEndOfCurrentMonth();
  return [
    {
      id: 'branch-promo-hemat10',
      code: 'FRESHHEMAT10',
      title: 'Potongan Belanja Rp 10.000',
      description: `Berlaku untuk belanja kebutuhan harian di ${branchName}`,
      minSpend: 100000,
      validUntil,
      kind: 'fixed',
      value: 10000,
      status: 'active',
      source: 'bawaan',
      terms: [
        `Berlaku untuk pesanan aplikasi di cabang ${branchName}.`,
        'Minimal belanja Rp 100.000 dalam satu transaksi.',
      ],
    },
    {
      id: 'branch-promo-ongkir',
      code: 'ONGKIRGRATIS',
      title: 'Gratis Ongkir Kurir Toko',
      description: `Bebas ongkos kirim untuk belanja minimal ${money(freeShipMin)}`,
      minSpend: freeShipMin,
      validUntil,
      kind: 'shipping',
      value: branch?.deliveryFee ?? 12000,
      status: 'active',
      source: 'bawaan',
      terms: [
        `Berlaku untuk pengantaran kurir lokal ${branchName}.`,
        `Minimal belanja ${money(freeShipMin)}.`,
      ],
    },
    {
      id: 'branch-promo-kasir',
      code: 'KASIRFRESH5',
      title: 'Potongan Kasir Toko Rp 5.000',
      description: `Tunjukkan kode ini bersama QR Member di kasir ${branchName}`,
      minSpend: 50000,
      validUntil,
      kind: 'fixed',
      value: 5000,
      status: 'active',
      source: 'bawaan',
      terms: [
        `Berlaku untuk transaksi langsung di kasir gerai ${branchName}.`,
        'Minimal belanja Rp 50.000 dengan menunjukkan QR Member.',
      ],
    },
  ];
}

export default function VoucherWalletScreen({
  branch,
  vouchers,
  appliedVoucherCode,
  onApplyVoucher,
  onOpenPointsExchange,
  onClose,
}: VoucherWalletScreenProps) {
  const store = useMemberStore();
  const [tab, setTab] = useState<VoucherChannelTab>('app');
  const [detailVoucher, setDetailVoucher] = useState<VoucherWalletItem | null>(null);
  const [showCodeBox, setShowCodeBox] = useState(false);
  const [manualCode, setManualCode] = useState('');
  const [codeMessage, setCodeMessage] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      if (detailVoucher) {
        setDetailVoucher(null);
        return;
      }
      onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [detailVoucher, onClose]);

  const activeVouchers = useMemo<readonly VoucherWalletItem[]>(
    () => vouchers.filter((item) => item.status === 'active'),
    [vouchers],
  );
  const storeVouchers = useMemo<readonly VoucherWalletItem[]>(
    () => activeVouchers.filter((item) => item.code.toUpperCase().includes('KASIR')),
    [activeVouchers],
  );
  const appVouchers = useMemo<readonly VoucherWalletItem[]>(
    () => activeVouchers.filter((item) => !item.code.toUpperCase().includes('KASIR')),
    [activeVouchers],
  );
  const branchPromos = useMemo<readonly VoucherWalletItem[]>(
    () => buildBranchStorePromos(branch),
    [branch],
  );
  const tabBranchPromos = useMemo<readonly VoucherWalletItem[]>(
    () =>
      tab === 'app'
        ? branchPromos.filter((item) => !item.code.toUpperCase().includes('KASIR'))
        : branchPromos.filter((item) => item.code.toUpperCase().includes('KASIR')),
    [branchPromos, tab],
  );

  const visibleList = tab === 'app' ? appVouchers : storeVouchers;

  const handleCopyCode = (code: string) => {
    if (navigator.clipboard?.writeText) {
      void navigator.clipboard.writeText(code);
    }
    setCopiedCode(code);
    window.setTimeout(() => {
      setCopiedCode((current) => (current === code ? null : current));
    }, 2000);
  };

  const handleRedeemCode = (event: FormEvent) => {
    event.preventDefault();
    const cleaned = manualCode.trim().toUpperCase();
    if (!cleaned) {
      setCodeMessage('Masukkan kode voucher terlebih dahulu.');
      return;
    }
    const found =
      activeVouchers.find((item) => item.code.toUpperCase() === cleaned) ??
      branchPromos.find((item) => item.code.toUpperCase() === cleaned);
    if (found) {
      onApplyVoucher(found);
      setCodeMessage(`Voucher ${found.code} berhasil dipasang ke keranjang.`);
      setManualCode('');
      return;
    }
    setCodeMessage(`Kode ${cleaned} tidak ditemukan atau belum berlaku di cabang aktif.`);
  };

  return (
    <motion.div
      className="floy-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="voucher-wallet-title"
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 14 }}
      transition={spring}
    >
      <div className="floy-page">
        <header className="floy-sticky-bar">
          <div className="floy-container floy-sticky-inner">
            <div className="floy-sticky-left">
              <button
                type="button"
                className="floy-back-btn"
                onClick={onClose}
                aria-label="Kembali"
              >
                <ArrowLeft size={18} strokeWidth={1.75} aria-hidden="true" />
              </button>
              <h1 id="voucher-wallet-title" className="floy-bar-title">
                Voucher Saya
              </h1>
            </div>
          </div>
        </header>

        {/* 4-Layer Header with Floating 3D Yellow Tickets (AST-08) */}
        <section className="floy-hero" aria-label="Ringkasan voucher aktif Anda">
          <div className="floy-hero-texture stage-wave-texture" aria-hidden="true" />
          <img
            className="floy-hero-art3d"
            src="/assets/headers/tickets-voucher.webp"
            alt=""
            width={164}
            height={164}
            loading="eager"
          />

          <div className="floy-container floy-hero-inner">
            <div className="floy-hero-copy floy-hero-copy--wide">
              <div className="floy-hero-copy-text">
                <span className="floy-hero-eyebrow">Dompet Voucher Aktif</span>
                <strong className="floy-hero-value tabular-num">
                  {activeVouchers.length} Voucher
                </strong>
                <p className="floy-hero-sub">
                  Siap dipakai di checkout aplikasi maupun kasir cabang
                </p>
              </div>

              <div className="floy-hero-actions floy-hero-actions--nowrap">
                <button type="button" className="floy-glass-pill" onClick={onOpenPointsExchange}>
                  <Coins size={14} strokeWidth={1.75} aria-hidden="true" />
                  <span>Tukar Poin</span>
                </button>
                <button
                  type="button"
                  className="floy-glass-pill"
                  onClick={() => {
                    setShowCodeBox((prev) => !prev);
                    setCodeMessage(null);
                  }}
                >
                  <Tag size={14} strokeWidth={1.75} aria-hidden="true" />
                  <span>Masukkan Kode</span>
                </button>
              </div>
            </div>
          </div>
        </section>

        <div className="floy-container floy-overlap">
          {showCodeBox ? (
            <form className="fvch-code-box" onSubmit={handleRedeemCode}>
              <input
                type="text"
                className="fvch-code-input mono"
                value={manualCode}
                onChange={(event) => setManualCode(event.target.value)}
                placeholder="Contoh: FRESHHEMAT10"
                aria-label="Masukkan kode voucher"
              />
              <motion.button
                type="submit"
                className="btn-primary"
                whileTap={tap}
                transition={quick}
              >
                Pakai
              </motion.button>
            </form>
          ) : null}

          {codeMessage ? (
            <div className="feature-inline-success" role="status">
              <Check size={15} strokeWidth={1.75} aria-hidden="true" />
              <span>{codeMessage}</span>
            </div>
          ) : null}

          {/* 2 Animated Tabs: Voucher Aplikasi | Voucher Kasir Toko */}
          <div className="fvch-tabs" role="tablist" aria-label="Jenis voucher">
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'app'}
              className={`fvch-tab-btn${tab === 'app' ? ' is-active' : ''}`}
              onClick={() => setTab('app')}
            >
              {tab === 'app' ? (
                <motion.span
                  className="fvch-tab-ind"
                  layoutId="voucher-wallet-tab"
                  transition={spring}
                />
              ) : null}
              <Ticket size={14} strokeWidth={1.75} aria-hidden="true" />
              <span>Voucher Aplikasi</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'store'}
              className={`fvch-tab-btn${tab === 'store' ? ' is-active' : ''}`}
              onClick={() => setTab('store')}
            >
              {tab === 'store' ? (
                <motion.span
                  className="fvch-tab-ind"
                  layoutId="voucher-wallet-tab"
                  transition={spring}
                />
              ) : null}
              <Store size={14} strokeWidth={1.75} aria-hidden="true" />
              <span>Voucher Kasir Toko</span>
            </button>
          </div>

          {store.loading && activeVouchers.length === 0 ? (
            <div className="fvch-list" role="status" aria-label="Memuat voucher akun">
              {[0, 1].map((row) => (
                <div key={row} className="order-card order-skeleton" aria-hidden="true">
                  <span className="sk sk-line sk-w-40" />
                  <span className="sk sk-line sk-w-90" />
                  <span className="sk sk-line sk-w-60" />
                </div>
              ))}
            </div>
          ) : visibleList.length === 0 ? (
            <>
              {tabBranchPromos.length > 0 ? (
                <div className="fvch-empty-strip" role="status">
                  <span className="fvch-empty-strip-ico" aria-hidden="true">
                    <Ticket size={18} strokeWidth={1.75} />
                  </span>
                  <div className="fvch-empty-strip-copy">
                    <strong>
                      {tab === 'app'
                        ? 'Belum ada voucher aplikasi tersimpan'
                        : 'Belum ada voucher kasir tersimpan'}
                    </strong>
                    <p>
                      {tab === 'app'
                        ? 'Tukar Fresh Poin atau langsung pakai kode promo aktif di bawah'
                        : 'Tunjukkan kode promo gerai di bawah saat pembayaran di kasir'}
                    </p>
                  </div>
                  <motion.button
                    type="button"
                    className="fvch-empty-strip-btn"
                    onClick={onOpenPointsExchange}
                    whileTap={tap}
                    transition={quick}
                  >
                    Tukar Poin
                  </motion.button>
                </div>
              ) : (
                <div className="fbrand-empty" role="status">
                  <img
                    className="fbrand-empty-img"
                    src="/assets/empty/staff-fresh-empty.webp"
                    alt="Petugas Fresh Swalayan"
                    width={148}
                    height={148}
                    loading="eager"
                  />
                  <h3>
                    {tab === 'app'
                      ? 'Belum ada voucher aplikasi tersimpan'
                      : 'Belum ada voucher kasir toko tersimpan'}
                  </h3>
                  <p>
                    {tab === 'app'
                      ? 'Tukarkan Fresh Poin Anda untuk mendapatkan potongan belanja di checkout'
                      : 'Tunjukkan Kartu Member di kasir gerai untuk menikmati promo khusus member'}
                  </p>
                  <motion.button
                    type="button"
                    className="btn-primary"
                    onClick={onOpenPointsExchange}
                    whileTap={tap}
                    transition={quick}
                  >
                    Tukar Fresh Poin
                  </motion.button>
                </div>
              )}

              {tabBranchPromos.length > 0 ? (
                <section className="fvch-store-promos" aria-label="Kode promo aktif gerai">
                  <div className="fvch-store-promos-head">
                    <h4>Kode promo aktif gerai</h4>
                    <span>{branch?.name ?? 'Semua cabang'}</span>
                  </div>
                  <div className="fvch-list">
                    {tabBranchPromos.map((voucher) => {
                      const isApplied = appliedVoucherCode === voucher.code;
                      const isCopied = copiedCode === voucher.code;
                      return (
                        <article
                          key={voucher.id}
                          className={`fvch-ticket voucher-ticket-edge${isApplied ? ' is-applied' : ''}`}
                        >
                          <div
                            className={`fvch-stub ${
                              tab === 'app' ? 'fvch-stub--app' : 'fvch-stub--store'
                            }`}
                          >
                            <span className="fvch-stub-kicker">
                              {voucher.kind === 'shipping'
                                ? 'Ongkir'
                                : voucher.kind === 'percentage'
                                  ? 'Diskon'
                                  : 'Potongan'}
                            </span>
                            <strong className="fvch-stub-val tabular-num">
                              {formatStubAmount(voucher)}
                            </strong>
                          </div>

                          <div className="fvch-ticket-body">
                            <div className="fvch-ticket-top">
                              <div className="fvch-ticket-badges">
                                <span className="fvch-code-chip mono">{voucher.code}</span>
                              </div>
                              <h3>{voucher.title}</h3>
                              <span className="fvch-ticket-meta tabular-num">
                                {voucher.minSpend > 0
                                  ? `Min. belanja ${money(voucher.minSpend)}`
                                  : 'Tanpa minimal belanja'}
                              </span>
                            </div>

                            <div className="fvch-ticket-foot">
                              <span className="fvch-ticket-exp tabular-num">
                                s.d. {voucher.validUntil}
                              </span>
                              <div className="fvch-ticket-actions">
                                {tab === 'app' ? (
                                  <button
                                    type="button"
                                    className="fvch-btn-ghost"
                                    onClick={() => handleCopyCode(voucher.code)}
                                    aria-label={`Salin kode ${voucher.code}`}
                                  >
                                    {isCopied ? (
                                      <Check size={13} strokeWidth={1.75} aria-hidden="true" />
                                    ) : (
                                      <Copy size={13} strokeWidth={1.75} aria-hidden="true" />
                                    )}
                                  </button>
                                ) : null}
                                {tab === 'app' ? (
                                  <motion.button
                                    type="button"
                                    className={`fvch-btn-use${isApplied ? ' fvch-btn-use--applied' : ''}`}
                                    onClick={() => onApplyVoucher(voucher)}
                                    whileTap={tap}
                                    transition={quick}
                                  >
                                    {isApplied ? (
                                      <>
                                        <Check size={13} strokeWidth={1.75} aria-hidden="true" />
                                        <span>Dipakai</span>
                                      </>
                                    ) : (
                                      <span>Pakai</span>
                                    )}
                                  </motion.button>
                                ) : (
                                  <motion.button
                                    type="button"
                                    className={`fvch-btn-use${isCopied ? ' fvch-btn-use--applied' : ''}`}
                                    onClick={() => handleCopyCode(voucher.code)}
                                    whileTap={tap}
                                    transition={quick}
                                  >
                                    {isCopied ? (
                                      <>
                                        <Check size={13} strokeWidth={1.75} aria-hidden="true" />
                                        <span>Disalin</span>
                                      </>
                                    ) : (
                                      <>
                                        <Copy size={13} strokeWidth={1.75} aria-hidden="true" />
                                        <span>Salin Kode</span>
                                      </>
                                    )}
                                  </motion.button>
                                )}
                              </div>
                            </div>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                </section>
              ) : null}
            </>
          ) : (
            <div className="fvch-list">
              {visibleList.map((voucher) => {
                const isApplied = appliedVoucherCode === voucher.code;
                const isCopied = copiedCode === voucher.code;
                return (
                  <article
                    key={voucher.id}
                    className={`fvch-ticket voucher-ticket-edge${isApplied ? ' is-applied' : ''}`}
                  >
                    <div
                      className={`fvch-stub ${
                        tab === 'app' ? 'fvch-stub--app' : 'fvch-stub--store'
                      }`}
                    >
                      <span className="fvch-stub-kicker">
                        {voucher.kind === 'shipping'
                          ? 'Ongkir'
                          : voucher.kind === 'percentage'
                            ? 'Diskon'
                            : 'Potongan'}
                      </span>
                      <strong className="fvch-stub-val tabular-num">
                        {formatStubAmount(voucher)}
                      </strong>
                    </div>

                    <div className="fvch-ticket-body">
                      <div className="fvch-ticket-top">
                        <div className="fvch-ticket-badges">
                          <span className="fvch-code-chip mono">{voucher.code}</span>
                          {voucher.source === 'tukar_poin' ? (
                            <span className="feature-source-badge">Tukar Poin</span>
                          ) : null}
                        </div>
                        <h3>{voucher.title}</h3>
                        <span className="fvch-ticket-meta tabular-num">
                          {voucher.minSpend > 0
                            ? `Min. belanja ${money(voucher.minSpend)}`
                            : 'Tanpa minimal belanja'}
                        </span>
                      </div>

                      <div className="fvch-ticket-foot">
                        <span className="fvch-ticket-exp tabular-num">
                          s.d. {voucher.validUntil}
                        </span>
                        <div className="fvch-ticket-actions">
                          <button
                            type="button"
                            className="fvch-btn-ghost"
                            onClick={() => setDetailVoucher(voucher)}
                            aria-label={`Detail voucher ${voucher.title}`}
                          >
                            <Info size={13} strokeWidth={1.75} aria-hidden="true" />
                          </button>

                          {tab === 'app' ? (
                            <motion.button
                              type="button"
                              className={`fvch-btn-use${isApplied ? ' fvch-btn-use--applied' : ''}`}
                              onClick={() => onApplyVoucher(voucher)}
                              whileTap={tap}
                              transition={quick}
                            >
                              {isApplied ? (
                                <>
                                  <Check size={13} strokeWidth={1.75} aria-hidden="true" />
                                  <span>Dipakai</span>
                                </>
                              ) : (
                                <span>Pakai</span>
                              )}
                            </motion.button>
                          ) : (
                            <motion.button
                              type="button"
                              className={`fvch-btn-use${isCopied ? ' fvch-btn-use--applied' : ''}`}
                              onClick={() => handleCopyCode(voucher.code)}
                              whileTap={tap}
                              transition={quick}
                            >
                              {isCopied ? (
                                <>
                                  <Check size={13} strokeWidth={1.75} aria-hidden="true" />
                                  <span>Disalin</span>
                                </>
                              ) : (
                                <>
                                  <Copy size={13} strokeWidth={1.75} aria-hidden="true" />
                                  <span>Salin Kode</span>
                                </>
                              )}
                            </motion.button>
                          )}
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {detailVoucher ? (
        <div className="feature-subsheet-layer" role="dialog" aria-modal="true">
          <button
            className="feature-subsheet-scrim"
            type="button"
            onClick={() => setDetailVoucher(null)}
            aria-label="Tutup detail voucher"
          />
          <motion.div
            className="feature-subsheet-panel"
            initial={{ y: 24, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 20, opacity: 0 }}
            transition={spring}
          >
            <div className="feature-subsheet-head">
              <div>
                <span className="mono feature-ticket-code">{detailVoucher.code}</span>
                <h3>{detailVoucher.title}</h3>
              </div>
              <button
                className="icon-btn"
                type="button"
                onClick={() => setDetailVoucher(null)}
                aria-label="Tutup detail"
              >
                <X size={18} strokeWidth={1.75} aria-hidden="true" />
              </button>
            </div>
            <div className="feature-subsheet-meta">
              <div>
                <span>Minimal Belanja</span>
                <strong className="tabular-num">
                  {detailVoucher.minSpend > 0
                    ? money(detailVoucher.minSpend)
                    : 'Tanpa minimal belanja'}
                </strong>
              </div>
              <div>
                <span>Masa Berlaku</span>
                <strong className="tabular-num">
                  <CalendarClock size={13} strokeWidth={1.75} aria-hidden="true" />{' '}
                  {detailVoucher.validUntil}
                </strong>
              </div>
            </div>
            <div className="feature-subsheet-terms">
              <strong>Syarat &amp; Ketentuan</strong>
              <ul>
                {detailVoucher.terms.map((term) => (
                  <li key={term}>{term}</li>
                ))}
              </ul>
            </div>
            {tab === 'app' ? (
              <motion.button
                className="btn-primary btn-block"
                type="button"
                onClick={() => {
                  onApplyVoucher(detailVoucher);
                  setDetailVoucher(null);
                }}
                whileTap={tap}
                transition={quick}
              >
                Pakai Voucher Ini
              </motion.button>
            ) : (
              <motion.button
                className="btn-primary btn-block"
                type="button"
                onClick={() => {
                  handleCopyCode(detailVoucher.code);
                  setDetailVoucher(null);
                }}
                whileTap={tap}
                transition={quick}
              >
                Salin Kode untuk Kasir
              </motion.button>
            )}
          </motion.div>
        </div>
      ) : null}
    </motion.div>
  );
}
