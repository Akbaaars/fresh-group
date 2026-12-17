import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  ChevronDown,
  ChevronRight,
  CircleHelp,
  FileText,
  ListChecks,
  MapPin,
  ReceiptText,
  Settings,
  ShieldCheck,
  Store,
  X,
} from 'lucide-react';
import { smooth } from '../lib/motion';
import { type SessionMember } from '../lib/session';
import { type FlagshipTierId, useMemberStore } from '../state/MemberStore';
import type { Screen } from '../types';
import { TierMedallion, type MemberTier } from './FreshIllustrations';
import '../styles/account-auth-wave3.css';

function toMedallionTier(tierId: FlagshipTierId): MemberTier {
  switch (tierId) {
    case 'priority-gold':
      return 'gold';
    case 'fresh-silver':
      return 'silver';
    case 'fresh-regular':
      return 'regular';
    default:
      return 'starter';
  }
}

interface AccountScreenProps {
  routineCount: number;
  member: SessionMember | null;
  activeBranchName?: string;
  primaryAddress?: string;
  onOpenAddress: () => void;
  onOpenSettings?: () => void;
  onOpenBranch?: () => void;
  onOpenNearbyStores?: () => void;
  onOpenProfile?: () => void;
  onOpenMembership?: () => void;
  onOpenMissions?: (tab?: 'active' | 'claim' | 'history') => void;
  onOpenMember: () => void;
  onOpenPoints?: () => void;
  onOpenVouchers?: () => void;
  onOpenPromo: () => void;
  onOpenShop: () => void;
  onOpenOrders: () => void;
  onOpenStoreReceipts?: () => void;
  onOpenHelp?: () => void;
  onNavigate?: (screen: Screen) => void;
  onLogin: () => void;
  onLogout: () => void;
}

const DESKTOP_NAV: ReadonlyArray<{ id: Screen; label: string }> = [
  { id: 'home', label: 'Beranda' },
  { id: 'belanja', label: 'Belanja' },
  { id: 'promo', label: 'Promo' },
  { id: 'orders', label: 'Pesanan' },
  { id: 'account', label: 'Akun' },
];

type InfoPanelKey = 'help' | 'terms' | 'privacy' | null;

export default function AccountScreen({
  routineCount,
  member,
  activeBranchName,
  onOpenAddress,
  onOpenSettings,
  onOpenBranch,
  onOpenNearbyStores,
  onOpenProfile,
  onOpenMembership,
  onOpenMissions,
  onOpenMember,
  onOpenPoints,
  onOpenVouchers,
  onOpenPromo,
  onOpenShop,
  onOpenOrders,
  onOpenStoreReceipts,
  onOpenHelp,
  onNavigate,
  onLogin,
  onLogout,
}: AccountScreenProps) {
  const store = useMemberStore();
  const [openInfo, setOpenInfo] = useState<InfoPanelKey>(null);
  const [scrolled, setScrolled] = useState(false);
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      const y = Math.max(window.scrollY || 0, document.documentElement.scrollTop || 0);
      setScrolled((prev) => (prev === y > 4 ? prev : y > 4));
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!logoutConfirmOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setLogoutConfirmOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [logoutConfirmOpen]);

  const rawPhone = store.user.phone.trim();
  const phoneDisplay = rawPhone && rawPhone !== '-' && rawPhone !== '.' ? rawPhone : '';
  const profileSubtitle = phoneDisplay || store.user.memberCode;
  const rawJoined = store.user.joinedAt.trim();
  const joinedLabel =
    rawJoined && rawJoined !== '-' && rawJoined !== '.'
      ? `Bergabung ${rawJoined}`
      : `${store.user.xp.toLocaleString('id-ID')} XP`;
  const stampTarget = store.missions.totalStamps;
  const stampCount = member ? store.missions.completedStamps : 0;
  const remainingStamps = Math.max(0, stampTarget - stampCount);
  const canClaimMission = member && stampCount >= stampTarget && !store.missions.rewardClaimed;

  const toggleInfo = (key: Exclude<InfoPanelKey, null>) => {
    setOpenInfo((current) => (current === key ? null : key));
  };

  return (
    <main className="facc-main">
      {/* Toolbar Akun 56px #2E7D1E: bayangan none saat scrollY === 0 */}
      <header className={`facc-sticky-header${scrolled ? ' is-scrolled' : ''}`}>
        <div className="floy-container facc-sticky-row">
          <h1>Akun</h1>
          {onNavigate ? (
            <nav className="fstage-desktop-nav" aria-label="Navigasi utama">
              {DESKTOP_NAV.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={item.id === 'account' ? 'is-active' : ''}
                  aria-current={item.id === 'account' ? 'page' : undefined}
                  onClick={() => onNavigate(item.id)}
                >
                  {item.label}
                </button>
              ))}
            </nav>
          ) : null}
        </div>
      </header>

      {/* Stage hijau menyatu + grid 2 kolom di desktop (>=900px) */}
      <section className="facc-stage" aria-label="Profil member dan ringkasan loyalitas">
        <div className="floy-container facc-stage-inner facc-desktop-grid">
          <div className="facc-col-primary">
            <div className="facc-profile-card">
              {/* Baris Profil: Avatar 52x52px + Nama + Nomor WhatsApp + Pil Kode Member */}
              <button
                type="button"
                className="facc-identity-btn"
                onClick={member ? (onOpenProfile ?? onOpenMember) : onLogin}
                aria-label={member ? `Buka profil ${store.user.fullName}` : 'Masuk ke akun member'}
              >
                <span className="facc-identity-left">
                  <span className="facc-avatar" aria-hidden="true">
                    <img
                      src="/assets/avatar-default.webp"
                      alt=""
                      width={52}
                      height={52}
                      loading="eager"
                      decoding="async"
                      className="facc-avatar-img"
                    />
                  </span>
                  <span className="facc-identity-copy">
                    <strong>{member ? store.user.fullName : 'Masuk ke akun member'}</strong>
                    <span className="facc-identity-meta-row">
                      <span className={member ? 'tabular-num' : undefined}>
                        {member
                          ? profileSubtitle
                          : 'Kumpulkan Fresh Poin dan simpan voucher belanja'}
                      </span>
                      {member && store.user.memberCode ? (
                        <span className="facc-member-code-pill tabular-num">
                          {store.user.memberCode}
                        </span>
                      ) : null}
                    </span>
                  </span>
                </span>
                <ChevronRight
                  size={20}
                  strokeWidth={1.75}
                  className="facc-identity-chevron"
                  aria-hidden="true"
                />
              </button>

              {/* Kartu Tier: TierMedallion vektor + tombol bulat putih 28px */}
              <button
                type="button"
                className="facc-tier-card"
                onClick={member ? (onOpenMembership ?? onOpenMember) : onLogin}
                aria-label={`Lihat keuntungan ${store.user.tierLabel}`}
              >
                <svg
                  className="facc-tier-wave-svg"
                  aria-hidden="true"
                  viewBox="0 0 360 88"
                  preserveAspectRatio="none"
                >
                  <path
                    d="M 0 64 Q 90 30 185 52 T 360 36 L 360 88 L 0 88 Z"
                    fill="var(--bg-canvas)"
                    fillOpacity="0.65"
                  />
                  <path
                    d="M 0 42 Q 110 74 220 40 T 360 58 L 360 88 L 0 88 Z"
                    fill="var(--bg-canvas)"
                    fillOpacity="0.45"
                  />
                </svg>
                <span className="facc-tier-inner">
                  <span className="facc-tier-left">
                    <TierMedallion
                      tier={toMedallionTier(store.user.tierId)}
                      size={48}
                      className="facc-tier-mascot"
                      label={store.user.tierLabel}
                    />
                    <span className="facc-tier-meta">
                      <span className="facc-tier-label">{store.user.tierLabel}</span>
                      <span className="facc-tier-sub tabular-num">{joinedLabel}</span>
                    </span>
                  </span>

                  <span className="facc-tier-arrow" aria-hidden="true">
                    <ArrowRight size={15} strokeWidth={2} />
                  </span>
                </span>
              </button>

              {/* Strip 4 Metrik dengan Saldo Numerik Langsung Tanpa Pembatas Vertikal */}
              <div
                className="facc-metrics facc-metrics--clean"
                aria-label="Pintasan metrik loyalitas"
              >
                <button
                  type="button"
                  className="facc-metric-btn"
                  onClick={member ? (onOpenPoints ?? onOpenMember) : onLogin}
                  aria-label={`Fresh Poin, ${member ? store.pointsBalance.toLocaleString('id-ID') : '0'} poin`}
                >
                  <img
                    src="/assets/headers/coin-fresh.png"
                    alt=""
                    width={26}
                    height={26}
                    decoding="async"
                    className="facc-metric-ico"
                  />
                  <strong className="facc-metric-val facc-metric-val--loyalty tabular-num">
                    {member ? store.pointsBalance.toLocaleString('id-ID') : '0'}
                  </strong>
                  <span className="facc-metric-lbl">Fresh Poin</span>
                </button>

                <button
                  type="button"
                  className="facc-metric-btn"
                  onClick={member ? (onOpenVouchers ?? onOpenPromo) : onOpenPromo}
                  aria-label={`Voucher, ${member ? store.voucherCount : 0} voucher`}
                >
                  <img
                    src="/assets/headers/tickets-voucher.webp"
                    alt=""
                    width={26}
                    height={26}
                    decoding="async"
                    className="facc-metric-ico"
                  />
                  <strong className="facc-metric-val tabular-num">
                    {member ? store.voucherCount.toLocaleString('id-ID') : '0'}
                  </strong>
                  <span className="facc-metric-lbl">Voucher</span>
                </button>

                <button
                  type="button"
                  className="facc-metric-btn"
                  onClick={member ? () => onOpenMissions?.('claim') : onLogin}
                  aria-label={`Misi, ${stampCount} dari ${stampTarget} stempel`}
                >
                  <img
                    src="/assets/icon-misi-stamp.webp"
                    alt=""
                    width={26}
                    height={26}
                    decoding="async"
                    className="facc-metric-ico"
                  />
                  <strong className="facc-metric-val facc-metric-val--fresh tabular-num">
                    {stampCount}/{stampTarget}
                  </strong>
                  <span className="facc-metric-lbl">Misi</span>
                </button>

                <button
                  type="button"
                  className="facc-metric-btn"
                  onClick={member ? onOpenMember : onLogin}
                  aria-label="Buka QR Member"
                >
                  <img
                    src="/assets/icon-qr-member.webp"
                    alt=""
                    width={26}
                    height={26}
                    decoding="async"
                    className="facc-metric-ico"
                  />
                  <strong className="facc-metric-val">{member ? 'Aktif' : 'Masuk'}</strong>
                  <span className="facc-metric-lbl">QR</span>
                </button>
              </div>
            </div>
          </div>

          <div className="facc-col-secondary">
            {/* Kartu Misi Belanja dengan 3 Kartu Mini Sejajar */}
            <div className="facc-mission-wrap" aria-label="Misi Belanja">
              <div className="facc-mission-banner facc-mission-banner--cards">
                <div className="facc-mission-scrim" aria-hidden="true" />
                <div className="facc-mission-body">
                  <div className="facc-mission-head">
                    <h2>Misi Belanja</h2>
                    <p>Selesaikan misi &amp; dapatkan hadiahnya</p>
                  </div>

                  <div className="facc-mission-grid">
                    <button
                      type="button"
                      className="facc-mission-mini"
                      onClick={
                        member
                          ? () => onOpenMissions?.(canClaimMission ? 'claim' : 'active')
                          : onLogin
                      }
                    >
                      <span className="facc-mission-mini-title">Bulanan</span>
                      <strong className="facc-mission-mini-val tabular-num">
                        {stampCount}/{stampTarget} Misi
                      </strong>
                      <span className="facc-mission-mini-sub facc-mission-mini-sub--loyalty">
                        {remainingStamps > 0 ? `${remainingStamps} lagi bonus` : 'Siap diklaim'}
                      </span>
                    </button>

                    <button
                      type="button"
                      className="facc-mission-mini"
                      onClick={member ? () => onOpenMissions?.('active') : onLogin}
                    >
                      <span className="facc-mission-mini-title">Bonus Poin</span>
                      <strong className="facc-mission-mini-val tabular-num">
                        {store.missions.rewardPointsBonus.toLocaleString('id-ID')} Poin
                      </strong>
                      <span className="facc-mission-mini-sub facc-mission-mini-sub--fresh">
                        Aktif bulan ini
                      </span>
                    </button>

                    <div
                      className="facc-mission-mini facc-mission-mini--static"
                      aria-label="Program eksklusif: Belum ada misi"
                    >
                      <span className="facc-mission-mini-title">Eksklusif</span>
                      <strong className="facc-mission-mini-val">Belum ada misi</strong>
                      <span className="facc-mission-mini-sub facc-mission-mini-sub--muted">
                        Cek berkala
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Grup Menu 1: Belanja & Alamat */}
            <section className="facc-menu-group" aria-label="Belanja dan Alamat">
              <div className="facc-menu-shell">
                <div className="facc-menu-list">
                  <button
                    type="button"
                    className="facc-menu-row"
                    onClick={member ? onOpenAddress : onLogin}
                  >
                    <span className="facc-menu-ico">
                      <MapPin size={22} strokeWidth={1.75} aria-hidden="true" />
                    </span>
                    <span className="facc-menu-text">
                      <strong>Daftar alamat</strong>
                    </span>
                    <ChevronRight
                      size={16}
                      strokeWidth={1.75}
                      className="facc-menu-chev"
                      aria-hidden="true"
                    />
                  </button>

                  {onOpenSettings ? (
                    <button
                      type="button"
                      className="facc-menu-row"
                      onClick={member ? onOpenSettings : onLogin}
                    >
                      <span className="facc-menu-ico">
                        <Settings size={22} strokeWidth={1.75} aria-hidden="true" />
                      </span>
                      <span className="facc-menu-text">
                        <strong>Pengaturan akun</strong>
                      </span>
                      <ChevronRight
                        size={16}
                        strokeWidth={1.75}
                        className="facc-menu-chev"
                        aria-hidden="true"
                      />
                    </button>
                  ) : null}

                  <button
                    type="button"
                    className={`facc-menu-row${activeBranchName ? ' facc-menu-row--sub' : ''}`}
                    onClick={onOpenNearbyStores ?? onOpenBranch ?? onOpenShop}
                  >
                    <span className="facc-menu-ico">
                      <Store size={22} strokeWidth={1.75} aria-hidden="true" />
                    </span>
                    <span className="facc-menu-text">
                      <strong>Gerai terdekat</strong>
                      {activeBranchName ? <small>{activeBranchName}</small> : null}
                    </span>
                    <ChevronRight
                      size={16}
                      strokeWidth={1.75}
                      className="facc-menu-chev"
                      aria-hidden="true"
                    />
                  </button>

                  <button
                    type="button"
                    className="facc-menu-row facc-menu-row--sub"
                    onClick={member ? (onOpenStoreReceipts ?? onOpenOrders) : onLogin}
                  >
                    <span className="facc-menu-ico">
                      <ReceiptText size={22} strokeWidth={1.75} aria-hidden="true" />
                    </span>
                    <span className="facc-menu-text">
                      <strong>Struk belanja toko</strong>
                      <small className="tabular-num">{store.storeReceiptsCount} struk</small>
                    </span>
                    <ChevronRight
                      size={16}
                      strokeWidth={1.75}
                      className="facc-menu-chev"
                      aria-hidden="true"
                    />
                  </button>

                  <button
                    type="button"
                    className="facc-menu-row facc-menu-row--sub"
                    onClick={member ? onOpenShop : onLogin}
                  >
                    <span className="facc-menu-ico">
                      <ListChecks size={22} strokeWidth={1.75} aria-hidden="true" />
                    </span>
                    <span className="facc-menu-text">
                      <strong>Belanja rutin</strong>
                      <small className="tabular-num">{routineCount} daftar</small>
                    </span>
                    <ChevronRight
                      size={16}
                      strokeWidth={1.75}
                      className="facc-menu-chev"
                      aria-hidden="true"
                    />
                  </button>
                </div>
              </div>
            </section>

            {/* Grup Menu 2: Bantuan & Informasi */}
            <section className="facc-menu-group" aria-label="Bantuan dan Informasi">
              <div className="facc-menu-shell">
                <div className="facc-menu-list">
                  <button
                    type="button"
                    className="facc-menu-row"
                    aria-expanded={onOpenHelp ? undefined : openInfo === 'help'}
                    onClick={() => (onOpenHelp ? onOpenHelp() : toggleInfo('help'))}
                  >
                    <span className="facc-menu-ico">
                      <CircleHelp size={22} strokeWidth={1.75} aria-hidden="true" />
                    </span>
                    <span className="facc-menu-text">
                      <strong>Pusat bantuan</strong>
                    </span>
                    {!onOpenHelp && openInfo === 'help' ? (
                      <ChevronDown
                        size={16}
                        strokeWidth={1.75}
                        className="facc-menu-chev"
                        aria-hidden="true"
                      />
                    ) : (
                      <ChevronRight
                        size={16}
                        strokeWidth={1.75}
                        className="facc-menu-chev"
                        aria-hidden="true"
                      />
                    )}
                  </button>

                  <button
                    type="button"
                    className="facc-menu-row"
                    aria-expanded={openInfo === 'terms'}
                    onClick={() => toggleInfo('terms')}
                  >
                    <span className="facc-menu-ico">
                      <FileText size={22} strokeWidth={1.75} aria-hidden="true" />
                    </span>
                    <span className="facc-menu-text">
                      <strong>Syarat &amp; ketentuan</strong>
                    </span>
                    {openInfo === 'terms' ? (
                      <ChevronDown
                        size={16}
                        strokeWidth={1.75}
                        className="facc-menu-chev"
                        aria-hidden="true"
                      />
                    ) : (
                      <ChevronRight
                        size={16}
                        strokeWidth={1.75}
                        className="facc-menu-chev"
                        aria-hidden="true"
                      />
                    )}
                  </button>

                  <button
                    type="button"
                    className="facc-menu-row"
                    aria-expanded={openInfo === 'privacy'}
                    onClick={() => toggleInfo('privacy')}
                  >
                    <span className="facc-menu-ico">
                      <ShieldCheck size={22} strokeWidth={1.75} aria-hidden="true" />
                    </span>
                    <span className="facc-menu-text">
                      <strong>Kebijakan privasi</strong>
                    </span>
                    {openInfo === 'privacy' ? (
                      <ChevronDown
                        size={16}
                        strokeWidth={1.75}
                        className="facc-menu-chev"
                        aria-hidden="true"
                      />
                    ) : (
                      <ChevronRight
                        size={16}
                        strokeWidth={1.75}
                        className="facc-menu-chev"
                        aria-hidden="true"
                      />
                    )}
                  </button>
                </div>

                <AnimatePresence initial={false}>
                  {openInfo ? (
                    <motion.div
                      key={openInfo}
                      className="facc-info-drawer"
                      initial={{ opacity: 0, y: -4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      transition={smooth}
                    >
                      {openInfo === 'help' ? (
                        <>
                          <div>
                            <strong>Garansi segar 100%:</strong> Sayur, buah, atau produk dingin
                            yang tidak prima saat diterima diganti baru di hari yang sama.
                          </div>
                          <div>
                            <strong>Pengantaran &amp; ambil di toko:</strong> Pesanan disiapkan
                            dalam 30–60 menit selama jam operasional gerai{' '}
                            {activeBranchName ?? 'terdekat'}.
                          </div>
                        </>
                      ) : openInfo === 'terms' ? (
                        <div>
                          Fresh Poin bernilai setara Rp 1 per poin dan dapat ditukarkan menjadi
                          voucher atau potongan belanja langsung. Voucher hanya berlaku sesuai
                          minimal belanja dan cabang aktif yang dipilih.
                        </div>
                      ) : (
                        <div>
                          Data profil, alamat pengiriman, dan riwayat pesanan Anda hanya digunakan
                          untuk memproses transaksi, pemberitahuan pesanan, dan pencatatan poin
                          keanggotaan Fresh Swalayan.
                        </div>
                      )}
                    </motion.div>
                  ) : null}
                </AnimatePresence>
              </div>
            </section>

            {/* Grup Sesi: tombol Keluar 1 kartu penuh tanpa wrapper kotak ganda */}
            {member ? (
              <section className="facc-menu-group" aria-label="Sesi akun">
                <button
                  type="button"
                  className="facc-logout-card"
                  onClick={() => setLogoutConfirmOpen(true)}
                >
                  Keluar
                </button>
              </section>
            ) : null}
          </div>
        </div>
      </section>

      <AnimatePresence>
        {logoutConfirmOpen ? (
          <div
            className="fg-confirm-modal-layer"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="logout-confirm-title"
          >
            <motion.button
              type="button"
              className="fg-confirm-modal-scrim"
              aria-label="Tutup konfirmasi keluar"
              onClick={() => setLogoutConfirmOpen(false)}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.16 }}
            />
            <motion.div
              className="fg-confirm-modal-card"
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 16 }}
              transition={{ duration: 0.18 }}
            >
              <div className="fg-confirm-modal-head">
                <h2 id="logout-confirm-title">Keluar dari akun?</h2>
                <button
                  type="button"
                  className="fg-confirm-modal-close"
                  onClick={() => setLogoutConfirmOpen(false)}
                  aria-label="Tutup"
                >
                  <X size={18} strokeWidth={1.75} aria-hidden="true" />
                </button>
              </div>
              <p className="fg-confirm-modal-copy">
                Anda perlu masuk kembali menggunakan nomor WhatsApp dan kata sandi untuk mengakses
                pesanan serta Fresh Poin Anda.
              </p>
              <div className="fg-confirm-modal-actions">
                <button
                  type="button"
                  className="fg-confirm-btn-danger"
                  onClick={() => {
                    setLogoutConfirmOpen(false);
                    onLogout();
                  }}
                >
                  Ya, Keluar
                </button>
                <button
                  type="button"
                  className="fg-confirm-btn-cancel"
                  onClick={() => setLogoutConfirmOpen(false)}
                >
                  Batal
                </button>
              </div>
            </motion.div>
          </div>
        ) : null}
      </AnimatePresence>
    </main>
  );
}
