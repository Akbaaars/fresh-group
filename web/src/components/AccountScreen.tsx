import {
  ChevronRight,
  CircleHelp,
  ListChecks,
  LogOut,
  MapPin,
  QrCode,
  ReceiptText,
  Settings,
  ShieldCheck,
  Ticket,
  UserRound,
} from 'lucide-react';
import type { Branch } from '../data/seed';
import { MEMBER } from '../data/seed';
import type { SessionMember } from '../lib/session';
import type { Fulfillment } from '../types';

interface AccountScreenProps {
  branch: Branch;
  fulfillment: Fulfillment;
  routineCount: number;
  member: SessionMember | null;
  onOpenBranch: () => void;
  onOpenMember: () => void;
  onOpenPromo: () => void;
  onOpenShop: () => void;
  onOpenOrders: () => void;
  onLogin: () => void;
  onLogout: () => void;
}

export default function AccountScreen({
  branch,
  fulfillment,
  routineCount,
  member,
  onOpenBranch,
  onOpenMember,
  onOpenPromo,
  onOpenShop,
  onOpenOrders,
  onLogin,
  onLogout,
}: AccountScreenProps) {
  const initials = member
    ? member.name
        .split(' ')
        .map((part) => part.charAt(0))
        .join('')
        .slice(0, 2)
    : null;
  const vouchers = member ? MEMBER.vouchers : 0;

  return (
    <main className="app-main">
      <div className="app-container">
        <div className="profile-row">
          <span className={`avatar-lg${member ? '' : ' avatar-guest'}`} aria-hidden="true">
            {initials ?? <UserRound size={20} />}
          </span>
          <div className="profile-id">
            <h1>{member ? member.name : 'Belum masuk'}</h1>
            <p>
              {member ? (
                <>
                  {member.phoneMasked} · <span className="mono">{member.memberCode}</span>
                </>
              ) : (
                'Masuk dengan OTP untuk memakai poin dan riwayat pesanan.'
              )}
            </p>
          </div>
          {member ? (
            <button
              className="icon-btn"
              type="button"
              onClick={onOpenMember}
              aria-label="Buka Kartu Kasir"
            >
              <QrCode size={18} aria-hidden="true" />
            </button>
          ) : (
            <button className="btn-inline" type="button" onClick={onLogin}>
              Masuk
            </button>
          )}
        </div>

        <div className="account-grid">
          <div className="account-side">
            {member ? (
              <section className="account-member-card" aria-label={`Kartu member ${MEMBER.level}`}>
                <div className="account-member-top">
                  <div>
                    <h2>{MEMBER.level}</h2>
                    <p className="mc-sub">Berlaku di semua cabang</p>
                    <span className="mc-code mono">{member.memberCode}</span>
                  </div>
                  <button className="btn-qr" type="button" onClick={onOpenMember}>
                    <QrCode size={14} aria-hidden="true" />
                    Kartu
                  </button>
                </div>
                <div className="mc-points">
                  <div>
                    <span>Poin</span>
                    <strong className="tabular">{member.points.toLocaleString('id-ID')}</strong>
                  </div>
                  <div>
                    <span>Voucher</span>
                    <strong className="tabular">{vouchers}</strong>
                  </div>
                  <div>
                    <span>Level</span>
                    <strong>Gold</strong>
                  </div>
                </div>
              </section>
            ) : (
              <section className="account-guest" aria-label="Masuk member">
                <span className="account-guest-ico">
                  <ShieldCheck size={20} aria-hidden="true" />
                </span>
                <div>
                  <h2>Member Fresh</h2>
                  <p>Masuk dengan OTP untuk melihat poin, voucher, dan Kartu Kasir.</p>
                </div>
                <button className="btn-primary" type="button" onClick={onLogin}>
                  Masuk
                </button>
              </section>
            )}

            {member ? (
              <div className="account-stats">
                <div className="account-stat">
                  <span>Daftar rutin</span>
                  <strong className="tabular">{routineCount} daftar</strong>
                </div>
                <div className="account-stat">
                  <span>Voucher aktif</span>
                  <strong className="tabular">{vouchers}</strong>
                </div>
                <div className="account-stat">
                  <span>Cabang</span>
                  <strong title={branch.name}>{branch.name}</strong>
                </div>
              </div>
            ) : null}

            <div className="menu-list">
              <button className="menu-row" type="button" onClick={onOpenBranch}>
                <span className="m-ico">
                  <MapPin size={15} aria-hidden="true" />
                </span>
                <span className="m-text">
                  Alamat &amp; cabang
                  <small>
                    {branch.name} ·{' '}
                    {fulfillment === 'delivery' ? 'Antar ke alamat' : 'Ambil di toko'}
                  </small>
                </span>
                <ChevronRight className="m-chev" size={15} aria-hidden="true" />
              </button>
              <button className="menu-row" type="button" onClick={onOpenPromo}>
                <span className="m-ico">
                  <Ticket size={15} aria-hidden="true" />
                </span>
                <span className="m-text">
                  Voucher saya
                  <small>
                    {member ? `${vouchers} voucher aktif` : 'Masuk untuk memakai voucher'}
                  </small>
                </span>
                <ChevronRight className="m-chev" size={15} aria-hidden="true" />
              </button>
              <button className="menu-row" type="button" onClick={onOpenShop}>
                <span className="m-ico">
                  <ListChecks size={15} aria-hidden="true" />
                </span>
                <span className="m-text">
                  Belanja rutin
                  <small>{routineCount} daftar terjadwal</small>
                </span>
                <ChevronRight className="m-chev" size={15} aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="account-side">
            <div className="menu-list">
              <button className="menu-row" type="button" onClick={member ? onOpenMember : onLogin}>
                <span className="m-ico">
                  <QrCode size={15} aria-hidden="true" />
                </span>
                <span className="m-text">
                  Kartu Kasir
                  <small>
                    {member ? 'QR & barcode untuk kasir' : 'Masuk untuk membuka Kartu Kasir'}
                  </small>
                </span>
                <ChevronRight className="m-chev" size={15} aria-hidden="true" />
              </button>
              <button className="menu-row" type="button" onClick={member ? onOpenOrders : onLogin}>
                <span className="m-ico">
                  <ReceiptText size={15} aria-hidden="true" />
                </span>
                <span className="m-text">
                  Riwayat pesanan
                  <small>
                    {member ? 'Transaksi aplikasi & toko' : 'Masuk untuk melihat riwayat'}
                  </small>
                </span>
                <ChevronRight className="m-chev" size={15} aria-hidden="true" />
              </button>
              {member ? (
                <button className="menu-row menu-danger" type="button" onClick={onLogout}>
                  <span className="m-ico">
                    <LogOut size={15} aria-hidden="true" />
                  </span>
                  <span className="m-text">
                    Keluar
                    <small>Akhiri sesi di perangkat ini</small>
                  </span>
                  <ChevronRight className="m-chev" size={15} aria-hidden="true" />
                </button>
              ) : null}
              <div className="menu-row is-static">
                <span className="m-ico">
                  <CircleHelp size={15} aria-hidden="true" />
                </span>
                <span className="m-text">
                  Bantuan &amp; garansi
                  <small>Cara pakai, garansi, dan kontak</small>
                </span>
                <span className="menu-soon">Menyusul</span>
              </div>
              <div className="menu-row is-static">
                <span className="m-ico">
                  <Settings size={15} aria-hidden="true" />
                </span>
                <span className="m-text">
                  Pengaturan akun
                  <small>Profil, keamanan, dan notifikasi</small>
                </span>
                <span className="menu-soon">Menyusul</span>
              </div>
            </div>

            <div className="assurance">
              <span className="assurance-ico">
                <ShieldCheck size={16} aria-hidden="true" />
              </span>
              <div>
                <strong>Garansi segar hari ini</strong>
                <p>
                  Produk segar diganti baru jika tidak memenuhi standar. Berlaku di semua cabang.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
