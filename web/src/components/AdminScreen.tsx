import { ClipboardList, Info, Lock, RefreshCw, Store } from 'lucide-react';
import type { Branch, Product } from '../data/seed';
import { PRODUCTS, PROMO_CAMPAIGN } from '../data/seed';
import { money } from '../lib/format';
import type { StockState } from '../lib/stock';
import { isAvailable } from '../lib/stock';

const FLOW = ['Masuk', 'Diterima', 'Disiapkan', 'Selesai'];

interface AdminScreenProps {
  branch: Branch;
  stock: StockState;
  onToggleStock: (product: Product) => void;
  onChangeBranch: () => void;
}

export default function AdminScreen({
  branch,
  stock,
  onToggleStock,
  onChangeBranch,
}: AdminScreenProps) {
  const outCount = PRODUCTS.filter((product) => !isAvailable(stock, branch.id, product)).length;
  const promoCount = PRODUCTS.filter((product) => product.price < product.base).length;

  return (
    <main className="app-main admin-main">
      <div className="app-container">
        <div className="admin-head">
          <div>
            <span className="eyebrow">
              <Store size={12} aria-hidden="true" />
              Admin cabang · Mode demo
            </span>
            <h1>{branch.name}</h1>
            <p>
              {branch.city} · {branch.area} · Buka {branch.hours}
            </p>
          </div>
          <button className="btn-outline" type="button" onClick={onChangeBranch}>
            <RefreshCw size={14} aria-hidden="true" />
            Ganti cabang
          </button>
        </div>

        <div className="iso-chip">
          <Lock size={13} aria-hidden="true" />
          Terisolasi ke {branch.name} · {branch.code}
        </div>

        <div className="admin-grid">
          <div className="admin-col">
            <section className="admin-card" aria-labelledby="queue-title">
              <div className="admin-card-head">
                <div>
                  <h2 id="queue-title">Antrean pesanan</h2>
                  <p>Hanya pesanan cabang ini yang dimuat ke layar.</p>
                </div>
                <span className="count-chip tabular">0 pesanan</span>
              </div>

              <div className="admin-empty">
                <span className="admin-empty-ico">
                  <ClipboardList size={20} aria-hidden="true" />
                </span>
                <strong>Belum ada pesanan masuk</strong>
                <p>
                  Pesanan aplikasi tampil di sini setelah API pesanan aktif di Fase 2. PoC ini
                  tidak menampilkan pesanan cabang lain.
                </p>
              </div>

              <div className="flow">
                <span className="flow-label">Alur status pesanan</span>
                <ol className="flow-steps">
                  {FLOW.map((label, index) => (
                    <li key={label}>
                      <span className="flow-dot tabular">{index + 1}</span>
                      {label}
                    </li>
                  ))}
                </ol>
                <p className="flow-note">
                  Tombol proses muncul di sini saat ada pesanan nyata yang masuk.
                </p>
              </div>
            </section>

            <section className="admin-card" aria-labelledby="stock-title">
              <div className="admin-card-head">
                <div>
                  <h2 id="stock-title">Stok &amp; ketersediaan</h2>
                  <p>Toggle langsung mengubah katalog pelanggan di cabang ini.</p>
                </div>
                <span className="count-chip tabular">{outCount} habis</span>
              </div>

              <div className="stock-list">
                {PRODUCTS.map((product) => {
                  const available = isAvailable(stock, branch.id, product);
                  return (
                    <div className="stock-row" key={product.id}>
                      <img src={product.img} alt="" decoding="async" />
                      <div className="stock-info">
                        <strong>{product.name}</strong>
                        <small>
                          {product.cat} · {product.unit} · {money(product.price)}
                        </small>
                      </div>
                      <button
                        className={`stock-toggle${available ? ' is-on' : ''}`}
                        type="button"
                        role="switch"
                        aria-checked={available}
                        aria-label={`Stok ${product.name} di ${branch.name}`}
                        onClick={() => onToggleStock(product)}
                      >
                        <span className="stock-state">{available ? 'Tersedia' : 'Habis'}</span>
                        <span className="switch" aria-hidden="true" />
                      </button>
                    </div>
                  );
                })}
              </div>

              <p className="stock-note">
                <Info size={12} aria-hidden="true" />
                Simulasi lokal PoC. Sinkronisasi stok POS berjalan di Fase 3.
              </p>
            </section>
          </div>

          <div className="admin-col">
            <section className="admin-card" aria-labelledby="rules-title">
              <div className="admin-card-head">
                <div>
                  <h2 id="rules-title">Ketentuan cabang</h2>
                  <p>Dipakai pada checkout pelanggan cabang ini.</p>
                </div>
              </div>
              <dl className="rules-list">
                <div>
                  <dt>Ongkir</dt>
                  <dd className="tabular">{money(branch.deliveryFee)}</dd>
                </div>
                <div>
                  <dt>Gratis ongkir</dt>
                  <dd className="tabular">≥ {money(branch.freeShip)}</dd>
                </div>
                <div>
                  <dt>Syarat Tebus Murah</dt>
                  <dd className="tabular">{money(branch.tebusMin)}</dd>
                </div>
                <div>
                  <dt>Jam buka</dt>
                  <dd className="tabular">{branch.hours}</dd>
                </div>
                <div>
                  <dt>Alamat</dt>
                  <dd>{branch.address}</dd>
                </div>
              </dl>
            </section>

            <section className="admin-card" aria-labelledby="campaign-title">
              <div className="admin-card-head">
                <div>
                  <h2 id="campaign-title">Kampanye aktif</h2>
                  <p>Mengikuti pusat, tidak diubah dari cabang.</p>
                </div>
              </div>
              <div className="campaign-line">
                <strong>{PROMO_CAMPAIGN.name}</strong>
                <span>
                  {PROMO_CAMPAIGN.periodLabel} · {promoCount} produk promo
                </span>
              </div>
            </section>

            <section className="isolation-note" aria-label="Isolasi data cabang">
              <span className="isolation-ico">
                <Lock size={16} aria-hidden="true" />
              </span>
              <div>
                <strong>Isolasi data cabang</strong>
                <p>
                  Admin {branch.name} tidak dapat melihat pesanan atau stok cabang lain. Ganti
                  cabang hanya lewat simulasi login di atas.
                </p>
              </div>
            </section>
          </div>
        </div>
      </div>
    </main>
  );
}
