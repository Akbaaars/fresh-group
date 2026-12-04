import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { CalendarClock, Check, CheckCircle2, Info, Ticket, Truck, X } from 'lucide-react';
import { money } from '../../lib/format';
import { quick, spring, tap } from '../../lib/motion';
import type { VoucherWalletItem } from './schema';

interface VoucherWalletScreenProps {
  vouchers: readonly VoucherWalletItem[];
  appliedVoucherCode: string | null;
  onApplyVoucher: (voucher: VoucherWalletItem) => void;
  onOpenPointsExchange: () => void;
  onClose: () => void;
}

type WalletTab = 'active' | 'used';

export default function VoucherWalletScreen({
  vouchers,
  appliedVoucherCode,
  onApplyVoucher,
  onOpenPointsExchange,
  onClose,
}: VoucherWalletScreenProps) {
  const [tab, setTab] = useState<WalletTab>('active');
  const [detailVoucher, setDetailVoucher] = useState<VoucherWalletItem | null>(null);

  useEffect(() => {
    if (!detailVoucher) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        setDetailVoucher(null);
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [detailVoucher]);

  const activeList = vouchers.filter((item) => item.status === 'active');
  const usedList = vouchers.filter((item) => item.status === 'used');
  const visibleList = tab === 'active' ? activeList : usedList;

  return (
    <div className="sheet-layer">
      <motion.button
        className="sheet-scrim"
        type="button"
        onClick={onClose}
        aria-label="Tutup dompet voucher"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.18 }}
      />
      <motion.div
        className="sheet-panel feature-sheet-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="voucher-wallet-title"
        initial={{ y: 36, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 28, opacity: 0 }}
        transition={spring}
      >
        <div className="sheet-grab" aria-hidden="true" />
        <div className="sheet-head">
          <div>
            <h2 id="voucher-wallet-title">Dompet Voucher Anda</h2>
            <p>Pilih voucher untuk dipasang ke keranjang aktif atau tukar Fresh Poin Anda.</p>
          </div>
          <button className="icon-btn" type="button" onClick={onClose} aria-label="Tutup">
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <div className="sheet-body feature-sheet-body">
          <div className="seg" role="tablist" aria-label="Status voucher">
            <motion.button
              type="button"
              role="tab"
              aria-selected={tab === 'active'}
              className={tab === 'active' ? 'is-active' : ''}
              whileTap={tap}
              transition={quick}
              onClick={() => setTab('active')}
            >
              {tab === 'active' ? (
                <motion.span
                  className="tab-ind"
                  layoutId="voucher-wallet-tab"
                  transition={spring}
                />
              ) : null}
              <Ticket size={14} strokeWidth={1.75} aria-hidden="true" />
              <span>Voucher Aktif ({activeList.length})</span>
            </motion.button>
            <motion.button
              type="button"
              role="tab"
              aria-selected={tab === 'used'}
              className={tab === 'used' ? 'is-active' : ''}
              whileTap={tap}
              transition={quick}
              onClick={() => setTab('used')}
            >
              {tab === 'used' ? (
                <motion.span
                  className="tab-ind"
                  layoutId="voucher-wallet-tab"
                  transition={spring}
                />
              ) : null}
              <CheckCircle2 size={14} strokeWidth={1.75} aria-hidden="true" />
              <span>Riwayat Terpakai ({usedList.length})</span>
            </motion.button>
          </div>

          <div className="feature-ticket-list">
            {visibleList.length === 0 ? (
              <div className="feature-empty-box">
                <Ticket size={22} strokeWidth={1.75} aria-hidden="true" />
                <strong>
                  {tab === 'active' ? 'Belum ada voucher aktif' : 'Belum ada riwayat pemakaian'}
                </strong>
                <p>
                  {tab === 'active'
                    ? 'Tukarkan Fresh Poin Anda untuk mendapatkan potongan belanja atau gratis ongkir.'
                    : 'Voucher yang telah Anda pakai saat checkout akan tercatat di sini.'}
                </p>
              </div>
            ) : (
              visibleList.map((voucher) => {
                const isApplied =
                  appliedVoucherCode === voucher.code && voucher.status === 'active';
                return (
                  <article
                    key={voucher.id}
                    className={`feature-ticket${voucher.status === 'used' ? ' is-used' : ''}${isApplied ? ' is-applied' : ''}`}
                  >
                    <div className="feature-ticket-top">
                      <span className="feature-ticket-ico">
                        {voucher.kind === 'shipping' ? (
                          <Truck size={17} strokeWidth={1.75} aria-hidden="true" />
                        ) : (
                          <Ticket size={17} strokeWidth={1.75} aria-hidden="true" />
                        )}
                      </span>
                      <div className="feature-ticket-copy">
                        <div className="feature-ticket-badges">
                          <span className="mono feature-ticket-code">{voucher.code}</span>
                          {voucher.source === 'tukar_poin' ? (
                            <span className="feature-source-badge">Tukar Poin</span>
                          ) : null}
                          {isApplied ? (
                            <span className="feature-applied-badge">Terpasang</span>
                          ) : null}
                        </div>
                        <h3>{voucher.title}</h3>
                        <p>{voucher.description}</p>
                      </div>
                    </div>

                    <div className="feature-ticket-tear" aria-hidden="true" />

                    <div className="feature-ticket-foot">
                      <div className="feature-ticket-meta">
                        <span>
                          {voucher.minSpend > 0
                            ? `Min. belanja ${money(voucher.minSpend)}`
                            : 'Tanpa min. belanja'}
                        </span>
                        <small>
                          {voucher.status === 'used' && voucher.usedAt
                            ? `Dipakai ${voucher.usedAt}`
                            : `Berlaku s.d. ${voucher.validUntil}`}
                        </small>
                      </div>

                      <div className="feature-ticket-actions">
                        <button
                          className="feature-btn-ghost"
                          type="button"
                          onClick={() => setDetailVoucher(voucher)}
                        >
                          <Info size={14} strokeWidth={1.75} aria-hidden="true" />
                          <span>Detail</span>
                        </button>
                        {voucher.status === 'active' ? (
                          <button
                            className={isApplied ? 'feature-btn-applied' : 'btn-primary'}
                            type="button"
                            onClick={() => onApplyVoucher(voucher)}
                          >
                            {isApplied ? (
                              <>
                                <Check size={14} strokeWidth={1.75} aria-hidden="true" />
                                <span>Dipakai</span>
                              </>
                            ) : (
                              'Pakai'
                            )}
                          </button>
                        ) : (
                          <span className="feature-used-pill">Terpakai</span>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })
            )}
          </div>

          <button
            className="feature-btn-secondary btn-block"
            type="button"
            onClick={onOpenPointsExchange}
          >
            Tukar Fresh Poin Jadi Voucher Lainnya
          </button>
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
                  <X size={18} aria-hidden="true" />
                </button>
              </div>
              <div className="feature-subsheet-meta">
                <div>
                  <span>Minimal Belanja</span>
                  <strong className="tabular">
                    {detailVoucher.minSpend > 0
                      ? money(detailVoucher.minSpend)
                      : 'Tanpa minimal belanja'}
                  </strong>
                </div>
                <div>
                  <span>Masa Berlaku</span>
                  <strong>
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
              {detailVoucher.status === 'active' ? (
                <button
                  className="btn-primary btn-block"
                  type="button"
                  onClick={() => {
                    onApplyVoucher(detailVoucher);
                    setDetailVoucher(null);
                  }}
                >
                  Pakai Voucher Ini
                </button>
              ) : null}
            </motion.div>
          </div>
        ) : null}
      </motion.div>
    </div>
  );
}
