import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Check,
  ChevronDown,
  ChevronRight,
  CircleHelp,
  FileText,
  Gift,
  ListChecks,
  MapPin,
  ReceiptText,
  Settings,
  ShieldCheck,
  Store,
} from 'lucide-react';
import { quick, smooth, tap } from '../lib/motion';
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
  const rawJoined = store.user.joinedAt.trim();
  const joinedLabel =
    rawJoined && rawJoined !== '-' && rawJoined !== '.'
      ? `Bergabung ${rawJoined}`
      : `${store.user.xp.toLocaleString('id-ID')} XP`;
  const stampTarget = store.missions.totalStamps;
  const stampCount = member ? store.missions.completedStamps : 0;
  const canClaimMission = member && stampCount >= stampTarget && !store.missions.rewardClaimed;
  const stampSlots = Array.from({ length: stampTarget }, (_, index) => index + 1);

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

      {/* Ekor latar gradasi hijau 280px memudar ke #FAFAF9 tanpa double-box */}
      <section className="facc-stage" aria-label="Profil member dan ringkasan loyalitas">
        <div className="facc-stage-tail" aria-hidden="true">
          <div className="floy-hero-texture stage-wave-texture" />
        </div>

        <div className="floy-container facc-stage-inner">
          <div className="facc-profile-card">
            {/* Baris Profil: Avatar 56x56px, nama 1x, HP tanpa tanda yatim, chevron 20px #26661A */}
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
                  {member && phoneDisplay ? (
                    <span className="tabular-num">{phoneDisplay}</span>
                  ) : !member ? (
                    <span>Kumpulkan Fresh Poin dan simpan voucher belanja</span>
                  ) : null}
                </span>
              </span>
              <ChevronRight
                size={20}
                strokeWidth={1.75}
                className="facc-identity-chevron"
                aria-hidden="true"
              />
            </button>

            {/* Kartu Tier di dalam kartu profil: maskot 48x48px, 2 baris lega, tombol panah bulat putih 28x28px */}
            <button
              type="button"
              className="facc-tier-card"
              onClick={member ? (onOpenMembership ?? onOpenMember) : onLogin}
              aria-label={`Lihat keuntungan ${store.user.tierLabel}`}
            >
              <span
                className="floy-hero-texture stage-wave-texture facc-tier-wave"
                aria-hidden="true"
              />
              <span className="facc-tier-inner">
                <span className="facc-tier-left">
                  <img
                    className="facc-tier-mascot"
                    src={store.user.tierMascotSrc}
                    alt=""
                    width={48}
                    height={48}
                    loading="eager"
                  />
                  <span className="facc-tier-meta">
                    <span className="facc-tier-label">{store.user.tierLabel}</span>
                    <span className="facc-tier-sub tabular-num">{joinedLabel}</span>
                  </span>
                </span>

                <span className="facc-tier-arrow" aria-hidden="true">
                  <ChevronRight size={16} strokeWidth={2} />
                </span>
              </span>
            </button>

            {/* Strip 4 Metrik sinkron 100% dengan Beranda: ikon 3D 26x26px + nilai ringkas */}
            <div
              className="facc-metrics facc-metrics--icons facc-metrics--valued"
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
                  width={26}
                  height={26}
                  decoding="async"
                  className="facc-metric-ico"
                />
                <strong className="facc-metric-val tabular-num">
                  {member ? store.pointsBalance.toLocaleString('id-ID') : '0'}
                </strong>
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
                  width={26}
                  height={26}
                  decoding="async"
                  className="facc-metric-ico"
                />
                <strong className="facc-metric-val tabular-num">{store.voucherCount}</strong>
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
                <strong className="facc-metric-val tabular-num">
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
                <strong className="facc-metric-val">Pindai</strong>
                <span className="facc-metric-lbl">QR Member</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Blok Misi Belanja: mission-banner-bg.webp + scrim kiri + stempel angka putus-putus */}
      <section className="floy-container facc-mission-wrap" aria-label="Misi Belanja">
        <div className="facc-mission-banner">
          <div className="facc-mission-scrim" aria-hidden="true" />
          <div className="facc-mission-content">
            <div className="facc-mission-copy">
              <span className="facc-mission-kicker">Misi Belanja</span>
              <h2>
                {canClaimMission
                  ? 'Hadiah stempel siap diklaim'
                  : store.missions.rewardClaimed
                    ? 'Hadiah periode ini sudah diklaim'
                    : 'Kumpulkan stempel belanja bulanan'}
              </h2>
              <p className="tabular-num">
                {stampCount}/{stampTarget} stempel · Bonus{' '}
                {store.missions.rewardPointsBonus.toLocaleString('id-ID')} Poin
              </p>

              <div className="facc-stamps-row" aria-hidden="true">
                {stampSlots.map((slotNum) => {
                  const achieved = slotNum <= stampCount;
                  return (
                    <span
                      key={slotNum}
                      className={`facc-stamp-circle${achieved ? ' is-achieved' : ' is-pending'}`}
                    >
                      {achieved ? (
                        <Check size={13} strokeWidth={2.4} />
                      ) : (
                        <span className="tabular-num">{slotNum}</span>
                      )}
                    </span>
                  );
                })}
              </div>
            </div>

            <motion.button
              type="button"
              className={`facc-mission-cta${canClaimMission ? ' is-claimable' : ' facc-mission-cta--done'}`}
              onClick={
                member ? () => onOpenMissions?.(canClaimMission ? 'claim' : 'active') : onLogin
              }
              whileTap={tap}
              transition={quick}
            >
              <Gift size={14} strokeWidth={1.75} aria-hidden="true" />
              <span>{canClaimMission ? 'Klaim Hadiah' : 'Lihat Misi'}</span>
            </motion.button>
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
              className="facc-menu-row"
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
              className="facc-menu-row"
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

            <button type="button" className="facc-menu-row" onClick={member ? onOpenShop : onLogin}>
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
