import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowDownLeft,
  ArrowUpRight,
  CheckCircle2,
  Coins,
  Gift,
  History,
  Ticket,
  X,
} from 'lucide-react';
import AnimatedNumber from '../../components/AnimatedNumber';
import DraggableBottomSheet, {
  SheetDescription,
  SheetTitle,
} from '../../components/DraggableBottomSheet';
import { money } from '../../lib/format';
import { quick, spring, tap } from '../../lib/motion';
import {
  REWARD_CATALOG,
  redeemRewardSchema,
  type PointMutation,
  type RewardCatalogItem,
} from './schema';

interface LoyaltyPointsScreenProps {
  pointsBalance: number;
  mutations: readonly PointMutation[];
  onRedeem: (
    reward: RewardCatalogItem,
  ) => Promise<{ ok: true; voucherCode: string } | { ok: false; error: string }>;
  onOpenVouchers: () => void;
  onClose: () => void;
}

type PointsTab = 'catalog' | 'history';

export default function LoyaltyPointsScreen({
  pointsBalance,
  mutations,
  onRedeem,
  onOpenVouchers,
  onClose,
}: LoyaltyPointsScreenProps) {
  const [tab, setTab] = useState<PointsTab>('catalog');
  const [confirmReward, setConfirmReward] = useState<RewardCatalogItem | null>(null);
  const [redeemError, setRedeemError] = useState<string | null>(null);
  const [redeemedVoucherCode, setRedeemedVoucherCode] = useState<string | null>(null);
  const [redeeming, setRedeeming] = useState(false);

  useEffect(() => {
    if (!confirmReward) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !redeeming) {
        event.stopPropagation();
        setConfirmReward(null);
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [confirmReward, redeeming]);

  const handleConfirmRedeem = async () => {
    if (!confirmReward || redeeming) return;
    const validation = redeemRewardSchema.safeParse({
      rewardId: confirmReward.id,
      pointsCost: confirmReward.pointsCost,
      currentPoints: pointsBalance,
    });
    if (!validation.success) {
      setRedeemError(
        validation.error.issues[0]?.message ?? 'Saldo Fresh Poin Anda belum mencukupi.',
      );
      setConfirmReward(null);
      return;
    }

    setRedeeming(true);
    try {
      const result = await onRedeem(confirmReward);
      if (!result.ok) {
        setRedeemError(result.error);
        setConfirmReward(null);
        return;
      }

      setRedeemError(null);
      setRedeemedVoucherCode(result.voucherCode);
      setConfirmReward(null);
    } finally {
      setRedeeming(false);
    }
  };

  const confirmSubOverlay = confirmReward ? (
    <div className="feature-subsheet-layer" role="dialog" aria-modal="true">
      <button
        className="feature-subsheet-scrim"
        type="button"
        disabled={redeeming}
        onClick={() => {
          if (!redeeming) setConfirmReward(null);
        }}
        aria-label="Batal tukar poin"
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
            <span className="feature-eyebrow">Konfirmasi Penukaran</span>
            <h3>{confirmReward.title}</h3>
          </div>
          <button
            className="icon-btn"
            type="button"
            onClick={() => {
              if (!redeeming) setConfirmReward(null);
            }}
            disabled={redeeming}
            aria-label="Tutup konfirmasi"
          >
            <X size={18} strokeWidth={1.75} aria-hidden="true" />
          </button>
        </div>
        <p className="feature-confirm-copy">
          Saldo Anda akan berkurang{' '}
          <strong className="tabular">
            {confirmReward.pointsCost.toLocaleString('id-ID')} Poin
          </strong>{' '}
          dan voucher baru langsung ditambahkan ke menu <strong>Voucher Aktif</strong>.
        </p>
        <div className="feature-subsheet-meta">
          <div>
            <span>Saldo Sekarang</span>
            <strong className="tabular">{pointsBalance.toLocaleString('id-ID')} Poin</strong>
          </div>
          <div>
            <span>Sisa Setelah Tukar</span>
            <strong className="tabular">
              {Math.max(0, pointsBalance - confirmReward.pointsCost).toLocaleString('id-ID')} Poin
            </strong>
          </div>
        </div>
        <div className="feature-form-row">
          <button
            className="feature-btn-secondary"
            type="button"
            onClick={() => setConfirmReward(null)}
            disabled={redeeming}
          >
            Batal
          </button>
          <motion.button
            className="btn-primary"
            type="button"
            onClick={() => void handleConfirmRedeem()}
            disabled={redeeming}
            whileTap={redeeming ? undefined : tap}
            transition={quick}
          >
            {redeeming ? 'Menukarkan…' : 'Konfirmasi Tukar Poin'}
          </motion.button>
        </div>
      </motion.div>
    </div>
  ) : null;

  return (
    <DraggableBottomSheet
      onClose={onClose}
      ariaLabelledBy="loyalty-points-title"
      panelClassName="feature-sheet-panel"
      dismissible={!confirmReward}
      subOverlay={confirmSubOverlay}
    >
      <div className="sheet-head">
        <div>
          <SheetTitle asChild>
            <h2 id="loyalty-points-title">Pusat Fresh Poin</h2>
          </SheetTitle>
          <SheetDescription asChild>
            <p>Tukarkan poin belanja Anda menjadi voucher potongan atau cek riwayat mutasi.</p>
          </SheetDescription>
        </div>
        <button className="icon-btn" type="button" onClick={onClose} aria-label="Tutup">
          <X size={18} strokeWidth={1.75} aria-hidden="true" />
        </button>
      </div>

      <div className="sheet-body feature-sheet-body">
        <section className="feature-points-summary" aria-label="Ringkasan saldo poin">
          <div className="feature-points-head">
            <span className="feature-points-ico">
              <Coins size={18} strokeWidth={1.75} aria-hidden="true" />
            </span>
            <div>
              <span className="feature-points-label">Saldo Fresh Poin Anda</span>
              <strong className="feature-points-total tabular">
                <AnimatedNumber value={pointsBalance} suffix=" Poin" />
              </strong>
            </div>
          </div>
          <p className="feature-points-eq tabular">
            Nilai setara potongan belanja:{' '}
            <strong>
              <AnimatedNumber value={pointsBalance} variant="currency" />
            </strong>
          </p>
        </section>

        {redeemedVoucherCode ? (
          <div className="feature-inline-success is-column" role="status">
            <div className="feature-inline-success-row">
              <CheckCircle2 size={16} strokeWidth={1.75} aria-hidden="true" />
              <span>
                Penukaran berhasil. Voucher <strong className="mono">{redeemedVoucherCode}</strong>{' '}
                sudah masuk ke Dompet Voucher Anda.
              </span>
            </div>
            <button className="text-link" type="button" onClick={onOpenVouchers}>
              Lihat di Dompet Voucher
            </button>
          </div>
        ) : null}

        {redeemError ? (
          <div className="feature-inline-error" role="alert">
            {redeemError}
          </div>
        ) : null}

        <div className="seg" role="tablist" aria-label="Menu Fresh Poin">
          <motion.button
            type="button"
            role="tab"
            aria-selected={tab === 'catalog'}
            className={tab === 'catalog' ? 'is-active' : ''}
            whileTap={tap}
            transition={quick}
            onClick={() => setTab('catalog')}
          >
            {tab === 'catalog' ? (
              <motion.span className="tab-ind" layoutId="loyalty-tab-ind" transition={spring} />
            ) : null}
            <Gift size={14} strokeWidth={1.75} aria-hidden="true" />
            <span>Tukar Poin jadi Voucher</span>
          </motion.button>
          <motion.button
            type="button"
            role="tab"
            aria-selected={tab === 'history'}
            className={tab === 'history' ? 'is-active' : ''}
            whileTap={tap}
            transition={quick}
            onClick={() => setTab('history')}
          >
            {tab === 'history' ? (
              <motion.span className="tab-ind" layoutId="loyalty-tab-ind" transition={spring} />
            ) : null}
            <History size={14} strokeWidth={1.75} aria-hidden="true" />
            <span>Riwayat Mutasi Poin</span>
          </motion.button>
        </div>

        {tab === 'catalog' ? (
          <div className="feature-reward-list">
            {REWARD_CATALOG.map((reward) => {
              const sufficient = pointsBalance >= reward.pointsCost;
              return (
                <article key={reward.id} className="feature-reward-card">
                  <div className="feature-reward-main">
                    <span className="feature-reward-ico">
                      <Ticket size={16} strokeWidth={1.75} aria-hidden="true" />
                    </span>
                    <div className="feature-reward-copy">
                      <h3>{reward.title}</h3>
                      <p>{reward.description}</p>
                      <small>
                        {reward.minSpend > 0
                          ? `Min. belanja ${money(reward.minSpend)}`
                          : 'Tanpa min. belanja'}
                      </small>
                    </div>
                  </div>

                  <div className="feature-reward-foot">
                    <span className="feature-reward-cost tabular">
                      <Coins size={14} strokeWidth={1.75} aria-hidden="true" />
                      <strong>{reward.pointsCost.toLocaleString('id-ID')} Poin</strong>
                    </span>
                    <motion.button
                      className={sufficient ? 'btn-primary' : 'feature-btn-disabled'}
                      type="button"
                      disabled={!sufficient}
                      onClick={() => {
                        setRedeemError(null);
                        setConfirmReward(reward);
                      }}
                      whileTap={sufficient ? tap : undefined}
                      transition={quick}
                    >
                      {sufficient ? 'Tukar Poin' : 'Poin belum mencukupi'}
                    </motion.button>
                  </div>
                </article>
              );
            })}
          </div>
        ) : mutations.length === 0 ? (
          <div className="feature-address-card" role="status">
            <p className="feature-address-detail">
              Belum ada riwayat mutasi Fresh Poin pada akun Anda.
            </p>
          </div>
        ) : (
          <ul className="feature-mutation-list">
            {mutations.map((item) => {
              const isEarn = item.type === 'earn';
              return (
                <li key={item.id} className="feature-mutation-row">
                  <span className={`feature-mutation-ico ${isEarn ? 'is-earn' : 'is-redeem'}`}>
                    {isEarn ? (
                      <ArrowDownLeft size={16} strokeWidth={1.75} aria-hidden="true" />
                    ) : (
                      <ArrowUpRight size={16} strokeWidth={1.75} aria-hidden="true" />
                    )}
                  </span>
                  <div className="feature-mutation-copy">
                    <strong>{item.title}</strong>
                    <p>{item.description}</p>
                    <small>{item.dateLabel}</small>
                  </div>
                  <strong
                    className={`feature-mutation-amt tabular ${isEarn ? 'is-earn' : 'is-redeem'}`}
                  >
                    {isEarn ? '+' : '−'}
                    {item.amount.toLocaleString('id-ID')}
                  </strong>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </DraggableBottomSheet>
  );
}
