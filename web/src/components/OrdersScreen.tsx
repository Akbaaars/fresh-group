import { useState } from 'react';
import { ArrowRight, QrCode, ReceiptText, Store } from 'lucide-react';

type OrderTab = 'app' | 'store';

function OrderArt({ variant }: { variant: OrderTab }) {
  if (variant === 'store') {
    return (
      <svg viewBox="0 0 200 130" aria-hidden="true">
        <rect className="oa-card" x="28" y="18" width="144" height="92" rx="12" />
        <path className="oa-line" d="M42 42h62M42 58h46M42 74h34" />
        <rect className="oa-accent" x="116" y="58" width="44" height="42" rx="7" />
        <path className="oa-accent-line" d="M116 67h44l-4-8h-36Z" />
        <path className="oa-accent-line" d="M130 100V84h16v16" />
        <path className="oa-soft" d="M56 96h32" />
        <circle className="oa-badge" cx="160" cy="32" r="13" />
        <path className="oa-badge-line" d="M155 32h10M160 27v10" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 200 130" aria-hidden="true">
      <rect className="oa-card" x="28" y="18" width="144" height="92" rx="12" />
      <path className="oa-line" d="M42 42h116M42 58h72M42 74h54" />
      <rect className="oa-accent" x="116" y="62" width="44" height="38" rx="7" />
      <path className="oa-accent-line" d="M127 62v-6a7 7 0 0 1 14 0v6" />
      <circle className="oa-dot" cx="138" cy="79" r="4" />
      <path className="oa-soft" d="M56 96h38" />
      <circle className="oa-badge" cx="160" cy="32" r="13" />
      <path className="oa-badge-line" d="M155 32h10M160 27v10" />
    </svg>
  );
}

interface OrdersScreenProps {
  onShop: () => void;
  onOpenMember: () => void;
}

export default function OrdersScreen({ onShop, onOpenMember }: OrdersScreenProps) {
  const [tab, setTab] = useState<OrderTab>('app');

  return (
    <main className="app-main">
      <div className="app-container">
        <div className="shop-head">
          <h1>Pesanan</h1>
          <p>Transaksi aplikasi dan toko tersimpan di sini.</p>
        </div>

        <div className="shop-tabs" role="tablist" aria-label="Jenis transaksi">
          <button
            id="orders-tab-app"
            type="button"
            role="tab"
            className={tab === 'app' ? 'is-active' : ''}
            aria-selected={tab === 'app'}
            aria-controls="orders-panel-app"
            onClick={() => setTab('app')}
          >
            <ReceiptText size={15} aria-hidden="true" />
            Transaksi di Aplikasi
          </button>
          <button
            id="orders-tab-store"
            type="button"
            role="tab"
            className={tab === 'store' ? 'is-active' : ''}
            aria-selected={tab === 'store'}
            aria-controls="orders-panel-store"
            onClick={() => setTab('store')}
          >
            <Store size={15} aria-hidden="true" />
            Transaksi di Toko
          </button>
        </div>

        <section
          id="orders-panel-app"
          role="tabpanel"
          aria-labelledby="orders-tab-app"
          hidden={tab !== 'app'}
        >
          <div className="orders-empty">
            <div className="orders-art">
              <OrderArt variant="app" />
            </div>
            <div className="orders-copy">
              <h2>Belum ada pesanan</h2>
              <p>Pesanan antar dan ambil di toko akan muncul di sini setelah Anda checkout.</p>
              <button className="btn-primary" type="button" onClick={onShop}>
                Mulai belanja
                <ArrowRight size={15} aria-hidden="true" />
              </button>
            </div>
          </div>
        </section>

        <section
          id="orders-panel-store"
          role="tabpanel"
          aria-labelledby="orders-tab-store"
          hidden={tab !== 'store'}
        >
          <div className="orders-empty">
            <div className="orders-art">
              <OrderArt variant="store" />
            </div>
            <div className="orders-copy">
              <h2>Belum ada transaksi di toko</h2>
              <p>
                Tunjukkan Kartu Kasir saat membayar di cabang, lalu transaksinya akan muncul di
                sini.
              </p>
              <div className="orders-actions">
                <button className="btn-primary" type="button" onClick={onOpenMember}>
                  <QrCode size={15} aria-hidden="true" />
                  Buka Kartu Kasir
                </button>
                <button className="text-link" type="button" onClick={onShop}>
                  Mulai belanja
                  <ArrowRight size={14} aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
