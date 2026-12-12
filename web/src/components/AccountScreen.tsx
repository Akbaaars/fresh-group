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
} from 'lucide-react';
import { smooth } from '../lib/motion';
import { type SessionMember } from '../lib/session';
import { useMemberStore } from '../state/MemberStore';
import type { Screen } from '../types';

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

  useEffect(() => {
    const onScroll = () => {
      const y = Math.max(window.scrollY || 0, document.documentElement.scrollTop || 0);
      setScrolled((prev) => (prev === y > 4 ? prev : y > 4));
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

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

      {/* Ekor latar gradasi hijau mulus 220px tanpa garis vertikal */}
      <section className="facc-stage" aria-label="Profil member dan ringkasan loyalitas">
        <div className="facc-stage-tail" aria-hidden="true" />

        <div className="floy-container facc-stage-inner">
          <div className="facc-profile-card">
            {/* Baris Profil 2 Baris Seimbang: Avatar 56x56px + Nama + Nomor WhatsApp */}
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
                    width={56}
                    height={56}
                    loading="eager"
                    decoding="async"
                    className="facc-avatar-img"
                  />
                </span>
                <span className="facc-identity-copy">
                  <strong>{member ? store.user.fullName : 'Masuk ke akun member'}</strong>
                  <span className={member ? 'tabular-num' : undefined}>
                    {member ? profileSubtitle : 'Kumpulkan Fresh Poin dan simpan voucher belanja'}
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

            {/* Kartu Tier: gelombang halus + maskot 48x48px + tombol bulat putih ArrowRight */}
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
                  <img
                    className="facc-tier-mascot"
                    src={store.user.tierMascotSrc}
                    alt=""
                    width={48}
                    height={48}
                    loading="eager"
                    decoding="async"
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

            {/* Strip 4 Metrik Bersih: Ikon 3D 30x30px + Label 1 Baris Tanpa Pembatas Vertikal */}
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
                  src="/assets/headers/coins-fresh-poin.webp"
                  alt=""
                  width={30}
                  height={30}
                  decoding="async"
                  className="facc-metric-ico"
                />
                <span className="facc-metric-lbl">Fresh Poin</span>
              </button>

              <button
                type="button"
                className="facc-metric-btn"
                onClick={member ? (onOpenVouchers ?? onOpenPromo) : onOpenPromo}
                aria-label={`Voucher, ${store.voucherCount} voucher`}
              >
                <img
                  src="/assets/headers/tickets-voucher.webp"
                  alt=""
                  width={30}
                  height={30}
                  decoding="async"
                  className="facc-metric-ico"
                />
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
                  width={30}
                  height={30}
                  decoding="async"
                  className="facc-metric-ico"
                />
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
                  width={30}
                  height={30}
                  decoding="async"
                  className="facc-metric-ico"
                />
                <span className="facc-metric-lbl">QR Member</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Kartu Misi Belanja dengan 3 Kartu Mini Putih Sejajar */}
      <section className="floy-container facc-mission-wrap" aria-label="Misi Belanja">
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
                  member ? () => onOpenMissions?.(canClaimMission ? 'claim' : 'active') : onLogin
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

              <button
                type="button"
                className="facc-mission-mini"
                onClick={member ? () => onOpenMissions?.('history') : onLogin}
              >
                <span className="facc-mission-mini-title">Eksklusif</span>
                <strong className="facc-mission-mini-val">Program</strong>
                <span className="facc-mission-mini-sub facc-mission-mini-sub--muted">
                  Segera hadir
                </span>
              </button>
            </div>
          </div>
        </div>
      </section>

      <div className="facc-gutter" aria-hidden="true" />

      {/* Grup Menu 1: Quiet Chrome (tanpa judul ALL CAPS, tanpa kotak ikon) */}
      <section className="facc-menu-group" aria-label="Belanja dan Alamat">
        <div className="floy-container facc-menu-shell">
          <div className="facc-menu-list">
            <button
              type="button"
              className="facc-menu-row"
              onClick={member ? onOpenAddress : onLogin}
            >
              <span className="facc-menu-ico">
                <MapPin size={22} strokeWidth={1.6} aria-hidden="true" />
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
                  <Settings size={22} strokeWidth={1.6} aria-hidden="true" />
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
              className="facc-menu-row"
              onClick={onOpenNearbyStores ?? onOpenBranch ?? onOpenShop}
            >
              <span className="facc-menu-ico">
                <Store size={22} strokeWidth={1.6} aria-hidden="true" />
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
              className="facc-menu-row"
              onClick={member ? (onOpenStoreReceipts ?? onOpenOrders) : onLogin}
            >
              <span className="facc-menu-ico">
                <ReceiptText size={22} strokeWidth={1.6} aria-hidden="true" />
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

            <button type="button" className="facc-menu-row" onClick={member ? onOpenShop : onLogin}>
              <span className="facc-menu-ico">
                <ListChecks size={22} strokeWidth={1.6} aria-hidden="true" />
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

      <div className="facc-gutter" aria-hidden="true" />

      {/* Grup Menu 2: Bantuan & Informasi */}
      <section className="facc-menu-group" aria-label="Bantuan dan Informasi">
        <div className="floy-container facc-menu-shell">
          <div className="facc-menu-list">
            <button
              type="button"
              className="facc-menu-row"
              aria-expanded={onOpenHelp ? undefined : openInfo === 'help'}
              onClick={() => (onOpenHelp ? onOpenHelp() : toggleInfo('help'))}
            >
              <span className="facc-menu-ico">
                <CircleHelp size={22} strokeWidth={1.6} aria-hidden="true" />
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
                <FileText size={22} strokeWidth={1.6} aria-hidden="true" />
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
                <ShieldCheck size={22} strokeWidth={1.6} aria-hidden="true" />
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
                      <strong>Garansi segar 100%:</strong> Sayur, buah, atau produk dingin yang
                      tidak prima saat diterima diganti baru di hari yang sama.
                    </div>
                    <div>
                      <strong>Pengantaran &amp; ambil di toko:</strong> Pesanan disiapkan dalam
                      30–60 menit selama jam operasional gerai {activeBranchName ?? 'terdekat'}.
                    </div>
                  </>
                ) : openInfo === 'terms' ? (
                  <div>
                    Fresh Poin bernilai setara Rp 1 per poin dan dapat ditukarkan menjadi voucher
                    atau potongan belanja langsung. Voucher hanya berlaku sesuai minimal belanja dan
                    cabang aktif yang dipilih.
                  </div>
                ) : (
                  <div>
                    Data profil, alamat pengiriman, dan riwayat pesanan Anda hanya digunakan untuk
                    memproses transaksi, pemberitahuan pesanan, dan pencatatan poin keanggotaan
                    Fresh Swalayan.
                  </div>
                )}
              </motion.div>
            ) : null}
          </AnimatePresence>
        </div>
      </section>

      <div className="facc-gutter" aria-hidden="true" />

      {/* Grup Sesi: tombol Keluar rata tengah #D7192D */}
      {member ? (
        <section className="facc-menu-group" aria-label="Sesi akun">
          <div className="floy-container facc-menu-shell">
            <button type="button" className="facc-logout-row" onClick={onLogout}>
              Keluar
            </button>
          </div>
        </section>
      ) : null}
    </main>
  );
}
