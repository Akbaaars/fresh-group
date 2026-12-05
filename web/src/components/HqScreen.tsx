import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Building2,
  Copy,
  Download,
  ImagePlus,
  Megaphone,
  Package,
  RefreshCw,
  Search,
  Tag,
  TicketPercent,
} from 'lucide-react';
import {
  hqBannerSchema,
  hqPromotionSchema,
  hqTebusMurahSchema,
  hqVoucherSchema,
} from '../features/hq-cms/schema';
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
type ProductFilter = 'all' | 'promo' | 'tebus';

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
  const [loadError, setLoadError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const [cityFilter, setCityFilter] = useState<string>('ALL');

  const [bannerTitle, setBannerTitle] = useState('');
  const [bannerSubtitle, setBannerSubtitle] = useState('');
  const [bannerBadge, setBannerBadge] = useState('PROMO HQ');
  const [bannerTarget, setBannerTarget] = useState<'/' | '/belanja' | '/promo' | '/akun'>('/promo');
  const [bannerFormError, setBannerFormError] = useState<string | null>(null);

  const [promoCode, setPromoCode] = useState('');
  const [promoTitle, setPromoTitle] = useState('');
  const [promoDesc, setPromoDesc] = useState('');
  const [promoType, setPromoType] = useState<'fixed' | 'percent'>('fixed');
  const [promoValue, setPromoValue] = useState('10000');
  const [promoMinPurchase, setPromoMinPurchase] = useState('50000');
  const [promoBranchId, setPromoBranchId] = useState<string>('');
  const [promoFormError, setPromoFormError] = useState<string | null>(null);

  const [voucherCode, setVoucherCode] = useState('');
  const [voucherTitle, setVoucherTitle] = useState('');
  const [voucherValue, setVoucherValue] = useState('15000');
  const [voucherMinPurchase, setVoucherMinPurchase] = useState('50000');
  const [voucherQuota, setVoucherQuota] = useState('500');
  const [voucherPointsCost, setVoucherPointsCost] = useState('5000');
  const [voucherFormError, setVoucherFormError] = useState<string | null>(null);

  const [tebusProductId, setTebusProductId] = useState('');
  const [tebusMinSpend, setTebusMinSpend] = useState('50000');
  const [tebusPrice, setTebusPrice] = useState('9900');
  const [tebusFormError, setTebusFormError] = useState<string | null>(null);

  const [productQuery, setProductQuery] = useState('');
  const [productFilter, setProductFilter] = useState<ProductFilter>('all');
  const [customPromoDrafts, setCustomPromoDrafts] = useState<Record<string, string>>({});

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

  const applyLoadedData = useCallback((data: Awaited<ReturnType<typeof loadData>>) => {
    setOverview(data.ovRes);
    setBanners([...data.banRes.banners].sort((a, b) => a.sort_order - b.sort_order));
    setPromotions(data.promoRes.promotions);
    setTebusItems(data.tmRes.items);
    setVouchers(data.vouchRes.vouchers);
    setProducts(data.prodRes.products);
    setTebusProductId((prev) => prev || data.prodRes.products[0]?.id || '');
    setLoadError(null);
  }, []);

  const refresh = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const data = await loadData();
      applyLoadedData(data);
    } catch (error) {
      const message = apiErrorMessage(error);
      setLoadError(message);
      onToast(message);
    } finally {
      setLoading(false);
    }
  }, [applyLoadedData, loadData, onToast]);

  useEffect(() => {
    let active = true;
    loadData()
      .then((data) => {
        if (!active) return;
        applyLoadedData(data);
      })
      .catch((error: unknown) => {
        if (!active) return;
        const message = apiErrorMessage(error);
        setLoadError(message);
        onToast(message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [applyLoadedData, loadData, onToast]);

  const cities = useMemo(() => {
    if (!overview) return [];
    return Array.from(new Set(overview.branches.map((branch) => branch.city)));
  }, [overview]);

  const visibleBranches = useMemo(() => {
    if (!overview) return [];
    if (cityFilter === 'ALL') return overview.branches;
    return overview.branches.filter((branch) => branch.city === cityFilter);
  }, [overview, cityFilter]);

  const filteredProducts = useMemo(() => {
    const q = productQuery.trim().toLowerCase();
    return products.filter((product) => {
      if (productFilter === 'promo' && product.min_promo_price === null) return false;
      if (productFilter === 'tebus' && !product.is_tebus_murah) return false;
      if (!q) return true;
      return (
        product.name.toLowerCase().includes(q) ||
        product.sku.toLowerCase().includes(q) ||
        product.category.toLowerCase().includes(q)
      );
    });
  }, [products, productQuery, productFilter]);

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
    setBannerFormError(null);
    const parsed = hqBannerSchema.safeParse({
      title: bannerTitle,
      subtitle: bannerSubtitle,
      badge: bannerBadge.trim() || 'PROMO HQ',
      target_path: bannerTarget,
    });
    if (!parsed.success) {
      setBannerFormError(parsed.error.issues[0]?.message ?? 'Periksa data banner.');
      return;
    }

    setBusy(true);
    try {
      const res = await upsertHqBanner(session.token, {
        title: parsed.data.title,
        subtitle: parsed.data.subtitle,
        badge: parsed.data.badge,
        image_url: '/images/products/FG-SMB-001.png',
        target_path: parsed.data.target_path,
        starts_at: new Date().toISOString(),
        ends_at: new Date(Date.now() + 30 * 86400_000).toISOString(),
        sort_order: banners.length + 1,
        is_active: true,
      });
      setBanners((prev) => [...prev, res.banner].sort((a, b) => a.sort_order - b.sort_order));
      setBannerTitle('');
      setBannerSubtitle('');
      onToast('Hero Banner baru ditambahkan.');
    } catch (error) {
      onToast(apiErrorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  const handleToggleBannerActive = async (banner: ApiHqBanner) => {
    setBusy(true);
    try {
      const res = await upsertHqBanner(
        session.token,
        {
          title: banner.title,
          subtitle: banner.subtitle,
          badge: banner.badge,
          image_url: banner.image_url,
          target_path: banner.target_path,
          starts_at: banner.starts_at,
          ends_at: banner.ends_at,
          sort_order: banner.sort_order,
          is_active: !banner.is_active,
        },
        banner.id,
      );
      setBanners((prev) => prev.map((item) => (item.id === banner.id ? res.banner : item)));
      onToast(res.banner.is_active ? 'Hero Banner diaktifkan.' : 'Hero Banner dinonaktifkan.');
    } catch (error) {
      onToast(apiErrorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  const handleMoveBanner = async (index: number, direction: -1 | 1) => {
    const targetIndex = index + direction;
    const current = banners[index];
    const swap = banners[targetIndex];
    if (!current || !swap) return;

    setBusy(true);
    try {
      const [resCurrent, resSwap] = await Promise.all([
        upsertHqBanner(
          session.token,
          {
            title: current.title,
            subtitle: current.subtitle,
            badge: current.badge,
            image_url: current.image_url,
            target_path: current.target_path,
            starts_at: current.starts_at,
            ends_at: current.ends_at,
            sort_order: swap.sort_order,
            is_active: current.is_active,
          },
          current.id,
        ),
        upsertHqBanner(
          session.token,
          {
            title: swap.title,
            subtitle: swap.subtitle,
            badge: swap.badge,
            image_url: swap.image_url,
            target_path: swap.target_path,
            starts_at: swap.starts_at,
            ends_at: swap.ends_at,
            sort_order: current.sort_order,
            is_active: swap.is_active,
          },
          swap.id,
        ),
      ]);
      setBanners((prev) =>
        prev
          .map((item) => {
            if (item.id === current.id) return resCurrent.banner;
            if (item.id === swap.id) return resSwap.banner;
            return item;
          })
          .sort((a, b) => a.sort_order - b.sort_order),
      );
      onToast('Urutan Hero Banner diperbarui.');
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

  const handleCreatePromotion = async (event: FormEvent) => {
    event.preventDefault();
    setPromoFormError(null);
    const parsed = hqPromotionSchema.safeParse({
      code: promoCode.trim().toUpperCase(),
      title: promoTitle,
      description: promoDesc,
      discount_type: promoType,
      discount_value: Number(promoValue),
      min_purchase: Number(promoMinPurchase),
      branch_id: promoBranchId || null,
    });
    if (!parsed.success) {
      setPromoFormError(parsed.error.issues[0]?.message ?? 'Periksa data promo.');
      return;
    }

    setBusy(true);
    try {
      const res = await upsertHqPromotion(session.token, {
        branch_id: parsed.data.branch_id,
        code: parsed.data.code,
        title: parsed.data.title,
        description: parsed.data.description || 'Kampanye promo resmi Fresh Group.',
        discount_type: parsed.data.discount_type,
        discount_value: parsed.data.discount_value,
        min_purchase: parsed.data.min_purchase,
        starts_at: new Date().toISOString(),
        ends_at: new Date(Date.now() + 30 * 86400_000).toISOString(),
        is_active: true,
      });
      setPromotions((prev) => [res.promotion, ...prev.filter((p) => p.id !== res.promotion.id)]);
      setPromoCode('');
      setPromoTitle('');
      setPromoDesc('');
      onToast(`Promo ${res.promotion.code} disimpan.`);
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
    setVoucherFormError(null);
    const parsedPoints = voucherPointsCost.trim() ? Number(voucherPointsCost) : null;
    const parsed = hqVoucherSchema.safeParse({
      code: voucherCode.trim().toUpperCase(),
      title: voucherTitle,
      discount_value: Number(voucherValue),
      min_purchase: Number(voucherMinPurchase),
      quota: Number(voucherQuota),
      points_cost: parsedPoints,
    });
    if (!parsed.success) {
      setVoucherFormError(parsed.error.issues[0]?.message ?? 'Periksa data voucher.');
      return;
    }

    setBusy(true);
    try {
      const res = await upsertHqVoucher(session.token, {
        code: parsed.data.code,
        title: parsed.data.title,
        description: 'Voucher resmi dari Marketing HQ Fresh Group.',
        discount_type: 'fixed',
        discount_value: parsed.data.discount_value,
        min_purchase: parsed.data.min_purchase,
        quota: parsed.data.quota,
        points_cost: parsed.data.points_cost,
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

  const handleToggleVoucher = async (voucher: ApiHqVoucher) => {
    setBusy(true);
    try {
      const res = await upsertHqVoucher(
        session.token,
        {
          code: voucher.code,
          title: voucher.title,
          description: voucher.description,
          discount_type: voucher.discount_type,
          discount_value: voucher.discount_value,
          min_purchase: voucher.min_purchase,
          quota: voucher.quota,
          points_cost: voucher.points_cost,
          valid_until: voucher.valid_until,
          is_active: !voucher.is_active,
        },
        voucher.id,
      );
      setVouchers((prev) => prev.map((v) => (v.id === voucher.id ? res.voucher : v)));
      onToast(`Voucher ${voucher.code} ${res.voucher.is_active ? 'diaktifkan' : 'dinonaktifkan'}.`);
    } catch (error) {
      onToast(apiErrorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  const handleCopyVoucherCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      onToast(`Kode voucher ${code} disalin.`);
    } catch {
      onToast(`Kode voucher: ${code}`);
    }
  };

  const handleSaveTebusMurah = async (event: FormEvent) => {
    event.preventDefault();
    setTebusFormError(null);
    const parsed = hqTebusMurahSchema.safeParse({
      product_id: tebusProductId,
      required_min_spend: Number(tebusMinSpend),
      special_price: Number(tebusPrice),
    });
    if (!parsed.success) {
      setTebusFormError(parsed.error.issues[0]?.message ?? 'Periksa data Tebus Murah.');
      return;
    }

    setBusy(true);
    try {
      const res = await upsertHqTebusMurah(session.token, {
        product_id: parsed.data.product_id,
        branch_id: null,
        required_min_spend: parsed.data.required_min_spend,
        special_price: parsed.data.special_price,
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

  const handleToggleTebusMurah = async (item: ApiHqTebusMurahItem) => {
    setBusy(true);
    try {
      const res = await upsertHqTebusMurah(session.token, {
        product_id: item.product_id,
        branch_id: item.branch_id,
        required_min_spend: item.required_min_spend,
        special_price: item.special_price,
        is_active: !item.is_active,
      });
      setTebusItems((prev) => prev.map((entry) => (entry.id === item.id ? res.item : entry)));
      onToast(`Tebus Murah ${item.product_name} diperbarui.`);
    } catch (error) {
      onToast(apiErrorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  const handleSetProductPromo = async (product: ApiHqMasterProduct, nextPromo: number | null) => {
    if (nextPromo !== null && (nextPromo <= 0 || nextPromo >= product.min_base_price)) {
      onToast('Harga promo harus lebih rendah dari harga normal dan lebih dari 0.');
      return;
    }
    setBusy(true);
    try {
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
            <h1>Kendali Pusat Cabang &amp; Promo</h1>
            <p>Palembang, Jambi, dan Tangerang · Kampanye, Promo, Voucher &amp; Master Produk</p>
          </div>
          <div className="hq-head-actions">
            <button
              className="btn-outline"
              type="button"
              disabled={busy || loading}
              onClick={() => void handleDownloadRevenueCsv()}
            >
              <Download size={14} strokeWidth={1.75} aria-hidden="true" />
              Unduh Laporan Omzet Gabungan (CSV)
            </button>
            <button
              className="btn-outline"
              type="button"
              disabled={loading}
              onClick={() => void refresh()}
            >
              <RefreshCw size={14} strokeWidth={1.75} aria-hidden="true" />
              Muat ulang
            </button>
          </div>
        </div>

        <div className="cat-row hq-tabs" role="tablist" aria-label="Bagian Kendali HQ">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'overview'}
            className={`cat-chip${tab === 'overview' ? ' is-on' : ''}`}
            onClick={() => setTab('overview')}
          >
            <Building2 size={13} strokeWidth={1.75} aria-hidden="true" /> Cabang &amp; Omzet (
            {overview?.branches.length ?? 0})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'banners'}
            className={`cat-chip${tab === 'banners' ? ' is-on' : ''}`}
            onClick={() => setTab('banners')}
          >
            <ImagePlus size={13} strokeWidth={1.75} aria-hidden="true" /> Hero Banner &amp; Promo (
            {banners.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'vouchers'}
            className={`cat-chip${tab === 'vouchers' ? ' is-on' : ''}`}
            onClick={() => setTab('vouchers')}
          >
            <TicketPercent size={13} strokeWidth={1.75} aria-hidden="true" /> Tebus Murah &amp;
            Voucher ({vouchers.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'products'}
            className={`cat-chip${tab === 'products' ? ' is-on' : ''}`}
            onClick={() => setTab('products')}
          >
            <Package size={13} strokeWidth={1.75} aria-hidden="true" /> Master Produk (
            {products.length})
          </button>
        </div>

        {loading ? (
          <div className="owner-card" role="status" aria-live="polite">
            <p className="hq-status-text">Memuat data pusat Fresh Group...</p>
          </div>
        ) : loadError ? (
          <div className="owner-card hq-error-card" role="alert">
            <div>
              <strong>Gagal memuat data Marketing HQ</strong>
              <p>{loadError}</p>
            </div>
            <button type="button" className="btn-primary" onClick={() => void refresh()}>
              Coba lagi
            </button>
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
                <small>Seluruh cabang terhubung</small>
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

            <section className="owner-card hq-section-gap">
              <div className="owner-card-head">
                <div>
                  <h2>Performa &amp; Status Cabang</h2>
                  <p>Filter berdasarkan kota untuk memantau operasional tiap gerai.</p>
                </div>
                <div className="hq-city-chips">
                  <button
                    type="button"
                    className={`cat-chip${cityFilter === 'ALL' ? ' is-on' : ''}`}
                    onClick={() => setCityFilter('ALL')}
                  >
                    Semua Kota
                  </button>
                  {cities.map((city) => (
                    <button
                      key={city}
                      type="button"
                      className={`cat-chip${cityFilter === city ? ' is-on' : ''}`}
                      onClick={() => setCityFilter(city)}
                    >
                      {city}
                    </button>
                  ))}
                </div>
              </div>
              {visibleBranches.length === 0 ? (
                <p className="hq-empty-text">Tidak ada cabang pada filter kota ini.</p>
              ) : (
                <ul className="branch-table">
                  {visibleBranches.map((branch) => (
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
              )}
            </section>
          </>
        ) : tab === 'banners' ? (
          <div className="owner-grid">
            <section className="owner-card">
              <div className="owner-card-head">
                <div>
                  <h2>Jadwal Hero Banner</h2>
                  <p>Tambah, urutkan, dan aktifkan banner utama aplikasi pelanggan.</p>
                </div>
              </div>
              <form className="hq-form" onSubmit={(e) => void handleCreateBanner(e)}>
                <div className="hq-field">
                  <label htmlFor="hq-banner-title">Judul Hero Banner</label>
                  <input
                    id="hq-banner-title"
                    type="text"
                    placeholder="Contoh: Pekan Sembako Harga Super"
                    value={bannerTitle}
                    onChange={(e) => setBannerTitle(e.target.value)}
                    required
                  />
                </div>
                <div className="hq-field">
                  <label htmlFor="hq-banner-subtitle">Subjudul singkat</label>
                  <input
                    id="hq-banner-subtitle"
                    type="text"
                    placeholder="Contoh: Berlaku di seluruh cabang selama persediaan ada"
                    value={bannerSubtitle}
                    onChange={(e) => setBannerSubtitle(e.target.value)}
                  />
                </div>
                <div className="hq-form-row">
                  <div className="hq-field">
                    <label htmlFor="hq-banner-badge">Badge</label>
                    <input
                      id="hq-banner-badge"
                      type="text"
                      placeholder="HARGA SUPER"
                      value={bannerBadge}
                      onChange={(e) => setBannerBadge(e.target.value)}
                    />
                  </div>
                  <div className="hq-field">
                    <label htmlFor="hq-banner-target">Tujuan halaman</label>
                    <select
                      id="hq-banner-target"
                      value={bannerTarget}
                      onChange={(e) =>
                        setBannerTarget(e.target.value as '/' | '/belanja' | '/promo' | '/akun')
                      }
                    >
                      <option value="/promo">Halaman Promo (/promo)</option>
                      <option value="/belanja">Katalog Belanja (/belanja)</option>
                      <option value="/">Beranda (/)</option>
                      <option value="/akun">Akun Member (/akun)</option>
                    </select>
                  </div>
                </div>
                {bannerFormError ? (
                  <p className="hq-form-error" role="alert">
                    {bannerFormError}
                  </p>
                ) : null}
                <button className="btn-primary" type="submit" disabled={busy}>
                  Simpan Banner
                </button>
              </form>
              {banners.length === 0 ? (
                <p className="hq-empty-text">Belum ada Hero Banner tersimpan.</p>
              ) : (
                <ul className="promo-list">
                  {banners.map((banner, index) => (
                    <li className="hq-list-row" key={banner.id}>
                      <div className="hq-list-info">
                        <strong>{banner.title}</strong>
                        <p>
                          {banner.badge} · {banner.target_path} ·{' '}
                          {banner.subtitle || 'Tanpa subjudul'}
                        </p>
                      </div>
                      <div className="hq-row-actions">
                        <button
                          type="button"
                          className="btn-outline"
                          aria-label={`Naikkan urutan ${banner.title}`}
                          disabled={busy || index === 0}
                          onClick={() => void handleMoveBanner(index, -1)}
                        >
                          <ArrowUp size={14} strokeWidth={1.75} aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          className="btn-outline"
                          aria-label={`Turunkan urutan ${banner.title}`}
                          disabled={busy || index === banners.length - 1}
                          onClick={() => void handleMoveBanner(index, 1)}
                        >
                          <ArrowDown size={14} strokeWidth={1.75} aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          className="btn-outline"
                          disabled={busy}
                          onClick={() => void handleToggleBannerActive(banner)}
                        >
                          {banner.is_active ? 'Aktif' : 'Nonaktif'}
                        </button>
                        <button
                          type="button"
                          className="btn-outline"
                          disabled={busy}
                          onClick={() => void handleDeleteBanner(banner.id)}
                        >
                          Hapus
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="owner-card">
              <div className="owner-card-head">
                <div>
                  <h2>Promo Ticker &amp; Kampanye</h2>
                  <p>
                    Buat kampanye promo baru atau aktif/nonaktifkan promo nasional &amp; cabang.
                  </p>
                </div>
              </div>
              <form className="hq-form" onSubmit={(e) => void handleCreatePromotion(e)}>
                <div className="hq-form-row">
                  <div className="hq-field">
                    <label htmlFor="hq-promo-code">Kode Promo</label>
                    <input
                      id="hq-promo-code"
                      type="text"
                      placeholder="HARGA-SUPER"
                      value={promoCode}
                      onChange={(e) => setPromoCode(e.target.value)}
                      required
                    />
                  </div>
                  <div className="hq-field">
                    <label htmlFor="hq-promo-branch">Cakupan Cabang</label>
                    <select
                      id="hq-promo-branch"
                      value={promoBranchId}
                      onChange={(e) => setPromoBranchId(e.target.value)}
                    >
                      <option value="">Semua Cabang</option>
                      {overview?.branches.map((branch) => (
                        <option key={branch.branch_id} value={branch.branch_id}>
                          {branch.branch_name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="hq-field">
                  <label htmlFor="hq-promo-title">Judul Kampanye</label>
                  <input
                    id="hq-promo-title"
                    type="text"
                    placeholder="Contoh: Potongan Sembako Akhir Pekan"
                    value={promoTitle}
                    onChange={(e) => setPromoTitle(e.target.value)}
                    required
                  />
                </div>
                <div className="hq-field">
                  <label htmlFor="hq-promo-desc">Deskripsi singkat</label>
                  <input
                    id="hq-promo-desc"
                    type="text"
                    placeholder="Berlaku untuk transaksi aplikasi dan ambil di toko"
                    value={promoDesc}
                    onChange={(e) => setPromoDesc(e.target.value)}
                  />
                </div>
                <div className="hq-form-row">
                  <div className="hq-field">
                    <label htmlFor="hq-promo-type">Jenis Potongan</label>
                    <select
                      id="hq-promo-type"
                      value={promoType}
                      onChange={(e) => setPromoType(e.target.value as 'fixed' | 'percent')}
                    >
                      <option value="fixed">Nominal (Rp)</option>
                      <option value="percent">Persentase (%)</option>
                    </select>
                  </div>
                  <div className="hq-field">
                    <label htmlFor="hq-promo-value">Nilai Potongan</label>
                    <input
                      id="hq-promo-value"
                      type="number"
                      min={1}
                      value={promoValue}
                      onChange={(e) => setPromoValue(e.target.value)}
                      required
                    />
                  </div>
                  <div className="hq-field">
                    <label htmlFor="hq-promo-min">Min. Belanja (Rp)</label>
                    <input
                      id="hq-promo-min"
                      type="number"
                      min={0}
                      value={promoMinPurchase}
                      onChange={(e) => setPromoMinPurchase(e.target.value)}
                      required
                    />
                  </div>
                </div>
                {promoFormError ? (
                  <p className="hq-form-error" role="alert">
                    {promoFormError}
                  </p>
                ) : null}
                <button className="btn-primary" type="submit" disabled={busy}>
                  Simpan Promo Kampanye
                </button>
              </form>
              {promotions.length === 0 ? (
                <p className="hq-empty-text">Belum ada kampanye promo tercatat.</p>
              ) : (
                <ul className="promo-list">
                  {promotions.map((promo) => (
                    <li className="hq-list-row" key={promo.id}>
                      <div className="hq-list-info">
                        <strong>
                          {promo.code} · {promo.title}
                        </strong>
                        <p>
                          {promo.description} · Min. {money(promo.min_purchase)}
                        </p>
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
              )}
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
              <form className="hq-form" onSubmit={(e) => void handleSaveTebusMurah(e)}>
                <div className="hq-field">
                  <label htmlFor="hq-tebus-product">Pilih Produk</label>
                  <select
                    id="hq-tebus-product"
                    value={tebusProductId}
                    onChange={(e) => setTebusProductId(e.target.value)}
                  >
                    {products.map((product) => (
                      <option key={product.id} value={product.id}>
                        {product.sku} · {product.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="hq-form-row">
                  <div className="hq-field">
                    <label htmlFor="hq-tebus-min">Minimal belanja (Rp)</label>
                    <input
                      id="hq-tebus-min"
                      type="number"
                      min={0}
                      value={tebusMinSpend}
                      onChange={(e) => setTebusMinSpend(e.target.value)}
                      required
                    />
                  </div>
                  <div className="hq-field">
                    <label htmlFor="hq-tebus-price">Harga tebus spesial (Rp)</label>
                    <input
                      id="hq-tebus-price"
                      type="number"
                      min={1}
                      value={tebusPrice}
                      onChange={(e) => setTebusPrice(e.target.value)}
                      required
                    />
                  </div>
                </div>
                {tebusFormError ? (
                  <p className="hq-form-error" role="alert">
                    {tebusFormError}
                  </p>
                ) : null}
                <button className="btn-primary" type="submit" disabled={busy}>
                  Simpan Tebus Murah
                </button>
              </form>
              {tebusItems.length === 0 ? (
                <p className="hq-empty-text">Belum ada produk di rak Tebus Murah.</p>
              ) : (
                <ul className="promo-list">
                  {tebusItems.map((item) => (
                    <li className="hq-list-row" key={item.id}>
                      <div className="hq-list-info">
                        <strong>
                          {item.product_name} ({item.sku})
                        </strong>
                        <p>
                          Harga tebus {money(item.special_price)} · Min. belanja{' '}
                          {money(item.required_min_spend)}
                        </p>
                      </div>
                      <button
                        type="button"
                        className="btn-outline"
                        disabled={busy}
                        onClick={() => void handleToggleTebusMurah(item)}
                      >
                        {item.is_active ? 'Aktif' : 'Nonaktif'}
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="owner-card">
              <div className="owner-card-head">
                <div>
                  <h2>Voucher &amp; Katalog Tukar Poin</h2>
                  <p>Kelola kode voucher dan biaya tukar Fresh Poin.</p>
                </div>
              </div>
              <form className="hq-form" onSubmit={(e) => void handleCreateVoucher(e)}>
                <div className="hq-form-row">
                  <div className="hq-field">
                    <label htmlFor="hq-voucher-code">Kode Voucher</label>
                    <input
                      id="hq-voucher-code"
                      type="text"
                      placeholder="FRESH15K"
                      value={voucherCode}
                      onChange={(e) => setVoucherCode(e.target.value)}
                      required
                    />
                  </div>
                  <div className="hq-field">
                    <label htmlFor="hq-voucher-value">Nilai Potongan (Rp)</label>
                    <input
                      id="hq-voucher-value"
                      type="number"
                      min={1}
                      value={voucherValue}
                      onChange={(e) => setVoucherValue(e.target.value)}
                      required
                    />
                  </div>
                </div>
                <div className="hq-field">
                  <label htmlFor="hq-voucher-title">Judul Voucher</label>
                  <input
                    id="hq-voucher-title"
                    type="text"
                    placeholder="Potongan langsung belanja harian"
                    value={voucherTitle}
                    onChange={(e) => setVoucherTitle(e.target.value)}
                    required
                  />
                </div>
                <div className="hq-form-row">
                  <div className="hq-field">
                    <label htmlFor="hq-voucher-min">Min. Belanja (Rp)</label>
                    <input
                      id="hq-voucher-min"
                      type="number"
                      min={0}
                      value={voucherMinPurchase}
                      onChange={(e) => setVoucherMinPurchase(e.target.value)}
                      required
                    />
                  </div>
                  <div className="hq-field">
                    <label htmlFor="hq-voucher-quota">Kuota</label>
                    <input
                      id="hq-voucher-quota"
                      type="number"
                      min={1}
                      value={voucherQuota}
                      onChange={(e) => setVoucherQuota(e.target.value)}
                      required
                    />
                  </div>
                  <div className="hq-field">
                    <label htmlFor="hq-voucher-points">Biaya Poin (opsional)</label>
                    <input
                      id="hq-voucher-points"
                      type="number"
                      min={1}
                      value={voucherPointsCost}
                      onChange={(e) => setVoucherPointsCost(e.target.value)}
                    />
                  </div>
                </div>
                {voucherFormError ? (
                  <p className="hq-form-error" role="alert">
                    {voucherFormError}
                  </p>
                ) : null}
                <button className="btn-primary" type="submit" disabled={busy}>
                  Simpan Voucher
                </button>
              </form>
              {vouchers.length === 0 ? (
                <p className="hq-empty-text">Belum ada voucher tercatat.</p>
              ) : (
                <ul className="promo-list">
                  {vouchers.map((voucher) => (
                    <li className="hq-list-row" key={voucher.id}>
                      <div className="hq-list-info">
                        <strong>
                          {voucher.code} · {voucher.title}
                        </strong>
                        <p>
                          Potongan {money(voucher.discount_value)} · Min.{' '}
                          {money(voucher.min_purchase)} · Kuota {voucher.quota}
                          {voucher.points_cost ? ` · Tukar ${voucher.points_cost} poin` : ''}
                        </p>
                      </div>
                      <div className="hq-row-actions">
                        <button
                          type="button"
                          className="btn-outline"
                          aria-label={`Salin kode ${voucher.code}`}
                          onClick={() => void handleCopyVoucherCode(voucher.code)}
                        >
                          <Copy size={13} strokeWidth={1.75} aria-hidden="true" />
                          Salin
                        </button>
                        <button
                          type="button"
                          className="btn-outline"
                          disabled={busy}
                          onClick={() => void handleToggleVoucher(voucher)}
                        >
                          {voucher.is_active ? 'Aktif' : 'Nonaktif'}
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        ) : (
          <section className="owner-card">
            <div className="owner-card-head">
              <div>
                <h2>Master Produk &amp; Harga Super</h2>
                <p>Cari SKU, atur harga promo khusus, atau aktifkan Harga Super lintas cabang.</p>
              </div>
            </div>
            <div className="hq-product-toolbar">
              <div className="hq-search-wrap">
                <Search size={15} strokeWidth={1.75} aria-hidden="true" />
                <label htmlFor="hq-product-search" className="sr-only">
                  Cari SKU atau nama produk
                </label>
                <input
                  id="hq-product-search"
                  type="search"
                  placeholder="Cari SKU, nama, atau kategori produk..."
                  value={productQuery}
                  onChange={(e) => setProductQuery(e.target.value)}
                />
              </div>
              <div className="hq-city-chips">
                <button
                  type="button"
                  className={`cat-chip${productFilter === 'all' ? ' is-on' : ''}`}
                  onClick={() => setProductFilter('all')}
                >
                  Semua ({products.length})
                </button>
                <button
                  type="button"
                  className={`cat-chip${productFilter === 'promo' ? ' is-on' : ''}`}
                  onClick={() => setProductFilter('promo')}
                >
                  Harga Super
                </button>
                <button
                  type="button"
                  className={`cat-chip${productFilter === 'tebus' ? ' is-on' : ''}`}
                  onClick={() => setProductFilter('tebus')}
                >
                  Tebus Murah
                </button>
              </div>
            </div>
            {filteredProducts.length === 0 ? (
              <p className="hq-empty-text">Tidak ada produk yang cocok dengan filter pencarian.</p>
            ) : (
              <div className="stock-list">
                {filteredProducts.map((product) => {
                  const draftValue =
                    customPromoDrafts[product.id] ??
                    (product.min_promo_price !== null
                      ? String(product.min_promo_price)
                      : String(Math.max(1000, Math.round(product.min_base_price * 0.9))));
                  return (
                    <div className="stock-row hq-product-row" key={product.id}>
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
                      <div className="hq-row-actions">
                        <label htmlFor={`promo-input-${product.id}`} className="sr-only">
                          Harga promo untuk {product.name}
                        </label>
                        <input
                          id={`promo-input-${product.id}`}
                          className="hq-inline-price"
                          type="number"
                          min={100}
                          value={draftValue}
                          onChange={(e) =>
                            setCustomPromoDrafts((prev) => ({
                              ...prev,
                              [product.id]: e.target.value,
                            }))
                          }
                        />
                        <button
                          type="button"
                          className="btn-outline"
                          disabled={busy}
                          onClick={() =>
                            void handleSetProductPromo(product, Math.round(Number(draftValue)))
                          }
                        >
                          <Tag size={13} strokeWidth={1.75} aria-hidden="true" />
                          Terapkan
                        </button>
                        {product.min_promo_price !== null ? (
                          <button
                            type="button"
                            className="btn-outline"
                            disabled={busy}
                            onClick={() => void handleSetProductPromo(product, null)}
                          >
                            Hapus Promo
                          </button>
                        ) : null}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        )}
      </div>
    </main>
  );
}
