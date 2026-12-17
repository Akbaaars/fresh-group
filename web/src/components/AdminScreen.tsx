import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Boxes,
  CheckCircle2,
  ClipboardList,
  Download,
  LayoutDashboard,
  Lock,
  LogOut,
  Menu,
  MessageCircle,
  Power,
  RefreshCw,
  Search,
  Send,
  Truck,
  X,
} from 'lucide-react';
import type { Branch } from '../data/seed';
import {
  apiErrorMessage,
  assignAdminOrderCourier,
  fetchAdminBranchStatus,
  fetchAdminChatMessages,
  fetchAdminChats,
  fetchAdminCouriers,
  fetchAdminDailyCsv,
  fetchAdminInventory,
  fetchAdminOrders,
  sendAdminChatMessage,
  updateAdminBranchStatus,
  updateAdminInventory,
  updateAdminOrderStatus,
  type ApiAdminCourier,
  type ApiAdminInventoryItem,
  type ApiAdminOrder,
  type ApiChatMessage,
  type ApiChatThread,
} from '../lib/api';
import type { Session } from '../lib/session';
import BrandLogo from './BrandLogo';
import './cms/cms.css';
import '../styles/ops-wave4.css';
import '../styles/chat-in-app.css';
import {
  downloadCsvFile,
  formatDateTimeId,
  formatRp,
  isSafeImageUrl,
  orderStatusBadgeClass,
  orderStatusLabel,
} from './cms/cmsUtils';

interface AdminScreenProps {
  session: Session;
  branch: Branch;
  onToast: (message: string) => void;
  onExit?: () => void;
}

type AdminView = 'overview' | 'orders' | 'inventory' | 'chats';
type OrderStatusFilter = 'all' | 'pending' | 'preparing' | 'delivering' | 'completed' | 'cancelled';
type StockFilter = 'all' | 'available' | 'out';

function AdminSkeletonRows({ count = 4, label }: { count?: number; label: string }) {
  return (
    <div className="ops-skeleton-list" role="status" aria-label={label}>
      {Array.from({ length: count }).map((_, idx) => (
        <div className="ops-skeleton-row" key={idx} aria-hidden="true">
          <div className="ops-skeleton-col">
            <span className="ops-skeleton-bar ops-skeleton-bar--title" />
            <span className="ops-skeleton-bar ops-skeleton-bar--sub" />
          </div>
          <span className="ops-skeleton-bar ops-skeleton-bar--pill" />
        </div>
      ))}
    </div>
  );
}

export default function AdminScreen({ session, branch, onToast, onExit }: AdminScreenProps) {
  const [view, setView] = useState<AdminView>('overview');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState<OrderStatusFilter>('all');
  const [stockFilter, setStockFilter] = useState<StockFilter>('all');
  const [selectedOrder, setSelectedOrder] = useState<ApiAdminOrder | null>(null);

  const [orders, setOrders] = useState<ApiAdminOrder[]>([]);
  const [inventory, setInventory] = useState<ApiAdminInventoryItem[]>([]);
  const [couriers, setCouriers] = useState<ApiAdminCourier[]>([]);
  const [isOnlineOpen, setIsOnlineOpen] = useState(true);
  const [branchLabel, setBranchLabel] = useState(branch.name);
  const [branchCode, setBranchCode] = useState(branch.code);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const [chatThreads, setChatThreads] = useState<ApiChatThread[]>([]);
  const [chatUnreadTotal, setChatUnreadTotal] = useState(0);
  const [activeChatThreadId, setActiveChatThreadId] = useState<string | null>(null);
  const [activeChatMessages, setActiveChatMessages] = useState<ApiChatMessage[]>([]);
  const [chatDraft, setChatDraft] = useState('');
  const [chatSending, setChatSending] = useState(false);
  const [chatLoading, setChatLoading] = useState(false);

  const loadAdminChats = useCallback(async () => {
    try {
      const res = await fetchAdminChats(session.token);
      setChatThreads(res.threads);
      setChatUnreadTotal(res.totalUnread);
    } catch {
      // Abaikan sementara jika endpoint belum siap
    }
  }, [session.token]);

  useEffect(() => {
    let active = true;
    const poll = () => {
      void fetchAdminChats(session.token)
        .then((res) => {
          if (!active) return;
          setChatThreads(res.threads);
          setChatUnreadTotal(res.totalUnread);
        })
        .catch(() => undefined);
    };
    poll();
    const timer = window.setInterval(poll, 10000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [session.token]);

  useEffect(() => {
    if (view !== 'chats' || !activeChatThreadId) return;
    let active = true;
    const pollRoom = (silent: boolean) => {
      void fetchAdminChatMessages(session.token, activeChatThreadId)
        .then((res) => {
          if (!active) return;
          setActiveChatMessages(res.messages);
          setChatLoading(false);
          void loadAdminChats();
        })
        .catch((err) => {
          if (!active) return;
          setChatLoading(false);
          if (!silent) onToast(apiErrorMessage(err));
        });
    };
    pollRoom(false);
    const timer = window.setInterval(() => pollRoom(true), 5000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [view, activeChatThreadId, session.token, loadAdminChats, onToast]);

  const handleSendAdminReply = async () => {
    const clean = chatDraft.trim();
    if (!activeChatThreadId || !clean || chatSending) return;
    setChatSending(true);
    try {
      const res = await sendAdminChatMessage(session.token, activeChatThreadId, clean);
      setActiveChatMessages((current) => [...current, res.message]);
      setChatDraft('');
      void loadAdminChats();
    } catch (err) {
      onToast(apiErrorMessage(err));
    } finally {
      setChatSending(false);
    }
  };
  const [qtyDrafts, setQtyDrafts] = useState<Record<string, string>>({});

  const searchInputRef = useRef<HTMLInputElement | null>(null);

  const loadData = useCallback(async () => {
    const [ordersRes, invRes, couriersRes, statusRes] = await Promise.all([
      fetchAdminOrders(session.token, 100),
      fetchAdminInventory(session.token),
      fetchAdminCouriers(session.token),
      fetchAdminBranchStatus(session.token),
    ]);
    return { ordersRes, invRes, couriersRes, statusRes };
  }, [session.token]);

  const applyData = useCallback(
    (payload: {
      ordersRes: { orders: ApiAdminOrder[] };
      invRes: { items: ApiAdminInventoryItem[] };
      couriersRes: { couriers: ApiAdminCourier[] };
      statusRes: {
        branch: { branch_name: string; branch_code: string; is_online_open: boolean };
      };
    }) => {
      setOrders(payload.ordersRes.orders);
      setInventory(payload.invRes.items);
      setCouriers(payload.couriersRes.couriers);
      setIsOnlineOpen(payload.statusRes.branch.is_online_open);
      setBranchLabel(payload.statusRes.branch.branch_name || branch.name);
      setBranchCode(payload.statusRes.branch.branch_code || branch.code);
      setQtyDrafts(
        Object.fromEntries(
          payload.invRes.items.map((item) => [item.product_id, String(item.stock_qty)]),
        ),
      );
      setLoadError(null);
    },
    [branch.code, branch.name],
  );

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const data = await loadData();
      applyData(data);
    } catch (error) {
      const msg = apiErrorMessage(error);
      setLoadError(msg);
      onToast(msg);
    } finally {
      setLoading(false);
    }
  }, [applyData, loadData, onToast]);

  useEffect(() => {
    let active = true;
    loadData()
      .then((data) => {
        if (!active) return;
        applyData(data);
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
  }, [applyData, loadData, onToast]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        searchInputRef.current?.focus();
      } else if (event.key === 'Escape') {
        setSelectedOrder(null);
        setSidebarOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleToggleBranchOnline = async () => {
    setBusyId('branch-online');
    try {
      const res = await updateAdminBranchStatus(session.token, !isOnlineOpen);
      setIsOnlineOpen(res.branch.is_online_open);
      onToast(
        res.branch.is_online_open
          ? 'Layanan belanja online cabang dibuka.'
          : 'Layanan belanja online cabang ditutup sementara.',
      );
    } catch (error) {
      onToast(apiErrorMessage(error));
    } finally {
      setBusyId(null);
    }
  };

  const handleOrderStatus = async (
    order: ApiAdminOrder,
    nextStatus: 'preparing' | 'delivering' | 'ready_pickup' | 'completed' | 'cancelled',
  ) => {
    setBusyId(order.id);
    try {
      const res = await updateAdminOrderStatus(session.token, order.id, nextStatus);
      setOrders((prev) => prev.map((item) => (item.id === order.id ? res.order : item)));
      setSelectedOrder((prev) => (prev?.id === order.id ? res.order : prev));
      onToast(
        `Status pesanan ${order.order_number} diperbarui ke ${orderStatusLabel(nextStatus)}.`,
      );
    } catch (error) {
      onToast(apiErrorMessage(error));
    } finally {
      setBusyId(null);
    }
  };

  const handleAssignCourier = async (orderId: string, courierId: string) => {
    if (!courierId) return;
    setBusyId(orderId);
    try {
      const res = await assignAdminOrderCourier(session.token, orderId, courierId);
      setOrders((prev) =>
        prev.map((order) =>
          order.id === orderId
            ? { ...order, courier_id: res.courier_id, courier_name: res.courier_name }
            : order,
        ),
      );
      setSelectedOrder((prev) =>
        prev?.id === orderId
          ? { ...prev, courier_id: res.courier_id, courier_name: res.courier_name }
          : prev,
      );
      onToast(`Kurir ${res.courier_name} ditugaskan.`);
    } catch (error) {
      onToast(apiErrorMessage(error));
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleStock = async (item: ApiAdminInventoryItem) => {
    setBusyId(item.product_id);
    try {
      const res = await updateAdminInventory(session.token, item.product_id, {
        is_available: !item.is_available,
      });
      setInventory((prev) =>
        prev.map((row) => (row.product_id === item.product_id ? res.item : row)),
      );
      onToast(`${item.name} ditandai ${res.item.is_available ? 'Tersedia' : 'Stok Habis'}.`);
    } catch (error) {
      onToast(apiErrorMessage(error));
    } finally {
      setBusyId(null);
    }
  };

  const handleSaveQty = async (item: ApiAdminInventoryItem) => {
    const raw = qtyDrafts[item.product_id] ?? String(item.stock_qty);
    const parsed = Number.parseInt(raw, 10);
    if (!Number.isFinite(parsed) || parsed < 0 || parsed > 100_000) {
      onToast('Jumlah stok harus berupa angka antara 0 hingga 100.000.');
      return;
    }
    setBusyId(`qty-${item.product_id}`);
    try {
      const res = await updateAdminInventory(session.token, item.product_id, {
        stock_qty: parsed,
        is_available: parsed > 0 ? item.is_available : false,
      });
      setInventory((prev) =>
        prev.map((row) => (row.product_id === item.product_id ? res.item : row)),
      );
      setQtyDrafts((prev) => ({ ...prev, [item.product_id]: String(res.item.stock_qty) }));
      onToast(`Stok ${item.name} diperbarui menjadi ${res.item.stock_qty}.`);
    } catch (error) {
      onToast(apiErrorMessage(error));
    } finally {
      setBusyId(null);
    }
  };

  const handleDownloadDailyCsv = async () => {
    setBusyId('daily-csv');
    try {
      const report = await fetchAdminDailyCsv(session.token);
      downloadCsvFile(report.filename, report.csv);
      onToast(`Rekap harian diunduh (${report.summary.total_orders} pesanan).`);
    } catch (error) {
      onToast(apiErrorMessage(error));
    } finally {
      setBusyId(null);
    }
  };

  const activeOrders = useMemo(
    () =>
      orders.filter(
        (order) => order.order_status !== 'completed' && order.order_status !== 'cancelled',
      ),
    [orders],
  );

  const grossRevenue = useMemo(
    () =>
      orders
        .filter((order) => order.order_status !== 'cancelled')
        .reduce((sum, order) => sum + order.grand_total, 0),
    [orders],
  );

  const outOfStockItems = useMemo(
    () => inventory.filter((item) => !item.is_available || item.stock_qty <= 0),
    [inventory],
  );

  const lowStockItems = useMemo(
    () =>
      inventory.filter((item) => item.is_available && item.stock_qty > 0 && item.stock_qty <= 5),
    [inventory],
  );

  const query = search.trim().toLowerCase();

  const filteredOrders = useMemo(() => {
    return orders.filter((order) => {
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
        order.items.some((item) => item.name.toLowerCase().includes(query))
      );
    });
  }, [orders, orderStatusFilter, query]);

  const filteredInventory = useMemo(() => {
    return inventory.filter((item) => {
      if (stockFilter === 'available' && (!item.is_available || item.stock_qty <= 0)) return false;
      if (stockFilter === 'out' && item.is_available && item.stock_qty > 0) return false;
      if (!query) return true;
      return item.name.toLowerCase().includes(query) || item.sku.toLowerCase().includes(query);
    });
  }, [inventory, stockFilter, query]);

  const navItems: Array<{
    id: AdminView;
    label: string;
    icon: typeof LayoutDashboard;
    badge?: number;
  }> = [
    { id: 'overview', label: 'Ringkasan Cabang', icon: LayoutDashboard },
    { id: 'orders', label: 'Antrean Pesanan', icon: ClipboardList, badge: activeOrders.length },
    { id: 'inventory', label: 'Stok Rak Lokal', icon: Boxes, badge: outOfStockItems.length },
    { id: 'chats', label: 'Chat Pelanggan', icon: MessageCircle, badge: chatUnreadTotal },
  ];

  const pageMeta: Record<AdminView, { title: string; subtitle: string }> = {
    overview: {
      title: 'Ringkasan Operasional Cabang',
      subtitle: `${branchLabel} (${branchCode}) · ${branch.city} · Jam operasional ${branch.hours}`,
    },
    orders: {
      title: 'Antrean Pesanan Cabang',
      subtitle: 'Kelola status pesanan dan tugaskan kurir pengantaran cabang secara langsung.',
    },
    inventory: {
      title: 'Stok Rak Lokal',
      subtitle: 'Atur jumlah stok dan sakelar ketersediaan SKU khusus gerai ini.',
    },
    chats: {
      title: 'Chat Pelanggan Cabang',
      subtitle: `Balas pesan masuk dari pelanggan ${branchLabel} secara langsung.`,
    },
  };

  return (
    <div className="cms-shell">
      {sidebarOpen ? (
        <div className="cms-backdrop" onClick={() => setSidebarOpen(false)} aria-hidden="true" />
      ) : null}

      <aside
        className={`cms-sidebar${sidebarOpen ? ' is-open' : ''}`}
        aria-label="Navigasi Admin Cabang"
      >
        <div className="cms-sidebar-top">
          <div className="cms-brand-row">
            <div className="cms-brand">
              <div className="cms-brand-icon cms-brand-icon--logo">
                <BrandLogo variant="mark" size="sm" />
              </div>
              <div>
                <div className="cms-brand-title">Fresh Swalayan</div>
                <div className="cms-brand-sub">Admin Cabang · {branchCode}</div>
              </div>
            </div>
            <button
              type="button"
              className="cms-close-mobile"
              onClick={() => setSidebarOpen(false)}
              aria-label="Tutup menu navigasi"
            >
              <X size={18} strokeWidth={1.75} />
            </button>
          </div>

          <nav>
            <div className="cms-nav-heading">Operasional Gerai</div>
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
            <span className="cms-sub-text">Database API</span>
            <span
              className={`cms-db-pill${loading ? ' is-loading' : loadError ? ' is-error' : ''}`}
            >
              <span className="cms-db-dot" aria-hidden="true" />
              {loading ? 'Menyinkronkan' : loadError ? 'Gangguan' : 'Terhubung'}
            </span>
          </div>
          <div className="cms-db-meta">
            <span>{session.member.name}</span>
            <span>{branchCode}</span>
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
                aria-label="Buka menu navigasi"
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
                  placeholder="Cari pesanan, pelanggan, atau SKU..."
                  aria-label="Cari pesanan atau produk"
                />
                <span className="cms-kbd" aria-hidden="true">
                  ⌘K
                </span>
              </div>

              <button
                type="button"
                className="cms-btn-outline cms-btn-white"
                onClick={() => void handleDownloadDailyCsv()}
                disabled={busyId === 'daily-csv'}
              >
                <Download size={14} strokeWidth={1.75} aria-hidden="true" />
                CSV Harian
              </button>

              <button
                type="button"
                className="cms-icon-btn"
                onClick={() => void refresh()}
                disabled={loading}
                aria-label="Muat ulang data cabang"
                title="Muat ulang data cabang"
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
                Coba lagi
              </button>
            </div>
          ) : null}

          <div className="cms-section">
            <div className="cms-identity-bar">
              <div className="cms-col" style={{ gap: 6 }}>
                <div className="cms-row-wrap">
                  <span className="cms-code-chip">
                    <Lock
                      size={11}
                      strokeWidth={1.75}
                      style={{ marginRight: 4, verticalAlign: -1 }}
                    />
                    Terkunci ke {branchCode}
                  </span>
                  <span className={`cms-online-pill${isOnlineOpen ? '' : ' is-closed'}`}>
                    <span className="cms-online-dot" aria-hidden="true" />
                    {isOnlineOpen ? 'Layanan Online Buka' : 'Layanan Online Tutup'}
                  </span>
                </div>
                <div className="cms-cell-title" style={{ fontSize: 16 }}>
                  {branchLabel}
                </div>
                <div className="cms-sub-text">
                  {branch.address} · Jam buka {branch.hours}
                </div>
              </div>

              <div className="cms-row-wrap">
                <button
                  type="button"
                  className={
                    isOnlineOpen ? 'cms-btn-outline cms-btn-white' : 'cms-btn-primary cms-btn-sm'
                  }
                  onClick={() => void handleToggleBranchOnline()}
                  disabled={busyId === 'branch-online'}
                >
                  <Power size={14} strokeWidth={1.75} aria-hidden="true" />
                  {isOnlineOpen ? 'Tutup Belanja Online' : 'Buka Belanja Online'}
                </button>
              </div>
            </div>
          </div>

          {view === 'overview' ? (
            <>
              <section className="cms-kpi-grid" aria-label="Ringkasan metrik cabang">
                <div className="cms-kpi-card">
                  <div className="cms-kpi-label">Omzet tercatat</div>
                  <div className="cms-kpi-val">{formatRp(grossRevenue)}</div>
                  <div className="cms-kpi-sub is-muted">Dari {orders.length} pesanan cabang</div>
                </div>
                <div className="cms-kpi-card">
                  <div className="cms-kpi-label">Pesanan aktif</div>
                  <div className="cms-kpi-val">{activeOrders.length}</div>
                  <div className="cms-kpi-sub">Perlu diproses atau dikirim</div>
                </div>
                <div className="cms-kpi-card">
                  <div className="cms-kpi-label">SKU tersedia</div>
                  <div className="cms-kpi-val">
                    {Math.max(0, inventory.length - outOfStockItems.length)} / {inventory.length}
                  </div>
                  <div className="cms-kpi-sub is-muted">Aktif di etalase cabang</div>
                </div>
                <div className="cms-kpi-card">
                  <div className="cms-kpi-label">Perlu perhatian stok</div>
                  <div className="cms-kpi-val">{outOfStockItems.length}</div>
                  <div className="cms-kpi-sub is-muted">
                    {lowStockItems.length} SKU menipis (di bawah 6)
                  </div>
                </div>
              </section>

              <div className="cms-section cms-split-12">
                <section className="cms-card cms-col-7">
                  <div className="cms-head-row">
                    <div>
                      <h2 className="cms-h2">Pesanan Aktif Terbaru</h2>
                      <p className="cms-desc">
                        Klik baris pesanan untuk membuka detail dan tindakan cepat.
                      </p>
                    </div>
                    <button
                      type="button"
                      className="cms-btn-outline"
                      onClick={() => setView('orders')}
                    >
                      Lihat semua ({orders.length})
                    </button>
                  </div>

                  {loading ? (
                    <AdminSkeletonRows count={4} label="Memuat antrean pesanan" />
                  ) : activeOrders.length === 0 ? (
                    <div className="cms-empty">Tidak ada pesanan aktif saat ini.</div>
                  ) : (
                    <div className="cms-table-wrap">
                      <table className="cms-table">
                        <thead>
                          <tr>
                            <th>Pesanan</th>
                            <th>Pelanggan</th>
                            <th>Layanan</th>
                            <th className="cms-right">Total</th>
                            <th>Status</th>
                          </tr>
                        </thead>
                        <tbody>
                          {activeOrders.slice(0, 8).map((order) => (
                            <tr
                              key={order.id}
                              className="is-clickable"
                              onClick={() => setSelectedOrder(order)}
                            >
                              <td>
                                <div className="cms-cell-title cms-mono">{order.order_number}</div>
                                <div className="cms-cell-sub">
                                  {formatDateTimeId(order.created_at)}
                                </div>
                              </td>
                              <td>
                                <div className="cms-cell-title">{order.customer_name}</div>
                                <div className="cms-cell-sub">{order.customer_phone_masked}</div>
                              </td>
                              <td>
                                {order.fulfillment_type === 'delivery'
                                  ? 'Pesan Antar'
                                  : 'Ambil di Toko'}
                              </td>
                              <td className="cms-right cms-tabular">
                                <strong>{formatRp(order.grand_total)}</strong>
                              </td>
                              <td>
                                <span className={orderStatusBadgeClass(order.order_status)}>
                                  {orderStatusLabel(order.order_status)}
                                </span>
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
                      <h2 className="cms-h2">Peringatan Stok Rak</h2>
                      <p className="cms-desc">SKU habis atau stok di bawah 6 unit.</p>
                    </div>
                    <button
                      type="button"
                      className="cms-btn-outline"
                      onClick={() => setView('inventory')}
                    >
                      Kelola stok
                    </button>
                  </div>

                  {loading ? (
                    <AdminSkeletonRows count={4} label="Memuat stok cabang" />
                  ) : outOfStockItems.length === 0 && lowStockItems.length === 0 ? (
                    <div className="cms-empty">Seluruh SKU cabang tersedia dengan stok aman.</div>
                  ) : (
                    <div className="cms-list">
                      {[...outOfStockItems, ...lowStockItems].slice(0, 8).map((item) => (
                        <div className="cms-list-row" key={item.product_id}>
                          <div>
                            <div className="cms-cell-title">{item.name}</div>
                            <div className="cms-cell-sub">
                              <span className="cms-mono">{item.sku}</span> · Stok: {item.stock_qty}{' '}
                              {item.unit}
                            </div>
                          </div>
                          <button
                            type="button"
                            className={`cms-toggle${item.is_available ? ' is-on' : ''}`}
                            disabled={busyId === item.product_id}
                            onClick={() => void handleToggleStock(item)}
                          >
                            {item.is_available ? 'Tersedia' : 'Stok Habis'}
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              </div>
            </>
          ) : null}

          {view === 'orders' ? (
            <section className="cms-section cms-card">
              <div className="cms-head-row">
                <div>
                  <h2 className="cms-h2">Daftar Pesanan Cabang</h2>
                  <p className="cms-desc">
                    Menampilkan {filteredOrders.length} dari {orders.length} pesanan tercatat.
                  </p>
                </div>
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

              {loading ? (
                <AdminSkeletonRows count={5} label="Memuat pesanan cabang" />
              ) : filteredOrders.length === 0 ? (
                <div className="cms-empty">Tidak ada pesanan yang cocok dengan filter ini.</div>
              ) : (
                <div className="cms-table-wrap">
                  <table className="cms-table">
                    <thead>
                      <tr>
                        <th>Pesanan</th>
                        <th>Pelanggan</th>
                        <th>Layanan &amp; Kurir</th>
                        <th className="cms-right">Total</th>
                        <th>Status</th>
                        <th className="cms-right">Aksi</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredOrders.map((order) => (
                        <tr key={order.id}>
                          <td>
                            <div className="cms-cell-title cms-mono">{order.order_number}</div>
                            <div className="cms-cell-sub">{formatDateTimeId(order.created_at)}</div>
                          </td>
                          <td>
                            <div className="cms-cell-title">{order.customer_name}</div>
                            <div className="cms-cell-sub">
                              {order.customer_phone_masked} · {order.items.length} item
                            </div>
                          </td>
                          <td>
                            <div className="cms-col" style={{ gap: 6 }}>
                              <span>
                                {order.fulfillment_type === 'delivery'
                                  ? 'Pesan Antar'
                                  : 'Ambil di Toko'}{' '}
                                · {order.payment_method}
                              </span>
                              {order.fulfillment_type === 'delivery' &&
                              order.order_status !== 'completed' &&
                              order.order_status !== 'cancelled' ? (
                                <label className="cms-row" style={{ gap: 6 }}>
                                  <Truck size={13} strokeWidth={1.75} aria-hidden="true" />
                                  <select
                                    className="cms-select-compact"
                                    value={order.courier_id ?? ''}
                                    disabled={busyId === order.id}
                                    onChange={(e) =>
                                      void handleAssignCourier(order.id, e.target.value)
                                    }
                                  >
                                    <option value="">Pilih kurir...</option>
                                    {couriers.map((courier) => (
                                      <option key={courier.id} value={courier.id}>
                                        {courier.full_name}
                                      </option>
                                    ))}
                                  </select>
                                </label>
                              ) : order.courier_name ? (
                                <span className="cms-sub-text">Kurir: {order.courier_name}</span>
                              ) : null}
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
                            <div className="cms-row-wrap" style={{ justifyContent: 'flex-end' }}>
                              {order.order_status === 'pending' ||
                              order.order_status === 'confirmed' ? (
                                <button
                                  type="button"
                                  className="cms-btn-primary cms-btn-xs"
                                  disabled={busyId === order.id}
                                  onClick={() => void handleOrderStatus(order, 'preparing')}
                                >
                                  Siapkan
                                </button>
                              ) : null}
                              {order.order_status === 'preparing' &&
                              order.fulfillment_type === 'delivery' ? (
                                <button
                                  type="button"
                                  className="cms-btn-primary cms-btn-xs"
                                  disabled={busyId === order.id}
                                  onClick={() => void handleOrderStatus(order, 'delivering')}
                                >
                                  Kirim
                                </button>
                              ) : null}
                              {order.order_status === 'preparing' &&
                              order.fulfillment_type === 'pickup' ? (
                                <button
                                  type="button"
                                  className="cms-btn-primary cms-btn-xs"
                                  disabled={busyId === order.id}
                                  onClick={() => void handleOrderStatus(order, 'ready_pickup')}
                                >
                                  Siap Ambil
                                </button>
                              ) : null}
                              {order.order_status === 'delivering' ||
                              order.order_status === 'ready_pickup' ? (
                                <button
                                  type="button"
                                  className="cms-btn-primary cms-btn-xs"
                                  disabled={busyId === order.id}
                                  onClick={() => void handleOrderStatus(order, 'completed')}
                                >
                                  Selesai
                                </button>
                              ) : null}
                              <button
                                type="button"
                                className="cms-btn-outline cms-btn-xs"
                                onClick={() => setSelectedOrder(order)}
                              >
                                Detail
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
          ) : null}

          {view === 'chats' ? (
            <section className="cms-chat-layout" aria-label="Obrolan pelanggan cabang">
              <div className="cms-chat-list-pane">
                <div className="cms-chat-pane-head">
                  <strong>Percakapan Masuk ({chatThreads.length})</strong>
                  <button
                    type="button"
                    className="cms-icon-btn"
                    onClick={() => void loadAdminChats()}
                    aria-label="Muat ulang daftar chat"
                  >
                    <RefreshCw size={15} strokeWidth={1.75} aria-hidden="true" />
                  </button>
                </div>
                {chatThreads.length === 0 ? (
                  <div className="cms-empty">Belum ada pesan pelanggan untuk cabang ini.</div>
                ) : (
                  <div>
                    {chatThreads.map((thread) => (
                      <button
                        key={thread.id}
                        type="button"
                        className={`cms-chat-thread-btn${activeChatThreadId === thread.id ? ' is-active' : ''}`}
                        onClick={() => setActiveChatThreadId(thread.id)}
                      >
                        <div className="fchat-thread-top">
                          <strong>{thread.customerName}</strong>
                          {thread.unreadCount > 0 ? (
                            <span className="fchat-unread-badge tabular-num">
                              {thread.unreadCount}
                            </span>
                          ) : null}
                        </div>
                        <span className="cms-cell-sub">{thread.customerPhone}</span>
                        {thread.orderContext ? (
                          <span className="cms-mono" style={{ fontSize: 11, color: '#2e7d1e' }}>
                            {thread.orderContext.orderNumber}
                          </span>
                        ) : null}
                        <p className="fchat-thread-preview">
                          {thread.lastMessageBody ?? 'Belum ada pesan'}
                        </p>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="cms-chat-room-pane">
                {(() => {
                  const selectedThread = chatThreads.find((t) => t.id === activeChatThreadId);
                  if (!selectedThread) {
                    return (
                      <div className="cms-empty" style={{ margin: 'auto' }}>
                        Pilih percakapan pelanggan di sebelah kiri untuk membaca dan membalas pesan.
                      </div>
                    );
                  }
                  return (
                    <>
                      <div className="cms-chat-pane-head">
                        <div>
                          <strong>{selectedThread.customerName}</strong>
                          <div className="cms-cell-sub">
                            {selectedThread.customerPhone}
                            {selectedThread.orderContext
                              ? ` · ${selectedThread.orderContext.orderNumber}`
                              : ''}
                          </div>
                        </div>
                      </div>
                      <div className="cms-chat-messages-scroll">
                        {chatLoading && activeChatMessages.length === 0 ? (
                          <p className="fchat-thread-preview">Memuat pesan...</p>
                        ) : activeChatMessages.length === 0 ? (
                          <p className="fchat-thread-preview">Belum ada pesan di obrolan ini.</p>
                        ) : (
                          activeChatMessages.map((msg) => {
                            const isAdmin = msg.senderRole === 'branch_admin';
                            return (
                              <div
                                key={msg.id}
                                className={`fchat-bubble-row ${isAdmin ? 'is-me' : 'is-them'}`}
                              >
                                <div className="fchat-bubble">{msg.body}</div>
                                <span className="fchat-bubble-time tabular-num">
                                  {isAdmin ? 'Admin Gerai' : selectedThread.customerName} ·{' '}
                                  {new Date(msg.createdAt).toLocaleTimeString('id-ID', {
                                    hour: '2-digit',
                                    minute: '2-digit',
                                  })}
                                </span>
                              </div>
                            );
                          })
                        )}
                      </div>
                      <form
                        className="cms-chat-reply-bar"
                        onSubmit={(event) => {
                          event.preventDefault();
                          void handleSendAdminReply();
                        }}
                      >
                        <input
                          type="text"
                          className="fchat-input"
                          value={chatDraft}
                          onChange={(event) => setChatDraft(event.target.value)}
                          placeholder="Tulis balasan untuk pelanggan..."
                          aria-label="Tulis balasan untuk pelanggan"
                          disabled={chatSending}
                        />
                        <button
                          type="submit"
                          className="fchat-send-btn"
                          disabled={chatSending || !chatDraft.trim()}
                          aria-label="Kirim balasan"
                        >
                          <Send size={17} strokeWidth={1.75} aria-hidden="true" />
                        </button>
                      </form>
                    </>
                  );
                })()}
              </div>
            </section>
          ) : null}

          {view === 'inventory' ? (
            <section className="cms-section cms-card">
              <div className="cms-head-row">
                <div>
                  <h2 className="cms-h2">Stok &amp; Ketersediaan SKU Cabang</h2>
                  <p className="cms-desc">
                    Perubahan stok dan status ketersediaan langsung memperbarui etalase pelanggan
                    cabang ini.
                  </p>
                </div>
                <div className="cms-seg" role="tablist" aria-label="Filter stok">
                  {(
                    [
                      ['all', `Semua (${inventory.length})`],
                      ['available', 'Tersedia'],
                      ['out', `Habis (${outOfStockItems.length})`],
                    ] as const
                  ).map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      role="tab"
                      aria-selected={stockFilter === id}
                      className={`cms-seg-btn${stockFilter === id ? ' is-active' : ''}`}
                      onClick={() => setStockFilter(id)}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              {loading ? (
                <AdminSkeletonRows count={5} label="Memuat katalog cabang" />
              ) : filteredInventory.length === 0 ? (
                <div className="cms-empty">Tidak ada SKU yang cocok dengan pencarian Anda.</div>
              ) : (
                <div className="cms-table-wrap">
                  <table className="cms-table">
                    <thead>
                      <tr>
                        <th>Produk</th>
                        <th>SKU</th>
                        <th className="cms-right">Harga Aktif</th>
                        <th className="cms-right">Stok</th>
                        <th className="cms-right">Status Rak</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredInventory.map((item) => {
                        const draftVal = qtyDrafts[item.product_id] ?? String(item.stock_qty);
                        const qtyChanged = draftVal !== String(item.stock_qty);
                        return (
                          <tr key={item.product_id}>
                            <td>
                              <div className="cms-cell-title">{item.name}</div>
                              <div className="cms-cell-sub">{item.unit}</div>
                            </td>
                            <td className="cms-mono">{item.sku}</td>
                            <td className="cms-right cms-tabular">
                              <strong>{formatRp(item.promo_price ?? item.base_price)}</strong>
                              {item.promo_price && item.promo_price < item.base_price ? (
                                <div
                                  className="cms-cell-sub"
                                  style={{ textDecoration: 'line-through' }}
                                >
                                  {formatRp(item.base_price)}
                                </div>
                              ) : null}
                            </td>
                            <td className="cms-right">
                              <div className="cms-row" style={{ justifyContent: 'flex-end' }}>
                                <input
                                  type="number"
                                  min={0}
                                  max={100000}
                                  className="cms-qty-input"
                                  aria-label={`Stok ${item.name}`}
                                  value={draftVal}
                                  onChange={(e) =>
                                    setQtyDrafts((prev) => ({
                                      ...prev,
                                      [item.product_id]: e.target.value,
                                    }))
                                  }
                                />
                                {qtyChanged ? (
                                  <button
                                    type="button"
                                    className="cms-btn-dark cms-btn-xs"
                                    disabled={busyId === `qty-${item.product_id}`}
                                    onClick={() => void handleSaveQty(item)}
                                  >
                                    Simpan
                                  </button>
                                ) : null}
                              </div>
                            </td>
                            <td className="cms-right">
                              <button
                                type="button"
                                role="switch"
                                aria-checked={item.is_available}
                                className={`cms-toggle${item.is_available ? ' is-on' : ''}`}
                                disabled={busyId === item.product_id}
                                onClick={() => void handleToggleStock(item)}
                              >
                                {item.is_available ? 'Tersedia' : 'Stok Habis'}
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
          ) : null}

          {view === 'chats' ? (
            <section className="cms-chat-layout" aria-label="Obrolan pelanggan cabang">
              <div className="cms-chat-list-pane">
                <div className="cms-chat-pane-head">
                  <strong>Percakapan Masuk ({chatThreads.length})</strong>
                  <button
                    type="button"
                    className="cms-icon-btn"
                    onClick={() => void loadAdminChats()}
                    aria-label="Muat ulang daftar chat"
                  >
                    <RefreshCw size={15} strokeWidth={1.75} aria-hidden="true" />
                  </button>
                </div>
                {chatThreads.length === 0 ? (
                  <div className="cms-empty">Belum ada pesan pelanggan untuk cabang ini.</div>
                ) : (
                  <div>
                    {chatThreads.map((thread) => (
                      <button
                        key={thread.id}
                        type="button"
                        className={`cms-chat-thread-btn${activeChatThreadId === thread.id ? ' is-active' : ''}`}
                        onClick={() => setActiveChatThreadId(thread.id)}
                      >
                        <div className="fchat-thread-top">
                          <strong>{thread.customerName}</strong>
                          {thread.unreadCount > 0 ? (
                            <span className="fchat-unread-badge tabular-num">
                              {thread.unreadCount}
                            </span>
                          ) : null}
                        </div>
                        <span className="cms-cell-sub">{thread.customerPhone}</span>
                        {thread.orderContext ? (
                          <span className="cms-mono" style={{ fontSize: 11, color: '#2e7d1e' }}>
                            {thread.orderContext.orderNumber}
                          </span>
                        ) : null}
                        <p className="fchat-thread-preview">
                          {thread.lastMessageBody ?? 'Belum ada pesan'}
                        </p>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="cms-chat-room-pane">
                {(() => {
                  const selectedThread = chatThreads.find((t) => t.id === activeChatThreadId);
                  if (!selectedThread) {
                    return (
                      <div className="cms-empty" style={{ margin: 'auto' }}>
                        Pilih percakapan pelanggan di sebelah kiri untuk membaca dan membalas pesan.
                      </div>
                    );
                  }
                  return (
                    <>
                      <div className="cms-chat-pane-head">
                        <div>
                          <strong>{selectedThread.customerName}</strong>
                          <div className="cms-cell-sub">
                            {selectedThread.customerPhone}
                            {selectedThread.orderContext
                              ? ` · ${selectedThread.orderContext.orderNumber}`
                              : ''}
                          </div>
                        </div>
                      </div>
                      <div className="cms-chat-messages-scroll">
                        {chatLoading && activeChatMessages.length === 0 ? (
                          <p className="fchat-thread-preview">Memuat pesan...</p>
                        ) : activeChatMessages.length === 0 ? (
                          <p className="fchat-thread-preview">Belum ada pesan di obrolan ini.</p>
                        ) : (
                          activeChatMessages.map((msg) => {
                            const isAdmin = msg.senderRole === 'branch_admin';
                            return (
                              <div
                                key={msg.id}
                                className={`fchat-bubble-row ${isAdmin ? 'is-me' : 'is-them'}`}
                              >
                                <div className="fchat-bubble">{msg.body}</div>
                                <span className="fchat-bubble-time tabular-num">
                                  {isAdmin ? 'Admin Gerai' : selectedThread.customerName} ·{' '}
                                  {new Date(msg.createdAt).toLocaleTimeString('id-ID', {
                                    hour: '2-digit',
                                    minute: '2-digit',
                                  })}
                                </span>
                              </div>
                            );
                          })
                        )}
                      </div>
                      <form
                        className="cms-chat-reply-bar"
                        onSubmit={(event) => {
                          event.preventDefault();
                          void handleSendAdminReply();
                        }}
                      >
                        <input
                          type="text"
                          className="fchat-input"
                          value={chatDraft}
                          onChange={(event) => setChatDraft(event.target.value)}
                          placeholder="Tulis balasan untuk pelanggan..."
                          aria-label="Tulis balasan untuk pelanggan"
                          disabled={chatSending}
                        />
                        <button
                          type="submit"
                          className="fchat-send-btn"
                          disabled={chatSending || !chatDraft.trim()}
                          aria-label="Kirim balasan"
                        >
                          <Send size={17} strokeWidth={1.75} aria-hidden="true" />
                        </button>
                      </form>
                    </>
                  );
                })()}
              </div>
            </section>
          ) : null}
        </div>
      </main>

      {selectedOrder ? (
        <div
          className="cms-overlay cms-overlay-end"
          role="dialog"
          aria-modal="true"
          aria-label="Detail pesanan"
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
                  <div className="cms-muted-text">Detail Pesanan</div>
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
                  <span className="cms-sub-text">Kontak</span>
                  <span className="cms-mono">{selectedOrder.customer_phone_masked}</span>
                </div>
                <div className="cms-row-between">
                  <span className="cms-sub-text">Layanan</span>
                  <span>
                    {selectedOrder.fulfillment_type === 'delivery'
                      ? 'Pesan Antar'
                      : 'Ambil di Toko'}
                  </span>
                </div>
                <div className="cms-row-between">
                  <span className="cms-sub-text">Jadwal</span>
                  <span>
                    {selectedOrder.delivery_slot}
                    {selectedOrder.delivery_custom_time
                      ? ` (${selectedOrder.delivery_custom_time})`
                      : ''}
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
                          {item.notes ? ` · Catatan: ${item.notes}` : ''}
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
                  disabled={busyId === selectedOrder.id}
                  onClick={() => void handleOrderStatus(selectedOrder, 'preparing')}
                >
                  Siapkan Pesanan
                </button>
              ) : null}
              {selectedOrder.order_status === 'preparing' &&
              selectedOrder.fulfillment_type === 'delivery' ? (
                <button
                  type="button"
                  className="cms-btn-primary"
                  disabled={busyId === selectedOrder.id}
                  onClick={() => void handleOrderStatus(selectedOrder, 'delivering')}
                >
                  Kirim ke Kurir
                </button>
              ) : null}
              {selectedOrder.order_status === 'preparing' &&
              selectedOrder.fulfillment_type === 'pickup' ? (
                <button
                  type="button"
                  className="cms-btn-primary"
                  disabled={busyId === selectedOrder.id}
                  onClick={() => void handleOrderStatus(selectedOrder, 'ready_pickup')}
                >
                  Tandai Siap Diambil
                </button>
              ) : null}
              {selectedOrder.order_status === 'delivering' ||
              selectedOrder.order_status === 'ready_pickup' ? (
                <button
                  type="button"
                  className="cms-btn-primary"
                  disabled={busyId === selectedOrder.id}
                  onClick={() => void handleOrderStatus(selectedOrder, 'completed')}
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
                  disabled={busyId === selectedOrder.id}
                  onClick={() => void handleOrderStatus(selectedOrder, 'cancelled')}
                >
                  <AlertTriangle size={14} strokeWidth={1.75} aria-hidden="true" />
                  Batalkan Pesanan
                </button>
              ) : null}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
