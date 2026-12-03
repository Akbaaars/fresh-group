import {
  ArrowRight,
  Award,
  ChevronRight,
  CircleHelp,
  Coins,
  ListChecks,
  LogOut,
  MapPin,
  PanelsTopLeft,
  QrCode,
  ReceiptText,
  Settings,
  ShieldCheck,
  Ticket,
  UserRound,
} from 'lucide-react';
import { MEMBER } from '../data/seed';
import { dateLabel } from '../lib/format';
import { displayMemberName, type SessionMember } from '../lib/session';

interface AccountScreenProps {
  routineCount: number;
  member: SessionMember | null;
  onOpenAddress: () => void;
  onOpenMember: () => void;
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
  onOpenAddress,
  onOpenMember,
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
  const shortcuts = [
    {
      label: 'Fresh Poin',
      value: member ? member.points.toLocaleString('id-ID') : '—',
      Icon: Coins,
      onClick: member ? onOpenMember : onLogin,
    },
    {
      label: 'Voucher',
      value: member ? String(vouchers) : '—',
      Icon: Ticket,
      onClick: onOpenPromo,
    },
    {
      label: 'Belanja Rutin',
      value: member ? String(routineCount) : '—',
      Icon: ListChecks,
      onClick: member ? onOpenShop : onLogin,
    },
    {
      label: 'Pesanan',
      value: 'Riwayat',
      Icon: ReceiptText,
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
            onClick={member ? onOpenMember : onLogin}
            aria-label={
              member
                ? `Buka kartu member ${displayMemberName(member.name)}`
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
                  'Masuk dengan kode verifikasi untuk memakai akun member.'
                )}
              </span>
            </span>
            {member ? (
              <ChevronRight className="profile-chevron" size={23} aria-hidden="true" />
            ) : (
              <span className="profile-login">Masuk</span>
            )}
          </button>

          {member ? (
            <section
              className="account-member-card"
              aria-label={`Member ${member.tier ?? 'Fresh'}`}
            >
              <span className="account-member-icon" aria-hidden="true">
                <Award size={24} />
              </span>
              <div className="account-member-copy">
                <span>Member Fresh</span>
                <h2>{member.tier ?? 'Member Fresh'}</h2>
                <p>Poin dan Kartu Kasir tersedia untuk belanja di cabang.</p>
                {member.freshStar !== undefined ? (
                  <dl className="account-loyalty">
                    <div>
                      <dt>Fresh Star</dt>
                      <dd className="tabular">{member.freshStar.toLocaleString('id-ID')}</dd>
                    </div>
                    <div>
                      <dt>Stamp</dt>
                      <dd className="tabular">{member.stamp ?? 0}</dd>
                    </div>
                    <div>
                      <dt>Member sejak</dt>
                      <dd>{member.memberSince ? dateLabel(member.memberSince) : '—'}</dd>
                    </div>
                  </dl>
                ) : null}
              </div>
              <button
                className="btn-qr"
                type="button"
                onClick={onOpenMember}
                aria-label="Buka Kartu Kasir"
              >
                <QrCode size={17} aria-hidden="true" />
                <span>Kartu Kasir</span>
                <ArrowRight size={15} aria-hidden="true" />
              </button>
            </section>
          ) : (
            <section className="account-guest" aria-label="Masuk member">
              <span className="account-guest-ico">
                <ShieldCheck size={22} aria-hidden="true" />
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
            {shortcuts.map(({ label, value, Icon, onClick }) => (
              <button
                className="account-shortcut"
                key={label}
                type="button"
                onClick={onClick}
                aria-label={`${label}: ${value}`}
              >
                <span className="account-shortcut-icon">
                  <Icon size={22} aria-hidden="true" />
                </span>
                <span>{label}</span>
                <strong className="tabular">{value}</strong>
              </button>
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
                  <small>{member ? MEMBER.address : 'Masuk untuk melihat alamat pengiriman'}</small>
                </span>
                <ChevronRight className="m-chev" size={19} aria-hidden="true" />
              </button>
              <button className="menu-row" type="button" onClick={onOpenPromo}>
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
              <div className="menu-row is-static">
                <span className="m-ico">
                  <Settings size={21} aria-hidden="true" />
                </span>
                <span className="m-text">
                  Pengaturan akun
                  <small>Profil, keamanan, dan notifikasi</small>
                </span>
                <span className="menu-soon">Menyusul</span>
              </div>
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
