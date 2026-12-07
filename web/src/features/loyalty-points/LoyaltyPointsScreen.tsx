import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowDownLeft,
  ArrowLeft,
  ArrowUpRight,
  CheckCircle2,
  Coins,
  Gift,
  History,
  Sparkles,
  Ticket,
  X,
} from 'lucide-react';
import AnimatedNumber from '../../components/AnimatedNumber';
import { money } from '../../lib/format';
import { quick, spring, tap } from '../../lib/motion';
import { useMemberStore } from '../../state/MemberStore';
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

const FEATURED_REWARD_HIGHLIGHTS = [
  {
    id: 'hl-double-point',
    tag: 'Priority Gold',
    title: 'Bonus 2x Fresh Poin akhir pekan',
    subtitle: 'Belanja minimal Rp 50.000 di gerai aktif',
    warm: true,
    rewardId: 'rw-potongan-10k',
  },
  {
    id: 'hl-free-ship',
    tag: 'Paling Hemat',
    title: 'Tukar 3.000 poin jadi Gratis Ongkir',
    subtitle: 'Tanpa minimal belanja untuk kurir cabang',
    warm: false,
    rewardId: 'rw-gratis-ongkir',
  },
  {
    id: 'hl-weekly',
    tag: 'Belanja Mingguan',
    title: 'Potongan langsung hingga Rp 25.000',
    subtitle: 'Voucher otomatis masuk ke Dompet Voucher',
    warm: true,
    rewardId: 'rw-potongan-25k',
  },
] as const;

export default function LoyaltyPointsScreen({
  pointsBalance,
  mutations,
  onRedeem,
  onOpenVouchers,
  onClose,
}: LoyaltyPointsScreenProps) {
  const store = useMemberStore();
  const effectivePoints = pointsBalance;

  const [tab, setTab] = useState<PointsTab>('catalog');
  const [detailReward, setDetailReward] = useState<RewardCatalogItem | null>(null);
  const [confirmReward, setConfirmReward] = useState<RewardCatalogItem | null>(null);
  const [redeemError, setRedeemError] = useState<string | null>(null);
  const [redeemedVoucherCode, setRedeemedVoucherCode] = useState<string | null>(null);
  const [redeeming, setRedeeming] = useState(false);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      if (confirmReward && !redeeming) {
        setConfirmReward(null);
        return;
      }
      if (detailReward) {
        setDetailReward(null);
        return;
      }
      if (!redeeming) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [confirmReward, detailReward, redeeming, onClose]);

  const handleConfirmRedeem = async () => {
    if (!confirmReward || redeeming) return;
    const validation = redeemRewardSchema.safeParse({
      rewardId: confirmReward.id,
      pointsCost: confirmReward.pointsCost,
      currentPoints: effectivePoints,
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

  return (
    <motion.div
      className="floy-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="loyalty-points-title"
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
              <h1 id="loyalty-points-title" className="floy-bar-title">
                Fresh Poin
              </h1>
            </div>

            <button type="button" className="floy-glass-pill" onClick={onOpenVouchers}>
              <Ticket size={14} strokeWidth={1.75} aria-hidden="true" />
              <span>Voucher Saya</span>
            </button>
          </div>
        </header>

        {/* 4-Layer Header with Floating 3D Gold Coins (AST-07) */}
        <section className="floy-hero" aria-label="Ringkasan saldo Fresh Poin">
          <div className="floy-hero-texture stage-wave-texture" aria-hidden="true" />
          <img
            className="floy-hero-art3d"
            src="/assets/headers/coins-fresh-poin.webp"
            alt=""
            width={164}
            height={164}
            loading="eager"
          />

          <div className="floy-container floy-hero-inner">
            <div className="floy-hero-copy">
              <span className="floy-hero-eyebrow">Saldo Fresh Poin Anda</span>
              <strong className="floy-hero-value tabular-num">
                <AnimatedNumber value={effectivePoints} suffix=" Poin" />
              </strong>
              <p className="floy-hero-sub tabular-num">
                Setara <AnimatedNumber value={effectivePoints} variant="currency" />
              </p>

              <div className="floy-hero-actions">
                <button
                  type="button"
                  className="floy-glass-pill"
                  onClick={() =>
                    setTab((current) => (current === 'history' ? 'catalog' : 'history'))
                  }
                >
                  <History size={14} strokeWidth={1.75} aria-hidden="true" />
                  <span>{tab === 'history' ? 'Katalog Tukar Poin' : 'Riwayat poin'}</span>
                </button>
              </div>
            </div>
          </div>
        </section>

        <div className="floy-container floy-overlap">
          {/* Overlapping Reward Carousel (-mt-6) */}
          <section className="fpts-carousel-card" aria-label="Program reward menarik untuk Anda">
            <div className="fpts-carousel-head">
              <h3>Program reward menarik untuk Anda</h3>
              <Sparkles size={15} strokeWidth={1.75} aria-hidden="true" />
            </div>
            <div className="fpts-carousel-track no-scrollbar">
              {FEATURED_REWARD_HIGHLIGHTS.map((item) => {
                const matched = REWARD_CATALOG.find((rw) => rw.id === item.rewardId);
                return (
                  <button
                    key={item.id}
                    type="button"
                    className={`fpts-promo-slide${item.warm ? ' fpts-promo-slide--warm' : ''}`}
                    onClick={() => {
                      if (matched) setDetailReward(matched);
                    }}
                  >
                    <span className="fpts-promo-tag">{item.tag}</span>
                    <strong>{item.title}</strong>
                    <span>{item.subtitle}</span>
                  </button>
                );
              })}
            </div>
          </section>

          {redeemedVoucherCode ? (
            <div className="feature-inline-success is-column" role="status">
              <div className="feature-inline-success-row">
                <CheckCircle2 size={16} strokeWidth={1.75} aria-hidden="true" />
                <span>
                  Penukaran berhasil. Voucher{' '}
                  <strong className="mono">{redeemedVoucherCode}</strong> sudah masuk ke Voucher
                  Saya.
                </span>
              </div>
              <button className="text-link" type="button" onClick={onOpenVouchers}>
                Lihat di Voucher Saya
              </button>
            </div>
          ) : null}

          {redeemError ? (
            <div className="feature-inline-error" role="alert">
              {redeemError}
            </div>
          ) : null}

          <div className="fvch-tabs" role="tablist" aria-label="Menu Fresh Poin">
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'catalog'}
              className={`fvch-tab-btn${tab === 'catalog' ? ' is-active' : ''}`}
              onClick={() => setTab('catalog')}
            >
              {tab === 'catalog' ? (
                <motion.span
                  className="fvch-tab-ind"
                  layoutId="loyalty-tab-ind"
                  transition={spring}
                />
              ) : null}
              <Gift size={14} strokeWidth={1.75} aria-hidden="true" />
              <span>Tukar Poin</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'history'}
              className={`fvch-tab-btn${tab === 'history' ? ' is-active' : ''}`}
              onClick={() => setTab('history')}
            >
              {tab === 'history' ? (
                <motion.span
                  className="fvch-tab-ind"
                  layoutId="loyalty-tab-ind"
                  transition={spring}
                />
              ) : null}
              <History size={14} strokeWidth={1.75} aria-hidden="true" />
              <span>Riwayat Poin</span>
            </button>
          </div>

          {tab === 'catalog' ? (
            <div className="fpts-grid">
              {REWARD_CATALOG.map((reward) => {
                const sufficient = effectivePoints >= reward.pointsCost;
                return (
                  <article key={reward.id} className="fpts-reward-card">
                    <div className="fpts-reward-body">
                      <span className="fpts-reward-ico">
                        <Ticket size={16} strokeWidth={1.75} aria-hidden="true" />
                      </span>
                      <h3 className="fpts-reward-title">{reward.title}</h3>
                      <p className="fpts-reward-desc">
                        {reward.minSpend > 0
                          ? `Min. belanja ${money(reward.minSpend)}`
                          : 'Tanpa minimal belanja'}
                      </p>
                    </div>

                    <div className="fpts-reward-strip">
                      <span className="fpts-reward-cost tabular-num">
                        <Coins size={14} strokeWidth={1.75} aria-hidden="true" />
                        <span>{reward.pointsCost.toLocaleString('id-ID')} Poin</span>
                      </span>
                      <div className="fpts-reward-btns">
                        <button
                          type="button"
                          className="fpts-btn-detail"
                          onClick={() => setDetailReward(reward)}
                        >
                          Detail
                        </button>
                        <motion.button
                          type="button"
                          className="fpts-btn-redeem"
                          disabled={!sufficient}
                          onClick={() => {
                            setRedeemError(null);
                            setConfirmReward(reward);
                          }}
                          whileTap={sufficient ? tap : undefined}
                          transition={quick}
                        >
                          {sufficient ? 'Tukar' : 'Kurang'}
                        </motion.button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : store.error ? (
            <div className="fapi-error-card" role="alert">
              <h3>Riwayat poin belum dapat dimuat</h3>
              <p>{store.error}</p>
              {store.onRetry ? (
                <button className="btn-primary" type="button" onClick={store.onRetry}>
                  Muat ulang
                </button>
              ) : null}
            </div>
          ) : store.loading && mutations.length === 0 ? (
            <div className="order-list" role="status" aria-label="Memuat riwayat poin">
              {[0, 1].map((row) => (
                <div key={row} className="order-card order-skeleton" aria-hidden="true">
                  <span className="sk sk-line sk-w-40" />
                  <span className="sk sk-line sk-w-90" />
                </div>
              ))}
            </div>
          ) : mutations.length === 0 ? (
            <div className="fbrand-empty" role="status">
              <img
                className="fbrand-empty-img"
                src="/assets/empty/staff-fresh-empty.webp"
                alt="Petugas Fresh Swalayan"
                width={148}
                height={148}
                loading="eager"
              />
              <h3>Belum ada riwayat mutasi poin</h3>
              <p>
                Setiap transaksi belanja maupun penukaran voucher Fresh Poin akan tercatat otomatis
                di sini.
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
                      className={`feature-mutation-amt tabular-num ${isEarn ? 'is-earn' : 'is-redeem'}`}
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
      </div>

      {/* Detail Reward Subsheet */}
      {detailReward ? (
        <div className="feature-subsheet-layer" role="dialog" aria-modal="true">
          <button
            className="feature-subsheet-scrim"
            type="button"
            onClick={() => setDetailReward(null)}
            aria-label="Tutup detail reward"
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
                <span className="feature-eyebrow">Detail Penukaran</span>
                <h3>{detailReward.title}</h3>
              </div>
              <button
                className="icon-btn"
                type="button"
                onClick={() => setDetailReward(null)}
                aria-label="Tutup"
              >
                <X size={18} strokeWidth={1.75} aria-hidden="true" />
              </button>
            </div>
            <p className="feature-confirm-copy">{detailReward.description}</p>
            <div className="feature-subsheet-meta">
              <div>
                <span>Biaya Penukaran</span>
                <strong className="tabular-num">
                  {detailReward.pointsCost.toLocaleString('id-ID')} Poin
                </strong>
              </div>
              <div>
                <span>Minimal Belanja</span>
                <strong className="tabular-num">
                  {detailReward.minSpend > 0 ? money(detailReward.minSpend) : 'Tanpa minimal'}
                </strong>
              </div>
            </div>
            <motion.button
              className="btn-primary btn-block"
              type="button"
              disabled={effectivePoints < detailReward.pointsCost}
              onClick={() => {
                const picked = detailReward;
                setDetailReward(null);
                setConfirmReward(picked);
              }}
              whileTap={tap}
              transition={quick}
            >
              {effectivePoints >= detailReward.pointsCost
                ? 'Tukar Sekarang'
                : 'Saldo Poin Belum Mencukupi'}
            </motion.button>
          </motion.div>
        </div>
      ) : null}

      {/* Confirm Redeem Subsheet */}
      {confirmReward ? (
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
              <strong className="tabular-num">
                {confirmReward.pointsCost.toLocaleString('id-ID')} Poin
              </strong>{' '}
              dan voucher baru langsung ditambahkan ke <strong>Voucher Saya</strong>.
            </p>
            <div className="feature-subsheet-meta">
              <div>
                <span>Saldo Sekarang</span>
                <strong className="tabular-num">
                  {effectivePoints.toLocaleString('id-ID')} Poin
                </strong>
              </div>
              <div>
                <span>Sisa Setelah Tukar</span>
                <strong className="tabular-num">
                  {Math.max(0, effectivePoints - confirmReward.pointsCost).toLocaleString('id-ID')}{' '}
                  Poin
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
                {redeeming ? 'Menukarkan…' : 'Konfirmasi Tukar'}
              </motion.button>
            </div>
          </motion.div>
        </div>
      ) : null}
    </motion.div>
  );
}
