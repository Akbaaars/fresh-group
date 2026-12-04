import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { CalendarClock, Check, CheckCircle2, Info, Ticket, Truck, X } from 'lucide-react';
import DraggableBottomSheet, {
  SheetDescription,
  SheetTitle,
} from '../../components/DraggableBottomSheet';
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

  const detailSubOverlay = detailVoucher ? (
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
              {detailVoucher.minSpend > 0 ? money(detailVoucher.minSpend) : 'Tanpa minimal belanja'}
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
        ) : null}
      </motion.div>
    </div>
  ) : null;

  return (
    <DraggableBottomSheet
      onClose={onClose}
      ariaLabelledBy="voucher-wallet-title"
      panelClassName="feature-sheet-panel"
      dismissible={!detailVoucher}
      subOverlay={detailSubOverlay}
    >
      <div className="sheet-head">
        <div>
          <SheetTitle asChild>
            <h2 id="voucher-wallet-title">Dompet Voucher Anda</h2>
          </SheetTitle>
          <SheetDescription asChild>
            <p>Pilih voucher untuk dipasang ke keranjang aktif atau tukar Fresh Poin Anda.</p>
          </SheetDescription>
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
              <motion.span className="tab-ind" layoutId="voucher-wallet-tab" transition={spring} />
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
              <motion.span className="tab-ind" layoutId="voucher-wallet-tab" transition={spring} />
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
              const isApplied = appliedVoucherCode === voucher.code && voucher.status === 'active';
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
                      <motion.button
                        className="feature-btn-ghost"
                        type="button"
                        onClick={() => setDetailVoucher(voucher)}
                        whileTap={tap}
                        transition={quick}
                      >
                        <Info size={14} strokeWidth={1.75} aria-hidden="true" />
                        <span>Detail</span>
                      </motion.button>
                      {voucher.status === 'active' ? (
                        <motion.button
                          className={isApplied ? 'feature-btn-applied' : 'btn-primary'}
                          type="button"
                          onClick={() => onApplyVoucher(voucher)}
                          whileTap={tap}
                          transition={quick}
                        >
                          {isApplied ? (
                            <>
                              <Check size={14} strokeWidth={1.75} aria-hidden="true" />
                              <span>Dipakai</span>
                            </>
                          ) : (
                            'Pakai'
                          )}
                        </motion.button>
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

        <motion.button
          className="feature-btn-secondary btn-block"
          type="button"
          onClick={onOpenPointsExchange}
          whileTap={tap}
          transition={quick}
        >
          Tukar Fresh Poin Jadi Voucher Lainnya
        </motion.button>
      </div>
    </DraggableBottomSheet>
  );
}
