import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Award,
  ChevronDown,
  ChevronRight,
  CircleHelp,
  Clock,
  Coins,
  ListChecks,
  LogOut,
  MapPin,
  QrCode,
  ReceiptText,
  Settings,
  ShieldCheck,
  Store,
  Ticket,
  UserRound,
} from 'lucide-react';
import { MEMBER } from '../data/seed';
import { dateLabel } from '../lib/format';
import { quick, smooth, tap } from '../lib/motion';
import { displayMemberName, memberTierLabel, type SessionMember } from '../lib/session';
import AnimatedNumber from './AnimatedNumber';
import { BentoGrid, BentoTile } from './bento/BentoPrimitives';

interface AccountScreenProps {
  routineCount: number;
  member: SessionMember | null;
  activeBranchName?: string;
  primaryAddress?: string;
  onOpenAddress: () => void;
  onOpenProfile?: () => void;
  onOpenMember: () => void;
  onOpenPoints?: () => void;
  onOpenVouchers?: () => void;
  onOpenPromo: () => void;
  onOpenShop: () => void;
  onOpenOrders: () => void;
  onOpenStoreReceipts?: () => void;
  onLogin: () => void;
  onLogout: () => void;
}

export default function AccountScreen({
  routineCount,
  member,
  activeBranchName,
  primaryAddress,
  onOpenAddress,
  onOpenProfile,
  onOpenMember,
  onOpenPoints,
  onOpenVouchers,
  onOpenPromo,
  onOpenShop,
  onOpenOrders,
  onOpenStoreReceipts,
  onLogin,
  onLogout,
}: AccountScreenProps) {
  const [helpOpen, setHelpOpen] = useState(false);

  const initials = member
    ? displayMemberName(member.name)
        .split(' ')
        .map((part) => part.charAt(0))
        .join('')
        .slice(0, 2)
    : null;
  const vouchers = member ? (member.voucherCount ?? 0) : 0;
  const tierName = memberTierLabel(member?.tier);
  const tierDisplay = tierName === 'Gold' ? 'Priority Gold' : `${tierName} Member`;
  const memberSince = member?.memberSince ? dateLabel(member.memberSince) : MEMBER.memberSince;
  const stampTarget = 4;
  const stampCount = member ? Math.min(stampTarget, MEMBER.stamp) : 0;
  const stampPct = Math.round((stampCount / stampTarget) * 100);

  return (
    <main className="app-main account-main">
      <div className="app-container account-container">
        <section className="account-overview" aria-label="Ringkasan akun">
          <button
            className="profile-row"
            type="button"
            onClick={member ? (onOpenProfile ?? onOpenMember) : onLogin}
            aria-label={
              member
                ? `Ubah profil ${displayMemberName(member.name)}`
                : 'Masuk ke akun member Fresh'
            }
          >
            <span className={`avatar-lg${member ? '' : ' avatar-guest'}`} aria-hidden="true">
              {initials ?? <UserRound size={22} strokeWidth={1.75} />}
            </span>
            <span className="profile-id">
              <strong>{member ? displayMemberName(member.name) : 'Belum masuk'}</strong>
              <span>
                {member ? (
                  <>
                    {member.phoneMasked} · <span className="mono">{member.memberCode}</span>
                  </>
                ) : (
                  'Masuk dengan nomor WhatsApp untuk menggunakan kartu member.'
                )}
              </span>
            </span>
            {member ? (
              <ChevronRight
                className="profile-chevron"
                size={21}
                strokeWidth={1.75}
                aria-hidden="true"
              />
            ) : (
              <span className="profile-login">Masuk</span>
            )}
          </button>

          <BentoGrid className="account-hub-bento" ariaLabel="Pusat member Fresh Swalayan">
            {member ? (
              <BentoTile tone="fresh" highlight sheen className="account-tier-card">
                <div>
                  <div className="account-tier-top">
                    <span className="account-tier-eyebrow">
                      <Award size={12} strokeWidth={1.75} aria-hidden="true" />
                      <span>{tierDisplay}</span>
                    </span>
                    <span className="account-hub-sub">Sejak {memberSince}</span>
                  </div>
                  <h2 className="account-tier-name">{displayMemberName(member.name)}</h2>
                  <p className="account-tier-code">{member.memberCode}</p>
                </div>

                <div className="account-tier-foot">
                  <span className="account-tier-branch">
                    {activeBranchName ?? 'Cabang aktif Fresh Swalayan'}
                  </span>
                  <motion.button
                    type="button"
                    className="account-qr-cta"
                    onClick={onOpenMember}
                    whileTap={tap}
                    transition={quick}
                  >
                    <QrCode size={15} strokeWidth={1.75} aria-hidden="true" />
                    <span>QR Member</span>
                  </motion.button>
                </div>
              </BentoTile>
            ) : (
              <BentoTile tone="fresh" highlight className="account-tier-card">
                <div>
                  <span className="account-tier-eyebrow">
                    <ShieldCheck size={12} strokeWidth={1.75} aria-hidden="true" />
                    <span>Member Fresh</span>
                  </span>
                  <h2 className="account-tier-name">Belanja lebih hemat dengan kartu member</h2>
                  <p className="account-hub-sub">
                    Kumpulkan Fresh Poin, simpan voucher, dan pindai QR di kasir toko.
                  </p>
                </div>
                <div className="account-tier-foot">
                  <span className="account-tier-branch">Gratis daftar dalam 1 menit</span>
                  <motion.button
                    type="button"
                    className="account-qr-cta"
                    onClick={onLogin}
                    whileTap={tap}
                    transition={quick}
                  >
                    <span>Masuk akun</span>
                  </motion.button>
                </div>
              </BentoTile>
            )}

            <div className="account-hub-grid">
              <BentoTile
                tone="brand"
                highlight
                className="account-hub-tile"
                onClick={member ? (onOpenPoints ?? onOpenMember) : onLogin}
                ariaLabel="Buka riwayat Fresh Poin"
              >
                <div className="account-hub-tile-head">
                  <span className="account-hub-ico account-hub-ico--brand">
                    <Coins size={15} strokeWidth={1.75} aria-hidden="true" />
                  </span>
                  <ChevronRight size={14} strokeWidth={1.75} aria-hidden="true" />
                </div>
                <div>
                  <span className="account-hub-label">Fresh Poin</span>
                  <div className="account-hub-value bento-mono">
                    {member ? <AnimatedNumber value={member.points} /> : '0'}
                  </div>
                  <span className="account-hub-sub">Dapat ditukar saat checkout</span>
                </div>
              </BentoTile>

              <BentoTile
                tone="subtle"
                className="account-hub-tile"
                onClick={member ? onOpenMember : onLogin}
                ariaLabel="Buka progres misi belanja"
              >
                <div className="account-hub-tile-head">
                  <span className="account-hub-ico">
                    <Award size={15} strokeWidth={1.75} aria-hidden="true" />
                  </span>
                  <span className="account-hub-sub bento-mono">
                    {stampCount}/{stampTarget}
                  </span>
                </div>
                <div>
                  <span className="account-hub-label">Misi belanja</span>
                  <div className="account-hub-value tabular">
                    {member ? `${stampCount} dari ${stampTarget} stempel` : 'Masuk dulu'}
                  </div>
                  <div className="account-mission-bar" aria-hidden="true">
                    <div className="account-mission-fill" style={{ width: `${stampPct}%` }} />
                  </div>
                </div>
              </BentoTile>

              <BentoTile
                tone="brand"
                className="account-hub-tile"
                onClick={member ? (onOpenVouchers ?? onOpenPromo) : onOpenPromo}
                ariaLabel="Buka daftar voucher aktif"
              >
                <div className="account-hub-tile-head">
                  <span className="account-hub-ico account-hub-ico--brand">
                    <Ticket size={15} strokeWidth={1.75} aria-hidden="true" />
                  </span>
                  <ChevronRight size={14} strokeWidth={1.75} aria-hidden="true" />
                </div>
                <div>
                  <span className="account-hub-label">Voucher aktif</span>
                  <div className="account-hub-value tabular">{vouchers} voucher</div>
                  <span className="account-hub-sub">Siap dipakai hari ini</span>
                </div>
              </BentoTile>

              <BentoTile
                tone="fresh"
                className="account-hub-tile"
                onClick={member ? (onOpenStoreReceipts ?? onOpenOrders) : onLogin}
                ariaLabel="Buka struk belanja toko (E-Receipt)"
              >
                <div className="account-hub-tile-head">
                  <span className="account-hub-ico">
                    <ReceiptText size={15} strokeWidth={1.75} aria-hidden="true" />
                  </span>
                  <ChevronRight size={14} strokeWidth={1.75} aria-hidden="true" />
                </div>
                <div>
                  <span className="account-hub-label">Struk belanja toko</span>
                  <div className="account-hub-value">E-Receipt</div>
                  <span className="account-hub-sub">Riwayat belanja di kasir</span>
                </div>
              </BentoTile>
            </div>
          </BentoGrid>
        </section>

        <div className="account-grid">
          <section className="account-section" aria-labelledby="account-shopping-title">
            <h2 className="account-section-title" id="account-shopping-title">
              Belanja &amp; pesanan
            </h2>
            <div className="menu-list">
              <button className="menu-row" type="button" onClick={member ? onOpenAddress : onLogin}>
                <span className="m-ico">
                  <MapPin size={20} strokeWidth={1.75} aria-hidden="true" />
                </span>
                <span className="m-text">
                  Alamat pengiriman
                  <small>
                    {member
                      ? (primaryAddress ?? 'Belum ada alamat pengiriman tersimpan')
                      : 'Masuk untuk mengatur alamat pengiriman'}
                  </small>
                </span>
                <ChevronRight className="m-chev" size={18} strokeWidth={1.75} aria-hidden="true" />
              </button>
              <button
                className="menu-row"
                type="button"
                onClick={member ? (onOpenVouchers ?? onOpenPromo) : onOpenPromo}
              >
                <span className="m-ico">
                  <Ticket size={20} strokeWidth={1.75} aria-hidden="true" />
                </span>
                <span className="m-text">
                  Voucher saya
                  <small>
                    {member ? `${vouchers} voucher aktif` : 'Masuk untuk memakai voucher'}
                  </small>
                </span>
                <ChevronRight className="m-chev" size={18} strokeWidth={1.75} aria-hidden="true" />
              </button>
              <button className="menu-row" type="button" onClick={member ? onOpenShop : onLogin}>
                <span className="m-ico">
                  <ListChecks size={20} strokeWidth={1.75} aria-hidden="true" />
                </span>
                <span className="m-text">
                  Belanja rutin
                  <small>
                    {member
                      ? `${routineCount} daftar belanja tersimpan`
                      : 'Masuk untuk mengatur daftar rutin'}
                  </small>
                </span>
                <ChevronRight className="m-chev" size={18} strokeWidth={1.75} aria-hidden="true" />
              </button>
              <button className="menu-row" type="button" onClick={member ? onOpenOrders : onLogin}>
                <span className="m-ico">
                  <ReceiptText size={20} strokeWidth={1.75} aria-hidden="true" />
                </span>
                <span className="m-text">
                  Riwayat pesanan
                  <small>
                    {member ? 'Transaksi aplikasi & struk toko' : 'Masuk untuk melihat riwayat'}
                  </small>
                </span>
                <ChevronRight className="m-chev" size={18} strokeWidth={1.75} aria-hidden="true" />
              </button>
            </div>
          </section>

          <section className="account-section" aria-labelledby="account-support-title">
            <h2 className="account-section-title" id="account-support-title">
              Akun &amp; bantuan
            </h2>
            <div className="menu-list">
              <button
                className="menu-row"
                type="button"
                aria-expanded={helpOpen}
                onClick={() => setHelpOpen((current) => !current)}
              >
                <span className="m-ico">
                  <CircleHelp size={20} strokeWidth={1.75} aria-hidden="true" />
                </span>
                <span className="m-text">
                  Bantuan &amp; garansi
                  <small>Garansi produk segar, pengiriman, dan layanan cabang</small>
                </span>
                {helpOpen ? (
                  <ChevronDown className="m-chev" size={18} strokeWidth={1.75} aria-hidden="true" />
                ) : (
                  <ChevronRight
                    className="m-chev"
                    size={18}
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                )}
              </button>

              <button
                className="menu-row"
                type="button"
                onClick={member ? (onOpenProfile ?? onOpenMember) : onLogin}
              >
                <span className="m-ico">
                  <Settings size={20} strokeWidth={1.75} aria-hidden="true" />
                </span>
                <span className="m-text">
                  Pengaturan akun
                  <small>Profil, nomor WhatsApp, dan data member Anda</small>
                </span>
                <ChevronRight className="m-chev" size={18} strokeWidth={1.75} aria-hidden="true" />
              </button>
              {member ? (
                <button className="menu-row menu-danger" type="button" onClick={onLogout}>
                  <span className="m-ico">
                    <LogOut size={20} strokeWidth={1.75} aria-hidden="true" />
                  </span>
                  <span className="m-text">
                    Keluar
                    <small>Akhiri sesi di perangkat ini</small>
                  </span>
                  <ChevronRight
                    className="m-chev"
                    size={18}
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                </button>
              ) : null}
            </div>

            <AnimatePresence initial={false}>
              {helpOpen ? (
                <motion.div
                  className="account-help-panel"
                  initial={{ opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={smooth}
                >
                  <div className="account-help-item">
                    <ShieldCheck size={16} strokeWidth={1.75} aria-hidden="true" />
                    <span>
                      <strong>Garansi segar 100%:</strong> Sayur, buah, atau produk rusak saat
                      diterima akan diganti baru di hari yang sama.
                    </span>
                  </div>
                  <div className="account-help-item">
                    <Clock size={16} strokeWidth={1.75} aria-hidden="true" />
                    <span>
                      <strong>Pengantaran &amp; ambil di toko:</strong> Pesanan disiapkan dalam
                      30–60 menit selama jam operasional cabang.
                    </span>
                  </div>
                  <div className="account-help-item">
                    <Store size={16} strokeWidth={1.75} aria-hidden="true" />
                    <span>
                      <strong>Layanan cabang:</strong> Tunjukkan nomor pesanan atau QR Member Anda
                      kepada petugas layanan pelanggan di{' '}
                      {activeBranchName ?? 'cabang Fresh Swalayan terdekat'}.
                    </span>
                  </div>
                </motion.div>
              ) : null}
            </AnimatePresence>

            <div className="assurance">
              <span className="assurance-ico">
                <ShieldCheck size={18} strokeWidth={1.75} aria-hidden="true" />
              </span>
              <div>
                <strong>Garansi segar hari ini</strong>
                <p>
                  Produk segar diganti baru jika tidak memenuhi standar. Berlaku di semua cabang.
                </p>
              </div>
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}
