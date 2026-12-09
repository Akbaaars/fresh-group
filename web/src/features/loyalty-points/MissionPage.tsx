import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, Check, Gift, ShoppingBag, Sparkles } from 'lucide-react';
import { quick, spring, tap } from '../../lib/motion';
import { useMemberStore } from '../../state/MemberStore';

export type MissionTab = 'active' | 'claim' | 'history';

interface MissionPageProps {
  initialTab?: MissionTab;
  onStartShopping: () => void;
  onToast?: (message: string) => void;
  onClose: () => void;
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
  const [tab, setTab] = useState<MissionTab>(() => {
    if (initialTab === 'claim' && !canClaim) {
      return store.missions.rewardClaimed ? 'history' : 'active';
    }
    return initialTab;
  });

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const handleClaim = () => {
    if (!canClaim) return;
    store.claimMissionReward();
    onToast?.(
      `Hadiah misi berhasil diklaim. +${store.missions.rewardPointsBonus.toLocaleString('id-ID')} Fresh Poin masuk ke akun Anda.`,
    );
    setTab('history');
  };

  const remainingStamps = Math.max(0, store.missions.totalStamps - store.missions.completedStamps);

  const renderEmptyState = (title: string, description: string) => (
    <div className="fbrand-empty" role="status">
      <img
        className="fbrand-empty-img"
        src="/assets/empty/staff-fresh-empty.webp"
        alt="Petugas Fresh Swalayan"
        width={148}
        height={148}
        loading="eager"
      />
      <h3>{title}</h3>
      <p>{description}</p>
      <motion.button
        type="button"
        className="btn-primary"
        onClick={onStartShopping}
        whileTap={tap}
        transition={quick}
      >
        <ShoppingBag size={15} strokeWidth={1.75} aria-hidden="true" />
        <span>Mulai Belanja</span>
      </motion.button>
    </div>
  );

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
                Kumpulkan stempel transaksi bulanan dan klaim bonus Fresh Poin langsung ke akun Anda
              </p>
            </div>
          </div>
        </header>

        <div className="floy-container">
          <div className="fmis-tabs" role="tablist" aria-label="Kategori misi belanja">
            {(
              [
                { id: 'active', label: 'Berlangsung' },
                {
                  id: 'claim',
                  label: canClaim ? 'Klaim Hadiah (1)' : 'Klaim Hadiah',
                },
                { id: 'history', label: 'Riwayat' },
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

          {tab === 'active' ? (
            store.missions.completedStamps >= store.missions.totalStamps ? (
              renderEmptyState(
                'Target stempel periode ini telah terpenuhi',
                store.missions.rewardClaimed
                  ? 'Semua misi periode ini sudah selesai. Belanja terus untuk menantikan misi berikutnya.'
                  : 'Buka tab Klaim Hadiah untuk mengambil bonus Fresh Poin Anda.',
              )
            ) : (
              <div className="fvch-list">
                <article className="fmis-card">
                  <div className="fmis-card-head">
                    <div>
                      <h3>Belanja Rutin {store.missions.totalStamps}x Bulan Ini</h3>
                      <p>
                        Selesaikan {remainingStamps} transaksi lagi di aplikasi atau kasir toko
                        untuk membuka bonus{' '}
                        <strong className="tabular-num">
                          +{store.missions.rewardPointsBonus.toLocaleString('id-ID')} Fresh Poin
                        </strong>
                        .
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
                            <span className="tabular-num">Stempel {step}</span>
                          </div>
                        );
                      },
                    )}
                  </div>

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
                </article>

                <section className="fmis-guide" aria-label="Cara kerja misi">
                  <h4>Cara kerja misi</h4>
                  <ol className="fmis-guide-list">
                    <li>
                      Belanja lewat aplikasi atau pindai QR Member di kasir gerai Fresh Swalayan
                    </li>
                    <li>
                      Setiap transaksi selesai otomatis menambah satu stempel periode berjalan
                    </li>
                    <li>
                      Klaim bonus Fresh Poin begitu keempat stempel terpenuhi sebelum akhir bulan
                    </li>
                  </ol>
                </section>
              </div>
            )
          ) : tab === 'claim' ? (
            canClaim ? (
              <div className="fvch-list">
                <article className="fmis-card">
                  <div className="fmis-card-head">
                    <div>
                      <h3>Belanja Rutin {store.missions.totalStamps}x Bulan Ini</h3>
                      <p>
                        Selamat, seluruh stempel telah penuh. Klaim bonus{' '}
                        <strong className="tabular-num">
                          +{store.missions.rewardPointsBonus.toLocaleString('id-ID')} Fresh Poin
                        </strong>
                      </p>
                    </div>
                    <span className="fmem-status-chip fmem-status-chip--active tabular-num">
                      {store.missions.completedStamps}/{store.missions.totalStamps}
                    </span>
                  </div>

                  <div className="fmis-stamps">
                    {Array.from({ length: store.missions.totalStamps }, (_, idx) => idx + 1).map(
                      (step) => (
                        <div key={step} className="fmis-stamp-cell is-done">
                          <span className="fmis-stamp-badge is-done" aria-hidden="true">
                            <Check size={14} strokeWidth={2.25} />
                          </span>
                          <span className="tabular-num">Stempel {step}</span>
                        </div>
                      ),
                    )}
                  </div>

                  <motion.button
                    type="button"
                    className="btn-primary btn-block"
                    onClick={handleClaim}
                    whileTap={tap}
                    transition={quick}
                  >
                    <Gift size={15} strokeWidth={1.75} aria-hidden="true" />
                    <span>Klaim Hadiah +{store.missions.rewardPointsBonus} Poin</span>
                  </motion.button>
                </article>
              </div>
            ) : (
              renderEmptyState(
                store.missions.rewardClaimed
                  ? 'Semua hadiah misi sudah diklaim'
                  : 'Belum ada hadiah siap diklaim',
                store.missions.rewardClaimed
                  ? 'Hadiah misi periode ini telah ditambahkan ke saldo Fresh Poin Anda.'
                  : `Selesaikan ${remainingStamps} transaksi lagi untuk membuka hadiah misi periode ini.`,
              )
            )
          ) : store.missions.rewardClaimed ? (
            <div className="fvch-list">
              <article className="fmis-card">
                <div className="fmis-card-head">
                  <div>
                    <h3>Belanja Rutin {store.missions.totalStamps}x Bulan Ini</h3>
                    <p>
                      Hadiah{' '}
                      <strong className="tabular-num">
                        +{store.missions.rewardPointsBonus.toLocaleString('id-ID')} Fresh Poin
                      </strong>{' '}
                      sudah masuk ke saldo Anda.
                    </p>
                  </div>
                  <span className="fmem-status-chip fmem-status-chip--active">
                    <Sparkles size={12} strokeWidth={1.75} aria-hidden="true" /> Selesai
                  </span>
                </div>
              </article>
            </div>
          ) : (
            renderEmptyState(
              'Belum ada riwayat misi selesai',
              'Misi belanja yang telah selesai dan diklaim hadiahnya akan tercatat rapi di sini.',
            )
          )}
        </div>
      </div>
    </motion.div>
  );
}
