import { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  Download,
  Lock,
  MessageCircle,
  Power,
  RefreshCw,
  Store,
  Truck,
} from 'lucide-react';
import type { Branch } from '../data/seed';
import {
  apiErrorMessage,
  assignAdminOrderCourier,
  fetchAdminBranchStatus,
  fetchAdminCouriers,
  fetchAdminDailyCsv,
  fetchAdminInventory,
  fetchAdminOrders,
  updateAdminBranchStatus,
  updateAdminInventory,
  updateAdminOrderStatus,
  type ApiAdminCourier,
  type ApiAdminInventoryItem,
  type ApiAdminOrder,
} from '../lib/api';
import { money } from '../lib/format';
import type { Session } from '../lib/session';

interface AdminScreenProps {
  session: Session;
  branch: Branch;
  onToast: (message: string) => void;
}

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

function orderStatusLabel(status: string): string {
  switch (status) {
    case 'pending':
      return 'Menunggu';
    case 'confirmed':
      return 'Dikonfirmasi';
    case 'preparing':
      return 'Disiapkan';
    case 'delivering':
      return 'Dalam Pengantaran';
    case 'ready_pickup':
      return 'Siap Diambil';
    case 'completed':
      return 'Selesai';
    case 'cancelled':
      return 'Dibatalkan';
    default:
      return status;
  }
}

export default function AdminScreen({ session, branch, onToast }: AdminScreenProps) {
  const [orders, setOrders] = useState<ApiAdminOrder[]>([]);
  const [inventory, setInventory] = useState<ApiAdminInventoryItem[]>([]);
  const [couriers, setCouriers] = useState<ApiAdminCourier[]>([]);
  const [isOnlineOpen, setIsOnlineOpen] = useState(true);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'orders' | 'inventory'>('orders');

  const loadData = useCallback(async () => {
    const [ordersRes, invRes, couriersRes, statusRes] = await Promise.all([
      fetchAdminOrders(session.token, 50),
      fetchAdminInventory(session.token),
      fetchAdminCouriers(session.token),
      fetchAdminBranchStatus(session.token),
    ]);
    return { ordersRes, invRes, couriersRes, statusRes };
  }, [session.token]);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const { ordersRes, invRes, couriersRes, statusRes } = await loadData();
      setOrders(ordersRes.orders);
      setInventory(invRes.items);
      setCouriers(couriersRes.couriers);
      setIsOnlineOpen(statusRes.branch.is_online_open);
    } catch (error) {
      onToast(apiErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }, [loadData, onToast]);

  useEffect(() => {
    let active = true;
    loadData()
      .then(({ ordersRes, invRes, couriersRes, statusRes }) => {
        if (!active) return;
        setOrders(ordersRes.orders);
        setInventory(invRes.items);
        setCouriers(couriersRes.couriers);
        setIsOnlineOpen(statusRes.branch.is_online_open);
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
      onToast(`Status pesanan ${order.order_number} diperbarui.`);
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

  const outCount = inventory.filter((item) => !item.is_available || item.stock_qty <= 0).length;
  const activeOrders = orders.filter(
    (order) => order.order_status !== 'completed' && order.order_status !== 'cancelled',
  );

  return (
    <main className="app-main admin-main">
      <div className="app-container">
        <div className="admin-head">
          <div>
            <span className="eyebrow">
              <Store size={12} strokeWidth={1.75} aria-hidden="true" />
              Ruang Kerja Admin Cabang
            </span>
            <h1>{branch.name}</h1>
            <p>
              {branch.city} · {branch.area} · Jam operasional {branch.hours}
            </p>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            <button
              className="btn-outline"
              type="button"
              onClick={() => void handleToggleBranchOnline()}
              disabled={busyId === 'branch-online'}
            >
              <Power size={14} strokeWidth={1.75} aria-hidden="true" />
              {isOnlineOpen ? 'Layanan Online: Buka' : 'Layanan Online: Tutup'}
            </button>
            <button
              className="btn-outline"
              type="button"
              onClick={() => void handleDownloadDailyCsv()}
              disabled={busyId === 'daily-csv'}
            >
              <Download size={14} strokeWidth={1.75} aria-hidden="true" />
              Unduh Rekap Harian (CSV)
            </button>
            <button className="btn-outline" type="button" onClick={() => void refresh()}>
              <RefreshCw size={14} strokeWidth={1.75} aria-hidden="true" />
              Muat ulang
            </button>
          </div>
        </div>

        <div className="iso-chip">
          <Lock size={13} strokeWidth={1.75} aria-hidden="true" />
          Terkunci pada cabang: {branch.name} ({branch.code}) · {activeOrders.length} pesanan aktif
          · {outCount} SKU habis
        </div>

        <div className="cat-row" style={{ marginBottom: 16 }}>
          <button
            type="button"
            className={`cat-chip${activeTab === 'orders' ? ' is-on' : ''}`}
            onClick={() => setActiveTab('orders')}
          >
            Antrean Pesanan ({orders.length})
          </button>
          <button
            type="button"
            className={`cat-chip${activeTab === 'inventory' ? ' is-on' : ''}`}
            onClick={() => setActiveTab('inventory')}
          >
            Stok &amp; Ketersediaan ({inventory.length})
          </button>
        </div>

        {loading ? (
          <div className="admin-card">
            <p>Memuat data operasional cabang...</p>
          </div>
        ) : activeTab === 'orders' ? (
          <section className="admin-card" aria-labelledby="queue-title">
            <div className="admin-card-head">
              <div>
                <h2 id="queue-title">Antrean Pesanan Cabang</h2>
                <p>Perbarui status 4 tahap dan tugaskan kurir pengantaran cabang.</p>
              </div>
              <span className="count-chip tabular">{activeOrders.length} aktif</span>
            </div>

            {orders.length === 0 ? (
              <div className="admin-empty">
                <strong>Belum ada pesanan masuk</strong>
                <p>Pesanan pelanggan yang masuk ke {branch.name} akan tampil di sini.</p>
              </div>
            ) : (
              <div className="stock-list">
                {orders.map((order) => (
                  <div
                    key={order.id}
                    className="stock-row"
                    style={{ alignItems: 'flex-start', flexDirection: 'column', gap: 10 }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        width: '100%',
                        gap: 12,
                        flexWrap: 'wrap',
                      }}
                    >
                      <div>
                        <strong>
                          {order.order_number} · {order.customer_name}
                        </strong>
                        <small style={{ display: 'block', color: 'var(--ink-2)' }}>
                          {order.customer_phone_masked} ·{' '}
                          {order.fulfillment_type === 'delivery' ? 'Pesan Antar' : 'Ambil di Toko'}{' '}
                          · {order.payment_method} ({order.payment_status})
                        </small>
                        <small style={{ display: 'block', color: 'var(--ink-2)' }}>
                          Jadwal: {order.delivery_slot}
                          {order.delivery_custom_time ? ` (${order.delivery_custom_time})` : ''}
                        </small>
                        {order.delivery_address ? (
                          <small style={{ display: 'block', color: 'var(--ink-2)' }}>
                            Alamat: {order.delivery_address}
                          </small>
                        ) : null}
                      </div>
                      <div style={{ textAlign: 'right' }}>
                        <strong className="tabular">{money(order.grand_total)}</strong>
                        <span
                          className="count-chip"
                          style={{ display: 'inline-block', marginLeft: 8 }}
                        >
                          {orderStatusLabel(order.order_status)}
                        </span>
                      </div>
                    </div>

                    <div style={{ fontSize: 12, color: 'var(--ink-2)' }}>
                      {order.items.map((item) => `${item.qty}x ${item.name}`).join(', ')}
                    </div>

                    <div
                      style={{
                        display: 'flex',
                        flexWrap: 'wrap',
                        gap: 8,
                        width: '100%',
                        alignItems: 'center',
                      }}
                    >
                      {order.fulfillment_type === 'delivery' &&
                      order.order_status !== 'completed' &&
                      order.order_status !== 'cancelled' ? (
                        <label
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 6,
                            fontSize: 12,
                          }}
                        >
                          <Truck size={14} strokeWidth={1.75} aria-hidden="true" />
                          <select
                            value={order.courier_id ?? ''}
                            disabled={busyId === order.id}
                            onChange={(e) => void handleAssignCourier(order.id, e.target.value)}
                            style={{
                              padding: '4px 8px',
                              borderRadius: 8,
                              border: '1px solid var(--line)',
                            }}
                          >
                            <option value="">Pilih Kurir...</option>
                            {couriers.map((courier) => (
                              <option key={courier.id} value={courier.id}>
                                {courier.full_name}
                              </option>
                            ))}
                          </select>
                        </label>
                      ) : null}

                      {order.order_status === 'pending' || order.order_status === 'confirmed' ? (
                        <button
                          type="button"
                          className="btn-outline"
                          disabled={busyId === order.id}
                          onClick={() => void handleOrderStatus(order, 'preparing')}
                        >
                          Siapkan Pesanan
                        </button>
                      ) : null}

                      {order.order_status === 'preparing' &&
                      order.fulfillment_type === 'delivery' ? (
                        <button
                          type="button"
                          className="btn-outline"
                          disabled={busyId === order.id}
                          onClick={() => void handleOrderStatus(order, 'delivering')}
                        >
                          Kirim ke Kurir
                        </button>
                      ) : null}

                      {order.order_status === 'preparing' && order.fulfillment_type === 'pickup' ? (
                        <button
                          type="button"
                          className="btn-outline"
                          disabled={busyId === order.id}
                          onClick={() => void handleOrderStatus(order, 'ready_pickup')}
                        >
                          Siap Diambil
                        </button>
                      ) : null}

                      {order.order_status === 'delivering' ||
                      order.order_status === 'ready_pickup' ? (
                        <button
                          type="button"
                          className="btn-outline"
                          disabled={busyId === order.id}
                          onClick={() => void handleOrderStatus(order, 'completed')}
                        >
                          <CheckCircle2 size={14} strokeWidth={1.75} aria-hidden="true" />
                          Selesaikan
                        </button>
                      ) : null}

                      <span
                        style={{
                          fontSize: 11,
                          color: 'var(--ink-3)',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 4,
                        }}
                      >
                        <MessageCircle size={12} strokeWidth={1.75} aria-hidden="true" />
                        Notifikasi status tercatat di riwayat pesanan pelanggan
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        ) : (
          <section className="admin-card" aria-labelledby="stock-title">
            <div className="admin-card-head">
              <div>
                <h2 id="stock-title">Stok &amp; Ketersediaan Gerai</h2>
                <p>Sakelar cepat ketersediaan SKU di {branch.name}.</p>
              </div>
              <span className="count-chip tabular">{outCount} habis</span>
            </div>

            <div className="stock-list">
              {inventory.map((item) => (
                <div className="stock-row" key={item.product_id}>
                  <div className="stock-info">
                    <strong>{item.name}</strong>
                    <small>
                      {item.sku} · {item.unit} · Stok: {item.stock_qty} ·{' '}
                      {money(item.promo_price ?? item.base_price)}
                    </small>
                  </div>
                  <button
                    className={`stock-toggle${item.is_available ? ' is-on' : ''}`}
                    type="button"
                    role="switch"
                    disabled={busyId === item.product_id}
                    aria-checked={item.is_available}
                    aria-label={`Stok ${item.name} di ${branch.name}`}
                    onClick={() => void handleToggleStock(item)}
                  >
                    <span className="stock-state">
                      {item.is_available ? 'Tersedia' : 'Stok Habis'}
                    </span>
                    <span className="switch" aria-hidden="true" />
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
