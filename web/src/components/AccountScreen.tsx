import { motion } from 'framer-motion';
import {
  ArrowRight,
  ChevronRight,
  CircleHelp,
  Coins,
  Crown,
  ListChecks,
  LogOut,
  MapPin,
  PanelsTopLeft,
  ReceiptText,
  Settings,
  ShieldCheck,
  Ticket,
  UserRound,
} from 'lucide-react';
import { MEMBER } from '../data/seed';
import { dateLabel } from '../lib/format';
import { quick, tap } from '../lib/motion';
import { displayMemberName, memberTierLabel, type SessionMember } from '../lib/session';
import AnimatedNumber from './AnimatedNumber';

interface AccountScreenProps {
  routineCount: number;
  member: SessionMember | null;
  primaryAddress?: string;
  onOpenAddress: () => void;
  onOpenProfile?: () => void;
  onOpenMember: () => void;
  onOpenPoints?: () => void;
  onOpenVouchers?: () => void;
  onOpenPromo: () => void;
  onOpenShop: () => void;
  onOpenOrders: () => void;
  onLogin: () => void;
  onOpenRoles: () => void;
  onLogout: () => void;
}

export default function AccountScreen({
  routineCount,
  member,
  primaryAddress,
  onOpenAddress,
  onOpenProfile,
  onOpenMember,
  onOpenPoints,
  onOpenVouchers,
  onOpenPromo,
  onOpenShop,
  onOpenOrders,
  onLogin,
  onOpenRoles,
  onLogout,
}: AccountScreenProps) {
  const initials = member
    ? displayMemberName(member.name)
        .split(' ')
        .map((part) => part.charAt(0))
        .join('')
        .slice(0, 2)
    : null;
  const vouchers = member ? (member.voucherCount ?? 0) : 0;
  const tier = `${memberTierLabel(member?.tier)} Member`;
  const memberSince = member?.memberSince ? dateLabel(member.memberSince) : MEMBER.memberSince;
  const shortcuts = [
    {
      label: 'Fresh Poin',
      value: member ? member.points.toLocaleString('id-ID') : '—',
      Icon: Coins,
      loyalty: true,
      onClick: member ? (onOpenPoints ?? onOpenMember) : onLogin,
    },
    {
      label: 'Voucher',
      value: member ? String(vouchers) : '—',
      Icon: Ticket,
      loyalty: true,
      onClick: member ? (onOpenVouchers ?? onOpenPromo) : onOpenPromo,
    },
    {
      label: 'Belanja Rutin',
      value: member ? String(routineCount) : '—',
      Icon: ListChecks,
      loyalty: false,
      onClick: member ? onOpenShop : onLogin,
    },
    {
      label: 'Pesanan',
      value: 'Riwayat',
      Icon: ReceiptText,
      loyalty: false,
      onClick: member ? onOpenOrders : onLogin,
    },
  ];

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
              {initials ?? <UserRound size={22} />}
            </span>
            <span className="profile-id">
              <strong>{member ? displayMemberName(member.name) : 'Belum masuk'}</strong>
              <span>
                {member ? (
                  <>
                    {member.phoneMasked} · <span className="mono">{member.memberCode}</span>
                  </>
                ) : (
                  'Masuk dengan nomor WhatsApp dan kata sandi untuk memakai akun member.'
                )}
              </span>
            </span>
            {member ? (
              <ChevronRight
                className="profile-chevron"
                size={23}
                strokeWidth={1.75}
                aria-hidden="true"
              />
            ) : (
              <span className="profile-login">Masuk</span>
            )}
          </button>

          {member ? (
            <motion.button
              className="account-member-card is-foil-shimmer"
              type="button"
              onClick={onOpenMember}
              aria-label={`Buka Kartu Kasir ${tier}`}
              whileTap={{ scale: 0.985 }}
              transition={quick}
            >
              <span className="account-member-icon" aria-hidden="true">
                <Crown size={20} strokeWidth={1.75} />
              </span>
              <span className="account-member-copy">
                <strong>{tier}</strong>
                <span>Anggota sejak {memberSince}</span>
              </span>
              <span className="account-member-go" aria-hidden="true">
                <ArrowRight size={16} strokeWidth={1.75} />
              </span>
            </motion.button>
          ) : (
            <section className="account-guest" aria-label="Masuk member">
              <span className="account-guest-ico">
                <ShieldCheck size={22} strokeWidth={1.75} aria-hidden="true" />
              </span>
              <div>
                <h2>Member Fresh</h2>
                <p>Masuk untuk melihat poin, voucher, dan Kartu Kasir.</p>
              </div>
              <button className="btn-primary" type="button" onClick={onLogin}>
                Masuk
              </button>
            </section>
          )}

          <nav className="account-shortcuts" aria-label="Pintasan akun">
            {shortcuts.map(({ label, value, Icon, loyalty, onClick }) => (
              <motion.button
                className={`account-shortcut${loyalty ? ' is-loyalty' : ''}`}
                key={label}
                type="button"
                onClick={onClick}
                aria-label={`${label}: ${value}`}
                whileTap={tap}
                transition={quick}
              >
                <span className="account-shortcut-icon">
                  <Icon size={20} strokeWidth={1.75} aria-hidden="true" />
                </span>
                <span>{label}</span>
                <strong className="tabular">
                  {label === 'Fresh Poin' && member ? (
                    <AnimatedNumber value={member.points} />
                  ) : (
                    value
                  )}
                </strong>
              </motion.button>
            ))}
          </nav>
        </section>

        <div className="account-grid">
          <section className="account-section" aria-labelledby="account-shopping-title">
            <h2 className="account-section-title" id="account-shopping-title">
              Belanja &amp; pesanan
            </h2>
            <div className="menu-list">
              <button className="menu-row" type="button" onClick={member ? onOpenAddress : onLogin}>
                <span className="m-ico">
                  <MapPin size={21} aria-hidden="true" />
                </span>
                <span className="m-text">
                  Alamat Pengiriman
                  <small>
                    {member
                      ? (primaryAddress ?? 'Belum ada alamat pengiriman tersimpan')
                      : 'Masuk untuk melihat alamat pengiriman'}
                  </small>
                </span>
                <ChevronRight className="m-chev" size={19} aria-hidden="true" />
              </button>
              <button
                className="menu-row"
                type="button"
                onClick={member ? (onOpenVouchers ?? onOpenPromo) : onOpenPromo}
              >
                <span className="m-ico">
                  <Ticket size={21} aria-hidden="true" />
                </span>
                <span className="m-text">
                  Voucher saya
                  <small>
                    {member ? `${vouchers} voucher aktif` : 'Masuk untuk memakai voucher'}
                  </small>
                </span>
                <ChevronRight className="m-chev" size={19} aria-hidden="true" />
              </button>
              <button className="menu-row" type="button" onClick={member ? onOpenShop : onLogin}>
                <span className="m-ico">
                  <ListChecks size={21} aria-hidden="true" />
                </span>
                <span className="m-text">
                  Belanja Rutin
                  <small>
                    {member
                      ? `${routineCount} daftar aktif selama sesi ini`
                      : 'Masuk untuk mengatur daftar'}
                  </small>
                </span>
                <ChevronRight className="m-chev" size={19} aria-hidden="true" />
              </button>
              <button className="menu-row" type="button" onClick={member ? onOpenOrders : onLogin}>
                <span className="m-ico">
                  <ReceiptText size={21} aria-hidden="true" />
                </span>
                <span className="m-text">
                  Riwayat pesanan
                  <small>{member ? 'Transaksi aplikasi' : 'Masuk untuk melihat riwayat'}</small>
                </span>
                <ChevronRight className="m-chev" size={19} aria-hidden="true" />
              </button>
            </div>
          </section>

          <section className="account-section" aria-labelledby="account-support-title">
            <h2 className="account-section-title" id="account-support-title">
              Akun &amp; bantuan
            </h2>
            <div className="menu-list">
              <div className="menu-row is-static">
                <span className="m-ico">
                  <CircleHelp size={21} aria-hidden="true" />
                </span>
                <span className="m-text">
                  Bantuan &amp; garansi
                  <small>Cara pakai, garansi, dan kontak</small>
                </span>
                <span className="menu-soon">Menyusul</span>
              </div>
              <button
                className="menu-row"
                type="button"
                onClick={member ? (onOpenProfile ?? onOpenMember) : onLogin}
              >
                <span className="m-ico">
                  <Settings size={21} aria-hidden="true" />
                </span>
                <span className="m-text">
                  Pengaturan akun
                  <small>Profil, nomor WhatsApp, dan data member Anda</small>
                </span>
                <ChevronRight className="m-chev" size={19} aria-hidden="true" />
              </button>
              <button className="menu-row" type="button" onClick={onOpenRoles}>
                <span className="m-ico">
                  <PanelsTopLeft size={21} aria-hidden="true" />
                </span>
                <span className="m-text">
                  Ganti tampilan
                  <small>Aplikasi Pelanggan, Operasional Toko, atau Ringkasan Bisnis</small>
                </span>
                <ChevronRight className="m-chev" size={19} aria-hidden="true" />
              </button>
              {member ? (
                <button className="menu-row menu-danger" type="button" onClick={onLogout}>
                  <span className="m-ico">
                    <LogOut size={21} aria-hidden="true" />
                  </span>
                  <span className="m-text">
                    Keluar
                    <small>Akhiri sesi di perangkat ini</small>
                  </span>
                  <ChevronRight className="m-chev" size={19} aria-hidden="true" />
                </button>
              ) : null}
            </div>

            <div className="assurance">
              <span className="assurance-ico">
                <ShieldCheck size={18} aria-hidden="true" />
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
