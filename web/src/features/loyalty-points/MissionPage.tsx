import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, Award, Check, Clock3, Crown, Gift, ShoppingBag, Sparkles } from 'lucide-react';
import { quick, spring, tap } from '../../lib/motion';
import { useMemberStore } from '../../state/MemberStore';

export type MissionTab = 'active' | 'claim' | 'history' | 'daily' | 'tiered' | 'exclusive';
type FlagshipMissionTab = 'daily' | 'tiered' | 'exclusive';

interface MissionPageProps {
  initialTab?: MissionTab;
  onStartShopping: () => void;
  onToast?: (message: string) => void;
  onClose: () => void;
}

function secondsUntilMidnightWib(): number {
  const now = new Date();
  const wibNow = new Date(now.getTime() + 7 * 60 * 60 * 1000);
  const hours = wibNow.getUTCHours();
  const mins = wibNow.getUTCMinutes();
  const secs = wibNow.getUTCSeconds();
  return Math.max(0, 24 * 3600 - (hours * 3600 + mins * 60 + secs));
}

function formatHms(totalSec: number): string {
  const h = String(Math.floor(totalSec / 3600)).padStart(2, '0');
  const m = String(Math.floor((totalSec % 3600) / 60)).padStart(2, '0');
  const s = String(totalSec % 60).padStart(2, '0');
  return `${h}:${m}:${s}`;
}

export default function MissionPage({
  initialTab = 'claim',
  onStartShopping,
  onToast,
  onClose,
}: MissionPageProps) {
  const store = useMemberStore();
  const canClaim =
    store.missions.completedStamps >= store.missions.totalStamps && !store.missions.rewardClaimed;

  const [tab, setTab] = useState<FlagshipMissionTab>(() => {
    if (initialTab === 'daily') return 'daily';
    if (initialTab === 'exclusive') return 'exclusive';
    if (initialTab === 'tiered' || initialTab === 'claim' || initialTab === 'active') {
      return canClaim ? 'tiered' : 'daily';
    }
    return 'tiered';
  });

  const [countdownSec, setCountdownSec] = useState<number>(() => secondsUntilMidnightWib());
  const [claiming, setClaiming] = useState(false);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setCountdownSec(secondsUntilMidnightWib());
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const handleClaim = async () => {
    if (!canClaim || claiming) return;
    setClaiming(true);
    try {
      const result = await store.claimMissionReward();
      if (result.ok) {
        onToast?.(
          `Hadiah misi berhasil diklaim. +${result.pointsBonus.toLocaleString('id-ID')} Fresh Poin masuk ke akun Anda.`,
        );
      } else {
        onToast?.(result.error);
      }
    } finally {
      setClaiming(false);
    }
  };

  const remainingStamps = Math.max(0, store.missions.totalStamps - store.missions.completedStamps);

  return (
    <motion.div
      className="floy-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="mission-page-title"
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 14 }}
      transition={spring}
    >
      <div className="floy-page">
        <header className="fmis-banner">
          <div className="fmis-banner-scrim" aria-hidden="true" />
          <div className="floy-container fmis-banner-inner">
            <button type="button" className="fmis-dark-back" onClick={onClose} aria-label="Kembali">
              <ArrowLeft size={18} strokeWidth={1.75} aria-hidden="true" />
            </button>

            <div className="fmis-banner-copy">
              <h1 id="mission-page-title">Misi Belanja</h1>
              <p>
                Selesaikan tantangan belanja harian, bertingkat, dan eksklusif untuk klaim bonus
                Fresh Poin
              </p>
            </div>
          </div>
        </header>

        <div className="floy-container">
          <div className="fmis-tabs" role="tablist" aria-label="Kategori misi belanja">
            {(
              [
                { id: 'daily', label: 'Harian' },
                {
                  id: 'tiered',
                  label: canClaim ? 'Bertingkat (1)' : 'Bertingkat',
                },
                { id: 'exclusive', label: 'Eksklusif' },
              ] as const
            ).map((item) => {
              const isActive = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  className={`fmis-tab-btn${isActive ? ' is-active' : ''}`}
                  onClick={() => setTab(item.id)}
                >
                  {isActive ? (
                    <motion.span
                      className="fvch-tab-ind"
                      layoutId="mission-tab-ind"
                      transition={spring}
                    />
                  ) : null}
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>

          {tab === 'daily' ? (
            <div className="fvch-list">
              <div className="fmis-daily-countdown" role="status">
                <Clock3 size={15} strokeWidth={1.75} aria-hidden="true" />
                <span>Reset misi harian dalam</span>
                <strong className="tabular-num">{formatHms(countdownSec)}</strong>
              </div>

              <article className="fmis-card">
                <div className="fmis-card-head">
                  <div>
                    <h3>Belanja Kebutuhan Segar Hari Ini</h3>
                    <p>
                      Lakukan minimal 1 transaksi produk Buah Segar atau Sayuran hari ini untuk
                      mendapatkan ekstra poin harian.
                    </p>
                  </div>
                  <span className="fmem-status-chip fmem-status-chip--active tabular-num">
                    {store.missions.completedStamps > 0 ? '1/1' : '0/1'}
                  </span>
                </div>

                <motion.button
                  type="button"
                  className="btn-primary btn-block"
                  onClick={onStartShopping}
                  whileTap={tap}
                  transition={quick}
                >
                  <ShoppingBag size={15} strokeWidth={1.75} aria-hidden="true" />
                  <span>Belanja Produk Segar</span>
                </motion.button>
              </article>

              <article className="fmis-card">
                <div className="fmis-card-head">
                  <div>
                    <h3>Gunakan Metode Ambil di Toko</h3>
                    <p>
                      Bebas antre dan hemat ongkos kirim dengan mencoba layanan Ambil di Toko di
                      gerai terdekat Anda.
                    </p>
                  </div>
                  <span className="fmem-status-chip tabular-num">+150 Poin</span>
                </div>
                <button type="button" className="btn-secondary btn-block" onClick={onStartShopping}>
                  Pilih Produk Sekarang
                </button>
              </article>
            </div>
          ) : tab === 'tiered' ? (
            <div className="fvch-list">
              <article className="fmis-card">
                <div className="fmis-card-head">
                  <div>
                    <h3>Belanja Rutin {store.missions.totalStamps}x Bulan Ini</h3>
                    <p>
                      {store.missions.rewardClaimed
                        ? `Hadiah +${store.missions.rewardPointsBonus.toLocaleString('id-ID')} Fresh Poin periode ini sudah masuk ke saldo Anda.`
                        : canClaim
                          ? `Selamat, seluruh stempel telah penuh. Klaim bonus +${store.missions.rewardPointsBonus.toLocaleString('id-ID')} Fresh Poin sekarang.`
                          : `Selesaikan ${remainingStamps} transaksi lagi di aplikasi atau kasir toko untuk membuka bonus +${store.missions.rewardPointsBonus.toLocaleString('id-ID')} Fresh Poin.`}
                    </p>
                  </div>
                  <span className="fmem-status-chip fmem-status-chip--active tabular-num">
                    {store.missions.completedStamps}/{store.missions.totalStamps}
                  </span>
                </div>

                <div className="fmis-stamps">
                  {Array.from({ length: store.missions.totalStamps }, (_, idx) => idx + 1).map(
                    (step) => {
                      const isDone = step <= store.missions.completedStamps;
                      return (
                        <div key={step} className={`fmis-stamp-cell${isDone ? ' is-done' : ''}`}>
                          <span
                            className={`fmis-stamp-badge${isDone ? ' is-done' : ' is-todo'}`}
                            aria-hidden="true"
                          >
                            {isDone ? (
                              <Check size={14} strokeWidth={2.25} />
                            ) : (
                              <span className="tabular-num">{step}</span>
                            )}
                          </span>
                          <span className="tabular-num">Tahap {step}</span>
                        </div>
                      );
                    },
                  )}
                </div>

                {store.missions.rewardClaimed ? (
                  <div className="feature-inline-success" role="status">
                    <Sparkles size={15} strokeWidth={1.75} aria-hidden="true" />
                    <span>Misi bertingkat bulan ini telah selesai dan diklaim</span>
                  </div>
                ) : canClaim ? (
                  <motion.button
                    type="button"
                    className="btn-primary btn-block"
                    onClick={() => void handleClaim()}
                    disabled={claiming}
                    whileTap={tap}
                    transition={quick}
                  >
                    <Gift size={15} strokeWidth={1.75} aria-hidden="true" />
                    <span>
                      {claiming
                        ? 'Memproses klaim...'
                        : `Klaim Hadiah +${store.missions.rewardPointsBonus} Poin`}
                    </span>
                  </motion.button>
                ) : (
                  <motion.button
                    type="button"
                    className="btn-secondary btn-block"
                    onClick={onStartShopping}
                    whileTap={tap}
                    transition={quick}
                  >
                    <ShoppingBag size={15} strokeWidth={1.75} aria-hidden="true" />
                    <span>Lanjutkan Belanja</span>
                  </motion.button>
                )}
              </article>

              <section className="fmis-guide" aria-label="Cara kerja misi bertingkat">
                <h4>Cara kerja misi bertingkat</h4>
                <ol className="fmis-guide-list">
                  <li>
                    Belanja lewat aplikasi atau pindai QR Member di kasir gerai Fresh Swalayan
                  </li>
                  <li>
                    Setiap transaksi selesai otomatis menambah satu tahap stempel periode berjalan
                  </li>
                  <li>
                    Klaim bonus Fresh Poin begitu keempat stempel terpenuhi sebelum akhir bulan
                  </li>
                </ol>
              </section>
            </div>
          ) : (
            <div className="fvch-list">
              <article className="fmis-card">
                <div className="fmis-card-head">
                  <div>
                    <h3>Double Poin Akhir Pekan Priority</h3>
                    <p>
                      Belanja minimal Rp 50.000 pada hari Jumat, Sabtu, atau Minggu untuk memperoleh
                      bonus 2x Fresh Poin otomatis saat checkout.
                    </p>
                  </div>
                  <span className="fmem-status-chip fmem-status-chip--active">
                    <Crown size={12} strokeWidth={1.75} aria-hidden="true" /> 2x Poin
                  </span>
                </div>
                <motion.button
                  type="button"
                  className="btn-primary btn-block"
                  onClick={onStartShopping}
                  whileTap={tap}
                  transition={quick}
                >
                  <Award size={15} strokeWidth={1.75} aria-hidden="true" />
                  <span>Mulai Belanja Akhir Pekan</span>
                </motion.button>
              </article>
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
}
