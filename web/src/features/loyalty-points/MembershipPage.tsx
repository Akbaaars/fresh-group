import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, Award, CheckCircle2, Lock, QrCode, Sparkles } from 'lucide-react';
import { quick, spring, tap } from '../../lib/motion';
import { useMemberStore, type FlagshipTierId } from '../../state/MemberStore';

interface MembershipPageProps {
  onOpenMemberQr: () => void;
  onOpenPoints: () => void;
  onClose: () => void;
}

interface TierSpec {
  id: FlagshipTierId;
  shortName: string;
  fullName: string;
  minXp: number;
  xpLabel: string;
  mascotSrc: string;
  summary: string;
}

interface BenefitSpec {
  id: string;
  title: string;
  description: string;
  minTierIndex: number;
}

const TIERS: readonly TierSpec[] = [
  {
    id: 'fresh-starter',
    shortName: 'Fresh Starter',
    fullName: 'Fresh Starter',
    minXp: 0,
    xpLabel: '0 XP',
    mascotSrc: '/assets/tiers/tier-starter.webp',
    summary: 'Mulai kumpulkan Fresh Poin dari setiap transaksi aplikasi maupun kasir toko.',
  },
  {
    id: 'fresh-regular',
    shortName: 'Fresh Regular',
    fullName: 'Fresh Regular',
    minXp: 3000,
    xpLabel: '3.000 XP',
    mascotSrc: '/assets/tiers/tier-regular.webp',
    summary: 'Nikmati akses Tebus Murah mingguan dan promo akhir pekan lebih hemat.',
  },
  {
    id: 'fresh-silver',
    shortName: 'Fresh Silver',
    fullName: 'Fresh Silver',
    minXp: 7500,
    xpLabel: '7.500 XP',
    mascotSrc: '/assets/tiers/tier-silver.webp',
    summary: 'Bonus voucher ulang tahun, ekstra poin pilihan, dan prioritas stok segar.',
  },
  {
    id: 'priority-gold',
    shortName: 'Priority Gold',
    fullName: 'Priority Gold',
    minXp: 10500,
    xpLabel: '10.500 XP',
    mascotSrc: '/assets/tiers/tier-gold.webp',
    summary:
      'Keistimewaan tertinggi dengan bonus 2x Fresh Poin, gratis ongkir prioritas, dan jalur kasir member.',
  },
];

const BENEFITS: readonly BenefitSpec[] = [
  {
    id: 'tebus-murah',
    title: 'Akses Tebus Murah Mingguan',
    description:
      'Tebus produk kebutuhan pokok pilihan mulai Rp 5.000 saat minimal belanja terpenuhi.',
    minTierIndex: 0,
  },
  {
    id: 'promo-weekend',
    title: 'Promo Akhir Pekan Khusus Member',
    description: 'Potongan langsung harga spesial setiap Jumat sampai Minggu di semua cabang.',
    minTierIndex: 0,
  },
  {
    id: 'garansi-segar',
    title: 'Garansi Produk Segar Hari yang Sama',
    description: 'Penggantian cepat untuk buah, sayur, dan produk dingin yang kurang prima.',
    minTierIndex: 1,
  },
  {
    id: 'birthday-voucher',
    title: 'Voucher Ulang Tahun Member',
    description:
      'Voucher belanja eksklusif otomatis masuk ke Dompet Voucher di bulan ulang tahun Anda.',
    minTierIndex: 2,
  },
  {
    id: 'double-points',
    title: 'Bonus Fresh Poin 2x Lipat',
    description:
      'Perolehan poin belanja dua kali lebih cepat untuk setiap transaksi di atas Rp 50.000.',
    minTierIndex: 3,
  },
  {
    id: 'priority-shipping',
    title: 'Gratis Ongkir Prioritas Cabang',
    description: 'Bebas ongkos kirim kurir lokal dengan slot pengantaran cepat 30–60 menit.',
    minTierIndex: 3,
  },
  {
    id: 'member-lane',
    title: 'Jalur Kasir Member Prioritas',
    description:
      'Tunjukkan QR Member Priority Gold untuk layanan transaksi lebih cepat di kasir gerai.',
    minTierIndex: 3,
  },
];

export default function MembershipPage({
  onOpenMemberQr,
  onOpenPoints,
  onClose,
}: MembershipPageProps) {
  const store = useMemberStore();
  const userTierIndex = Math.max(
    0,
    TIERS.findIndex((item) => item.id === store.user.tierId),
  );
  const [selectedIndex, setSelectedIndex] = useState<number>(userTierIndex);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const activeTier = TIERS[selectedIndex] ?? TIERS[3]!;
  const isUserCurrentTier = selectedIndex === userTierIndex;
  const isUnlockedForUser = selectedIndex <= userTierIndex;
  const currentXp = store.user.xp;

  let xpLinePct = 100;
  for (let i = 0; i < TIERS.length - 1; i += 1) {
    const startTier = TIERS[i]!;
    const endTier = TIERS[i + 1]!;
    if (currentXp <= startTier.minXp) {
      xpLinePct = (i / (TIERS.length - 1)) * 100;
      break;
    }
    if (currentXp < endTier.minXp) {
      const segRatio = (currentXp - startTier.minXp) / Math.max(1, endTier.minXp - startTier.minXp);
      xpLinePct = ((i + segRatio) / (TIERS.length - 1)) * 100;
      break;
    }
  }

  const nextTier = TIERS.find((tier) => currentXp < tier.minXp) ?? null;
  const xpToNextTier = nextTier ? Math.max(0, nextTier.minXp - currentXp) : 0;

  return (
    <motion.div
      className="floy-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="membership-page-title"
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
              <h1 id="membership-page-title" className="floy-bar-title">
                Detail Keanggotaan
              </h1>
            </div>

            <button type="button" className="floy-glass-pill" onClick={onOpenMemberQr}>
              <QrCode size={14} strokeWidth={1.75} aria-hidden="true" />
              <span>QR Member</span>
            </button>
          </div>
        </header>

        <section className="floy-hero floy-hero--deep" aria-label="Tingkatan keanggotaan Fresh">
          <div className="floy-hero-texture stage-wave-texture" aria-hidden="true" />
          <div className="floy-container floy-hero-inner">
            <div className="fmem-xp-strip">
              <div className="fmem-xp-copy">
                <h2>{store.user.tierLabel}</h2>
                <p>
                  {store.user.fullName} ·{' '}
                  <span className="tabular-num">{store.pointsBalance.toLocaleString('id-ID')}</span>{' '}
                  Fresh Poin
                </p>
              </div>
              <span className="fmem-xp-badge tabular-num">
                <Award size={14} strokeWidth={1.75} aria-hidden="true" />
                {store.user.xp.toLocaleString('id-ID')} XP
              </span>
            </div>

            <div className="fmem-xp-callout-row">
              <div className="fmem-xp-callout tabular-num" role="status">
                {nextTier ? (
                  <>
                    Tambah <strong>{xpToNextTier.toLocaleString('id-ID')} XP</strong> lagi jadi{' '}
                    <strong>{nextTier.shortName}</strong>
                  </>
                ) : (
                  <>
                    Level tertinggi <strong>{store.user.tierLabel}</strong> aktif
                  </>
                )}
              </div>
            </div>

            <div
              className="fmem-progress-dots fmem-progress-dots--aligned"
              aria-label="Progres tingkatan XP"
            >
              <div className="fmem-progress-line" aria-hidden="true">
                <span
                  className="fmem-progress-fill"
                  style={{
                    width: `${Math.min(100, Math.max(0, Math.round(xpLinePct)))}%`,
                  }}
                />
              </div>
              {TIERS.map((tier, idx) => {
                const reached = idx <= userTierIndex;
                const activeDot = idx === selectedIndex;
                const leftPct = 12.5 + idx * 25;
                return (
                  <button
                    key={tier.id}
                    type="button"
                    className={`fmem-progress-node${reached ? ' is-reached' : ''}${activeDot ? ' is-selected' : ''}`}
                    style={{ left: `${leftPct}%` }}
                    onClick={() => setSelectedIndex(idx)}
                    aria-label={`${tier.shortName} (${tier.xpLabel})`}
                  >
                    <span className="fmem-progress-dot" />
                  </button>
                );
              })}
            </div>

            <div className="fmem-tier-grid" role="tablist" aria-label="Pilih tingkatan member">
              {TIERS.map((tier, index) => {
                const isSelected = selectedIndex === index;
                const isOwnGrade = index === userTierIndex;
                const isLockedTier = index > userTierIndex;
                return (
                  <button
                    key={tier.id}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    className={`fmem-tier-card${isSelected ? ' is-selected' : ''}${isLockedTier ? ' is-locked' : ''}`}
                    onClick={() => setSelectedIndex(index)}
                  >
                    {isOwnGrade ? <span className="fmem-grade-pill">Grade Anda</span> : null}
                    {isLockedTier ? (
                      <span className="fmem-tier-lock-badge" aria-hidden="true">
                        <Lock size={10} strokeWidth={2.2} />
                      </span>
                    ) : null}
                    <img
                      className="fmem-tier-mascot"
                      src={tier.mascotSrc}
                      alt=""
                      width={38}
                      height={38}
                      loading="eager"
                    />
                    <span className="fmem-tier-name">{tier.shortName}</span>
                    <span className="fmem-tier-xp tabular-num">{tier.xpLabel}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        <div className="floy-container fmem-panel-wrap">
          <div className="fmem-pointer-track" aria-hidden="true">
            <motion.span
              className="fmem-pointer-arrow"
              animate={{ left: `calc(${selectedIndex * 25}% + 12.5% - 6px)` }}
              transition={spring}
            />
          </div>

          <section className="fmem-benefit-panel" aria-label={`Keuntungan ${activeTier.fullName}`}>
            <div className="fmem-panel-head">
              <div>
                <h3>Keuntungan grade ini</h3>
                <p>{activeTier.summary}</p>
              </div>
              {!isUserCurrentTier ? (
                <span
                  className={`fmem-status-chip ${
                    isUnlockedForUser ? 'fmem-status-chip--active' : 'fmem-status-chip--locked'
                  }`}
                >
                  {isUnlockedForUser ? 'Sudah terbuka' : `Butuh ${activeTier.xpLabel}`}
                </span>
              ) : null}
            </div>

            <ul className="fmem-benefit-list">
              {BENEFITS.map((benefit) => {
                const enabled = selectedIndex >= benefit.minTierIndex;
                const requiredTier = TIERS[benefit.minTierIndex]?.shortName ?? 'Priority Gold';
                return (
                  <li
                    key={benefit.id}
                    className={`fmem-benefit-item${enabled ? '' : ' is-locked'}`}
                  >
                    <span
                      className={`fmem-benefit-ico ${
                        enabled ? 'fmem-benefit-ico--on' : 'fmem-benefit-ico--off'
                      }`}
                    >
                      {enabled ? (
                        <CheckCircle2 size={16} strokeWidth={1.75} aria-hidden="true" />
                      ) : (
                        <Lock size={15} strokeWidth={1.75} aria-hidden="true" />
                      )}
                    </span>
                    <div className="fmem-benefit-copy">
                      <strong>{benefit.title}</strong>
                      <p>{benefit.description}</p>
                      <span className={`fmem-benefit-tag${enabled ? ' is-active' : ''}`}>
                        {enabled ? 'Aktif di grade ini' : `Tersedia di ${requiredTier}`}
                      </span>
                    </div>
                  </li>
                );
              })}
            </ul>

            <div className="floy-hero-actions">
              <motion.button
                type="button"
                className="btn-primary btn-block"
                onClick={onOpenPoints}
                whileTap={tap}
                transition={quick}
              >
                <Sparkles size={15} strokeWidth={1.75} aria-hidden="true" />
                <span>Kelola &amp; Tukar Fresh Poin</span>
              </motion.button>
            </div>
          </section>
        </div>
      </div>
    </motion.div>
  );
}
