import {
  ChevronRight,
  CircleHelp,
  ListChecks,
  MapPin,
  QrCode,
  ReceiptText,
  Settings,
  ShieldCheck,
  Ticket,
} from 'lucide-react';
import type { Branch } from '../data/seed';
import { MEMBER } from '../data/seed';
import type { Fulfillment } from '../types';

const initials = MEMBER.name
  .split(' ')
  .map((part) => part.charAt(0))
  .join('')
  .slice(0, 2);

interface AccountScreenProps {
  branch: Branch;
  fulfillment: Fulfillment;
  routineCount: number;
  onOpenBranch: () => void;
  onOpenMember: () => void;
  onOpenPromo: () => void;
  onOpenShop: () => void;
  onOpenOrders: () => void;
}

export default function AccountScreen({
  branch,
  fulfillment,
  routineCount,
  onOpenBranch,
  onOpenMember,
  onOpenPromo,
  onOpenShop,
  onOpenOrders,
}: AccountScreenProps) {
  return (
    <main className="app-main">
      <div className="app-container">
        <div className="profile-row">
          <span className="avatar-lg" aria-hidden="true">
            {initials}
          </span>
          <div className="profile-id">
            <h1>{MEMBER.name}</h1>
            <p>
              {MEMBER.phone} · <span className="mono">{MEMBER.code}</span>
            </p>
          </div>
          <button
            className="icon-btn"
            type="button"
            onClick={onOpenMember}
            aria-label="Buka Kartu Kasir"
          >
            <QrCode size={18} aria-hidden="true" />
          </button>
        </div>

        <div className="account-grid">
          <div className="account-side">
            <section className="account-member-card" aria-label={`Kartu member ${MEMBER.level}`}>
              <div className="account-member-top">
                <div>
                  <h2>{MEMBER.level}</h2>
                  <p className="mc-sub">Berlaku di semua cabang</p>
                  <span className="mc-code mono">{MEMBER.code}</span>
                </div>
                <button className="btn-qr" type="button" onClick={onOpenMember}>
                  <QrCode size={14} aria-hidden="true" />
                  Kartu
                </button>
              </div>
              <div className="mc-points">
                <div>
                  <span>Poin</span>
                  <strong className="tabular">{MEMBER.points.toLocaleString('id-ID')}</strong>
                </div>
                <div>
                  <span>Voucher</span>
                  <strong className="tabular">{MEMBER.vouchers}</strong>
                </div>
                <div>
                  <span>Level</span>
                  <strong>Gold</strong>
                </div>
              </div>
            </section>

            <div className="account-stats">
              <div className="account-stat">
                <span>Daftar rutin</span>
                <strong className="tabular">{routineCount} daftar</strong>
              </div>
              <div className="account-stat">
                <span>Voucher aktif</span>
                <strong className="tabular">{MEMBER.vouchers}</strong>
              </div>
              <div className="account-stat">
                <span>Cabang</span>
                <strong title={branch.name}>{branch.name}</strong>
              </div>
            </div>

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
                  <small>{MEMBER.vouchers} voucher aktif</small>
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
              <button className="menu-row" type="button" onClick={onOpenMember}>
                <span className="m-ico">
                  <QrCode size={15} aria-hidden="true" />
                </span>
                <span className="m-text">
                  Kartu Kasir
                  <small>QR &amp; barcode untuk kasir</small>
                </span>
                <ChevronRight className="m-chev" size={15} aria-hidden="true" />
              </button>
              <button className="menu-row" type="button" onClick={onOpenOrders}>
                <span className="m-ico">
                  <ReceiptText size={15} aria-hidden="true" />
                </span>
                <span className="m-text">
                  Riwayat pesanan
                  <small>Transaksi aplikasi &amp; toko</small>
                </span>
                <ChevronRight className="m-chev" size={15} aria-hidden="true" />
              </button>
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
