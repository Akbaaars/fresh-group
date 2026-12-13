import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type DragEvent,
  type FormEvent,
} from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Building2,
  Check,
  CheckCircle2,
  ClipboardList,
  Copy,
  Download,
  Edit3,
  ImagePlus,
  LayoutDashboard,
  LogOut,
  MapPin,
  Menu,
  Megaphone,
  Package,
  Plus,
  PlusCircle,
  Power,
  RefreshCw,
  Search,
  Ticket,
  Trash2,
  Upload,
  Users,
  X,
} from 'lucide-react';
import {
  ApiError,
  apiErrorMessage,
  createHqBranch,
  deleteHqBanner,
  deleteHqBranch,
  deleteHqVoucher,
  fetchBranchCatalog,
  fetchBranches,
  fetchHqBanners,
  fetchHqBranchInventory,
  fetchHqOrders,
  fetchHqOverview,
  fetchHqProducts,
  fetchHqPromotions,
  fetchHqRevenueCsv,
  fetchHqSettings,
  deleteHqTebusMurah,
  fetchHqTebusMurah,
  fetchHqVouchers,
  updateHqBranchInventory,
  updateHqBranchOnlineStatus,
  updateHqOrderStatus,
  updateHqSettings,
  upsertHqBanner,
  upsertHqProduct,
  upsertHqTebusMurah,
  upsertHqVoucher,
  type ApiBranch,
  type ApiHqBanner,
  type ApiHqBranchInventoryItem,
  type ApiHqBranchSummary,
  type ApiHqMasterProduct,
  type ApiHqOrder,
  type ApiHqOverview,
  type ApiHqPromotion,
  type ApiHqSalesSeries,
  type ApiHqTebusMurahItem,
  type ApiHqVoucher,
} from '../lib/api';
import { normalizeProductImageUrl } from '../lib/mapping';
import { getCurrentPathname, navigatePath, parseAppRoute, pathForCmsTab } from '../lib/router';
import type { Session } from '../lib/session';
import BrandLogo from './BrandLogo';
import './cms/cms.css';
import '../styles/ops-wave4.css';
import HqBranchEditModal from './cms/HqBranchEditModal';
import HqProductsPanel from './cms/HqProductsPanel';
import HqPromotionsPanel from './cms/HqPromotionsPanel';
import HqStaffPanel from './cms/HqStaffPanel';
import SalesChart from './cms/SalesChart';
import {
  downloadCsvFile,
  formatDateShortId,
  formatDateTimeId,
  formatOperationalHours,
  formatRp,
  isSafeImageUrl,
  orderStatusBadgeClass,
  orderStatusLabel,
  resizeImageFileToDataUrl,
} from './cms/cmsUtils';

interface HqScreenProps {
  session: Session;
  onToast: (message: string) => void;
  onExit?: () => void;
}

type CmsView =
  'overview' | 'products' | 'branches' | 'add-branch' | 'promos' | 'vouchers' | 'orders' | 'staff';
type ChartRange = keyof ApiHqSalesSeries;
type OrderFilter = 'all' | 'pending' | 'preparing' | 'delivering' | 'completed' | 'cancelled';

interface EnrichedBranch extends ApiHqBranchSummary {
  provinceText: string;
  addressText: string;
  hoursText: string;
  whatsappText: string;
  deliveryFeeVal: number;
  freeShippingMinVal: number;
  latVal: number;
  lngVal: number;
}

const CITY_PRESETS: Array<{
  city: string;
  province: string;
  prefix: string;
  lat: string;
  lng: string;
}> = [
  { city: 'Jambi', province: 'Jambi', prefix: 'FG-JMB-', lat: '-1.6101', lng: '103.6131' },
  {
    city: 'Palembang',
    province: 'Sumatera Selatan',
    prefix: 'FG-PLG-',
    lat: '-2.9909',
    lng: '104.7567',
  },
  { city: 'Tangerang', province: 'Banten', prefix: 'FG-TNG-', lat: '-6.1783', lng: '106.6319' },
  { city: 'Kendal', province: 'Jawa Tengah', prefix: 'FG-KDL-', lat: '-6.9261', lng: '110.2037' },
];

const EMPTY_SERIES: ApiHqSalesSeries = {
  daily: [],
  weekly: [],
  monthly: [],
};

function defaultDateRange(): { start: string; end: string } {
  const now = new Date();
  const end = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
  return {
    start: now.toISOString().slice(0, 10),
    end: end.toISOString().slice(0, 10),
  };
}

function toIsoStart(dateStr: string): string {
  return `${dateStr}T00:00:00.000Z`;
}

function toIsoEnd(dateStr: string): string {
  return `${dateStr}T23:59:59.000Z`;
}

export default function HqScreen({ session, onToast, onExit }: HqScreenProps) {
  const [view, setView] = useState<CmsView>(() => {
    const parsed = parseAppRoute(getCurrentPathname());
    const tab = parsed.kind === 'protected' ? parsed.cmsTab : undefined;
    const validViews: readonly CmsView[] = [
      'overview',
      'branches',
      'orders',
      'products',
      'vouchers',
      'staff',
    ];
    return tab && validViews.includes(tab as CmsView) ? (tab as CmsView) : 'overview';
  });
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    navigatePath(pathForCmsTab(view), { replace: true });
  }, [view]);
  const [search, setSearch] = useState('');
  const [chartRange, setChartRange] = useState<ChartRange>('daily');

  const [overview, setOverview] = useState<ApiHqOverview | null>(null);
  const [publicBranches, setPublicBranches] = useState<ApiBranch[]>([]);
  const [banners, setBanners] = useState<ApiHqBanner[]>([]);
  const [promotions, setPromotions] = useState<ApiHqPromotion[]>([]);
  const [vouchers, setVouchers] = useState<ApiHqVoucher[]>([]);
  const [products, setProducts] = useState<ApiHqMasterProduct[]>([]);
  const [tebusItems, setTebusItems] = useState<ApiHqTebusMurahItem[]>([]);
  const [orders, setOrders] = useState<ApiHqOrder[]>([]);
  const [tickerText, setTickerText] = useState('');
  const [tickerDraft, setTickerDraft] = useState('');

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [apiNotice, setApiNotice] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  // Branch Detail state
  const [cityFilter, setCityFilter] = useState<string>('Semua');
  const [selectedBranchId, setSelectedBranchId] = useState<string | null>(null);
  const [branchInventory, setBranchInventory] = useState<ApiHqBranchInventoryItem[]>([]);
  const [branchInventoryLoading, setBranchInventoryLoading] = useState(false);
  const [branchInventoryReadOnly, setBranchInventoryReadOnly] = useState(false);
  const [branchStockSearch, setBranchStockSearch] = useState('');
  const [branchEditModalOpen, setBranchEditModalOpen] = useState(false);
  const [confirmDeleteKey, setConfirmDeleteKey] = useState<string | null>(null);
  const [editingInvId, setEditingInvId] = useState<string | null>(null);
  const [invDraftQty, setInvDraftQty] = useState('');
  const [invDraftBasePrice, setInvDraftBasePrice] = useState('');
  const [invDraftPromoPrice, setInvDraftPromoPrice] = useState('');

  // Orders & Drawer state
  const [orderBranchFilter, setOrderBranchFilter] = useState<string>('all');
  const [orderStatusFilter, setOrderStatusFilter] = useState<OrderFilter>('all');
  const [selectedOrder, setSelectedOrder] = useState<ApiHqOrder | null>(null);

  // Add Branch form state
  const [branchCode, setBranchCode] = useState('FG-JMB-03');
  const [branchName, setBranchName] = useState('');
  const [branchCity, setBranchCity] = useState('Jambi');
  const [branchProvince, setBranchProvince] = useState('Jambi');
  const [branchAddress, setBranchAddress] = useState('');
  const [branchLat, setBranchLat] = useState('-1.6101');
  const [branchLng, setBranchLng] = useState('103.6131');
  const [branchWhatsapp, setBranchWhatsapp] = useState('628117400001');
  const [branchOpenHour, setBranchOpenHour] = useState('07:00');
  const [branchCloseHour, setBranchCloseHour] = useState('21:00');
  const [branchDeliveryFee, setBranchDeliveryFee] = useState('10000');
  const [branchFreeShipMin, setBranchFreeShipMin] = useState('100000');
  const [branchCatalogSource, setBranchCatalogSource] = useState('');
  const [branchInitialOnline, setBranchInitialOnline] = useState(true);

  // Banner Editor state
  const initialDates = useMemo(() => defaultDateRange(), []);
  const [editingBannerId, setEditingBannerId] = useState<string | null>(null);
  const [bannerTitle, setBannerTitle] = useState('');
  const [bannerSubtitle, setBannerSubtitle] = useState('');
  const [bannerBadge, setBannerBadge] = useState('Semua Cabang');
  const [bannerTarget, setBannerTarget] = useState('/promo');
  const [bannerImageUrl, setBannerImageUrl] = useState('');
  const [bannerStartsAt, setBannerStartsAt] = useState(initialDates.start);
  const [bannerEndsAt, setBannerEndsAt] = useState(initialDates.end);
  const [bannerDragging, setBannerDragging] = useState(false);

  // Voucher Modal state
  const [voucherModalOpen, setVoucherModalOpen] = useState(false);
  const [editingVoucherId, setEditingVoucherId] = useState<string | null>(null);
  const [voucherMode, setVoucherMode] = useState<'promo' | 'points'>('promo');
  const [voucherCode, setVoucherCode] = useState('');
  const [voucherTitle, setVoucherTitle] = useState('');
  const [voucherDesc, setVoucherDesc] = useState('');
  const [voucherType, setVoucherType] = useState<'fixed' | 'percentage' | 'free_shipping'>('fixed');
  const [voucherValue, setVoucherValue] = useState('15000');
  const [voucherMinPurchase, setVoucherMinPurchase] = useState('100000');
  const [voucherQuota, setVoucherQuota] = useState('250');
  const [voucherPointsCost, setVoucherPointsCost] = useState('500');
  const [voucherValidUntil, setVoucherValidUntil] = useState(initialDates.end);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const loadAll = useCallback(async () => {
    const [
      overviewRes,
      branchesRes,
      bannersRes,
      promotionsRes,
      vouchersRes,
      productsRes,
      tebusRes,
    ] = await Promise.all([
      fetchHqOverview(session.token),
      fetchBranches(session.token).catch(() => ({ branches: [] as ApiBranch[] })),
      fetchHqBanners(session.token),
      fetchHqPromotions(session.token).catch(() => ({ promotions: [] as ApiHqPromotion[] })),
      fetchHqVouchers(session.token),
      fetchHqProducts(session.token),
      fetchHqTebusMurah(session.token),
    ]);

    let fetchedOrders: ApiHqOrder[] = [];
    let fetchedTicker = '';
    const missingRoutes: string[] = [];

    try {
      const ordersRes = await fetchHqOrders(session.token, undefined, 100);
      fetchedOrders = ordersRes.orders;
    } catch (error) {
      if (error instanceof ApiError && error.status === 404) {
        missingRoutes.push('ledger pesanan HQ');
      } else {
        throw error;
      }
    }

    try {
      const settingsRes = await fetchHqSettings(session.token);
      fetchedTicker = settingsRes.ticker_text;
    } catch (error) {
      if (error instanceof ApiError && error.status === 404) {
        missingRoutes.push('pengaturan running ticker');
      } else {
        throw error;
      }
    }

    return {
      overviewRes,
      branchesRes,
      bannersRes,
      promotionsRes,
      vouchersRes,
      productsRes,
      tebusRes,
      fetchedOrders,
      fetchedTicker,
      missingRoutes,
    };
  }, [session.token]);

  const applyAll = useCallback(
    (data: Awaited<ReturnType<typeof loadAll>>) => {
      setOverview(data.overviewRes);
      setPublicBranches(data.branchesRes.branches);
      setBanners([...data.bannersRes.banners].sort((a, b) => a.sort_order - b.sort_order));
      setPromotions(data.promotionsRes.promotions);
      setVouchers(data.vouchersRes.vouchers);
      setProducts(data.productsRes.products);
      setTebusItems(data.tebusRes.items);
      setOrders(data.fetchedOrders);
      setTickerText(data.fetchedTicker);
      setTickerDraft(data.fetchedTicker);
      setLoadError(null);
      if (data.missingRoutes.length > 0) {
        setApiNotice(
          `Server API belum memuat endpoint baru (${data.missingRoutes.join(', ')}). Deploy backend terbaru untuk mengaktifkan sinkronisasi penuh.`,
        );
      } else {
        setApiNotice(null);
      }
      const firstBranch = data.overviewRes.branches[0];
      if (!branchCatalogSource && firstBranch) {
        setBranchCatalogSource(firstBranch.branch_id);
      }
    },
    [branchCatalogSource],
  );

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const data = await loadAll();
      applyAll(data);
    } catch (error) {
      const msg = apiErrorMessage(error);
      setLoadError(msg);
      onToast(msg);
    } finally {
      setLoading(false);
    }
  }, [applyAll, loadAll, onToast]);

  useEffect(() => {
    let active = true;
    loadAll()
      .then((data) => {
        if (active) applyAll(data);
      })
      .catch((error: unknown) => {
        if (!active) return;
        const msg = apiErrorMessage(error);
        setLoadError(msg);
        onToast(msg);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [applyAll, loadAll, onToast]);

  useEffect(() => {
    if (view !== 'branches' || !selectedBranchId) return;
    let active = true;
    fetchHqBranchInventory(session.token, selectedBranchId)
      .then((res) => {
        if (!active) return;
        setBranchInventoryReadOnly(false);
        setBranchInventory(res.items);
      })
      .catch(async (error: unknown) => {
        if (!active) return;
        if (error instanceof ApiError && error.status === 404) {
          try {
            const fallback = await fetchBranchCatalog(session.token, selectedBranchId);
            if (!active) return;
            setBranchInventoryReadOnly(true);
            setBranchInventory(
              fallback.items.map((item) => ({
                product_id: item.product_id,
                sku: item.sku,
                name: item.name,
                category: item.category,
                unit: item.unit,
                base_price: item.base_price,
                promo_price: item.promo_price,
                stock_qty: item.stock_qty,
                is_available: item.is_available,
              })),
            );
          } catch {
            if (active) setBranchInventory([]);
          }
        } else {
          onToast(apiErrorMessage(error));
          setBranchInventory([]);
        }
      })
      .finally(() => {
        if (active) setBranchInventoryLoading(false);
      });
    return () => {
      active = false;
    };
  }, [view, selectedBranchId, session.token, onToast]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        searchInputRef.current?.focus();
      } else if (event.key === 'Escape') {
        setSelectedOrder(null);
        setVoucherModalOpen(false);
        setSidebarOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const enrichedBranches = useMemo<EnrichedBranch[]>(() => {
    const byId = new Map(publicBranches.map((item) => [item.id, item]));
    const rows = overview?.branches ?? [];
    return rows.map((row) => {
      const pub = byId.get(row.branch_id);
      return {
        ...row,
        provinceText: row.province ?? pub?.province ?? '',
        addressText: row.address ?? pub?.address ?? 'Alamat belum diisi',
        hoursText: formatOperationalHours(row.operational_hours ?? pub?.operational_hours),
        whatsappText: row.whatsapp ?? pub?.whatsapp ?? '-',
        deliveryFeeVal: row.delivery_fee ?? pub?.delivery_fee ?? 0,
        freeShippingMinVal: row.free_shipping_min ?? pub?.free_shipping_min ?? 0,
        latVal: row.latitude ?? pub?.latitude ?? 0,
        lngVal: row.longitude ?? pub?.longitude ?? 0,
      };
    });
  }, [overview?.branches, publicBranches]);

  const selectedBranch = useMemo(
    () => enrichedBranches.find((item) => item.branch_id === selectedBranchId) ?? null,
    [enrichedBranches, selectedBranchId],
  );

  const cities = useMemo(() => {
    const unique = Array.from(new Set(enrichedBranches.map((item) => item.city))).filter(Boolean);
    return ['Semua', ...unique];
  }, [enrichedBranches]);

  const query = search.trim().toLowerCase();

  const filteredBranches = useMemo(() => {
    return enrichedBranches.filter((branch) => {
      if (cityFilter !== 'Semua' && branch.city !== cityFilter) return false;
      if (!query) return true;
      return (
        branch.branch_name.toLowerCase().includes(query) ||
        branch.branch_code.toLowerCase().includes(query) ||
        branch.city.toLowerCase().includes(query)
      );
    });
  }, [enrichedBranches, cityFilter, query]);

  const branchOrders = useMemo(() => {
    if (!selectedBranchId) return [];
    return orders.filter((order) => order.branch_id === selectedBranchId);
  }, [orders, selectedBranchId]);

  const filteredBranchInventory = useMemo(() => {
    const stockQuery = (branchStockSearch || search).trim().toLowerCase();
    if (!stockQuery) return branchInventory;
    return branchInventory.filter(
      (item) =>
        item.name.toLowerCase().includes(stockQuery) ||
        item.sku.toLowerCase().includes(stockQuery) ||
        item.category.toLowerCase().includes(stockQuery),
    );
  }, [branchInventory, branchStockSearch, search]);

  const filteredOrders = useMemo(() => {
    return orders.filter((order) => {
      if (orderBranchFilter !== 'all' && order.branch_id !== orderBranchFilter) return false;
      if (orderStatusFilter !== 'all') {
        if (orderStatusFilter === 'pending') {
          if (order.order_status !== 'pending' && order.order_status !== 'confirmed') return false;
        } else if (orderStatusFilter === 'delivering') {
          if (order.order_status !== 'delivering' && order.order_status !== 'ready_pickup') {
            return false;
          }
        } else if (order.order_status !== orderStatusFilter) {
          return false;
        }
      }
      if (!query) return true;
      return (
        order.order_number.toLowerCase().includes(query) ||
        order.customer_name.toLowerCase().includes(query) ||
        order.customer_member_code.toLowerCase().includes(query) ||
        order.branch_name.toLowerCase().includes(query)
      );
    });
  }, [orders, orderBranchFilter, orderStatusFilter, query]);

  const filteredProducts = useMemo(() => {
    if (!query) return products;
    return products.filter(
      (item) =>
        item.name.toLowerCase().includes(query) ||
        item.sku.toLowerCase().includes(query) ||
        item.category.toLowerCase().includes(query),
    );
  }, [products, query]);

  const promoVouchers = useMemo(
    () =>
      vouchers.filter((item) => {
        if (item.points_cost !== null && item.points_cost > 0) return false;
        if (!query) return true;
        return item.code.toLowerCase().includes(query) || item.title.toLowerCase().includes(query);
      }),
    [vouchers, query],
  );

  const pointVouchers = useMemo(
    () =>
      vouchers.filter((item) => {
        if (!item.points_cost || item.points_cost <= 0) return false;
        if (!query) return true;
        return item.code.toLowerCase().includes(query) || item.title.toLowerCase().includes(query);
      }),
    [vouchers, query],
  );

  const pendingOrdersCount = useMemo(
    () =>
      orders.filter(
        (order) => order.order_status !== 'completed' && order.order_status !== 'cancelled',
      ).length,
    [orders],
  );

  const tebusByProductId = useMemo(
    () => new Map(tebusItems.map((item) => [item.product_id, item])),
    [tebusItems],
  );

  const totals = overview?.totals;
  const totalRevenue = totals?.gross_revenue ?? 0;
  const totalOrders = totals?.total_orders ?? orders.length;
  const totalMembers = totals?.total_members ?? 0;
  const avgOrderValue =
    totals?.avg_order_value ?? (totalOrders > 0 ? Math.round(totalRevenue / totalOrders) : 0);
  const activeSeries = (overview?.series ?? EMPTY_SERIES)[chartRange] ?? [];

  // Actions
  const openBranchDetail = (branchId: string) => {
    setSelectedBranchId(branchId);
    setBranchInventoryLoading(true);
    setBranchInventoryReadOnly(false);
    setBranchStockSearch('');
    setView('branches');
    setSidebarOpen(false);
  };

  const handleDownloadRevenueCsv = async () => {
    setBusyId('revenue-csv');
    try {
      const report = await fetchHqRevenueCsv(session.token);
      downloadCsvFile(report.filename, report.csv);
      onToast(`Rekap omzet nasional diunduh (${report.summary.total_orders} pesanan).`);
    } catch (error) {
      onToast(apiErrorMessage(error));
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleBranchOnline = async (branch: EnrichedBranch) => {
    setBusyId(`online-${branch.branch_id}`);
    try {
      const res = await updateHqBranchOnlineStatus(
        session.token,
        branch.branch_id,
        !branch.is_online_open,
      );
      setOverview((prev) =>
        prev
          ? {
              ...prev,
              branches: prev.branches.map((item) =>
                item.branch_id === branch.branch_id
                  ? { ...item, is_online_open: res.branch.is_online_open }
                  : item,
              ),
            }
          : prev,
      );
      onToast(
        `${branch.branch_name}: layanan online ${res.branch.is_online_open ? 'dibuka' : 'ditutup'}.`,
      );
    } catch (error) {
      onToast(apiErrorMessage(error));
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleBranchStock = async (item: ApiHqBranchInventoryItem) => {
    if (!selectedBranchId || branchInventoryReadOnly) return;
    setBusyId(`inv-${item.product_id}`);
    try {
      const res = await updateHqBranchInventory(session.token, selectedBranchId, item.product_id, {
        is_available: !item.is_available,
      });
      setBranchInventory((prev) =>
        prev.map((row) => (row.product_id === item.product_id ? res.item : row)),
      );
      onToast(`${item.name} ditandai ${res.item.is_available ? 'Tersedia' : 'Stok Habis'}.`);
    } catch (error) {
      onToast(apiErrorMessage(error));
    } finally {
      setBusyId(null);
    }
  };

  const handleUpdateOrderStatus = async (
    order: ApiHqOrder,
    status: 'preparing' | 'delivering' | 'ready_pickup' | 'completed' | 'cancelled',
  ) => {
    setBusyId(`ord-${order.id}`);
    try {
      const res = await updateHqOrderStatus(session.token, order.id, status);
      setOrders((prev) => prev.map((item) => (item.id === order.id ? res.order : item)));
      setSelectedOrder((prev) => (prev?.id === order.id ? res.order : prev));
      onToast(`Status pesanan ${order.order_number} diperbarui ke ${orderStatusLabel(status)}.`);
    } catch (error) {
      onToast(apiErrorMessage(error));
    } finally {
      setBusyId(null);
    }
  };

  // Add Branch Validation & Submit
  const normalizedBranchCode = branchCode.trim().toUpperCase();
  const branchCodeUnique =
    normalizedBranchCode.length >= 3 &&
    !enrichedBranches.some((item) => item.branch_code.toUpperCase() === normalizedBranchCode);
  const parsedLat = Number.parseFloat(branchLat);
  const parsedLng = Number.parseFloat(branchLng);
  const parsedFee = Number.parseInt(branchDeliveryFee, 10);
  const parsedFreeMin = Number.parseInt(branchFreeShipMin, 10);

  const branchChecks = [
    { label: 'Kode cabang unik (minimal 3 karakter)', ok: branchCodeUnique },
    { label: 'Nama gerai diisi (minimal 3 karakter)', ok: branchName.trim().length >= 3 },
    {
      label: 'Kota & provinsi lengkap',
      ok: branchCity.trim().length >= 2 && branchProvince.trim().length >= 2,
    },
    { label: 'Alamat lengkap diisi (minimal 8 karakter)', ok: branchAddress.trim().length >= 8 },
    {
      label: 'Koordinat GPS valid',
      ok:
        Number.isFinite(parsedLat) &&
        parsedLat >= -90 &&
        parsedLat <= 90 &&
        Number.isFinite(parsedLng) &&
        parsedLng >= -180 &&
        parsedLng <= 180,
    },
    {
      label: 'Ongkir & minimal gratis ongkir valid',
      ok:
        Number.isFinite(parsedFee) &&
        parsedFee >= 0 &&
        Number.isFinite(parsedFreeMin) &&
        parsedFreeMin >= 0,
    },
  ];
  const branchFormReady = branchChecks.every((item) => item.ok);

  const handleApplyCityPreset = (preset: (typeof CITY_PRESETS)[number]) => {
    setBranchCity(preset.city);
    setBranchProvince(preset.province);
    setBranchLat(preset.lat);
    setBranchLng(preset.lng);
    const countInCity = enrichedBranches.filter(
      (item) => item.city.toLowerCase() === preset.city.toLowerCase(),
    ).length;
    setBranchCode(`${preset.prefix}${String(countInCity + 1).padStart(2, '0')}`);
  };

  const handleCreateBranch = async (event: FormEvent) => {
    event.preventDefault();
    if (!branchFormReady) {
      onToast('Lengkapi seluruh checklist aktivasi cabang terlebih dahulu.');
      return;
    }
    setBusyId('create-branch');
    try {
      const res = await createHqBranch(session.token, {
        branch_code: normalizedBranchCode,
        name: branchName.trim(),
        city: branchCity.trim(),
        province: branchProvince.trim(),
        address: branchAddress.trim(),
        latitude: parsedLat,
        longitude: parsedLng,
        delivery_fee: parsedFee,
        free_shipping_min: parsedFreeMin,
        whatsapp: branchWhatsapp.trim() || null,
        operational_hours: { open: branchOpenHour, close: branchCloseHour },
        is_online_open: branchInitialOnline,
        catalog_source_branch_id: branchCatalogSource || null,
      });
      onToast(`Cabang ${res.branch.branch_name} berhasil disimpan ke database.`);
      setBranchName('');
      setBranchAddress('');
      await refresh();
      openBranchDetail(res.branch.branch_id);
    } catch (error) {
      onToast(apiErrorMessage(error));
    } finally {
      setBusyId(null);
    }
  };

  // Banner Upload & CRUD
  const handleBannerFile = async (file: File) => {
    try {
      const dataUrl = await resizeImageFileToDataUrl(file);
      setBannerImageUrl(dataUrl);
      onToast('Gambar banner siap diterbitkan.');
    } catch (error) {
      onToast(error instanceof Error ? error.message : 'Gagal memproses gambar.');
    }
  };

  const handleBannerDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setBannerDragging(false);
    const file = event.dataTransfer.files?.[0];
    if (file) void handleBannerFile(file);
  };

  const resetBannerForm = () => {
    setEditingBannerId(null);
    setBannerTitle('');
    setBannerSubtitle('');
    setBannerBadge('Semua Cabang');
    setBannerTarget('/promo');
    setBannerImageUrl('');
    const dates = defaultDateRange();
    setBannerStartsAt(dates.start);
    setBannerEndsAt(dates.end);
  };

  const startEditBanner = (banner: ApiHqBanner) => {
    setEditingBannerId(banner.id);
    setBannerTitle(banner.title);
    setBannerSubtitle(banner.subtitle);
    setBannerBadge(banner.badge || 'Semua Cabang');
    setBannerTarget(banner.target_path || '/promo');
    setBannerImageUrl(normalizeProductImageUrl(banner.image_url));
    setBannerStartsAt(banner.starts_at.slice(0, 10));
    setBannerEndsAt(banner.ends_at.slice(0, 10));
  };

  const handleSaveBanner = async (event: FormEvent) => {
    event.preventDefault();
    if (bannerTitle.trim().length < 2) {
      onToast('Judul banner wajib diisi minimal 2 karakter.');
      return;
    }
    const imageToSave = bannerImageUrl.trim() || '/assets/banners/banner-fresh-harga-super.jpg';
    if (!isSafeImageUrl(imageToSave)) {
      onToast('URL atau gambar banner tidak valid. Gunakan gambar PNG/JPG/WebP atau tautan HTTPS.');
      return;
    }

    const existing = editingBannerId
      ? banners.find((item) => item.id === editingBannerId)
      : undefined;

    setBusyId('save-banner');
    try {
      const res = await upsertHqBanner(
        session.token,
        {
          title: bannerTitle.trim(),
          subtitle: bannerSubtitle.trim(),
          badge: bannerBadge.trim() || 'Promo',
          image_url: imageToSave,
          target_path: bannerTarget.trim() || '/promo',
          starts_at: toIsoStart(bannerStartsAt),
          ends_at: toIsoEnd(bannerEndsAt),
          sort_order: existing ? existing.sort_order : banners.length + 1,
          is_active: existing ? existing.is_active : true,
        },
        editingBannerId ?? undefined,
      );
      setBanners((prev) => {
        const next = editingBannerId
          ? prev.map((item) => (item.id === editingBannerId ? res.banner : item))
          : [...prev, res.banner];
        return next.sort((a, b) => a.sort_order - b.sort_order);
      });
      onToast(editingBannerId ? 'Perubahan banner disimpan.' : 'Banner baru berhasil diterbitkan.');
      resetBannerForm();
    } catch (error) {
      onToast(apiErrorMessage(error));
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleBannerActive = async (banner: ApiHqBanner) => {
    setBusyId(`banner-${banner.id}`);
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
      onToast(`Banner "${banner.title}" ${res.banner.is_active ? 'ditayangkan' : 'dijeda'}.`);
    } catch (error) {
      onToast(apiErrorMessage(error));
    } finally {
      setBusyId(null);
    }
  };

  const handleMoveBanner = async (index: number, direction: -1 | 1) => {
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= banners.length) return;
    const current = banners[index];
    const neighbor = banners[targetIdx];
    if (!current || !neighbor) return;
    setBusyId(`move-${current.id}`);
    try {
      const [resA, resB] = await Promise.all([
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
            sort_order:
              neighbor.sort_order === current.sort_order ? targetIdx + 1 : neighbor.sort_order,
            is_active: current.is_active,
          },
          current.id,
        ),
        upsertHqBanner(
          session.token,
          {
            title: neighbor.title,
            subtitle: neighbor.subtitle,
            badge: neighbor.badge,
            image_url: neighbor.image_url,
            target_path: neighbor.target_path,
            starts_at: neighbor.starts_at,
            ends_at: neighbor.ends_at,
            sort_order: current.sort_order === neighbor.sort_order ? index + 1 : current.sort_order,
            is_active: neighbor.is_active,
          },
          neighbor.id,
        ),
      ]);
      setBanners((prev) =>
        prev
          .map((item) =>
            item.id === resA.banner.id
              ? resA.banner
              : item.id === resB.banner.id
                ? resB.banner
                : item,
          )
          .sort((a, b) => a.sort_order - b.sort_order),
      );
      onToast('Urutan carousel banner diperbarui.');
    } catch (error) {
      onToast(apiErrorMessage(error));
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteBanner = async (banner: ApiHqBanner) => {
    setBusyId(`del-${banner.id}`);
    try {
      await deleteHqBanner(session.token, banner.id);
      setBanners((prev) => prev.filter((item) => item.id !== banner.id));
      if (editingBannerId === banner.id) resetBannerForm();
      onToast(`Banner "${banner.title}" dihapus.`);
    } catch (error) {
      onToast(apiErrorMessage(error));
    } finally {
      setBusyId(null);
    }
  };

  const handleSaveTicker = async (event: FormEvent) => {
    event.preventDefault();
    setBusyId('save-ticker');
    try {
      const res = await updateHqSettings(session.token, tickerDraft.trim());
      setTickerText(res.ticker_text);
      setTickerDraft(res.ticker_text);
      onToast('Teks running ticker etalase disimpan.');
    } catch (error) {
      onToast(apiErrorMessage(error));
    } finally {
      setBusyId(null);
    }
  };

  // Harga Super & Tebus Murah toggles
  const handleToggleHargaSuper = async (product: ApiHqMasterProduct) => {
    const currentlyPromo =
      product.min_promo_price !== null && product.min_promo_price < product.min_base_price;
    const nextPromo = currentlyPromo
      ? null
      : Math.max(500, Math.round((product.min_base_price * 0.9) / 500) * 500);
    setBusyId(`super-${product.id}`);
    try {
      const res = await upsertHqProduct(
        session.token,
        {
          sku: product.sku,
          name: product.name,
          category: product.category,
          unit: product.unit,
          description: product.description,
          image_url: normalizeProductImageUrl(product.image_url, product.sku),
          is_tebus_murah: product.is_tebus_murah,
          tebus_murah_min_spend: product.tebus_murah_min_spend,
          base_price: product.min_base_price,
          promo_price: nextPromo,
        },
        product.id,
      );
      setProducts((prev) => prev.map((item) => (item.id === product.id ? res.product : item)));
      onToast(
        nextPromo !== null
          ? `${product.name} masuk Harga Super (${formatRp(nextPromo)}).`
          : `${product.name} dilepas dari Harga Super.`,
      );
    } catch (error) {
      onToast(apiErrorMessage(error));
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleTebusMurah = async (product: ApiHqMasterProduct) => {
    const nextActive = !product.is_tebus_murah;
    const minSpend = product.tebus_murah_min_spend ?? 100_000;
    const specialPrice = Math.max(
      1_000,
      Math.round(((product.min_promo_price ?? product.min_base_price) * 0.85) / 500) * 500,
    );
    setBusyId(`tebus-${product.id}`);
    try {
      const existingTebus = tebusByProductId.get(product.id);
      const prodRes = await upsertHqProduct(
        session.token,
        {
          sku: product.sku,
          name: product.name,
          category: product.category,
          unit: product.unit,
          description: product.description,
          image_url: normalizeProductImageUrl(product.image_url, product.sku),
          is_tebus_murah: nextActive,
          tebus_murah_min_spend: nextActive ? minSpend : null,
        },
        product.id,
      );
      if (nextActive) {
        const tebusRes = await upsertHqTebusMurah(session.token, {
          product_id: product.id,
          branch_id: null,
          required_min_spend: minSpend,
          special_price: existingTebus?.special_price ?? specialPrice,
          is_active: true,
        });
        setTebusItems((prev) => {
          const exists = prev.some((item) => item.id === tebusRes.item.id);
          return exists
            ? prev.map((item) => (item.id === tebusRes.item.id ? tebusRes.item : item))
            : [...prev, tebusRes.item];
        });
      } else if (existingTebus) {
        await deleteHqTebusMurah(session.token, existingTebus.id);
        setTebusItems((prev) => prev.filter((item) => item.id !== existingTebus.id));
      }
      setProducts((prev) => prev.map((item) => (item.id === product.id ? prodRes.product : item)));
      onToast(
        nextActive
          ? `${product.name} aktif di rak Tebus Murah.`
          : `${product.name} dinonaktifkan dari Tebus Murah.`,
      );
    } catch (error) {
      onToast(apiErrorMessage(error));
    } finally {
      setBusyId(null);
    }
  };

  // Vouchers & Points CRUD
  const openCreateVoucher = (mode: 'promo' | 'points') => {
    setEditingVoucherId(null);
    setVoucherMode(mode);
    setVoucherCode('');
    setVoucherTitle('');
    setVoucherDesc('');
    setVoucherType('fixed');
    setVoucherValue('15000');
    setVoucherMinPurchase('100000');
    setVoucherQuota('250');
    setVoucherPointsCost('500');
    setVoucherValidUntil(defaultDateRange().end);
    setVoucherModalOpen(true);
  };

  const openEditVoucher = (voucher: ApiHqVoucher) => {
    setEditingVoucherId(voucher.id);
    setVoucherMode((voucher.points_cost ?? 0) > 0 ? 'points' : 'promo');
    setVoucherCode(voucher.code);
    setVoucherTitle(voucher.title);
    setVoucherDesc(voucher.description);
    setVoucherType(
      voucher.discount_type === 'percentage' || voucher.discount_type === 'free_shipping'
        ? voucher.discount_type
        : 'fixed',
    );
    setVoucherValue(String(voucher.discount_value));
    setVoucherMinPurchase(String(voucher.min_purchase));
    setVoucherQuota(String(voucher.quota));
    setVoucherPointsCost(String(voucher.points_cost ?? 500));
    setVoucherValidUntil(voucher.valid_until.slice(0, 10));
    setVoucherModalOpen(true);
  };

  const handleDeleteVoucher = async (voucher: ApiHqVoucher) => {
    setConfirmDeleteKey(null);
    setBusyId(`vch-del-${voucher.id}`);
    try {
      const res = await deleteHqVoucher(session.token, voucher.id);
      if (res.archived) {
        setVouchers((prev) =>
          prev.map((item) => (item.id === voucher.id ? { ...item, is_active: false } : item)),
        );
        onToast(`Voucher ${voucher.code} dinonaktifkan (sudah pernah dipakai pada pesanan).`);
      } else {
        setVouchers((prev) => prev.filter((item) => item.id !== voucher.id));
        onToast(`Voucher ${voucher.code} dihapus permanen.`);
      }
    } catch (error) {
      onToast(apiErrorMessage(error));
    } finally {
      setBusyId(null);
    }
  };

  const handleSaveBranchInventoryItem = async (item: ApiHqBranchInventoryItem) => {
    if (!selectedBranch) return;
    const qty = Number.parseInt(invDraftQty, 10);
    const basePrice = Number.parseInt(invDraftBasePrice, 10);
    const promoRaw = invDraftPromoPrice.trim();
    const promoPrice = promoRaw ? Number.parseInt(promoRaw, 10) : null;
    if (!Number.isFinite(qty) || qty < 0) {
      onToast('Stok harus angka >= 0.');
      return;
    }
    if (!Number.isFinite(basePrice) || basePrice <= 0) {
      onToast('Harga dasar harus > 0.');
      return;
    }
    if (
      promoPrice !== null &&
      (!Number.isFinite(promoPrice) || promoPrice <= 0 || promoPrice >= basePrice)
    ) {
      onToast('Harga promo harus lebih rendah dari harga dasar.');
      return;
    }

    setBusyId(`inv-${item.product_id}`);
    try {
      const res = await updateHqBranchInventory(
        session.token,
        selectedBranch.branch_id,
        item.product_id,
        {
          stock_qty: qty,
          is_available: qty > 0 ? item.is_available : false,
          base_price: basePrice,
          promo_price: promoPrice,
        },
      );
      setBranchInventory((prev) =>
        prev.map((row) => (row.product_id === item.product_id ? res.item : row)),
      );
      setEditingInvId(null);
      onToast(`Stok & harga ${item.name} di ${selectedBranch.branch_name} diperbarui.`);
    } catch (error) {
      onToast(apiErrorMessage(error));
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteBranch = async (branch: EnrichedBranch) => {
    setConfirmDeleteKey(null);
    setBusyId(`del-branch-${branch.branch_id}`);
    try {
      const res = await deleteHqBranch(session.token, branch.branch_id);
      onToast(
        res.archived
          ? `Cabang ${branch.branch_name} dinonaktifkan (riwayat pesanan tetap terjaga).`
          : `Cabang ${branch.branch_name} dihapus permanen.`,
      );
      setSelectedBranchId(null);
      await refresh();
    } catch (error) {
      onToast(apiErrorMessage(error));
    } finally {
      setBusyId(null);
    }
  };

  const handleCreateVoucher = async (event: FormEvent) => {
    event.preventDefault();
    const code = voucherCode.trim().toUpperCase();
    if (code.length < 3 || voucherTitle.trim().length < 3) {
      onToast('Kode dan judul voucher minimal 3 karakter.');
      return;
    }
    const parsedVal = Number.parseInt(voucherValue, 10) || 0;
    const parsedMin = Number.parseInt(voucherMinPurchase, 10) || 0;
    const parsedQuota = Math.max(1, Number.parseInt(voucherQuota, 10) || 1);
    const parsedPoints =
      voucherMode === 'points' ? Math.max(1, Number.parseInt(voucherPointsCost, 10) || 100) : null;

    setBusyId('create-voucher');
    try {
      const res = await upsertHqVoucher(
        session.token,
        {
          code,
          title: voucherTitle.trim(),
          description: voucherDesc.trim() || `Potongan belanja untuk kode ${code}`,
          discount_type: voucherType,
          discount_value: voucherType === 'free_shipping' ? 0 : parsedVal,
          min_purchase: parsedMin,
          quota: parsedQuota,
          points_cost: parsedPoints,
          valid_until: toIsoEnd(voucherValidUntil),
          is_active: true,
        },
        editingVoucherId ?? undefined,
      );
      setVouchers((prev) =>
        editingVoucherId
          ? prev.map((v) => (v.id === editingVoucherId ? res.voucher : v))
          : [res.voucher, ...prev],
      );
      setVoucherModalOpen(false);
      setEditingVoucherId(null);
      onToast(
        editingVoucherId
          ? `Voucher ${res.voucher.code} berhasil diperbarui.`
          : `Voucher ${res.voucher.code} berhasil dibuat.`,
      );
    } catch (error) {
      onToast(apiErrorMessage(error));
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleVoucher = async (voucher: ApiHqVoucher) => {
    setBusyId(`vch-${voucher.id}`);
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
      setVouchers((prev) => prev.map((item) => (item.id === voucher.id ? res.voucher : item)));
      onToast(`Voucher ${voucher.code} ${res.voucher.is_active ? 'diaktifkan' : 'dinonaktifkan'}.`);
    } catch (error) {
      onToast(apiErrorMessage(error));
    } finally {
      setBusyId(null);
    }
  };

  const handleCopyCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(code);
      onToast(`Kode ${code} disalin ke papan klip.`);
      window.setTimeout(() => {
        setCopiedCode((prev) => (prev === code ? null : prev));
      }, 1800);
    } catch {
      onToast(`Salin kode secara manual: ${code}`);
    }
  };

  const navItems: Array<{
    id: CmsView;
    label: string;
    icon: typeof LayoutDashboard;
    badge?: number;
  }> = [
    { id: 'overview', label: 'Ringkasan', icon: LayoutDashboard },
    { id: 'products', label: 'Produk Master', icon: Package, badge: products.length },
    { id: 'branches', label: 'Detail Cabang', icon: Building2, badge: enrichedBranches.length },
    { id: 'add-branch', label: 'Tambah Cabang', icon: PlusCircle },
    {
      id: 'promos',
      label: 'Promosi & Banner',
      icon: Megaphone,
      badge: banners.length + promotions.length,
    },
    { id: 'vouchers', label: 'Voucher & Poin', icon: Ticket, badge: vouchers.length },
    { id: 'orders', label: 'Pesanan & Stok', icon: ClipboardList, badge: pendingOrdersCount },
    { id: 'staff', label: 'Staf & Kurir', icon: Users },
  ];

  const pageMeta: Record<CmsView, { title: string; subtitle: string }> = {
    overview: {
      title: 'Ringkasan Operasional HQ',
      subtitle:
        'Performa penjualan omnichannel, jumlah pesanan, dan status cabang secara langsung.',
    },
    products: {
      title: 'Manajemen Produk Master',
      subtitle:
        'Tambah, edit, atau hapus SKU katalog beserta harga dasar, harga promo, dan Tebus Murah.',
    },
    branches: {
      title: selectedBranch ? selectedBranch.branch_name : 'Direktori & Detail Cabang',
      subtitle: selectedBranch
        ? `${selectedBranch.branch_code} · ${selectedBranch.city} · Jam operasional ${selectedBranch.hoursText}`
        : 'Pilih cabang untuk memeriksa antrean pesanan lokal, status online, dan ketersediaan stok.',
    },
    'add-branch': {
      title: 'Tambah Cabang Baru',
      subtitle:
        'Daftarkan gerai Fresh Swalayan baru ke PostgreSQL lengkap dengan salinan katalog awal.',
    },
    promos: {
      title: 'Promosi & Banner Etalase',
      subtitle: 'Kelola hero banner, teks ticker berjalan, Harga Super, dan rak Tebus Murah.',
    },
    vouchers: {
      title: 'Voucher & Katalog Fresh Poin',
      subtitle:
        'Pantau kuota penukaran voucher promo dan hadiah tukar poin member secara langsung.',
    },
    orders: {
      title: 'Ledger Pesanan Omnichannel',
      subtitle: 'Pantau seluruh transaksi lintas cabang dan perbarui status pemenuhan pesanan.',
    },
    staff: {
      title: 'Manajemen Staf & Kurir',
      subtitle:
        'Kelola akun Admin Cabang, Kurir penerima pesanan, dan Admin Pusat HQ beserta cabang tugasnya.',
    },
  };

  const safePreviewImage = isSafeImageUrl(bannerImageUrl) ? bannerImageUrl : '';

  return (
    <div className="cms-shell">
      {sidebarOpen ? (
        <div className="cms-backdrop" onClick={() => setSidebarOpen(false)} aria-hidden="true" />
      ) : null}

      <aside
        className={`cms-sidebar${sidebarOpen ? ' is-open' : ''}`}
        aria-label="Navigasi CMS Admin"
      >
        <div className="cms-sidebar-top">
          <div className="cms-brand-row">
            <div className="cms-brand">
              <div className="cms-brand-icon cms-brand-icon--logo">
                <BrandLogo variant="mark" size="sm" />
              </div>
              <div>
                <div className="cms-brand-title">Fresh Swalayan</div>
                <div className="cms-brand-sub">CMS Admin Pusat</div>
              </div>
            </div>
            <button
              type="button"
              className="cms-close-mobile"
              onClick={() => setSidebarOpen(false)}
              aria-label="Tutup menu"
            >
              <X size={18} strokeWidth={1.75} />
            </button>
          </div>

          <nav>
            <div className="cms-nav-heading">Manajemen</div>
            <ul className="cms-nav-list">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = view === item.id;
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      className={`cms-nav-btn${active ? ' is-active' : ''}`}
                      onClick={() => {
                        setView(item.id);
                        if (item.id !== 'branches') setSelectedBranchId(null);
                        setSidebarOpen(false);
                      }}
                    >
                      <span className="cms-nav-btn-label">
                        <Icon size={16} strokeWidth={1.75} aria-hidden="true" />
                        <span>{item.label}</span>
                      </span>
                      {typeof item.badge === 'number' && item.badge > 0 ? (
                        <span className="cms-nav-badge">{item.badge}</span>
                      ) : null}
                    </button>
                  </li>
                );
              })}
            </ul>
          </nav>
        </div>

        <div className="cms-sidebar-foot">
          <div className="cms-db-row">
            <span className="cms-sub-text">PostgreSQL API</span>
            <span
              className={`cms-db-pill${loading ? ' is-loading' : loadError ? ' is-error' : ''}`}
            >
              <span className="cms-db-dot" aria-hidden="true" />
              {loading ? 'Memuat' : loadError ? 'Gangguan' : 'Terhubung'}
            </span>
          </div>
          <div className="cms-db-meta">
            <span>{session.member.name}</span>
            <span>HQ</span>
          </div>
          {onExit ? (
            <button type="button" className="cms-logout-btn" onClick={onExit}>
              <LogOut size={14} strokeWidth={1.75} aria-hidden="true" />
              Keluar
            </button>
          ) : null}
        </div>
      </aside>

      <main className="cms-main">
        <div className="cms-container">
          <header className="cms-topbar">
            <div className="cms-topbar-left">
              <button
                type="button"
                className="cms-menu-btn"
                onClick={() => setSidebarOpen(true)}
                aria-label="Buka navigasi"
              >
                <Menu size={18} strokeWidth={1.75} />
              </button>
              <div>
                <h1 className="cms-title">{pageMeta[view].title}</h1>
                <p className="cms-subtitle">{pageMeta[view].subtitle}</p>
              </div>
            </div>

            <div className="cms-topbar-actions">
              <div className="cms-search-wrap">
                <Search
                  size={15}
                  strokeWidth={1.75}
                  className="cms-search-ico"
                  aria-hidden="true"
                />
                <input
                  ref={searchInputRef}
                  type="search"
                  className="cms-search-input"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Cari cabang, pesanan, voucher, SKU..."
                  aria-label="Pencarian CMS"
                />
                <span className="cms-kbd" aria-hidden="true">
                  ⌘K
                </span>
              </div>

              <button
                type="button"
                className="cms-btn-outline cms-btn-white"
                onClick={() => void handleDownloadRevenueCsv()}
                disabled={busyId === 'revenue-csv'}
              >
                <Download size={14} strokeWidth={1.75} aria-hidden="true" />
                Unduh CSV
              </button>

              <button
                type="button"
                className="cms-icon-btn"
                onClick={() => void refresh()}
                disabled={loading}
                aria-label="Muat ulang data HQ"
                title="Muat ulang data HQ"
              >
                <RefreshCw
                  size={15}
                  strokeWidth={1.75}
                  className={loading ? 'cms-spin' : undefined}
                />
              </button>
            </div>
          </header>

          {loadError ? (
            <div className="cms-notice" role="status">
              <div className="cms-notice-text">
                <span className="cms-notice-dot" aria-hidden="true" />
                <span>{loadError}</span>
              </div>
              <button type="button" className="cms-btn-outline" onClick={() => void refresh()}>
                Muat ulang
              </button>
            </div>
          ) : null}

          {apiNotice && !loadError ? (
            <div className="cms-notice" role="status">
              <div className="cms-notice-text">
                <span className="cms-notice-dot" aria-hidden="true" />
                <span>{apiNotice}</span>
              </div>
            </div>
          ) : null}

          {/* VIEW 1: RINGKASAN */}
          {view === 'overview' ? (
            <>
              <section className="cms-kpi-grid" aria-label="Ringkasan performa utama">
                <div className="cms-kpi-card">
                  <div className="cms-kpi-label">Total penjualan</div>
                  <div className="cms-kpi-val">{formatRp(totalRevenue)}</div>
                  <div className="cms-kpi-sub is-muted">
                    Akumulasi omzet dari {totals?.active_branches ?? enrichedBranches.length} cabang
                    aktif
                  </div>
                </div>
                <div className="cms-kpi-card">
                  <div className="cms-kpi-label">Jumlah pesanan</div>
                  <div className="cms-kpi-val">{totalOrders.toLocaleString('id-ID')}</div>
                  <div className="cms-kpi-sub">
                    {pendingOrdersCount > 0
                      ? `${pendingOrdersCount} pesanan masih berjalan`
                      : 'Seluruh pesanan tercatat selesai'}
                  </div>
                </div>
                <div className="cms-kpi-card">
                  <div className="cms-kpi-label">Member aktif</div>
                  <div className="cms-kpi-val">{totalMembers.toLocaleString('id-ID')}</div>
                  <div className="cms-kpi-sub is-muted">Terdaftar di database member</div>
                </div>
                <div className="cms-kpi-card">
                  <div className="cms-kpi-label">Rata-rata belanja</div>
                  <div className="cms-kpi-val">{formatRp(avgOrderValue)}</div>
                  <div className="cms-kpi-sub is-muted">
                    {totals?.online_open_branches ?? 0} cabang sedang buka online
                  </div>
                </div>
              </section>

              <section className="cms-section cms-card">
                <div className="cms-head-row">
                  <div>
                    <h2 className="cms-h2">Ringkasan penjualan</h2>
                    <p className="cms-desc">
                      Tren omzet bersih (tidak termasuk pesanan dibatalkan) berdasarkan data
                      PostgreSQL.
                    </p>
                  </div>
                  <div className="cms-row-wrap">
                    <div className="cms-chart-legend">
                      <span className="cms-legend-item">
                        <span className="cms-legend-line" aria-hidden="true" />
                        Periode ini
                      </span>
                      <span className="cms-legend-item">
                        <span className="cms-legend-line is-prev" aria-hidden="true" />
                        Periode lalu
                      </span>
                    </div>
                    <div className="cms-seg" role="tablist" aria-label="Rentang waktu grafik">
                      {(
                        [
                          ['daily', 'Harian'],
                          ['weekly', 'Mingguan'],
                          ['monthly', 'Bulanan'],
                        ] as const
                      ).map(([key, label]) => (
                        <button
                          key={key}
                          type="button"
                          role="tab"
                          aria-selected={chartRange === key}
                          className={`cms-seg-btn${chartRange === key ? ' is-active' : ''}`}
                          onClick={() => setChartRange(key)}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
                {loading ? (
                  <div className="cms-empty">Memuat tren penjualan...</div>
                ) : (
                  <SalesChart points={activeSeries} />
                )}
              </section>

              <section className="cms-section cms-card">
                <div className="cms-head-row">
                  <div>
                    <h2 className="cms-h2">Performa per cabang</h2>
                    <p className="cms-desc">
                      Klik salah satu baris cabang untuk membuka detail antrean pesanan dan stok
                      lokal.
                    </p>
                  </div>
                  <button
                    type="button"
                    className="cms-btn-primary cms-btn-sm"
                    onClick={() => setView('add-branch')}
                  >
                    <Plus size={14} strokeWidth={1.75} aria-hidden="true" />
                    Tambah cabang
                  </button>
                </div>

                {loading ? (
                  <div className="cms-empty">Memuat data cabang...</div>
                ) : filteredBranches.length === 0 ? (
                  <div className="cms-empty">
                    Belum ada cabang yang cocok dengan pencarian Anda.
                  </div>
                ) : (
                  <div className="cms-table-wrap">
                    <table className="cms-table">
                      <thead>
                        <tr>
                          <th>Cabang</th>
                          <th>Kota</th>
                          <th className="cms-right">Pesanan</th>
                          <th className="cms-right">Stok Habis</th>
                          <th className="cms-right">Penjualan</th>
                          <th>Layanan Online</th>
                          <th className="cms-right">Aksi</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredBranches.map((branch) => (
                          <tr
                            key={branch.branch_id}
                            className="is-clickable"
                            onClick={() => openBranchDetail(branch.branch_id)}
                          >
                            <td>
                              <div className="cms-cell-title">{branch.branch_name}</div>
                              <div className="cms-cell-sub cms-mono">{branch.branch_code}</div>
                            </td>
                            <td>{branch.city}</td>
                            <td className="cms-right cms-tabular">
                              {branch.orders_count.toLocaleString('id-ID')}
                            </td>
                            <td className="cms-right cms-tabular">
                              {branch.out_of_stock_count} / {branch.total_products}
                            </td>
                            <td className="cms-right cms-tabular">
                              <strong>{formatRp(branch.gross_revenue)}</strong>
                            </td>
                            <td>
                              <span
                                className={`cms-online-pill${branch.is_online_open ? '' : ' is-closed'}`}
                              >
                                <span className="cms-online-dot" aria-hidden="true" />
                                {branch.is_online_open ? 'Buka' : 'Tutup'}
                              </span>
                            </td>
                            <td className="cms-right">
                              <span className="cms-row-cta">
                                Detail
                                <ArrowRight size={13} strokeWidth={1.75} aria-hidden="true" />
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            </>
          ) : null}

          {/* VIEW 2: DETAIL CABANG (DIRECTORY + SUB-PAGE) */}
          {view === 'branches' ? (
            selectedBranch ? (
              <div className="cms-section cms-stack">
                <div className="cms-breadcrumb-row">
                  <div className="cms-breadcrumb">
                    <button type="button" onClick={() => setSelectedBranchId(null)}>
                      Semua Cabang
                    </button>
                    <span>/</span>
                    <strong>{selectedBranch.branch_name}</strong>
                  </div>
                  <button
                    type="button"
                    className="cms-btn-outline cms-btn-white"
                    onClick={() => setSelectedBranchId(null)}
                  >
                    <ArrowLeft size={14} strokeWidth={1.75} aria-hidden="true" />
                    Kembali ke daftar
                  </button>
                </div>

                <div className="cms-identity-bar">
                  <div className="cms-col" style={{ gap: 6 }}>
                    <div className="cms-row-wrap">
                      <span className="cms-code-chip">{selectedBranch.branch_code}</span>
                      <span
                        className={`cms-online-pill${selectedBranch.is_online_open ? '' : ' is-closed'}`}
                      >
                        <span className="cms-online-dot" aria-hidden="true" />
                        {selectedBranch.is_online_open
                          ? 'Layanan Online Buka'
                          : 'Layanan Online Tutup'}
                      </span>
                    </div>
                    <div className="cms-cell-title" style={{ fontSize: 17 }}>
                      {selectedBranch.branch_name}
                    </div>
                    <div className="cms-sub-text">
                      <MapPin
                        size={12}
                        strokeWidth={1.75}
                        style={{ marginRight: 4, verticalAlign: -2 }}
                        aria-hidden="true"
                      />
                      {selectedBranch.addressText} ({selectedBranch.city}
                      {selectedBranch.provinceText ? `, ${selectedBranch.provinceText}` : ''})
                    </div>
                    <div className="cms-row-wrap">
                      <span className="cms-stat-chip">Jam buka: {selectedBranch.hoursText}</span>
                      <span className="cms-stat-chip">WhatsApp: {selectedBranch.whatsappText}</span>
                      <span className="cms-stat-chip cms-tabular">
                        Ongkir: {formatRp(selectedBranch.deliveryFeeVal)} (Gratis min.{' '}
                        {formatRp(selectedBranch.freeShippingMinVal)})
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    className={
                      selectedBranch.is_online_open
                        ? 'cms-btn-outline cms-btn-white'
                        : 'cms-btn-primary cms-btn-sm'
                    }
                    disabled={busyId === `online-${selectedBranch.branch_id}`}
                    onClick={() => void handleToggleBranchOnline(selectedBranch)}
                  >
                    <Power size={14} strokeWidth={1.75} aria-hidden="true" />
                    {selectedBranch.is_online_open ? 'Tutup Layanan Online' : 'Buka Layanan Online'}
                  </button>
                  <button
                    type="button"
                    className="cms-btn-outline cms-btn-sm"
                    onClick={() => setBranchEditModalOpen(true)}
                  >
                    <Edit3 size={14} strokeWidth={1.75} aria-hidden="true" />
                    Edit Cabang
                  </button>
                  {confirmDeleteKey === `branch-${selectedBranch.branch_id}` ? (
                    <>
                      <button
                        type="button"
                        className="cms-btn-primary cms-btn-sm"
                        style={{ background: 'var(--cms-danger)' }}
                        disabled={busyId === `del-branch-${selectedBranch.branch_id}`}
                        onClick={() => void handleDeleteBranch(selectedBranch)}
                      >
                        Ya, Hapus
                      </button>
                      <button
                        type="button"
                        className="cms-btn-outline cms-btn-sm"
                        onClick={() => setConfirmDeleteKey(null)}
                      >
                        Batal
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      className="cms-btn-outline cms-btn-sm"
                      style={{ color: 'var(--cms-danger)', borderColor: 'rgba(215, 25, 45, 0.25)' }}
                      disabled={busyId === `del-branch-${selectedBranch.branch_id}`}
                      onClick={() => setConfirmDeleteKey(`branch-${selectedBranch.branch_id}`)}
                    >
                      <Trash2 size={14} strokeWidth={1.75} aria-hidden="true" />
                      Hapus
                    </button>
                  )}
                </div>

                <section className="cms-kpi-grid" style={{ marginTop: 0 }}>
                  <div className="cms-kpi-card">
                    <div className="cms-kpi-label">Penjualan cabang</div>
                    <div className="cms-kpi-val">{formatRp(selectedBranch.gross_revenue)}</div>
                    <div className="cms-kpi-sub is-muted">Akumulasi omzet bersih</div>
                  </div>
                  <div className="cms-kpi-card">
                    <div className="cms-kpi-label">Pesanan cabang</div>
                    <div className="cms-kpi-val">
                      {selectedBranch.orders_count.toLocaleString('id-ID')}
                    </div>
                    <div className="cms-kpi-sub is-muted">
                      {
                        branchOrders.filter(
                          (o) => o.order_status !== 'completed' && o.order_status !== 'cancelled',
                        ).length
                      }{' '}
                      pesanan aktif
                    </div>
                  </div>
                  <div className="cms-kpi-card">
                    <div className="cms-kpi-label">Rata-rata belanja</div>
                    <div className="cms-kpi-val">
                      {formatRp(
                        selectedBranch.avg_order_value ??
                          (selectedBranch.orders_count > 0
                            ? Math.round(selectedBranch.gross_revenue / selectedBranch.orders_count)
                            : 0),
                      )}
                    </div>
                    <div className="cms-kpi-sub is-muted">
                      {selectedBranch.members_count ?? 0} member bertransaksi
                    </div>
                  </div>
                  <div className="cms-kpi-card">
                    <div className="cms-kpi-label">Ketersediaan SKU</div>
                    <div className="cms-kpi-val">
                      {Math.max(
                        0,
                        selectedBranch.total_products - selectedBranch.out_of_stock_count,
                      )}{' '}
                      / {selectedBranch.total_products}
                    </div>
                    <div className="cms-kpi-sub is-muted">
                      {selectedBranch.out_of_stock_count} SKU stok habis
                    </div>
                  </div>
                </section>

                <div className="cms-split-12">
                  <section className="cms-card cms-col-7">
                    <div className="cms-head-row">
                      <div>
                        <h2 className="cms-h2">Antrean Pesanan Cabang</h2>
                        <p className="cms-desc">
                          Pesanan khusus {selectedBranch.branch_name} yang tercatat di database.
                        </p>
                      </div>
                      <span className="cms-code-chip">{branchOrders.length} pesanan</span>
                    </div>

                    {branchOrders.length === 0 ? (
                      <div className="cms-empty">
                        Belum ada pesanan tercatat untuk cabang {selectedBranch.branch_name}.
                      </div>
                    ) : (
                      <div className="cms-table-wrap">
                        <table className="cms-table">
                          <thead>
                            <tr>
                              <th>Pesanan</th>
                              <th>Pelanggan</th>
                              <th className="cms-right">Total</th>
                              <th>Status</th>
                              <th className="cms-right">Aksi</th>
                            </tr>
                          </thead>
                          <tbody>
                            {branchOrders.slice(0, 15).map((order) => (
                              <tr key={order.id}>
                                <td>
                                  <div className="cms-cell-title cms-mono">
                                    {order.order_number}
                                  </div>
                                  <div className="cms-cell-sub">
                                    {formatDateTimeId(order.created_at)}
                                  </div>
                                </td>
                                <td>
                                  <div className="cms-cell-title">{order.customer_name}</div>
                                  <div className="cms-cell-sub">{order.customer_member_code}</div>
                                </td>
                                <td className="cms-right cms-tabular">
                                  <strong>{formatRp(order.grand_total)}</strong>
                                </td>
                                <td>
                                  <span className={orderStatusBadgeClass(order.order_status)}>
                                    {orderStatusLabel(order.order_status)}
                                  </span>
                                </td>
                                <td className="cms-right">
                                  <button
                                    type="button"
                                    className="cms-btn-outline cms-btn-xs"
                                    onClick={() => setSelectedOrder(order)}
                                  >
                                    Detail
                                  </button>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </section>

                  <section className="cms-card cms-col-5">
                    <div className="cms-head-row">
                      <div>
                        <h2 className="cms-h2">Stok Rak Lokal</h2>
                        <p className="cms-desc">
                          {branchInventoryReadOnly
                            ? 'Mode baca dari katalog cabang (deploy backend terbaru untuk ubah stok dari HQ).'
                            : 'Sakelar ketersediaan SKU langsung ke branch_inventories.'}
                        </p>
                      </div>
                    </div>

                    <input
                      type="search"
                      className="cms-input"
                      placeholder="Filter SKU atau nama produk..."
                      value={branchStockSearch}
                      onChange={(e) => setBranchStockSearch(e.target.value)}
                      style={{ marginBottom: 14 }}
                    />

                    {branchInventoryLoading ? (
                      <div className="cms-empty">Memuat stok rak cabang...</div>
                    ) : filteredBranchInventory.length === 0 ? (
                      <div className="cms-empty">Tidak ada produk pada katalog cabang ini.</div>
                    ) : (
                      <div className="cms-list" style={{ maxHeight: 520, overflowY: 'auto' }}>
                        {filteredBranchInventory.map((item) => {
                          const isEditing = editingInvId === item.product_id;
                          return (
                            <div
                              className="cms-list-row"
                              key={item.product_id}
                              style={{ flexDirection: 'column', alignItems: 'stretch', gap: 8 }}
                            >
                              <div className="cms-row-between" style={{ gap: 8 }}>
                                <div style={{ minWidth: 0 }}>
                                  <div className="cms-cell-title">{item.name}</div>
                                  <div className="cms-cell-sub cms-tabular">
                                    <span className="cms-mono">{item.sku}</span> · Stok:{' '}
                                    <strong>{item.stock_qty}</strong> ·{' '}
                                    {item.promo_price ? (
                                      <>
                                        <s>{formatRp(item.base_price)}</s>{' '}
                                        <strong style={{ color: 'var(--cms-danger)' }}>
                                          {formatRp(item.promo_price)}
                                        </strong>
                                      </>
                                    ) : (
                                      formatRp(item.base_price)
                                    )}
                                  </div>
                                </div>
                                <div className="cms-row" style={{ gap: 6, flexShrink: 0 }}>
                                  {!branchInventoryReadOnly ? (
                                    <button
                                      type="button"
                                      className="cms-btn-outline cms-btn-sm"
                                      onClick={() => {
                                        if (isEditing) {
                                          setEditingInvId(null);
                                        } else {
                                          setEditingInvId(item.product_id);
                                          setInvDraftQty(String(item.stock_qty));
                                          setInvDraftBasePrice(String(item.base_price));
                                          setInvDraftPromoPrice(
                                            item.promo_price ? String(item.promo_price) : '',
                                          );
                                        }
                                      }}
                                    >
                                      {isEditing ? 'Tutup' : 'Atur'}
                                    </button>
                                  ) : null}
                                  <button
                                    type="button"
                                    role="switch"
                                    aria-checked={item.is_available}
                                    className={`cms-toggle${item.is_available ? ' is-on' : ''}`}
                                    disabled={
                                      branchInventoryReadOnly || busyId === `inv-${item.product_id}`
                                    }
                                    onClick={() => void handleToggleBranchStock(item)}
                                  >
                                    {item.is_available ? 'Tersedia' : 'Stok Habis'}
                                  </button>
                                </div>
                              </div>

                              {isEditing ? (
                                <div className="cms-inline-inv-grid">
                                  <label className="cms-form-group" style={{ gap: 4 }}>
                                    <span className="cms-muted-text">Stok</span>
                                    <input
                                      type="number"
                                      min={0}
                                      max={100000}
                                      className="cms-input cms-tabular cms-inline-inv-input"
                                      value={invDraftQty}
                                      onChange={(e) => setInvDraftQty(e.target.value)}
                                    />
                                  </label>
                                  <label className="cms-form-group" style={{ gap: 4 }}>
                                    <span className="cms-muted-text">Harga (Rp)</span>
                                    <input
                                      type="number"
                                      min={100}
                                      step={100}
                                      className="cms-input cms-tabular cms-inline-inv-input"
                                      value={invDraftBasePrice}
                                      onChange={(e) => setInvDraftBasePrice(e.target.value)}
                                    />
                                  </label>
                                  <label className="cms-form-group" style={{ gap: 4 }}>
                                    <span className="cms-muted-text">Promo (Rp)</span>
                                    <input
                                      type="number"
                                      min={100}
                                      step={100}
                                      placeholder="-"
                                      className="cms-input cms-tabular cms-inline-inv-input"
                                      value={invDraftPromoPrice}
                                      onChange={(e) => setInvDraftPromoPrice(e.target.value)}
                                    />
                                  </label>
                                  <button
                                    type="button"
                                    className="cms-btn-primary cms-inline-inv-btn"
                                    disabled={busyId === `inv-${item.product_id}`}
                                    onClick={() => void handleSaveBranchInventoryItem(item)}
                                  >
                                    Simpan
                                  </button>
                                </div>
                              ) : null}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </section>
                </div>
              </div>
            ) : (
              <div className="cms-section cms-stack">
                <div className="cms-row-between" style={{ flexWrap: 'wrap' }}>
                  <div className="cms-seg" role="tablist" aria-label="Filter kota cabang">
                    {cities.map((city) => (
                      <button
                        key={city}
                        type="button"
                        role="tab"
                        aria-selected={cityFilter === city}
                        className={`cms-seg-btn${cityFilter === city ? ' is-active' : ''}`}
                        onClick={() => setCityFilter(city)}
                      >
                        {city}
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    className="cms-btn-primary cms-btn-sm"
                    onClick={() => setView('add-branch')}
                  >
                    <Plus size={14} strokeWidth={1.75} aria-hidden="true" />
                    Tambah cabang
                  </button>
                </div>

                {loading ? (
                  <div className="cms-empty">Memuat direktori cabang...</div>
                ) : filteredBranches.length === 0 ? (
                  <div className="cms-empty">
                    Tidak ada cabang yang cocok dengan filter kota ini.
                  </div>
                ) : (
                  <div className="cms-grid-2">
                    {filteredBranches.map((branch) => (
                      <article className="cms-branch-card" key={branch.branch_id}>
                        <div className="cms-col" style={{ gap: 8 }}>
                          <div className="cms-row-between">
                            <span className="cms-code-chip">{branch.branch_code}</span>
                            <span
                              className={`cms-online-pill${branch.is_online_open ? '' : ' is-closed'}`}
                            >
                              <span className="cms-online-dot" aria-hidden="true" />
                              {branch.is_online_open ? 'Online Buka' : 'Online Tutup'}
                            </span>
                          </div>
                          <div>
                            <h2 className="cms-h2" style={{ fontSize: 16 }}>
                              {branch.branch_name}
                            </h2>
                            <p className="cms-desc">
                              {branch.city} · {branch.addressText}
                            </p>
                          </div>
                          <div className="cms-sub-text">
                            Jam buka {branch.hoursText} · WA {branch.whatsappText}
                          </div>
                        </div>

                        <div>
                          <div className="cms-branch-metrics">
                            <div>
                              <div className="cms-branch-metric-label">Penjualan</div>
                              <div className="cms-branch-metric-val">
                                {formatRp(branch.gross_revenue)}
                              </div>
                            </div>
                            <div>
                              <div className="cms-branch-metric-label">Pesanan</div>
                              <div className="cms-branch-metric-val">
                                {branch.orders_count.toLocaleString('id-ID')}
                              </div>
                            </div>
                            <div>
                              <div className="cms-branch-metric-label">SKU Habis</div>
                              <div className="cms-branch-metric-val">
                                {branch.out_of_stock_count} / {branch.total_products}
                              </div>
                            </div>
                          </div>

                          <div className="cms-row-between cms-mt-3">
                            <button
                              type="button"
                              className="cms-btn-outline cms-btn-xs"
                              disabled={busyId === `online-${branch.branch_id}`}
                              onClick={() => void handleToggleBranchOnline(branch)}
                            >
                              <Power size={12} strokeWidth={1.75} aria-hidden="true" />
                              {branch.is_online_open ? 'Tutup Online' : 'Buka Online'}
                            </button>
                            <button
                              type="button"
                              className="cms-btn-primary cms-btn-xs"
                              onClick={() => openBranchDetail(branch.branch_id)}
                            >
                              Kelola cabang
                              <ArrowRight size={13} strokeWidth={1.75} aria-hidden="true" />
                            </button>
                          </div>
                        </div>
                      </article>
                    ))}
                  </div>
                )}
              </div>
            )
          ) : null}

          {/* VIEW 3: TAMBAH CABANG */}
          {view === 'add-branch' ? (
            <form
              className="cms-section cms-split-12"
              onSubmit={(event) => void handleCreateBranch(event)}
            >
              <div className="cms-col-7 cms-stack">
                <section className="cms-card">
                  <div className="cms-head-row">
                    <div>
                      <h2 className="cms-h2">1. Preset Wilayah Cepat</h2>
                      <p className="cms-desc">
                        Pilih kota acuan untuk mengisi provinsi, koordinat, dan format kode cabang.
                      </p>
                    </div>
                  </div>
                  <div className="cms-grid-4">
                    {CITY_PRESETS.map((preset) => (
                      <button
                        key={preset.city}
                        type="button"
                        className={`cms-preset-btn${branchCity === preset.city ? ' is-active' : ''}`}
                        onClick={() => handleApplyCityPreset(preset)}
                      >
                        <div className="cms-cell-title" style={{ fontSize: 13 }}>
                          {preset.city}
                        </div>
                        <div className="cms-cell-sub">{preset.province}</div>
                      </button>
                    ))}
                  </div>
                </section>

                <section className="cms-card">
                  <div className="cms-head-row">
                    <div>
                      <h2 className="cms-h2">2. Identitas &amp; Alamat Gerai</h2>
                      <p className="cms-desc">
                        Informasi ini tampil pada gerbang pemilihan cabang pelanggan.
                      </p>
                    </div>
                  </div>
                  <div className="cms-grid-2">
                    <label className="cms-form-group">
                      <span className="cms-label">Kode Cabang (unik)</span>
                      <input
                        className="cms-input cms-mono"
                        value={branchCode}
                        onChange={(e) => setBranchCode(e.target.value.toUpperCase())}
                        placeholder="FG-JMB-03"
                        required
                      />
                    </label>
                    <label className="cms-form-group">
                      <span className="cms-label">Nama Cabang</span>
                      <input
                        className="cms-input"
                        value={branchName}
                        onChange={(e) => setBranchName(e.target.value)}
                        placeholder="Fresh Group Jelutung"
                        required
                      />
                    </label>
                    <label className="cms-form-group">
                      <span className="cms-label">Kota / Kabupaten</span>
                      <input
                        className="cms-input"
                        value={branchCity}
                        onChange={(e) => setBranchCity(e.target.value)}
                        required
                      />
                    </label>
                    <label className="cms-form-group">
                      <span className="cms-label">Provinsi</span>
                      <input
                        className="cms-input"
                        value={branchProvince}
                        onChange={(e) => setBranchProvince(e.target.value)}
                        required
                      />
                    </label>
                  </div>
                  <label className="cms-form-group cms-mt-3">
                    <span className="cms-label">Alamat Lengkap Gerai</span>
                    <textarea
                      className="cms-textarea"
                      rows={2}
                      value={branchAddress}
                      onChange={(e) => setBranchAddress(e.target.value)}
                      placeholder="Jl. Raya Jelutung No. 45, Kec. Jelutung, Kota Jambi"
                      required
                    />
                  </label>
                  <div className="cms-grid-2 cms-mt-3">
                    <label className="cms-form-group">
                      <span className="cms-label">Latitude GPS</span>
                      <input
                        className="cms-input cms-mono"
                        value={branchLat}
                        onChange={(e) => setBranchLat(e.target.value)}
                        required
                      />
                    </label>
                    <label className="cms-form-group">
                      <span className="cms-label">Longitude GPS</span>
                      <input
                        className="cms-input cms-mono"
                        value={branchLng}
                        onChange={(e) => setBranchLng(e.target.value)}
                        required
                      />
                    </label>
                  </div>
                </section>

                <section className="cms-card">
                  <div className="cms-head-row">
                    <div>
                      <h2 className="cms-h2">3. Operasional, Ongkir &amp; Katalog Awal</h2>
                      <p className="cms-desc">
                        Salin katalog harga dan produk dari cabang eksisting agar siap transaksi.
                      </p>
                    </div>
                  </div>
                  <div className="cms-grid-3">
                    <label className="cms-form-group">
                      <span className="cms-label">WhatsApp Cabang</span>
                      <input
                        className="cms-input cms-mono"
                        value={branchWhatsapp}
                        onChange={(e) => setBranchWhatsapp(e.target.value)}
                        placeholder="628117400001"
                      />
                    </label>
                    <label className="cms-form-group">
                      <span className="cms-label">Jam Buka</span>
                      <input
                        type="time"
                        className="cms-input"
                        value={branchOpenHour}
                        onChange={(e) => setBranchOpenHour(e.target.value)}
                      />
                    </label>
                    <label className="cms-form-group">
                      <span className="cms-label">Jam Tutup</span>
                      <input
                        type="time"
                        className="cms-input"
                        value={branchCloseHour}
                        onChange={(e) => setBranchCloseHour(e.target.value)}
                      />
                    </label>
                  </div>
                  <div className="cms-grid-2 cms-mt-3">
                    <label className="cms-form-group">
                      <span className="cms-label">Ongkir Standar (Rp)</span>
                      <input
                        type="number"
                        min={0}
                        className="cms-input cms-tabular"
                        value={branchDeliveryFee}
                        onChange={(e) => setBranchDeliveryFee(e.target.value)}
                      />
                    </label>
                    <label className="cms-form-group">
                      <span className="cms-label">Minimal Gratis Ongkir (Rp)</span>
                      <input
                        type="number"
                        min={0}
                        className="cms-input cms-tabular"
                        value={branchFreeShipMin}
                        onChange={(e) => setBranchFreeShipMin(e.target.value)}
                      />
                    </label>
                  </div>
                  <div className="cms-grid-2 cms-mt-3">
                    <label className="cms-form-group">
                      <span className="cms-label">Salin Katalog Awal Dari</span>
                      <select
                        className="cms-select"
                        value={branchCatalogSource}
                        onChange={(e) => setBranchCatalogSource(e.target.value)}
                      >
                        <option value="">Default produk master</option>
                        {enrichedBranches.map((item) => (
                          <option key={item.branch_id} value={item.branch_id}>
                            {item.branch_name} ({item.branch_code})
                          </option>
                        ))}
                      </select>
                    </label>
                    <div className="cms-form-group">
                      <span className="cms-label">Status Belanja Online Awal</span>
                      <button
                        type="button"
                        className={`cms-toggle${branchInitialOnline ? ' is-on' : ''}`}
                        style={{ height: 36 }}
                        onClick={() => setBranchInitialOnline((prev) => !prev)}
                      >
                        {branchInitialOnline ? 'Langsung Buka Online' : 'Tutup Sementara'}
                      </button>
                    </div>
                  </div>
                </section>
              </div>

              <div className="cms-col-5 cms-sticky cms-stack">
                <section className="cms-card">
                  <h2 className="cms-h2" style={{ marginBottom: 12 }}>
                    Pratinjau Kartu Etalase
                  </h2>
                  <div className="cms-preview-box">
                    <div className="cms-row-between">
                      <span className="cms-code-chip">{normalizedBranchCode || 'FG-NEW-01'}</span>
                      <span className={`cms-online-pill${branchInitialOnline ? '' : ' is-closed'}`}>
                        <span className="cms-online-dot" aria-hidden="true" />
                        {branchInitialOnline ? 'Buka Online' : 'Tutup Sementara'}
                      </span>
                    </div>
                    <div>
                      <div className="cms-cell-title" style={{ fontSize: 15 }}>
                        {branchName.trim() || 'Nama Cabang Baru'}
                      </div>
                      <div className="cms-sub-text" style={{ marginTop: 3 }}>
                        {branchAddress.trim() || 'Alamat lengkap gerai akan tampil di sini.'}
                      </div>
                    </div>
                    <div className="cms-row-wrap cms-muted-text">
                      <span>{branchCity || 'Kota'}</span>
                      <span>·</span>
                      <span>
                        {branchOpenHour} - {branchCloseHour}
                      </span>
                      <span>·</span>
                      <span className="cms-tabular">
                        Ongkir {formatRp(Number.isFinite(parsedFee) ? parsedFee : 0)}
                      </span>
                    </div>
                  </div>

                  <div className="cms-divider" />

                  <h3 className="cms-h2" style={{ marginBottom: 10 }}>
                    Checklist Aktivasi
                  </h3>
                  <div className="cms-col" style={{ gap: 8 }}>
                    {branchChecks.map((check) => (
                      <div key={check.label} className={`cms-check-row${check.ok ? ' is-ok' : ''}`}>
                        <CheckCircle2 size={14} strokeWidth={1.75} aria-hidden="true" />
                        <span>{check.label}</span>
                      </div>
                    ))}
                  </div>

                  <button
                    type="submit"
                    className="cms-btn-primary cms-mt-4"
                    style={{ width: '100%' }}
                    disabled={!branchFormReady || busyId === 'create-branch'}
                  >
                    <PlusCircle size={15} strokeWidth={1.75} aria-hidden="true" />
                    {busyId === 'create-branch'
                      ? 'Menyimpan cabang...'
                      : 'Simpan & Aktifkan Cabang'}
                  </button>
                </section>
              </div>
            </form>
          ) : null}

          {/* VIEW 4: PROMOSI & BANNER */}
          {view === 'promos' ? (
            <div className="cms-section cms-stack">
              <div className="cms-split-12">
                <div className="cms-col-7 cms-stack">
                  <section className="cms-card">
                    <div className="cms-head-row">
                      <div>
                        <h2 className="cms-h2">
                          {editingBannerId ? 'Ubah Hero Banner' : 'Buat Hero Banner Baru'}
                        </h2>
                        <p className="cms-desc">
                          Unggah gambar atau masukkan URL HTTPS, lalu pratinjau rasio 21:9 sebelum
                          tayang.
                        </p>
                      </div>
                      {editingBannerId ? (
                        <button
                          type="button"
                          className="cms-btn-outline cms-btn-xs"
                          onClick={resetBannerForm}
                        >
                          Batal edit
                        </button>
                      ) : null}
                    </div>

                    <div
                      className="cms-banner-preview"
                      style={{
                        backgroundColor: '#215318',
                        backgroundImage: safePreviewImage ? `url(${safePreviewImage})` : undefined,
                      }}
                    >
                      <div className="cms-banner-scrim" />
                      <div className="cms-banner-layer cms-row-between">
                        <span
                          className="cms-badge"
                          style={{ background: 'rgba(255,255,255,0.2)', color: '#ffffff' }}
                        >
                          {bannerBadge || 'Semua Cabang'}
                        </span>
                        <span className="cms-mono" style={{ fontSize: 11, opacity: 0.85 }}>
                          21:9 Preview
                        </span>
                      </div>
                      <div className="cms-banner-layer">
                        <div style={{ fontSize: 18, fontWeight: 600 }}>
                          {bannerTitle.trim() || 'Judul Promo Hero Banner'}
                        </div>
                        <div style={{ fontSize: 12, opacity: 0.9, marginTop: 3 }}>
                          {bannerSubtitle.trim() ||
                            'Subjudul singkat promo yang langsung muncul di beranda pelanggan.'}
                        </div>
                      </div>
                    </div>

                    <form
                      className="cms-col cms-mt-4"
                      onSubmit={(event) => void handleSaveBanner(event)}
                    >
                      <div
                        className={`cms-dropzone${bannerDragging ? ' is-drag' : ''}`}
                        onDragOver={(e) => {
                          e.preventDefault();
                          setBannerDragging(true);
                        }}
                        onDragLeave={() => setBannerDragging(false)}
                        onDrop={handleBannerDrop}
                        onClick={() => fileInputRef.current?.click()}
                        role="button"
                        tabIndex={0}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            fileInputRef.current?.click();
                          }
                        }}
                      >
                        <input
                          ref={fileInputRef}
                          type="file"
                          accept="image/png,image/jpeg,image/webp,image/gif"
                          hidden
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) void handleBannerFile(file);
                            e.target.value = '';
                          }}
                        />
                        <div className="cms-dropzone-ico">
                          <Upload size={16} strokeWidth={1.75} aria-hidden="true" />
                        </div>
                        <div className="cms-cell-title" style={{ marginTop: 8 }}>
                          Tarik gambar ke sini atau klik untuk memilih file
                        </div>
                        <div className="cms-muted-text">
                          PNG, JPG, WebP otomatis dikompres agar ringan di perangkat pelanggan
                        </div>
                      </div>

                      <div className="cms-grid-2">
                        <label className="cms-form-group">
                          <span className="cms-label">Judul Banner</span>
                          <input
                            className="cms-input"
                            value={bannerTitle}
                            onChange={(e) => setBannerTitle(e.target.value)}
                            placeholder="Panen Buah Segar Hemat 25%"
                            required
                          />
                        </label>
                        <label className="cms-form-group">
                          <span className="cms-label">Badge / Cakupan Cabang</span>
                          <input
                            className="cms-input"
                            value={bannerBadge}
                            onChange={(e) => setBannerBadge(e.target.value)}
                            placeholder="Semua Cabang"
                          />
                        </label>
                      </div>

                      <label className="cms-form-group">
                        <span className="cms-label">Subjudul Banner</span>
                        <input
                          className="cms-input"
                          value={bannerSubtitle}
                          onChange={(e) => setBannerSubtitle(e.target.value)}
                          placeholder="Berlaku untuk pesanan antar dan ambil di toko hari ini."
                        />
                      </label>

                      <div className="cms-grid-2">
                        <label className="cms-form-group">
                          <span className="cms-label">URL Gambar (opsional jika tidak unggah)</span>
                          <input
                            className="cms-input"
                            value={bannerImageUrl}
                            onChange={(e) => setBannerImageUrl(e.target.value)}
                            placeholder="/assets/banners/banner-fresh-harga-super.jpg atau https://..."
                          />
                        </label>
                        <label className="cms-form-group">
                          <span className="cms-label">Halaman Tujuan</span>
                          <select
                            className="cms-select"
                            value={bannerTarget}
                            onChange={(e) => setBannerTarget(e.target.value)}
                          >
                            <option value="/promo">Halaman Promo (/promo)</option>
                            <option value="/belanja">Katalog Belanja (/belanja)</option>
                            <option value="/voucher">Dompet Voucher (/voucher)</option>
                            <option value="/checkout">Keranjang &amp; Checkout (/checkout)</option>
                          </select>
                        </label>
                      </div>

                      <div className="cms-grid-2">
                        <label className="cms-form-group">
                          <span className="cms-label">Mulai Tayang</span>
                          <input
                            type="date"
                            className="cms-input"
                            value={bannerStartsAt}
                            onChange={(e) => setBannerStartsAt(e.target.value)}
                          />
                        </label>
                        <label className="cms-form-group">
                          <span className="cms-label">Berakhir</span>
                          <input
                            type="date"
                            className="cms-input"
                            value={bannerEndsAt}
                            onChange={(e) => setBannerEndsAt(e.target.value)}
                          />
                        </label>
                      </div>

                      <div className="cms-row" style={{ justifyContent: 'flex-end' }}>
                        <button
                          type="submit"
                          className="cms-btn-primary"
                          disabled={busyId === 'save-banner'}
                        >
                          <ImagePlus size={15} strokeWidth={1.75} aria-hidden="true" />
                          {busyId === 'save-banner'
                            ? 'Menyimpan...'
                            : editingBannerId
                              ? 'Simpan Perubahan Banner'
                              : 'Terbitkan Banner'}
                        </button>
                      </div>
                    </form>
                  </section>

                  <section className="cms-card">
                    <h2 className="cms-h2">Running Ticker Etalase</h2>
                    <p className="cms-desc" style={{ marginBottom: 12 }}>
                      Pesan pengumuman berjalan di bagian atas etalase pelanggan (tersimpan di
                      PostgreSQL).
                    </p>
                    <div className="cms-ticker-preview">
                      <span className="cms-ticker-tag">Info</span>
                      <span
                        style={{
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                        }}
                      >
                        {tickerDraft.trim() || tickerText || 'Belum ada teks ticker aktif.'}
                      </span>
                    </div>
                    <form
                      className="cms-row-wrap cms-mt-3"
                      onSubmit={(event) => void handleSaveTicker(event)}
                    >
                      <input
                        className="cms-input"
                        style={{ flex: 1, minWidth: 220 }}
                        value={tickerDraft}
                        onChange={(e) => setTickerDraft(e.target.value)}
                        placeholder="Gratis ongkir minimal belanja Rp100.000 di seluruh cabang Fresh Swalayan."
                        maxLength={280}
                      />
                      <button
                        type="submit"
                        className="cms-btn-primary cms-btn-sm"
                        disabled={busyId === 'save-ticker'}
                      >
                        Simpan Ticker
                      </button>
                    </form>
                  </section>
                </div>

                <section className="cms-card cms-col-5">
                  <div className="cms-head-row">
                    <div>
                      <h2 className="cms-h2">Antrean Carousel Banner</h2>
                      <p className="cms-desc">{banners.length} banner tersimpan di database.</p>
                    </div>
                  </div>

                  {banners.length === 0 ? (
                    <div className="cms-empty">
                      Belum ada hero banner. Tambahkan banner pertama lewat formulir di samping.
                    </div>
                  ) : (
                    <div className="cms-list">
                      {banners.map((banner, index) => {
                        const normalizedThumb = normalizeProductImageUrl(banner.image_url);
                        const safeThumb = isSafeImageUrl(normalizedThumb) ? normalizedThumb : '';
                        return (
                          <div className="cms-list-row" key={banner.id}>
                            <div className="cms-row" style={{ minWidth: 0, flex: 1 }}>
                              <div
                                className="cms-banner-thumb"
                                style={{
                                  backgroundColor: '#215318',
                                  backgroundImage: safeThumb ? `url(${safeThumb})` : undefined,
                                }}
                              >
                                {!safeThumb ? `#${index + 1}` : null}
                              </div>
                              <div style={{ minWidth: 0 }}>
                                <div className="cms-cell-title">{banner.title}</div>
                                <div className="cms-cell-sub">
                                  {banner.badge} · {banner.target_path}
                                </div>
                              </div>
                            </div>

                            <div className="cms-row" style={{ flexShrink: 0 }}>
                              <button
                                type="button"
                                className="cms-icon-btn"
                                style={{ width: 28, height: 28 }}
                                disabled={index === 0 || busyId === `move-${banner.id}`}
                                onClick={() => void handleMoveBanner(index, -1)}
                                aria-label="Naikkan urutan"
                              >
                                <ArrowUp size={13} strokeWidth={1.75} />
                              </button>
                              <button
                                type="button"
                                className="cms-icon-btn"
                                style={{ width: 28, height: 28 }}
                                disabled={
                                  index === banners.length - 1 || busyId === `move-${banner.id}`
                                }
                                onClick={() => void handleMoveBanner(index, 1)}
                                aria-label="Turunkan urutan"
                              >
                                <ArrowDown size={13} strokeWidth={1.75} />
                              </button>
                              <button
                                type="button"
                                className="cms-btn-outline cms-btn-xs"
                                onClick={() => startEditBanner(banner)}
                              >
                                Edit
                              </button>
                              <button
                                type="button"
                                className={`cms-toggle${banner.is_active ? ' is-on' : ''}`}
                                disabled={busyId === `banner-${banner.id}`}
                                onClick={() => void handleToggleBannerActive(banner)}
                              >
                                {banner.is_active ? 'Tayang' : 'Dijeda'}
                              </button>
                              <button
                                type="button"
                                className="cms-btn-danger-ghost"
                                disabled={busyId === `del-${banner.id}`}
                                onClick={() => void handleDeleteBanner(banner)}
                                aria-label={`Hapus banner ${banner.title}`}
                              >
                                <Trash2 size={14} strokeWidth={1.75} />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </section>
              </div>

              <section className="cms-card">
                <div className="cms-head-row">
                  <div>
                    <h2 className="cms-h2">Harga Super &amp; Rak Tebus Murah</h2>
                    <p className="cms-desc">
                      Kelola status promo Harga Super (diskon 10%) dan penempatan Tebus Murah
                      langsung ke master produk.
                    </p>
                  </div>
                  <span className="cms-code-chip">{filteredProducts.length} SKU</span>
                </div>

                {filteredProducts.length === 0 ? (
                  <div className="cms-empty">Tidak ada SKU produk yang cocok dengan pencarian.</div>
                ) : (
                  <div className="cms-table-wrap">
                    <table className="cms-table">
                      <thead>
                        <tr>
                          <th>Produk</th>
                          <th>Kategori</th>
                          <th className="cms-right">Harga Dasar</th>
                          <th className="cms-right">Harga Promo</th>
                          <th className="cms-center">Harga Super</th>
                          <th className="cms-center">Tebus Murah</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredProducts.slice(0, 40).map((product) => {
                          const isSuper =
                            product.min_promo_price !== null &&
                            product.min_promo_price < product.min_base_price;
                          return (
                            <tr key={product.id}>
                              <td>
                                <div className="cms-cell-title">{product.name}</div>
                                <div className="cms-cell-sub cms-mono">
                                  {product.sku} · {product.unit}
                                </div>
                              </td>
                              <td>{product.category}</td>
                              <td className="cms-right cms-tabular">
                                {formatRp(product.min_base_price)}
                              </td>
                              <td className="cms-right cms-tabular">
                                {product.min_promo_price ? (
                                  <strong>{formatRp(product.min_promo_price)}</strong>
                                ) : (
                                  <span className="cms-muted-text">-</span>
                                )}
                              </td>
                              <td className="cms-center">
                                <button
                                  type="button"
                                  className={`cms-toggle${isSuper ? ' is-on' : ''}`}
                                  disabled={busyId === `super-${product.id}`}
                                  onClick={() => void handleToggleHargaSuper(product)}
                                >
                                  {isSuper ? 'Aktif' : 'Nonaktif'}
                                </button>
                              </td>
                              <td className="cms-center">
                                <button
                                  type="button"
                                  className={`cms-toggle${product.is_tebus_murah ? ' is-amber' : ''}`}
                                  disabled={busyId === `tebus-${product.id}`}
                                  onClick={() => void handleToggleTebusMurah(product)}
                                >
                                  {product.is_tebus_murah ? 'Tebus Murah' : 'Standar'}
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>

              <HqPromotionsPanel
                token={session.token}
                promotions={promotions}
                branches={overview?.branches ?? []}
                onRefresh={refresh}
                onToast={onToast}
              />
            </div>
          ) : null}

          {/* VIEW: PRODUK MASTER */}
          {view === 'products' ? (
            <HqProductsPanel
              token={session.token}
              products={products}
              tebusItems={tebusItems}
              onRefresh={refresh}
              onToast={onToast}
            />
          ) : null}

          {/* VIEW 5: VOUCHER & POIN */}
          {view === 'vouchers' ? (
            <div className="cms-section cms-stack">
              <div className="cms-row-between" style={{ flexWrap: 'wrap' }}>
                <div>
                  <h2 className="cms-h2">Voucher Kode Promo</h2>
                  <p className="cms-desc">
                    Voucher potongan belanja dan gratis ongkir yang aktif di checkout pelanggan.
                  </p>
                </div>
                <button
                  type="button"
                  className="cms-btn-primary cms-btn-sm"
                  onClick={() => openCreateVoucher('promo')}
                >
                  <Plus size={14} strokeWidth={1.75} aria-hidden="true" />
                  Buat Voucher
                </button>
              </div>

              {promoVouchers.length === 0 ? (
                <div className="cms-empty">Belum ada voucher promo yang tersimpan di database.</div>
              ) : (
                <div className="cms-grid-3">
                  {promoVouchers.map((voucher) => {
                    const used = voucher.quota_used ?? 0;
                    const totalCapacity = used + voucher.quota;
                    const pct =
                      totalCapacity > 0
                        ? Math.min(100, Math.round((used / totalCapacity) * 100))
                        : 0;
                    const discountText =
                      voucher.discount_type === 'free_shipping'
                        ? 'Gratis Ongkir'
                        : voucher.discount_type === 'percentage'
                          ? `Diskon ${voucher.discount_value}%`
                          : `Potongan ${formatRp(voucher.discount_value)}`;

                    return (
                      <article className="cms-voucher-card" key={voucher.id}>
                        <div>
                          <div className="cms-row-between">
                            <div className="cms-row">
                              <span className="cms-voucher-code">{voucher.code}</span>
                              <button
                                type="button"
                                className="cms-icon-btn"
                                style={{ width: 28, height: 28 }}
                                onClick={() => void handleCopyCode(voucher.code)}
                                aria-label={`Salin kode ${voucher.code}`}
                                title="Salin kode"
                              >
                                {copiedCode === voucher.code ? (
                                  <Check size={13} strokeWidth={1.75} />
                                ) : (
                                  <Copy size={13} strokeWidth={1.75} />
                                )}
                              </button>
                            </div>
                            <button
                              type="button"
                              className={`cms-toggle${voucher.is_active ? ' is-on' : ''}`}
                              disabled={busyId === `vch-${voucher.id}`}
                              onClick={() => void handleToggleVoucher(voucher)}
                            >
                              {voucher.is_active ? 'Aktif' : 'Nonaktif'}
                            </button>
                          </div>

                          <div className="cms-cell-title cms-mt-3" style={{ fontSize: 15 }}>
                            {voucher.title}
                          </div>
                          <div className="cms-sub-text" style={{ marginTop: 4 }}>
                            {voucher.description}
                          </div>
                          <div className="cms-row-wrap cms-mt-3">
                            <span className="cms-code-chip">{discountText}</span>
                            <span className="cms-code-chip cms-tabular">
                              Min. {formatRp(voucher.min_purchase)}
                            </span>
                          </div>
                        </div>

                        <div className="cms-voucher-tear">
                          <div className="cms-row-between cms-muted-text">
                            <span className="cms-tabular">
                              Terpakai: {used} · Sisa: {voucher.quota}
                            </span>
                            <span>Hingga {formatDateShortId(voucher.valid_until)}</span>
                          </div>
                          <div className="cms-progress-track">
                            <div className="cms-progress-fill" style={{ width: `${pct}%` }} />
                          </div>
                          <div
                            className="cms-row"
                            style={{ justifyContent: 'flex-end', gap: 6, marginTop: 10 }}
                          >
                            <button
                              type="button"
                              className="cms-btn-outline cms-btn-sm"
                              onClick={() => openEditVoucher(voucher)}
                            >
                              <Edit3 size={12} strokeWidth={1.75} aria-hidden="true" />
                              Edit
                            </button>
                            {confirmDeleteKey === `vch-${voucher.id}` ? (
                              <>
                                <button
                                  type="button"
                                  className="cms-btn-primary cms-btn-sm"
                                  style={{ background: 'var(--cms-danger)' }}
                                  disabled={busyId === `vch-del-${voucher.id}`}
                                  onClick={() => void handleDeleteVoucher(voucher)}
                                >
                                  Ya, Hapus
                                </button>
                                <button
                                  type="button"
                                  className="cms-btn-outline cms-btn-sm"
                                  onClick={() => setConfirmDeleteKey(null)}
                                >
                                  Batal
                                </button>
                              </>
                            ) : (
                              <button
                                type="button"
                                className="cms-btn-outline cms-btn-sm"
                                style={{
                                  color: 'var(--cms-danger)',
                                  borderColor: 'rgba(215, 25, 45, 0.25)',
                                }}
                                disabled={busyId === `vch-del-${voucher.id}`}
                                onClick={() => setConfirmDeleteKey(`vch-${voucher.id}`)}
                              >
                                <Trash2 size={12} strokeWidth={1.75} aria-hidden="true" />
                                Hapus
                              </button>
                            )}
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}

              <section className="cms-card">
                <div className="cms-head-row">
                  <div>
                    <h2 className="cms-h2">Katalog Tukar Fresh Poin</h2>
                    <p className="cms-desc">
                      Hadiah voucher yang dapat ditukar langsung oleh member menggunakan saldo Fresh
                      Poin.
                    </p>
                  </div>
                  <button
                    type="button"
                    className="cms-btn-outline cms-btn-white"
                    onClick={() => openCreateVoucher('points')}
                  >
                    <Plus size={14} strokeWidth={1.75} aria-hidden="true" />
                    Tambah Hadiah Poin
                  </button>
                </div>

                {pointVouchers.length === 0 ? (
                  <div className="cms-empty">
                    Belum ada hadiah tukar poin. Klik Tambah Hadiah Poin untuk membuat katalog baru.
                  </div>
                ) : (
                  <div className="cms-table-wrap">
                    <table className="cms-table">
                      <thead>
                        <tr>
                          <th>Hadiah &amp; Kode</th>
                          <th className="cms-right">Biaya Poin</th>
                          <th className="cms-right">Nilai Manfaat</th>
                          <th className="cms-right">Penukaran</th>
                          <th>Masa Berlaku</th>
                          <th className="cms-right">Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {pointVouchers.map((voucher) => (
                          <tr key={voucher.id}>
                            <td>
                              <div className="cms-cell-title">{voucher.title}</div>
                              <div className="cms-cell-sub cms-mono">{voucher.code}</div>
                            </td>
                            <td className="cms-right cms-tabular">
                              <strong>
                                {(voucher.points_cost ?? 0).toLocaleString('id-ID')} poin
                              </strong>
                            </td>
                            <td className="cms-right cms-tabular">
                              {voucher.discount_type === 'free_shipping'
                                ? 'Gratis Ongkir'
                                : voucher.discount_type === 'percentage'
                                  ? `${voucher.discount_value}%`
                                  : formatRp(voucher.discount_value)}
                            </td>
                            <td className="cms-right cms-tabular">
                              {voucher.quota_used ?? 0} terpakai · sisa {voucher.quota}
                            </td>
                            <td>{formatDateShortId(voucher.valid_until)}</td>
                            <td className="cms-right">
                              <div
                                className="cms-row"
                                style={{ justifyContent: 'flex-end', gap: 6 }}
                              >
                                <button
                                  type="button"
                                  className="cms-btn-outline cms-btn-sm"
                                  onClick={() => openEditVoucher(voucher)}
                                >
                                  <Edit3 size={12} strokeWidth={1.75} aria-hidden="true" />
                                  Edit
                                </button>
                                {confirmDeleteKey === `vch-${voucher.id}` ? (
                                  <>
                                    <button
                                      type="button"
                                      className="cms-btn-primary cms-btn-sm"
                                      style={{ background: 'var(--cms-danger)' }}
                                      disabled={busyId === `vch-del-${voucher.id}`}
                                      onClick={() => void handleDeleteVoucher(voucher)}
                                    >
                                      Ya, Hapus
                                    </button>
                                    <button
                                      type="button"
                                      className="cms-btn-outline cms-btn-sm"
                                      onClick={() => setConfirmDeleteKey(null)}
                                    >
                                      Batal
                                    </button>
                                  </>
                                ) : (
                                  <button
                                    type="button"
                                    className="cms-btn-outline cms-btn-sm"
                                    style={{
                                      color: 'var(--cms-danger)',
                                      borderColor: 'rgba(215, 25, 45, 0.25)',
                                    }}
                                    disabled={busyId === `vch-del-${voucher.id}`}
                                    onClick={() => setConfirmDeleteKey(`vch-${voucher.id}`)}
                                  >
                                    <Trash2 size={12} strokeWidth={1.75} aria-hidden="true" />
                                    Hapus
                                  </button>
                                )}
                                <button
                                  type="button"
                                  className={`cms-toggle${voucher.is_active ? ' is-on' : ''}`}
                                  disabled={busyId === `vch-${voucher.id}`}
                                  onClick={() => void handleToggleVoucher(voucher)}
                                >
                                  {voucher.is_active ? 'Aktif' : 'Nonaktif'}
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            </div>
          ) : null}

          {/* VIEW 7: STAF & KURIR */}
          {view === 'staff' ? (
            <HqStaffPanel
              token={session.token}
              currentUserId={session.member.id}
              branches={overview?.branches ?? []}
              onToast={onToast}
            />
          ) : null}

          {/* VIEW 6: PESANAN & STOK */}
          {view === 'orders' ? (
            <section className="cms-section cms-card">
              <div className="cms-head-row">
                <div>
                  <h2 className="cms-h2">Semua Pesanan Lintas Cabang</h2>
                  <p className="cms-desc">
                    Menampilkan {filteredOrders.length} dari {orders.length} transaksi terbaru.
                  </p>
                </div>

                <div className="cms-row-wrap">
                  <select
                    className="cms-select-compact"
                    aria-label="Filter cabang"
                    value={orderBranchFilter}
                    onChange={(e) => setOrderBranchFilter(e.target.value)}
                  >
                    <option value="all">Semua Cabang</option>
                    {enrichedBranches.map((branch) => (
                      <option key={branch.branch_id} value={branch.branch_id}>
                        {branch.branch_name}
                      </option>
                    ))}
                  </select>

                  <div className="cms-seg" role="tablist" aria-label="Filter status pesanan">
                    {(
                      [
                        ['all', 'Semua'],
                        ['pending', 'Menunggu'],
                        ['preparing', 'Disiapkan'],
                        ['delivering', 'Dikirim'],
                        ['completed', 'Selesai'],
                        ['cancelled', 'Dibatalkan'],
                      ] as const
                    ).map(([id, label]) => (
                      <button
                        key={id}
                        type="button"
                        role="tab"
                        aria-selected={orderStatusFilter === id}
                        className={`cms-seg-btn${orderStatusFilter === id ? ' is-active' : ''}`}
                        onClick={() => setOrderStatusFilter(id)}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {loading ? (
                <div className="cms-empty">Memuat ledger pesanan...</div>
              ) : filteredOrders.length === 0 ? (
                <div className="cms-empty">
                  Belum ada pesanan yang cocok dengan filter cabang atau status ini.
                </div>
              ) : (
                <div className="cms-table-wrap">
                  <table className="cms-table">
                    <thead>
                      <tr>
                        <th>No. Pesanan</th>
                        <th>Cabang</th>
                        <th>Pelanggan</th>
                        <th>Layanan &amp; Bayar</th>
                        <th className="cms-right">Total</th>
                        <th>Status</th>
                        <th className="cms-right">Aksi</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredOrders.map((order) => (
                        <tr
                          key={order.id}
                          className="is-clickable"
                          onClick={() => setSelectedOrder(order)}
                        >
                          <td>
                            <div className="cms-cell-title cms-mono">{order.order_number}</div>
                            <div className="cms-cell-sub">{formatDateTimeId(order.created_at)}</div>
                          </td>
                          <td>
                            <div className="cms-cell-title">{order.branch_name}</div>
                            <div className="cms-cell-sub cms-mono">{order.branch_code}</div>
                          </td>
                          <td>
                            <div className="cms-cell-title">{order.customer_name}</div>
                            <div className="cms-cell-sub cms-mono">
                              {order.customer_member_code}
                            </div>
                          </td>
                          <td>
                            <div>
                              {order.fulfillment_type === 'delivery'
                                ? 'Pesan Antar'
                                : 'Ambil di Toko'}
                            </div>
                            <div className="cms-cell-sub">
                              {order.payment_method} · {order.items.length} item
                            </div>
                          </td>
                          <td className="cms-right cms-tabular">
                            <strong>{formatRp(order.grand_total)}</strong>
                          </td>
                          <td>
                            <span className={orderStatusBadgeClass(order.order_status)}>
                              {orderStatusLabel(order.order_status)}
                            </span>
                          </td>
                          <td className="cms-right">
                            <span className="cms-row-cta">Detail</span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          ) : null}
        </div>
      </main>

      {/* SLIDE-OVER ORDER DETAIL DRAWER */}
      {selectedOrder ? (
        <div
          className="cms-overlay cms-overlay-end"
          role="dialog"
          aria-modal="true"
          aria-label="Detail pesanan HQ"
        >
          <button
            type="button"
            className="cms-overlay-scrim"
            aria-label="Tutup detail pesanan"
            onClick={() => setSelectedOrder(null)}
          />
          <div className="cms-drawer">
            <div className="cms-col" style={{ gap: 16 }}>
              <div className="cms-row-between">
                <div>
                  <div className="cms-muted-text">Detail Pesanan Omnichannel</div>
                  <div className="cms-cell-title cms-mono" style={{ fontSize: 16, marginTop: 2 }}>
                    {selectedOrder.order_number}
                  </div>
                </div>
                <button
                  type="button"
                  className="cms-icon-btn"
                  onClick={() => setSelectedOrder(null)}
                  aria-label="Tutup panel"
                >
                  <X size={16} strokeWidth={1.75} />
                </button>
              </div>

              <div className="cms-row-wrap">
                <span className={orderStatusBadgeClass(selectedOrder.order_status)}>
                  {orderStatusLabel(selectedOrder.order_status)}
                </span>
                <span className="cms-code-chip">{selectedOrder.branch_name}</span>
                <span className="cms-code-chip">
                  {selectedOrder.payment_method} · {selectedOrder.payment_status}
                </span>
              </div>

              <div className="cms-drawer-box">
                <div className="cms-row-between">
                  <span className="cms-sub-text">Pelanggan</span>
                  <strong>{selectedOrder.customer_name}</strong>
                </div>
                <div className="cms-row-between">
                  <span className="cms-sub-text">Member / Kontak</span>
                  <span className="cms-mono">
                    {selectedOrder.customer_member_code} · {selectedOrder.customer_phone_masked}
                  </span>
                </div>
                <div className="cms-row-between">
                  <span className="cms-sub-text">Layanan</span>
                  <span>
                    {selectedOrder.fulfillment_type === 'delivery'
                      ? 'Pesan Antar'
                      : 'Ambil di Toko'}{' '}
                    ({selectedOrder.delivery_slot})
                  </span>
                </div>
                {selectedOrder.delivery_address ? (
                  <div>
                    <div className="cms-sub-text">Alamat pengiriman</div>
                    <div style={{ marginTop: 2 }}>{selectedOrder.delivery_address}</div>
                  </div>
                ) : null}
              </div>

              <div>
                <div className="cms-h2" style={{ marginBottom: 8 }}>
                  Rincian Barang ({selectedOrder.items.length})
                </div>
                <div>
                  {selectedOrder.items.map((item, idx) => (
                    <div className="cms-drawer-item" key={`${item.product_id}-${idx}`}>
                      <div>
                        <div className="cms-cell-title">{item.name}</div>
                        <div className="cms-cell-sub">
                          {item.qty} x {formatRp(item.unit_price)}
                          {item.notes ? ` · ${item.notes}` : ''}
                        </div>
                      </div>
                      <strong className="cms-tabular">
                        {formatRp(item.qty * item.unit_price)}
                      </strong>
                    </div>
                  ))}
                </div>
              </div>

              <div className="cms-drawer-box">
                <div className="cms-row-between">
                  <span className="cms-sub-text">Subtotal</span>
                  <span className="cms-tabular">{formatRp(selectedOrder.subtotal)}</span>
                </div>
                {selectedOrder.discount_amount > 0 ? (
                  <div className="cms-row-between">
                    <span className="cms-sub-text">Potongan</span>
                    <span className="cms-tabular">-{formatRp(selectedOrder.discount_amount)}</span>
                  </div>
                ) : null}
                <div className="cms-row-between">
                  <span className="cms-sub-text">Ongkos kirim</span>
                  <span className="cms-tabular">{formatRp(selectedOrder.shipping_fee)}</span>
                </div>
                <div className="cms-divider" style={{ margin: '4px 0' }} />
                <div className="cms-row-between">
                  <strong>Total bayar</strong>
                  <strong className="cms-tabular" style={{ fontSize: 15 }}>
                    {formatRp(selectedOrder.grand_total)}
                  </strong>
                </div>
              </div>

              {selectedOrder.delivery_proof_url &&
              isSafeImageUrl(selectedOrder.delivery_proof_url) ? (
                <div className="cms-drawer-box">
                  <div className="cms-h2">Bukti Pengantaran Kurir</div>
                  <img
                    src={selectedOrder.delivery_proof_url}
                    alt={`Bukti pengantaran ${selectedOrder.order_number}`}
                    className="cms-pod-img"
                    width={320}
                    height={180}
                    loading="lazy"
                    decoding="async"
                  />
                </div>
              ) : null}
            </div>

            <div className="cms-col" style={{ gap: 8 }}>
              {selectedOrder.order_status === 'pending' ||
              selectedOrder.order_status === 'confirmed' ? (
                <button
                  type="button"
                  className="cms-btn-primary"
                  disabled={busyId === `ord-${selectedOrder.id}`}
                  onClick={() => void handleUpdateOrderStatus(selectedOrder, 'preparing')}
                >
                  Siapkan Pesanan
                </button>
              ) : null}
              {selectedOrder.order_status === 'preparing' &&
              selectedOrder.fulfillment_type === 'delivery' ? (
                <button
                  type="button"
                  className="cms-btn-primary"
                  disabled={busyId === `ord-${selectedOrder.id}`}
                  onClick={() => void handleUpdateOrderStatus(selectedOrder, 'delivering')}
                >
                  Tandai Sedang Dikirim
                </button>
              ) : null}
              {selectedOrder.order_status === 'preparing' &&
              selectedOrder.fulfillment_type === 'pickup' ? (
                <button
                  type="button"
                  className="cms-btn-primary"
                  disabled={busyId === `ord-${selectedOrder.id}`}
                  onClick={() => void handleUpdateOrderStatus(selectedOrder, 'ready_pickup')}
                >
                  Tandai Siap Diambil
                </button>
              ) : null}
              {selectedOrder.order_status === 'delivering' ||
              selectedOrder.order_status === 'ready_pickup' ? (
                <button
                  type="button"
                  className="cms-btn-primary"
                  disabled={busyId === `ord-${selectedOrder.id}`}
                  onClick={() => void handleUpdateOrderStatus(selectedOrder, 'completed')}
                >
                  <CheckCircle2 size={15} strokeWidth={1.75} aria-hidden="true" />
                  Selesaikan Pesanan
                </button>
              ) : null}
              {selectedOrder.order_status !== 'completed' &&
              selectedOrder.order_status !== 'cancelled' ? (
                <button
                  type="button"
                  className="cms-btn-outline"
                  disabled={busyId === `ord-${selectedOrder.id}`}
                  onClick={() => void handleUpdateOrderStatus(selectedOrder, 'cancelled')}
                >
                  <AlertTriangle size={14} strokeWidth={1.75} aria-hidden="true" />
                  Batalkan Pesanan
                </button>
              ) : null}
            </div>
          </div>
        </div>
      ) : null}

      {/* CREATE VOUCHER / POINT REWARD MODAL */}
      {voucherModalOpen ? (
        <div
          className="cms-overlay cms-overlay-center"
          role="dialog"
          aria-modal="true"
          aria-label="Buat voucher baru"
        >
          <button
            type="button"
            className="cms-overlay-scrim"
            aria-label="Tutup modal voucher"
            onClick={() => setVoucherModalOpen(false)}
          />
          <form className="cms-modal" onSubmit={(event) => void handleCreateVoucher(event)}>
            <div className="cms-row-between">
              <div>
                <h2 className="cms-h2">
                  {editingVoucherId
                    ? 'Edit Voucher'
                    : voucherMode === 'points'
                      ? 'Tambah Hadiah Tukar Poin'
                      : 'Buat Voucher Promo Baru'}
                </h2>
                <p className="cms-desc">Data voucher disimpan langsung ke tabel vouchers.</p>
              </div>
              <button
                type="button"
                className="cms-icon-btn"
                onClick={() => setVoucherModalOpen(false)}
                aria-label="Tutup"
              >
                <X size={16} strokeWidth={1.75} />
              </button>
            </div>

            <div className="cms-grid-2">
              <label className="cms-form-group">
                <span className="cms-label">Kode Voucher</span>
                <input
                  className="cms-input cms-mono"
                  value={voucherCode}
                  onChange={(e) => setVoucherCode(e.target.value.toUpperCase())}
                  placeholder={voucherMode === 'points' ? 'POIN25K' : 'FRESHHEMAT15'}
                  required
                />
              </label>
              <label className="cms-form-group">
                <span className="cms-label">Jenis Potongan</span>
                <select
                  className="cms-select"
                  value={voucherType}
                  onChange={(e) =>
                    setVoucherType(e.target.value as 'fixed' | 'percentage' | 'free_shipping')
                  }
                >
                  <option value="fixed">Nominal Rupiah</option>
                  <option value="percentage">Persentase (%)</option>
                  <option value="free_shipping">Gratis Ongkir</option>
                </select>
              </label>
            </div>

            <label className="cms-form-group">
              <span className="cms-label">Judul Voucher</span>
              <input
                className="cms-input"
                value={voucherTitle}
                onChange={(e) => setVoucherTitle(e.target.value)}
                placeholder="Potongan Belanja Mingguan Rp15.000"
                required
              />
            </label>

            <label className="cms-form-group">
              <span className="cms-label">Deskripsi Singkat</span>
              <input
                className="cms-input"
                value={voucherDesc}
                onChange={(e) => setVoucherDesc(e.target.value)}
                placeholder="Berlaku untuk pembelian sembako dan produk segar."
              />
            </label>

            <div className="cms-grid-2">
              {voucherType !== 'free_shipping' ? (
                <label className="cms-form-group">
                  <span className="cms-label">
                    {voucherType === 'percentage' ? 'Nilai Diskon (%)' : 'Nilai Potongan (Rp)'}
                  </span>
                  <input
                    type="number"
                    min={1}
                    className="cms-input cms-tabular"
                    value={voucherValue}
                    onChange={(e) => setVoucherValue(e.target.value)}
                    required
                  />
                </label>
              ) : null}
              <label className="cms-form-group">
                <span className="cms-label">Minimal Belanja (Rp)</span>
                <input
                  type="number"
                  min={0}
                  className="cms-input cms-tabular"
                  value={voucherMinPurchase}
                  onChange={(e) => setVoucherMinPurchase(e.target.value)}
                  required
                />
              </label>
              <label className="cms-form-group">
                <span className="cms-label">Kuota Penukaran</span>
                <input
                  type="number"
                  min={1}
                  className="cms-input cms-tabular"
                  value={voucherQuota}
                  onChange={(e) => setVoucherQuota(e.target.value)}
                  required
                />
              </label>
              <label className="cms-form-group">
                <span className="cms-label">Berlaku Hingga</span>
                <input
                  type="date"
                  className="cms-input"
                  value={voucherValidUntil}
                  onChange={(e) => setVoucherValidUntil(e.target.value)}
                  required
                />
              </label>
            </div>

            {voucherMode === 'points' ? (
              <label className="cms-form-group">
                <span className="cms-label">Biaya Penukaran (Fresh Poin)</span>
                <input
                  type="number"
                  min={1}
                  className="cms-input cms-tabular"
                  value={voucherPointsCost}
                  onChange={(e) => setVoucherPointsCost(e.target.value)}
                  required
                />
              </label>
            ) : null}

            <div className="cms-row" style={{ justifyContent: 'flex-end', marginTop: 4 }}>
              <button
                type="button"
                className="cms-btn-outline"
                onClick={() => setVoucherModalOpen(false)}
              >
                Batal
              </button>
              <button
                type="submit"
                className="cms-btn-primary"
                disabled={busyId === 'create-voucher'}
              >
                {busyId === 'create-voucher' ? 'Menyimpan...' : 'Simpan Voucher'}
              </button>
            </div>
          </form>
        </div>
      ) : null}
      {branchEditModalOpen && selectedBranch ? (
        <HqBranchEditModal
          token={session.token}
          branch={selectedBranch}
          onClose={() => setBranchEditModalOpen(false)}
          onSaved={refresh}
          onToast={onToast}
        />
      ) : null}
    </div>
  );
}
