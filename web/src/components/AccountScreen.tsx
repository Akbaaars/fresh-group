import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ChevronDown,
  ChevronRight,
  CircleHelp,
  FileText,
  Gift,
  ListChecks,
  MapPin,
  QrCode,
  ReceiptText,
  Settings,
  ShieldCheck,
  Store,
  UserRound,
} from 'lucide-react';
import { quick, smooth, tap } from '../lib/motion';
import { type SessionMember } from '../lib/session';
import { useMemberStore } from '../state/MemberStore';
import type { Screen } from '../types';
import AnimatedNumber from './AnimatedNumber';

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
  onNavigate,
  onLogin,
  onLogout,
}: AccountScreenProps) {
  const store = useMemberStore();
  const [openInfo, setOpenInfo] = useState<InfoPanelKey>(null);

  const initials = member
    ? store.user.fullName
        .split(' ')
        .map((part) => part.charAt(0))
        .join('')
        .slice(0, 2)
    : null;
  const rawPhone = store.user.phone.trim();
  const phoneDisplay = rawPhone && rawPhone !== '-' && rawPhone !== '.' ? rawPhone : '';
  const stampTarget = store.missions.totalStamps;
  const stampCount = member ? store.missions.completedStamps : 0;
  const stampPct = Math.round((stampCount / stampTarget) * 100);
  const canClaimMission = member && stampCount >= stampTarget && !store.missions.rewardClaimed;

  const toggleInfo = (key: Exclude<InfoPanelKey, null>) => {
    setOpenInfo((current) => (current === key ? null : key));
  };

  return (
    <main className="facc-main">
      {/* Sticky Brand-Green Header (Anti Double-Boxed) */}
      <header className="facc-sticky-header">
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

      {/* Seamless Green-to-White Stage */}
      <section className="facc-stage" aria-label="Profil member dan ringkasan loyalitas">
        <div className="floy-hero-texture stage-wave-texture" aria-hidden="true" />
        <div className="floy-container">
          <div className="facc-profile-card">
            {/* Single Member Identity Row (Zero Name Duplication, Zero Stray Dash/Dot) */}
            <button
              type="button"
              className="facc-identity-btn"
              onClick={member ? (onOpenProfile ?? onOpenMember) : onLogin}
              aria-label={member ? `Buka profil ${store.user.fullName}` : 'Masuk ke akun member'}
            >
              <span className="facc-identity-left">
                <span className="facc-avatar" aria-hidden="true">
                  {initials ?? <UserRound size={20} strokeWidth={1.75} />}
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
              <ChevronRight size={18} strokeWidth={1.75} aria-hidden="true" />
            </button>

            {/* Spacious Tier Card with Round White Arrow Button (Alfagift Style) */}
            <button
              type="button"
              className="facc-tier-card"
              onClick={member ? (onOpenMembership ?? onOpenMember) : onLogin}
              aria-label={`Lihat keuntungan ${store.user.tierLabel}`}
            >
              <span className="floy-hero-texture stage-wave-texture" aria-hidden="true" />
              <span className="facc-tier-inner">
                <span className="facc-tier-left">
                  <img
                    className="facc-tier-mascot"
                    src={store.user.tierMascotSrc}
                    alt=""
                    width={42}
                    height={42}
                    loading="eager"
                  />
                  <span className="facc-tier-meta">
                    <span className="facc-tier-label">{store.user.tierLabel}</span>
                    <span className="facc-tier-sub tabular-num">
                      {store.user.xp.toLocaleString('id-ID')} XP · Lihat keuntungan grade
                    </span>
                  </span>
                </span>

                <span className="facc-tier-arrow" aria-hidden="true">
                  <ChevronRight size={17} strokeWidth={1.75} />
                </span>
              </span>
            </button>

            {/* 4-Metric Strip Synced with Beranda (Fresh Poin | Voucher | Misi | QR Member) */}
            <div className="facc-metrics" aria-label="Pintasan metrik loyalitas">
              <button
                type="button"
                className="facc-metric-btn"
                onClick={member ? (onOpenPoints ?? onOpenMember) : onLogin}
              >
                <span className="facc-metric-val facc-metric-val--loyalty tabular-num">
                  {member ? <AnimatedNumber value={store.pointsBalance} /> : '0'}
                </span>
                <span className="facc-metric-lbl">Fresh Poin</span>
              </button>

              <button
                type="button"
                className="facc-metric-btn"
                onClick={member ? (onOpenVouchers ?? onOpenPromo) : onOpenPromo}
              >
                <span className="facc-metric-val tabular-num">{store.voucherCount}</span>
                <span className="facc-metric-lbl">Voucher</span>
              </button>

              <button
                type="button"
                className="facc-metric-btn"
                onClick={member ? () => onOpenMissions?.('claim') : onLogin}
              >
                <span className="facc-metric-val facc-metric-val--fresh tabular-num">
                  {stampCount}/{stampTarget}
                </span>
                <span className="facc-metric-lbl">Misi</span>
              </button>

              <button
                type="button"
                className="facc-metric-btn"
                onClick={member ? onOpenMember : onLogin}
              >
                <span className="facc-metric-val facc-metric-val--fresh">
                  <QrCode size={16} strokeWidth={1.75} aria-hidden="true" />
                </span>
                <span className="facc-metric-lbl">QR Member</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Misi Belanja Banner Block (AST-14: mission-banner-bg.webp) */}
      <section className="floy-container facc-mission-wrap" aria-label="Misi Belanja">
        <div className="facc-mission-banner">
          <div className="facc-mission-scrim" aria-hidden="true" />
          <div className="facc-mission-content">
            <div className="facc-mission-copy">
              <span className="facc-mission-kicker">Misi Belanja</span>
              <h2>
                {canClaimMission
                  ? 'Hadiah 4/4 stempel siap diklaim'
                  : store.missions.rewardClaimed
                    ? 'Hadiah periode ini sudah diklaim'
                    : 'Kumpulkan stempel belanja bulanan'}
              </h2>
              <p className="tabular-num">
                {stampCount}/{stampTarget} stempel · Bonus{' '}
                {store.missions.rewardPointsBonus.toLocaleString('id-ID')} Poin
              </p>
              <div className="facc-mission-bar" aria-hidden="true">
                <div className="facc-mission-fill" style={{ width: `${stampPct}%` }} />
              </div>
            </div>

            <motion.button
              type="button"
              className={`facc-mission-cta${canClaimMission ? '' : ' facc-mission-cta--done'}`}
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

      {/* Section 1: Belanja & Alamat (Quiet Alfagift Utility Rows) */}
      <section className="facc-menu-group" aria-label="Belanja dan Alamat">
        <div className="floy-container">
          <div className="facc-menu-list">
            <button
              type="button"
              className="facc-menu-row"
              onClick={member ? onOpenAddress : onLogin}
            >
              <span className="facc-menu-ico">
                <MapPin size={18} strokeWidth={1.75} aria-hidden="true" />
              </span>
              <span className="facc-menu-text">
                <strong>Daftar Alamat</strong>
              </span>
              <ChevronRight size={17} strokeWidth={1.75} aria-hidden="true" />
            </button>

            {onOpenSettings ? (
              <button
                type="button"
                className="facc-menu-row"
                onClick={member ? onOpenSettings : onLogin}
              >
                <span className="facc-menu-ico">
                  <Settings size={18} strokeWidth={1.75} aria-hidden="true" />
                </span>
                <span className="facc-menu-text">
                  <strong>Pengaturan Akun</strong>
                </span>
                <ChevronRight size={17} strokeWidth={1.75} aria-hidden="true" />
              </button>
            ) : null}

            <button
              type="button"
              className="facc-menu-row"
              onClick={onOpenNearbyStores ?? onOpenBranch ?? onOpenShop}
            >
              <span className="facc-menu-ico">
                <Store size={18} strokeWidth={1.75} aria-hidden="true" />
              </span>
              <span className="facc-menu-text">
                <strong>Gerai Terdekat</strong>
                {activeBranchName ? <small>{activeBranchName}</small> : null}
              </span>
              <ChevronRight size={17} strokeWidth={1.75} aria-hidden="true" />
            </button>

            <button
              type="button"
              className="facc-menu-row"
              onClick={member ? (onOpenStoreReceipts ?? onOpenOrders) : onLogin}
            >
              <span className="facc-menu-ico">
                <ReceiptText size={18} strokeWidth={1.75} aria-hidden="true" />
              </span>
              <span className="facc-menu-text">
                <strong>Struk Belanja Toko (E-Receipt)</strong>
                <small className="tabular-num">{store.storeReceiptsCount} struk</small>
              </span>
              <ChevronRight size={17} strokeWidth={1.75} aria-hidden="true" />
            </button>

            <button type="button" className="facc-menu-row" onClick={member ? onOpenShop : onLogin}>
              <span className="facc-menu-ico">
                <ListChecks size={18} strokeWidth={1.75} aria-hidden="true" />
              </span>
              <span className="facc-menu-text">
                <strong>Belanja Rutin</strong>
                <small className="tabular-num">{routineCount} daftar</small>
              </span>
              <ChevronRight size={17} strokeWidth={1.75} aria-hidden="true" />
            </button>
          </div>
        </div>
      </section>

      <div className="facc-gutter" aria-hidden="true" />

      {/* Section 2: Bantuan & Informasi */}
      <section className="facc-menu-group" aria-label="Bantuan dan Informasi">
        <div className="floy-container">
          <div className="facc-menu-list">
            <button
              type="button"
              className="facc-menu-row"
              aria-expanded={openInfo === 'help'}
              onClick={() => toggleInfo('help')}
            >
              <span className="facc-menu-ico">
                <CircleHelp size={18} strokeWidth={1.75} aria-hidden="true" />
              </span>
              <span className="facc-menu-text">
                <strong>Pusat Bantuan</strong>
              </span>
              {openInfo === 'help' ? (
                <ChevronDown size={17} strokeWidth={1.75} aria-hidden="true" />
              ) : (
                <ChevronRight size={17} strokeWidth={1.75} aria-hidden="true" />
              )}
            </button>

            <button
              type="button"
              className="facc-menu-row"
              aria-expanded={openInfo === 'terms'}
              onClick={() => toggleInfo('terms')}
            >
              <span className="facc-menu-ico">
                <FileText size={18} strokeWidth={1.75} aria-hidden="true" />
              </span>
              <span className="facc-menu-text">
                <strong>Syarat &amp; Ketentuan</strong>
              </span>
              {openInfo === 'terms' ? (
                <ChevronDown size={17} strokeWidth={1.75} aria-hidden="true" />
              ) : (
                <ChevronRight size={17} strokeWidth={1.75} aria-hidden="true" />
              )}
            </button>

            <button
              type="button"
              className="facc-menu-row"
              aria-expanded={openInfo === 'privacy'}
              onClick={() => toggleInfo('privacy')}
            >
              <span className="facc-menu-ico">
                <ShieldCheck size={18} strokeWidth={1.75} aria-hidden="true" />
              </span>
              <span className="facc-menu-text">
                <strong>Kebijakan Privasi</strong>
              </span>
              {openInfo === 'privacy' ? (
                <ChevronDown size={17} strokeWidth={1.75} aria-hidden="true" />
              ) : (
                <ChevronRight size={17} strokeWidth={1.75} aria-hidden="true" />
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

      {/* Section 3: Sesi (Centered Red Text Row, No Icon Box, No Chevron) */}
      {member ? (
        <section className="facc-menu-group" aria-label="Sesi akun">
          <div className="floy-container">
            <button type="button" className="facc-logout-row" onClick={onLogout}>
              Keluar
            </button>
          </div>
        </section>
      ) : null}
    </main>
  );
}
