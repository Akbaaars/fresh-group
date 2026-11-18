import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  ClipboardList,
  Copy,
  Lock,
  MessageSquare,
  Package,
  ShoppingBag,
  Store,
  TrendingUp,
} from 'lucide-react';
import { useFreshStore } from '../state/FreshStoreContext';
import type { BranchAdminTab, Order, OrderStatus } from '../types/freshgroup';
import {
  formatRupiah,
  getNextActionLabel,
  getOrderStatusLabel,
} from '../utils/commerce';

type QueueStageFilter = 'active' | 'pending' | 'preparing' | 'ready' | 'all';

const WORKFLOW_STEPS = [
  { key: 'pending', label: 'Menunggu' },
  { key: 'preparing', label: 'Disiapkan' },
  { key: 'ready', label: 'Siap / Dikirim' },
  { key: 'completed', label: 'Selesai' },
] as const;

function getWorkflowStepIndex(status: OrderStatus): number {
  switch (status) {
    case 'pending':
      return 0;
    case 'confirmed':
    case 'preparing':
      return 1;
    case 'ready_pickup':
    case 'delivering':
      return 2;
    case 'completed':
      return 3;
    default:
      return 0;
  }
}

export function BranchAdminDashboard() {
  const {
    branchAdminTab,
    setBranchAdminTab,
    setMode,
    regions,
    branches,
    products,
    inventory,
    orders,
    adminBranchId,
    adminBranch,
    setAdminBranchId,
    advanceOrderStatus,
    updateBranchStock,
    pushToast,
  } = useFreshStore();

  const [queueFilter, setQueueFilter] = useState<QueueStageFilter>('active');
  const [stockFilter, setStockFilter] = useState<'all' | 'low'>('all');
  const [copiedWaId, setCopiedWaId] = useState<string | null>(null);

  const regionName =
    regions.find((r) => r.code === adminBranch.regionCode)?.name ?? adminBranch.regionCode;

  // STRICT ISOLATION: Only orders belonging to adminBranchId
  const branchOrders = useMemo(
    () => orders.filter((o) => o.branchId === adminBranchId),
    [adminBranchId, orders]
  );

  const branchValidOrders = useMemo(
    () => branchOrders.filter((o) => o.status !== 'cancelled'),
    [branchOrders]
  );

  const branchActiveOrders = useMemo(
    () =>
      branchValidOrders.filter(
        (o) => o.status !== 'completed'
      ),
    [branchValidOrders]
  );

  const branchCompletedOrders = useMemo(
    () => branchValidOrders.filter((o) => o.status === 'completed'),
    [branchValidOrders]
  );

  const branchRevenue = useMemo(
    () => branchValidOrders.reduce((acc, o) => acc + o.grandTotal, 0),
    [branchValidOrders]
  );

  const branchAvgSla = useMemo(() => {
    if (branchValidOrders.length === 0) return 0;
    const totalMins = branchValidOrders.reduce(
      (acc, o) => acc + (o.processingMinutes ?? 22),
      0
    );
    return Math.round(totalMins / branchValidOrders.length);
  }, [branchValidOrders]);

  const filteredBranchOrders = useMemo(() => {
    return branchOrders.filter((o) => {
      if (queueFilter === 'active') {
        return o.status !== 'completed' && o.status !== 'cancelled';
      }
      if (queueFilter === 'pending') {
        return o.status === 'pending';
      }
      if (queueFilter === 'preparing') {
        return o.status === 'confirmed' || o.status === 'preparing';
      }
      if (queueFilter === 'ready') {
        return o.status === 'delivering' || o.status === 'ready_pickup';
      }
      return true;
    });
  }, [branchOrders, queueFilter]);

  // STRICT ISOLATION: Only inventory belonging to adminBranchId
  const branchStockRows = useMemo(() => {
    return products.map((product) => {
      const inv = inventory.find(
        (i) => i.branchId === adminBranchId && i.productId === product.id
      );
      return {
        product,
        basePrice: inv?.basePrice ?? 0,
        promoPrice: inv?.promoPrice ?? null,
        stockQty: inv?.stockQty ?? 0,
      };
    });
  }, [adminBranchId, inventory, products]);

  const lowStockCount = useMemo(
    () => branchStockRows.filter((row) => row.stockQty <= 10).length,
    [branchStockRows]
  );

  const outOfStockCount = useMemo(
    () => branchStockRows.filter((row) => row.stockQty === 0).length,
    [branchStockRows]
  );

  const visibleStockRows = useMemo(() => {
    if (stockFilter === 'low') {
      return branchStockRows.filter((row) => row.stockQty <= 10);
    }
    return branchStockRows;
  }, [branchStockRows, stockFilter]);

  const handleCopyWa = async (order: Order) => {
    const latestLog = order.whatsappLogs[order.whatsappLogs.length - 1];
    if (!latestLog) return;
    try {
      await navigator.clipboard.writeText(latestLog.message);
    } catch {
      // Ignore clipboard restrictions
    }
    setCopiedWaId(order.id);
    pushToast(
      'success',
      'Notifikasi WhatsApp Disalin',
      `Siap dikirim ke ${order.customerName} (${order.customerPhone}).`
    );
    window.setTimeout(() => setCopiedWaId(null), 2000);
  };

  const ADMIN_TABS: Array<{ id: BranchAdminTab; label: string; Icon: typeof ClipboardList }> = [
    { id: 'cashier', label: 'Antrean Kasir Cabang', Icon: ClipboardList },
    { id: 'inventory', label: 'Stok Produk Cabang', Icon: Package },
  ];

  const QUEUE_FILTERS: Array<{ id: QueueStageFilter; label: string; count: number }> = [
    { id: 'active', label: 'Perlu Diproses', count: branchActiveOrders.length },
    {
      id: 'pending',
      label: 'Menunggu',
      count: branchOrders.filter((o) => o.status === 'pending').length,
    },
    {
      id: 'preparing',
      label: 'Disiapkan',
      count: branchOrders.filter((o) => o.status === 'confirmed' || o.status === 'preparing').length,
    },
    {
      id: 'ready',
      label: 'Siap / Dikirim',
      count: branchOrders.filter((o) => o.status === 'delivering' || o.status === 'ready_pickup').length,
    },
    { id: 'all', label: 'Semua', count: branchOrders.length },
  ];

  return (
    <div className="mx-auto w-full max-w-6xl space-y-4 px-3 py-4 sm:px-6">
      {/* Header Admin Cabang + Simulasi Login Cabang */}
      <section className="rounded-xl border border-[#E2E8F0] bg-white p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[#047857]">
              <span className="font-mono-code font-bold">{adminBranch.branchCode}</span>
              <span aria-hidden="true">·</span>
              <span>Wilayah {regionName}</span>
              <span aria-hidden="true">·</span>
              <span>{adminBranch.hours}</span>
            </div>
            <h1 className="font-display mt-0.5 text-xl font-bold text-[#0F172A]">
              Operasional Kasir & Stok — {adminBranch.name}
            </h1>
            <p className="mt-0.5 text-xs text-[#475569]">{adminBranch.address}</p>
          </div>

          {/* Simulasi Login Cabang Dropdown */}
          <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:gap-2">
            <label
              htmlFor="simulasi-login-cabang"
              className="whitespace-nowrap text-xs font-bold text-[#0F172A]"
            >
              Simulasi Login Cabang:
            </label>
            <select
              id="simulasi-login-cabang"
              value={adminBranchId}
              onChange={(e) => setAdminBranchId(e.target.value)}
              className="h-11 min-w-[260px] rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] px-3 text-xs font-bold text-[#0F172A] focus:border-[#059669]"
            >
              {branches.map((branch) => {
                const city =
                  regions.find((r) => r.code === branch.regionCode)?.name ?? branch.regionCode;
                return (
                  <option key={branch.id} value={branch.id}>
                    {branch.name} — {city} ({branch.branchCode})
                  </option>
                );
              })}
            </select>
          </div>
        </div>

        {/* Strict Isolation Notice */}
        <div className="mt-3 flex items-center gap-2 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-xs text-[#475569]">
          <Lock className="h-4 w-4 shrink-0 text-[#059669]" strokeWidth={1.75} aria-hidden="true" />
          <span>
            <strong className="text-[#0F172A]">Isolasi Cabang Aktif:</strong> Seluruh pesanan,
            omzet harian, dan stok produk di layar ini terfilter 100% hanya untuk{' '}
            <strong className="text-[#0F172A]">{adminBranch.name}</strong>. Pesanan cabang lain
            tidak ditampilkan di konsol ini.
          </span>
        </div>
      </section>

      {/* Branch-Isolated Daily Metrics */}
      <section aria-label="Metrik Harian Cabang" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-3.5">
          <p className="flex items-center gap-1.5 text-xs font-semibold text-[#475569]">
            <TrendingUp className="h-4 w-4 text-[#059669]" strokeWidth={1.75} aria-hidden="true" />
            <span>Omzet Cabang</span>
          </p>
          <p className="tabular-nums font-display mt-1.5 text-xl font-bold text-[#0F172A]">
            {formatRupiah(branchRevenue)}
          </p>
          <p className="tabular-nums mt-0.5 text-[11px] text-[#475569]">
            Dari {branchValidOrders.length} transaksi cabang ini
          </p>
        </div>

        <div className="rounded-xl border border-[#E2E8F0] bg-white p-3.5">
          <p className="flex items-center gap-1.5 text-xs font-semibold text-[#475569]">
            <ClipboardList className="h-4 w-4 text-[#EA580C]" strokeWidth={1.75} aria-hidden="true" />
            <span>Antrean Aktif</span>
          </p>
          <p className="tabular-nums font-display mt-1.5 text-xl font-bold text-[#0F172A]">
            {branchActiveOrders.length} Order
          </p>
          <p className="mt-0.5 text-[11px] text-[#475569]">Menunggu diselesaikan kasir</p>
        </div>

        <div className="rounded-xl border border-[#E2E8F0] bg-white p-3.5">
          <p className="flex items-center gap-1.5 text-xs font-semibold text-[#475569]">
            <CheckCircle2 className="h-4 w-4 text-[#059669]" strokeWidth={1.75} aria-hidden="true" />
            <span>Order Selesai</span>
          </p>
          <p className="tabular-nums font-display mt-1.5 text-xl font-bold text-[#0F172A]">
            {branchCompletedOrders.length} Order
          </p>
          <p className="tabular-nums mt-0.5 text-[11px] text-[#475569]">
            Rata-rata waktu proses {branchAvgSla > 0 ? `${branchAvgSla} mnt` : '—'}
          </p>
        </div>

        <div className="rounded-xl border border-[#E2E8F0] bg-white p-3.5">
          <p className="flex items-center gap-1.5 text-xs font-semibold text-[#475569]">
            <AlertTriangle
              className={`h-4 w-4 ${outOfStockCount > 0 ? 'text-[#DC2626]' : 'text-[#B45309]'}`}
              strokeWidth={1.75}
              aria-hidden="true"
            />
            <span>Stok Perlu Restok</span>
          </p>
          <p className="tabular-nums font-display mt-1.5 text-xl font-bold text-[#0F172A]">
            {lowStockCount} SKU
          </p>
          <p className="tabular-nums mt-0.5 text-[11px] text-[#475569]">
            {outOfStockCount} produk stok kosong (0)
          </p>
        </div>
      </section>

      {/* Branch Admin Workspace Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] pb-2">
        <div role="tablist" aria-label="Menu Operasional Admin Cabang" className="flex flex-wrap gap-1.5">
          {ADMIN_TABS.map(({ id, label, Icon }) => {
            const active = branchAdminTab === id;
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setBranchAdminTab(id)}
                className={`flex min-h-[44px] items-center gap-1.5 whitespace-nowrap rounded-lg border px-3.5 text-xs font-bold transition-colors ${
                  active
                    ? 'border-[#047857] bg-[#047857] text-white'
                    : 'border-[#E2E8F0] bg-white text-[#475569] hover:text-[#0F172A]'
                }`}
              >
                <Icon className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => setMode('customer')}
          className="flex min-h-[44px] items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#E2E8F0] bg-white px-3.5 text-xs font-bold text-[#0F172A] hover:bg-[#F8FAFC]"
        >
          <ShoppingBag className="h-4 w-4 text-[#059669]" strokeWidth={1.75} aria-hidden="true" />
          <span>Ke Etalase Pelanggan</span>
        </button>
      </div>

      {/* TAB 1: BRANCH CASHIER QUEUE */}
      {branchAdminTab === 'cashier' && (
        <section aria-label="Antrean Pesanan Kasir Cabang" className="space-y-3">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs font-semibold text-[#475569]">
              Menampilkan {filteredBranchOrders.length} pesanan khusus{' '}
              <span className="font-bold text-[#0F172A]">{adminBranch.name}</span>.
            </p>

            <div className="flex flex-wrap gap-1 rounded-lg border border-[#E2E8F0] bg-white p-1">
              {QUEUE_FILTERS.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setQueueFilter(f.id)}
                  className={`tabular-nums min-h-[36px] whitespace-nowrap rounded-md px-2.5 text-xs font-bold transition-colors ${
                    queueFilter === f.id
                      ? 'bg-[#0F172A] text-white'
                      : 'text-[#475569] hover:text-[#0F172A]'
                  }`}
                >
                  {f.label} ({f.count})
                </button>
              ))}
            </div>
          </div>

          {filteredBranchOrders.length === 0 ? (
            <div className="rounded-xl border border-[#E2E8F0] bg-white p-8 text-center">
              <p className="text-sm font-bold text-[#0F172A]">
                Tidak Ada Pesanan pada Filter Ini di {adminBranch.name}
              </p>
              <p className="mx-auto mt-1 max-w-md text-xs text-[#475569]">
                Semua pesanan pada status ini sudah ditangani atau belum ada pesanan masuk di
                cabang {adminBranch.branchCode}. Checkout di Mode Pelanggan pada cabang ini untuk
                menguji antrean kasir langsung.
              </p>
              {queueFilter !== 'all' && branchOrders.length > 0 && (
                <button
                  type="button"
                  onClick={() => setQueueFilter('all')}
                  className="mt-4 inline-flex min-h-[40px] items-center rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-4 text-xs font-bold text-[#0F172A] hover:bg-[#F1F5F9]"
                >
                  Lihat Semua Pesanan Cabang ({branchOrders.length})
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
              {filteredBranchOrders.map((order) => {
                const nextLabel = getNextActionLabel(order.status, order.fulfillmentType);
                const latestWa = order.whatsappLogs[order.whatsappLogs.length - 1];
                const isDone = order.status === 'completed';
                const currentStepIdx = getWorkflowStepIndex(order.status);

                return (
                  <article
                    key={order.id}
                    className="flex flex-col justify-between rounded-xl border border-[#E2E8F0] bg-white p-4"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="font-mono-code text-xs font-semibold text-[#475569]">
                            {order.orderNumber}
                          </p>
                          <h2 className="mt-0.5 text-sm font-bold text-[#0F172A]">
                            {order.customerName} ·{' '}
                            <span className="font-normal text-[#475569]">{order.customerPhone}</span>
                          </h2>
                          <p className="mt-0.5 flex items-center gap-1.5 text-xs font-medium text-[#047857]">
                            <Store className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                            <span>
                              {order.fulfillmentType === 'pickup' ? 'Ambil di Toko' : 'Antar Kurir'} ·{' '}
                              {order.deliverySlot}
                            </span>
                          </p>
                        </div>

                        <span
                          className={`shrink-0 rounded-md border px-2 py-1 text-[11px] font-bold ${
                            isDone
                              ? 'border-[#059669]/30 bg-[#ECFDF5] text-[#065F46]'
                              : 'border-[#EA580C]/30 bg-[#FFF7ED] text-[#9A3412]'
                          }`}
                        >
                          {getOrderStatusLabel(order.status)}
                        </span>
                      </div>

                      {/* 4-Step Operational Pipeline Bar */}
                      <div
                        aria-label="Alur Status Pesanan"
                        className="mt-3 grid grid-cols-4 gap-1 rounded-lg bg-[#F8FAFC] p-1.5"
                      >
                        {WORKFLOW_STEPS.map((step, idx) => {
                          const completed = idx < currentStepIdx || isDone;
                          const active = idx === currentStepIdx && !isDone;
                          return (
                            <div
                              key={step.key}
                              className={`rounded px-1.5 py-1 text-center text-[10px] font-bold ${
                                completed
                                  ? 'bg-[#ECFDF5] text-[#065F46]'
                                  : active
                                  ? 'bg-[#FFFBEB] text-[#92400E] ring-1 ring-[#F59E0B]/40'
                                  : 'text-[#64748B]'
                              }`}
                            >
                              {step.label}
                            </div>
                          );
                        })}
                      </div>

                      <ul className="mt-3 space-y-1 border-t border-[#E2E8F0] pt-2.5 text-xs">
                        {order.items.map((item, idx) => (
                          <li
                            key={`${item.productId}-${idx}`}
                            className="flex items-start justify-between gap-2"
                          >
                            <div className="min-w-0">
                              <span className="tabular-nums font-bold">{item.qty}×</span>{' '}
                              <span className="text-[#0F172A]">{item.name}</span>
                              {item.notes && (
                                <p className="text-[11px] text-[#B45309]">Catatan: {item.notes}</p>
                              )}
                            </div>
                            <span className="tabular-nums shrink-0 font-semibold text-[#0F172A]">
                              {formatRupiah(item.qty * item.unitPrice)}
                            </span>
                          </li>
                        ))}
                      </ul>

                      {/* Generator Notifikasi WhatsApp ke Pelanggan */}
                      {latestWa && (
                        <div className="mt-3 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-2.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="flex items-center gap-1 text-[11px] font-bold text-[#065F46]">
                              <MessageSquare className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                              Notifikasi WhatsApp Pelanggan
                            </span>
                            <button
                              type="button"
                              onClick={() => handleCopyWa(order)}
                              className="flex min-h-[32px] items-center gap-1 rounded border border-[#E2E8F0] bg-white px-2 text-[11px] font-semibold text-[#0F172A] hover:bg-[#F1F5F9]"
                            >
                              {copiedWaId === order.id ? (
                                <>
                                  <Check className="h-3 w-3 text-[#059669]" strokeWidth={2} aria-hidden="true" />
                                  <span>Tersalin</span>
                                </>
                              ) : (
                                <>
                                  <Copy className="h-3 w-3" strokeWidth={1.75} aria-hidden="true" />
                                  <span>Salin WA</span>
                                </>
                              )}
                            </button>
                          </div>
                          <p className="mt-1 text-[11px] leading-relaxed text-[#475569]">
                            {latestWa.message}
                          </p>
                        </div>
                      )}
                    </div>

                    <div className="mt-3 flex items-center justify-between gap-2 border-t border-[#E2E8F0] pt-3">
                      <div>
                        <span className="text-[11px] text-[#475569]">
                          Total ({order.paymentMethod})
                        </span>
                        <p className="tabular-nums text-sm font-bold text-[#0F172A]">
                          {formatRupiah(order.grandTotal)}
                        </p>
                      </div>

                      {nextLabel ? (
                        <button
                          type="button"
                          onClick={() => advanceOrderStatus(order.id)}
                          className="flex min-h-[44px] items-center gap-1.5 rounded-lg bg-[#047857] px-4 text-xs font-bold text-white hover:bg-[#065F46]"
                        >
                          <span>{nextLabel}</span>
                          <ArrowRight className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                        </button>
                      ) : (
                        <span className="flex min-h-[40px] items-center gap-1 text-xs font-bold text-[#059669]">
                          <Check className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                          <span>Order Selesai</span>
                        </span>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* TAB 2: BRANCH-ISOLATED STOCK MANAGEMENT */}
      {branchAdminTab === 'inventory' && (
        <section aria-label="Pengelolaan Stok Produk Cabang" className="rounded-xl border border-[#E2E8F0] bg-white p-4">
          <div className="flex flex-col gap-2 border-b border-[#E2E8F0] pb-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="font-display text-sm font-bold text-[#0F172A]">
                Stok Produk Cabang — {adminBranch.name}
              </h2>
              <p className="text-xs text-[#475569]">
                Perubahan stok langsung tersinkron ke etalase pelanggan cabang {adminBranch.branchCode}. Set ke 0 untuk menguji notifikasi stok kosong saat pelanggan pindah cabang.
              </p>
            </div>

            <div className="flex shrink-0 gap-1 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-0.5">
              <button
                type="button"
                onClick={() => setStockFilter('all')}
                className={`min-h-[36px] rounded-md px-3 text-xs font-bold ${
                  stockFilter === 'all'
                    ? 'bg-[#0F172A] text-white'
                    : 'text-[#475569] hover:text-[#0F172A]'
                }`}
              >
                Semua ({branchStockRows.length})
              </button>
              <button
                type="button"
                onClick={() => setStockFilter('low')}
                className={`min-h-[36px] rounded-md px-3 text-xs font-bold ${
                  stockFilter === 'low'
                    ? 'bg-[#0F172A] text-white'
                    : 'text-[#475569] hover:text-[#0F172A]'
                }`}
              >
                Stok Menipis ({lowStockCount})
              </button>
            </div>
          </div>

          {visibleStockRows.length === 0 ? (
            <div className="py-10 text-center">
              <p className="text-sm font-bold text-[#0F172A]">Semua Stok Cabang Aman</p>
              <p className="mt-1 text-xs text-[#475569]">
                Tidak ada SKU dengan stok di bawah 10 unit pada {adminBranch.name}.
              </p>
            </div>
          ) : (
            <div className="mt-2 divide-y divide-[#E2E8F0]">
              {visibleStockRows.map(({ product, promoPrice, basePrice, stockQty }) => (
                <div
                  key={product.id}
                  className="flex flex-wrap items-center justify-between gap-2 py-2.5"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-bold text-[#0F172A]">{product.name}</p>
                    <p className="tabular-nums text-[11px] text-[#475569]">
                      {product.sku} · {product.category} · {formatRupiah(promoPrice ?? basePrice)}
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => updateBranchStock(adminBranchId, product.id, 0)}
                      className="min-h-[36px] rounded-md border border-[#E2E8F0] px-2.5 text-[11px] font-semibold text-[#DC2626] hover:bg-[#FEF2F2]"
                    >
                      Set 0
                    </button>
                    <button
                      type="button"
                      onClick={() => updateBranchStock(adminBranchId, product.id, stockQty - 5)}
                      aria-label={`Kurangi 5 stok ${product.name}`}
                      className="min-h-[36px] min-w-[36px] rounded-md border border-[#E2E8F0] bg-[#F8FAFC] text-xs font-bold text-[#0F172A] hover:bg-[#F1F5F9]"
                    >
                      -5
                    </button>
                    <span
                      className={`tabular-nums w-12 text-center text-xs font-bold ${
                        stockQty === 0
                          ? 'text-[#DC2626]'
                          : stockQty <= 10
                          ? 'text-[#B45309]'
                          : 'text-[#059669]'
                      }`}
                    >
                      {stockQty}
                    </span>
                    <button
                      type="button"
                      onClick={() => updateBranchStock(adminBranchId, product.id, stockQty + 10)}
                      aria-label={`Tambah 10 stok ${product.name}`}
                      className="min-h-[36px] min-w-[44px] rounded-md bg-[#047857] px-2.5 text-xs font-bold text-white hover:bg-[#065F46]"
                    >
                      +10
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
