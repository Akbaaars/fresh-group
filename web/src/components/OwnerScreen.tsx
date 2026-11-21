import { BarChart3, Building2, Eye, Info, Megaphone, PackageX } from 'lucide-react';
import { BRANCHES, PRODUCTS, PROMO_CAMPAIGN, VOUCHERS } from '../data/seed';
import { money } from '../lib/format';
import type { StockState } from '../lib/stock';
import { isAvailable } from '../lib/stock';

function isOpenNow(hours: string, now: Date): boolean {
  const [openText, closeText] = hours.split('–');
  if (!openText || !closeText) return false;
  const toMinutes = (value: string) => {
    const [hourText, minuteText] = value.split('.');
    return Number(hourText ?? 0) * 60 + Number(minuteText ?? 0);
  };
  const minutes = now.getHours() * 60 + now.getMinutes();
  return minutes >= toMinutes(openText) && minutes < toMinutes(closeText);
}

interface OwnerScreenProps {
  stock: StockState;
}

export default function OwnerScreen({ stock }: OwnerScreenProps) {
  const now = new Date();
  const alerts = PRODUCTS.flatMap((product) => {
    const branches = BRANCHES.filter((branch) => !isAvailable(stock, branch.id, product));
    return branches.length > 0 ? [{ product, branches }] : [];
  });
  const outListings = alerts.reduce((sum, alert) => sum + alert.branches.length, 0);

  return (
    <main className="app-main owner-main">
      <div className="app-container">
        <div className="owner-head">
          <div>
            <span className="eyebrow">
              <Building2 size={12} aria-hidden="true" />
              Owner HQ · Mode demo
            </span>
            <h1>Pantauan grup</h1>
            <p>{BRANCHES.length} cabang Fresh Group · Jambi, Palembang, Tangerang</p>
          </div>
          <span className="readonly-chip">
            <Eye size={13} aria-hidden="true" />
            Hanya pantau
          </span>
        </div>

        <div className="owner-note">
          <Info size={15} aria-hidden="true" />
          <p>
            Omzet, transaksi, dan SLA dihitung dari pesanan nyata. PoC ini belum mengirim pesanan
            ke cabang, jadi angka tersebut ditampilkan sebagai belum tersedia — tanpa angka
            rekaan.
          </p>
        </div>

        <div className="owner-kpis">
          <div className="owner-kpi">
            <span>Omzet hari ini</span>
            <strong className="is-empty">—</strong>
            <small>Belum ada pesanan</small>
          </div>
          <div className="owner-kpi">
            <span>Pesanan</span>
            <strong className="is-empty">—</strong>
            <small>Belum ada pesanan</small>
          </div>
          <div className="owner-kpi">
            <span>SLA pesanan</span>
            <strong className="is-empty">—</strong>
            <small>Menunggu pesanan nyata</small>
          </div>
          <div className={`owner-kpi${outListings > 0 ? ' is-alert' : ''}`}>
            <span>Stok habis</span>
            <strong className="tabular">{outListings}</strong>
            <small>entri produk-cabang</small>
          </div>
        </div>

        <div className="owner-grid">
          <div className="owner-col">
            <section className="owner-card" aria-labelledby="branches-title">
              <div className="owner-card-head">
                <div>
                  <h2 id="branches-title">Status cabang</h2>
                  <p>Jam buka dan ketersediaan yang tercatat saat ini.</p>
                </div>
              </div>
              <ul className="branch-table">
                {BRANCHES.map((branch) => {
                  const open = isOpenNow(branch.hours, now);
                  const out = PRODUCTS.filter(
                    (product) => !isAvailable(stock, branch.id, product),
                  ).length;
                  return (
                    <li className="bt-row" key={branch.id}>
                      <div className="bt-branch">
                        <strong>{branch.name}</strong>
                        <small>
                          {branch.city} · {branch.code}
                        </small>
                      </div>
                      <div className="bt-cell">
                        <span>Status</span>
                        <strong className={`bt-state${open ? ' is-open' : ''}`}>
                          <span className="bt-dot" aria-hidden="true" />
                          {open ? 'Buka' : 'Tutup'}
                        </strong>
                      </div>
                      <div className="bt-cell">
                        <span>Stok habis</span>
                        <strong className="tabular">
                          {out} / {PRODUCTS.length}
                        </strong>
                      </div>
                      <div className="bt-cell">
                        <span>Gratis ongkir</span>
                        <strong className="tabular">{money(branch.freeShip)}</strong>
                      </div>
                    </li>
                  );
                })}
              </ul>
              <p className="owner-table-note">
                Status dihitung dari jam buka seed saat halaman dibuka.
              </p>
            </section>

            <section className="owner-card owner-empty-panel" aria-labelledby="compare-title">
              <span className="owner-empty-ico">
                <BarChart3 size={18} aria-hidden="true" />
              </span>
              <div>
                <h3 id="compare-title">Perbandingan omzet &amp; SLA</h3>
                <p>Grafik per cabang tampil setelah pesanan nyata masuk ke API Fase 2.</p>
              </div>
            </section>
          </div>

          <div className="owner-col">
            <section className="owner-card" aria-labelledby="alerts-title">
              <div className="owner-card-head">
                <div>
                  <h2 id="alerts-title">Peringatan stok</h2>
                  <p>Dari stok seed dan perubahan admin cabang di sesi ini.</p>
                </div>
                <span className="count-chip tabular">{alerts.length} produk</span>
              </div>

              {alerts.length > 0 ? (
                <ul className="owner-alerts">
                  {alerts.map(({ product, branches }) => (
                    <li className="alert-row" key={product.id}>
                      <span className="alert-ico">
                        <PackageX size={14} aria-hidden="true" />
                      </span>
                      <div>
                        <strong>{product.name}</strong>
                        <small>{branches.map((branch) => branch.name).join(' · ')}</small>
                      </div>
                      <span className="alert-tag">Habis</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="owner-empty-line">Tidak ada stok habis di semua cabang.</p>
              )}
            </section>

            <section className="owner-readonly" aria-label="Batas akses owner">
              <span className="isolation-ico">
                <Eye size={16} aria-hidden="true" />
              </span>
              <div>
                <strong>Tanpa aksi kasir</strong>
                <p>
                  Owner hanya memantau. Proses pesanan (Terima, Siapkan, Selesai) hanya tersedia
                  di akun admin cabang.
                </p>
              </div>
            </section>

            <section className="owner-card" aria-labelledby="group-campaign-title">
              <div className="owner-card-head">
                <div>
                  <h2 id="group-campaign-title">Kampanye grup</h2>
                  <p>Berlaku lintas cabang.</p>
                </div>
                <span className="campaign-ico">
                  <Megaphone size={14} aria-hidden="true" />
                </span>
              </div>
              <div className="campaign-line">
                <strong>{PROMO_CAMPAIGN.name}</strong>
                <span>
                  {PROMO_CAMPAIGN.periodLabel} · {VOUCHERS.length} kode voucher
                </span>
              </div>
              <div className="campaign-codes">
                {VOUCHERS.map((voucher) => (
                  <span className="mono tabular" key={voucher.code}>
                    {voucher.code}
                  </span>
                ))}
              </div>
            </section>
          </div>
        </div>
      </div>
    </main>
  );
}
