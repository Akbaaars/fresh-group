import { Home, Receipt, ShoppingBasket, Tag, User } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { Screen } from '../types';

const META: Record<Exclude<Screen, 'home'>, { title: string; Icon: LucideIcon; body: string }> = {
  belanja: {
    title: 'Belanja',
    Icon: ShoppingBasket,
    body: 'Daftar belanja rutin dan katalog cabang dibangun di tahap berikutnya, mengikuti struktur yang sudah disetujui.',
  },
  promo: {
    title: 'Promo',
    Icon: Tag,
    body: 'Harga Spesial, Tebus Murah, dan voucher sedang dibangun. Layar ini akan memakai kampanye JSM yang sama dengan Beranda.',
  },
  orders: {
    title: 'Pesanan',
    Icon: Receipt,
    body: 'Tab Transaksi di Aplikasi dan Transaksi di Toko hadir tanpa riwayat palsu; keduanya menampilkan empty state yang jujur.',
  },
  account: {
    title: 'Akun',
    Icon: User,
    body: 'Kartu member Fresh Gold, alamat, dan menu akun dibangun setelah Belanja.',
  },
};

interface ComingSoonProps {
  screen: Exclude<Screen, 'home'>;
  onHome: () => void;
}

export default function ComingSoon({ screen, onHome }: ComingSoonProps) {
  const { title, Icon, body } = META[screen];

  return (
    <main className="app-main">
      <div className="app-container">
        <div className="coming">
          <span className="coming-ico">
            <Icon size={22} aria-hidden="true" />
          </span>
          <span className="badge-stage">Tahap PoC · layar berikutnya</span>
          <h1>{title}</h1>
          <p>{body}</p>
          <button className="btn-primary" type="button" onClick={onHome}>
            <Home size={16} aria-hidden="true" />
            Kembali ke Beranda
          </button>
        </div>
      </div>
    </main>
  );
}
