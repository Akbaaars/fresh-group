import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  Building2,
  Download,
  ImagePlus,
  Megaphone,
  Package,
  RefreshCw,
  Tag,
  TicketPercent,
} from 'lucide-react';
import {
  apiErrorMessage,
  deleteHqBanner,
  fetchHqBanners,
  fetchHqOverview,
  fetchHqProducts,
  fetchHqPromotions,
  fetchHqRevenueCsv,
  fetchHqTebusMurah,
  fetchHqVouchers,
  upsertHqBanner,
  upsertHqProduct,
  upsertHqPromotion,
  upsertHqTebusMurah,
  upsertHqVoucher,
  type ApiHqBanner,
  type ApiHqMasterProduct,
  type ApiHqOverview,
  type ApiHqPromotion,
  type ApiHqTebusMurahItem,
  type ApiHqVoucher,
} from '../lib/api';
import { money } from '../lib/format';
import type { Session } from '../lib/session';

interface HqScreenProps {
  session: Session;
  onToast: (message: string) => void;
}

type HqTab = 'overview' | 'banners' | 'vouchers' | 'products';

function downloadCsvFile(filename: string, csv: string): void {
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export default function HqScreen({ session, onToast }: HqScreenProps) {
  const [tab, setTab] = useState<HqTab>('overview');
  const [overview, setOverview] = useState<ApiHqOverview | null>(null);
  const [banners, setBanners] = useState<ApiHqBanner[]>([]);
  const [promotions, setPromotions] = useState<ApiHqPromotion[]>([]);
  const [tebusItems, setTebusItems] = useState<ApiHqTebusMurahItem[]>([]);
  const [vouchers, setVouchers] = useState<ApiHqVoucher[]>([]);
  const [products, setProducts] = useState<ApiHqMasterProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const [bannerTitle, setBannerTitle] = useState('');
  const [bannerSubtitle, setBannerSubtitle] = useState('');
  const [bannerBadge, setBannerBadge] = useState('PROMO HQ');

  const [voucherCode, setVoucherCode] = useState('');
  const [voucherTitle, setVoucherTitle] = useState('');
  const [voucherValue, setVoucherValue] = useState('15000');
  const [voucherPointsCost, setVoucherPointsCost] = useState('5000');

  const [tebusProductId, setTebusProductId] = useState('');
  const [tebusMinSpend, setTebusMinSpend] = useState('50000');
  const [tebusPrice, setTebusPrice] = useState('9900');

  const loadData = useCallback(async () => {
    const [ovRes, banRes, promoRes, tmRes, vouchRes, prodRes] = await Promise.all([
      fetchHqOverview(session.token),
      fetchHqBanners(session.token),
      fetchHqPromotions(session.token),
      fetchHqTebusMurah(session.token),
      fetchHqVouchers(session.token),
      fetchHqProducts(session.token),
    ]);
    return { ovRes, banRes, promoRes, tmRes, vouchRes, prodRes };
  }, [session.token]);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const { ovRes, banRes, promoRes, tmRes, vouchRes, prodRes } = await loadData();
      setOverview(ovRes);
      setBanners(banRes.banners);
      setPromotions(promoRes.promotions);
      setTebusItems(tmRes.items);
      setVouchers(vouchRes.vouchers);
      setProducts(prodRes.products);
      setTebusProductId((prev) => prev || prodRes.products[0]?.id || '');
    } catch (error) {
      onToast(apiErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }, [loadData, onToast]);

  useEffect(() => {
    let active = true;
    loadData()
      .then(({ ovRes, banRes, promoRes, tmRes, vouchRes, prodRes }) => {
        if (!active) return;
        setOverview(ovRes);
        setBanners(banRes.banners);
        setPromotions(promoRes.promotions);
        setTebusItems(tmRes.items);
        setVouchers(vouchRes.vouchers);
        setProducts(prodRes.products);
        setTebusProductId((prev) => prev || prodRes.products[0]?.id || '');
      })
      .catch((error: unknown) => {
        if (active) onToast(apiErrorMessage(error));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [loadData, onToast]);

  const handleDownloadRevenueCsv = async () => {
    setBusy(true);
    try {
      const report = await fetchHqRevenueCsv(session.token);
      downloadCsvFile(report.filename, report.csv);
      onToast(`Laporan omzet gabungan diunduh (${money(report.summary.gross_revenue)}).`);
    } catch (error) {
      onToast(apiErrorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  const handleCreateBanner = async (event: FormEvent) => {
    event.preventDefault();
    if (!bannerTitle.trim()) return;
    setBusy(true);
    try {
      const res = await upsertHqBanner(session.token, {
        title: bannerTitle.trim(),
        subtitle: bannerSubtitle.trim(),
        badge: bannerBadge.trim() || 'PROMO',
        image_url: '/images/products/FG-SMB-001.png',
        target_path: '/promo',
        starts_at: new Date().toISOString(),
        ends_at: new Date(Date.now() + 30 * 86400_000).toISOString(),
        sort_order: banners.length + 1,
        is_active: true,
      });
      setBanners((prev) => [...prev, res.banner]);
      setBannerTitle('');
      setBannerSubtitle('');
      onToast('Hero Banner baru ditambahkan.');
    } catch (error) {
      onToast(apiErrorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteBanner = async (id: string) => {
    setBusy(true);
    try {
      await deleteHqBanner(session.token, id);
      setBanners((prev) => prev.filter((b) => b.id !== id));
      onToast('Hero Banner dihapus.');
    } catch (error) {
      onToast(apiErrorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  const handleTogglePromotion = async (promo: ApiHqPromotion) => {
    setBusy(true);
    try {
      const res = await upsertHqPromotion(
        session.token,
        {
          branch_id: promo.branch_id,
          code: promo.code,
          title: promo.title,
          description: promo.description,
          discount_type: promo.discount_type,
          discount_value: promo.discount_value,
          min_purchase: promo.min_purchase,
          starts_at: promo.starts_at,
          ends_at: promo.ends_at,
          is_active: !promo.is_active,
        },
        promo.id,
      );
      setPromotions((prev) => prev.map((p) => (p.id === promo.id ? res.promotion : p)));
      onToast(`Promo ${promo.code} diperbarui.`);
    } catch (error) {
      onToast(apiErrorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  const handleCreateVoucher = async (event: FormEvent) => {
    event.preventDefault();
    if (!voucherCode.trim() || !voucherTitle.trim()) return;
    setBusy(true);
    try {
      const res = await upsertHqVoucher(session.token, {
        code: voucherCode.trim().toUpperCase(),
        title: voucherTitle.trim(),
        description: 'Voucher resmi dari Marketing HQ Fresh Group.',
        discount_type: 'fixed',
        discount_value: Number(voucherValue) || 10000,
        min_purchase: 50000,
        quota: 500,
        points_cost: Number(voucherPointsCost) || null,
        valid_until: new Date(Date.now() + 60 * 86400_000).toISOString(),
        is_active: true,
      });
      setVouchers((prev) => [res.voucher, ...prev.filter((v) => v.id !== res.voucher.id)]);
      setVoucherCode('');
      setVoucherTitle('');
      onToast(`Voucher ${res.voucher.code} disimpan.`);
    } catch (error) {
      onToast(apiErrorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  const handleSaveTebusMurah = async (event: FormEvent) => {
    event.preventDefault();
    if (!tebusProductId) return;
    setBusy(true);
    try {
      const res = await upsertHqTebusMurah(session.token, {
        product_id: tebusProductId,
        branch_id: null,
        required_min_spend: Number(tebusMinSpend) || 50000,
        special_price: Number(tebusPrice) || 9900,
        is_active: true,
      });
      setTebusItems((prev) => [res.item, ...prev.filter((item) => item.id !== res.item.id)]);
      onToast(`Rak Tebus Murah untuk ${res.item.product_name} diperbarui.`);
    } catch (error) {
      onToast(apiErrorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  const handleToggleProductPromo = async (product: ApiHqMasterProduct) => {
    setBusy(true);
    try {
      const nextPromo =
        product.min_promo_price !== null
          ? null
          : Math.max(1000, Math.round(product.min_base_price * 0.9));
      const res = await upsertHqProduct(
        session.token,
        {
          sku: product.sku,
          name: product.name,
          category: product.category,
          unit: product.unit,
          description: product.description,
          image_url: product.image_url,
          is_tebus_murah: product.is_tebus_murah,
          tebus_murah_min_spend: product.tebus_murah_min_spend,
          promo_price: nextPromo,
        },
        product.id,
      );
      setProducts((prev) => prev.map((p) => (p.id === product.id ? res.product : p)));
      onToast(
        nextPromo !== null
          ? `Harga Super ${money(nextPromo)} diterapkan untuk ${product.name}.`
          : `Harga promo ${product.name} dinonaktifkan.`,
      );
    } catch (error) {
      onToast(apiErrorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="app-main owner-main">
      <div className="app-container">
        <div className="owner-head">
          <div>
            <span className="eyebrow">
              <Building2 size={12} strokeWidth={1.75} aria-hidden="true" />
              Ruang Kerja Admin Pusat · Marketing HQ
            </span>
            <h1>Kendali Pusat 9 Cabang</h1>
            <p>Palembang, Jambi, dan Tangerang · Kampanye, Promo, Voucher &amp; Master Produk</p>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            <button
              className="btn-outline"
              type="button"
              disabled={busy}
              onClick={() => void handleDownloadRevenueCsv()}
            >
              <Download size={14} strokeWidth={1.75} aria-hidden="true" />
              Unduh Laporan Omzet Gabungan (CSV)
            </button>
            <button className="btn-outline" type="button" onClick={() => void refresh()}>
              <RefreshCw size={14} strokeWidth={1.75} aria-hidden="true" />
              Muat ulang
            </button>
          </div>
        </div>

        <div className="cat-row" style={{ marginBottom: 16 }}>
          <button
            type="button"
            className={`cat-chip${tab === 'overview' ? ' is-on' : ''}`}
            onClick={() => setTab('overview')}
          >
            <Building2 size={13} strokeWidth={1.75} aria-hidden="true" /> 9 Cabang &amp; Omzet
          </button>
          <button
            type="button"
            className={`cat-chip${tab === 'banners' ? ' is-on' : ''}`}
            onClick={() => setTab('banners')}
          >
            <ImagePlus size={13} strokeWidth={1.75} aria-hidden="true" /> Hero Banner &amp; Promo
          </button>
          <button
            type="button"
            className={`cat-chip${tab === 'vouchers' ? ' is-on' : ''}`}
            onClick={() => setTab('vouchers')}
          >
            <TicketPercent size={13} strokeWidth={1.75} aria-hidden="true" /> Tebus Murah &amp;
            Voucher
          </button>
          <button
            type="button"
            className={`cat-chip${tab === 'products' ? ' is-on' : ''}`}
            onClick={() => setTab('products')}
          >
            <Package size={13} strokeWidth={1.75} aria-hidden="true" /> Master Produk (
            {products.length})
          </button>
        </div>

        {loading ? (
          <div className="owner-card">
            <p>Memuat data pusat Fresh Group...</p>
          </div>
        ) : tab === 'overview' && overview ? (
          <>
            <div className="owner-kpis">
              <div className="owner-kpi">
                <span>Cabang aktif</span>
                <strong className="tabular">{overview.totals.active_branches}</strong>
                <small>{overview.totals.online_open_branches} layanan online buka</small>
              </div>
              <div className="owner-kpi">
                <span>Total pesanan gabungan</span>
                <strong className="tabular">{overview.totals.total_orders}</strong>
                <small>Seluruh 9 cabang</small>
              </div>
              <div className="owner-kpi">
                <span>Omzet gabungan</span>
                <strong className="tabular">{money(overview.totals.gross_revenue)}</strong>
                <small>Siap unduh CSV untuk Owner</small>
              </div>
              <div className="owner-kpi">
                <span>Total Master SKU</span>
                <strong className="tabular">{products.length}</strong>
                <small>{vouchers.length} voucher tercatat</small>
              </div>
            </div>

            <section className="owner-card" style={{ marginTop: 16 }}>
              <div className="owner-card-head">
                <div>
                  <h2>Performa &amp; Status 9 Cabang</h2>
                  <p>Jambi, Palembang, dan Tangerang.</p>
                </div>
              </div>
              <ul className="branch-table">
                {overview.branches.map((branch) => (
                  <li className="bt-row" key={branch.branch_id}>
                    <div className="bt-branch">
                      <strong>{branch.branch_name}</strong>
                      <small>
                        {branch.city} · {branch.branch_code}
                      </small>
                    </div>
                    <div className="bt-cell">
                      <span>Layanan Online</span>
                      <strong className={`bt-state${branch.is_online_open ? ' is-open' : ''}`}>
                        <span className="bt-dot" aria-hidden="true" />
                        {branch.is_online_open ? 'Buka' : 'Tutup'}
                      </strong>
                    </div>
                    <div className="bt-cell">
                      <span>Stok Habis</span>
                      <strong className="tabular">
                        {branch.out_of_stock_count} / {branch.total_products}
                      </strong>
                    </div>
                    <div className="bt-cell">
                      <span>Omzet ({branch.orders_count} order)</span>
                      <strong className="tabular">{money(branch.gross_revenue)}</strong>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          </>
        ) : tab === 'banners' ? (
          <div className="owner-grid">
            <section className="owner-card">
              <div className="owner-card-head">
                <div>
                  <h2>Jadwal Hero Banner</h2>
                  <p>Tambah dan kelola banner utama aplikasi pelanggan.</p>
                </div>
              </div>
              <form
                onSubmit={(e) => void handleCreateBanner(e)}
                style={{ display: 'grid', gap: 10, marginBottom: 16 }}
              >
                <input
                  type="text"
                  placeholder="Judul Hero Banner"
                  value={bannerTitle}
                  onChange={(e) => setBannerTitle(e.target.value)}
                  required
                />
                <input
                  type="text"
                  placeholder="Subjudul singkat"
                  value={bannerSubtitle}
                  onChange={(e) => setBannerSubtitle(e.target.value)}
                />
                <input
                  type="text"
                  placeholder="Badge (mis. HARGA SUPER)"
                  value={bannerBadge}
                  onChange={(e) => setBannerBadge(e.target.value)}
                />
                <button className="btn-primary" type="submit" disabled={busy}>
                  Simpan Banner
                </button>
              </form>
              <ul className="promo-list">
                {banners.map((banner) => (
                  <li
                    key={banner.id}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 12,
                    }}
                  >
                    <div>
                      <strong>{banner.title}</strong>
                      <p>
                        {banner.badge} · {banner.subtitle}
                      </p>
                    </div>
                    <button
                      type="button"
                      className="btn-outline"
                      disabled={busy}
                      onClick={() => void handleDeleteBanner(banner.id)}
                    >
                      Hapus
                    </button>
                  </li>
                ))}
              </ul>
            </section>

            <section className="owner-card">
              <div className="owner-card-head">
                <div>
                  <h2>Promo Ticker &amp; Kampanye</h2>
                  <p>Aktifkan atau nonaktifkan promo nasional maupun per cabang.</p>
                </div>
              </div>
              <ul className="promo-list">
                {promotions.map((promo) => (
                  <li
                    key={promo.id}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 12,
                    }}
                  >
                    <div>
                      <strong>
                        {promo.code} · {promo.title}
                      </strong>
                      <p>{promo.description}</p>
                    </div>
                    <button
                      type="button"
                      className="btn-outline"
                      disabled={busy}
                      onClick={() => void handleTogglePromotion(promo)}
                    >
                      <Megaphone size={13} strokeWidth={1.75} aria-hidden="true" />
                      {promo.is_active ? 'Aktif' : 'Nonaktif'}
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          </div>
        ) : tab === 'vouchers' ? (
          <div className="owner-grid">
            <section className="owner-card">
              <div className="owner-card-head">
                <div>
                  <h2>Rak Tebus Murah</h2>
                  <p>Atur produk tebus murah dan nominal minimal belanja.</p>
                </div>
              </div>
              <form
                onSubmit={(e) => void handleSaveTebusMurah(e)}
                style={{ display: 'grid', gap: 10, marginBottom: 16 }}
              >
                <select value={tebusProductId} onChange={(e) => setTebusProductId(e.target.value)}>
                  {products.map((product) => (
                    <option key={product.id} value={product.id}>
                      {product.sku} · {product.name}
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  placeholder="Minimal belanja (Rp)"
                  value={tebusMinSpend}
                  onChange={(e) => setTebusMinSpend(e.target.value)}
                />
                <input
                  type="number"
                  placeholder="Harga tebus spesial (Rp)"
                  value={tebusPrice}
                  onChange={(e) => setTebusPrice(e.target.value)}
                />
                <button className="btn-primary" type="submit" disabled={busy}>
                  Simpan Tebus Murah
                </button>
              </form>
              <ul className="promo-list">
                {tebusItems.map((item) => (
                  <li key={item.id}>
                    <strong>
                      {item.product_name} ({item.sku})
                    </strong>
                    <p>
                      Harga tebus {money(item.special_price)} · Min. belanja{' '}
                      {money(item.required_min_spend)}
                    </p>
                  </li>
                ))}
              </ul>
            </section>

            <section className="owner-card">
              <div className="owner-card-head">
                <div>
                  <h2>Voucher &amp; Katalog Tukar Poin</h2>
                  <p>Kelola kode voucher dan biaya tukar Fresh Poin.</p>
                </div>
              </div>
              <form
                onSubmit={(e) => void handleCreateVoucher(e)}
                style={{ display: 'grid', gap: 10, marginBottom: 16 }}
              >
                <input
                  type="text"
                  placeholder="Kode Voucher (mis. FRESH15K)"
                  value={voucherCode}
                  onChange={(e) => setVoucherCode(e.target.value)}
                  required
                />
                <input
                  type="text"
                  placeholder="Judul Voucher"
                  value={voucherTitle}
                  onChange={(e) => setVoucherTitle(e.target.value)}
                  required
                />
                <input
                  type="number"
                  placeholder="Nilai Potongan (Rp)"
                  value={voucherValue}
                  onChange={(e) => setVoucherValue(e.target.value)}
                />
                <input
                  type="number"
                  placeholder="Biaya Tukar Poin (opsional)"
                  value={voucherPointsCost}
                  onChange={(e) => setVoucherPointsCost(e.target.value)}
                />
                <button className="btn-primary" type="submit" disabled={busy}>
                  Simpan Voucher
                </button>
              </form>
              <ul className="promo-list">
                {vouchers.map((voucher) => (
                  <li key={voucher.id}>
                    <strong>
                      {voucher.code} · {voucher.title}
                    </strong>
                    <p>
                      Potongan {money(voucher.discount_value)} · Kuota {voucher.quota}
                      {voucher.points_cost ? ` · Tukar ${voucher.points_cost} poin` : ''}
                    </p>
                  </li>
                ))}
              </ul>
            </section>
          </div>
        ) : (
          <section className="owner-card">
            <div className="owner-card-head">
              <div>
                <h2>Master Produk &amp; Harga Super</h2>
                <p>Kelola katalog master dan aktifkan harga promo lintas cabang.</p>
              </div>
            </div>
            <div className="stock-list">
              {products.map((product) => (
                <div className="stock-row" key={product.id}>
                  <div className="stock-info">
                    <strong>{product.name}</strong>
                    <small>
                      {product.sku} · {product.category} · {product.unit} · Normal{' '}
                      {money(product.min_base_price)}
                      {product.min_promo_price !== null
                        ? ` · Harga Super ${money(product.min_promo_price)}`
                        : ''}
                    </small>
                  </div>
                  <button
                    type="button"
                    className="btn-outline"
                    disabled={busy}
                    onClick={() => void handleToggleProductPromo(product)}
                  >
                    <Tag size={13} strokeWidth={1.75} aria-hidden="true" />
                    {product.min_promo_price !== null
                      ? 'Hapus Harga Super'
                      : 'Set Harga Super (-10%)'}
                  </button>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </main>
  );
}
