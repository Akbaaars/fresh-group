import React, { useEffect, useRef, useState } from 'react';
import {
  TrendingUp,
  ShoppingCart,
  Users,
  Receipt,
  CheckCircle2,
  ArrowRight,
  SlidersHorizontal,
  ShieldCheck,
  Server,
  Volume2,
  VolumeX,
  Ticket,
  RefreshCw,
} from 'lucide-react';
import {
  AuditLogEntry,
  Branch,
  BranchInventoryItem,
  Order,
  OwnerTab,
  Product,
  Region,
  RegionCode,
  Voucher,
} from '../types/freshgroup';
import {
  computeCityAnalytics,
  formatRupiah,
  getNextActionLabel,
  getOrderStatusLabel,
} from '../utils/commerce';

function playCashierAlertChime(): void {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(880, ctx.currentTime);
    osc.frequency.setValueAtTime(1174.66, ctx.currentTime + 0.12);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.36);
  } catch {
    // Ignore browser audio autoplay restrictions
  }
}

interface OwnerDashboardProps {
  activeTab: OwnerTab;
  onSelectTab: (tab: OwnerTab) => void;
  regions: Region[];
  branches: Branch[];
  products: Product[];
  inventory: BranchInventoryItem[];
  orders: Order[];
  vouchers: Voucher[];
  auditLogs: AuditLogEntry[];
  onAdvanceOrderStatus: (orderId: string) => void;
  onToggleBranchStock: (branchId: string, productId: string) => void;
  onUpdateBranchPromoPrice: (branchId: string, productId: string, newPromoPrice: number | null) => void;
  onCreateVoucher: (payload: {
    code: string;
    title: string;
    regionCode: RegionCode | null;
    discountValue: number;
    minPurchase: number;
  }) => Promise<{ ok: boolean; message: string }>;
  onSimulatePosSync: (branchId: string) => Promise<{ ok: boolean; message: string }>;
}

export const OwnerDashboard: React.FC<OwnerDashboardProps> = ({
  activeTab,
  onSelectTab,
  regions,
  branches,
  products,
  inventory,
  orders,
  vouchers,
  auditLogs,
  onAdvanceOrderStatus,
  onToggleBranchStock,
  onUpdateBranchPromoPrice,
  onCreateVoucher,
  onSimulatePosSync,
}) => {
  const [selectedRegion, setSelectedRegion] = useState<RegionCode | 'ALL'>('ALL');
  const [selectedBranchId, setSelectedBranchId] = useState<string | 'ALL'>('ALL');
  const [inventoryBranchId, setInventoryBranchId] = useState<string>(branches[0].id);
  const [priceDrafts, setPriceDrafts] = useState<Record<string, string>>({});

  // Cashier Audio Alert (ADM-01)
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const prevPendingCountRef = useRef<number | null>(null);

  // HQ Regional Voucher Form (HQ-02)
  const [voucherCode, setVoucherCode] = useState('');
  const [voucherTitle, setVoucherTitle] = useState('');
  const [voucherRegion, setVoucherRegion] = useState<RegionCode | 'ALL'>('ALL');
  const [voucherDiscount, setVoucherDiscount] = useState('15000');
  const [voucherMinPurchase, setVoucherMinPurchase] = useState('75000');
  const [voucherFeedback, setVoucherFeedback] = useState<string | null>(null);
  const [voucherBusy, setVoucherBusy] = useState(false);

  // POS HMAC-SHA256 Simulation
  const [posSyncBranchId, setPosSyncBranchId] = useState<string>(branches[0].id);
  const [posSyncBusy, setPosSyncBusy] = useState(false);
  const [posSyncStatus, setPosSyncStatus] = useState<string | null>(null);

  const regionBranches =
    selectedRegion === 'ALL'
      ? branches
      : branches.filter((b) => b.regionCode === selectedRegion);

  const analytics = computeCityAnalytics(
    orders,
    branches,
    regions,
    selectedRegion,
    selectedBranchId
  );

  useEffect(() => {
    const prev = prevPendingCountRef.current;
    if (prev !== null && analytics.pendingFulfillmentCount > prev && soundEnabled) {
      playCashierAlertChime();
    }
    prevPendingCountRef.current = analytics.pendingFulfillmentCount;
  }, [analytics.pendingFulfillmentCount, soundEnabled]);

  const handleVoucherSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setVoucherBusy(true);
    try {
      const res = await onCreateVoucher({
        code: voucherCode.trim().toUpperCase(),
        title: voucherTitle.trim(),
        regionCode: voucherRegion === 'ALL' ? null : voucherRegion,
        discountValue: Math.max(1000, Number(voucherDiscount) || 10000),
        minPurchase: Math.max(0, Number(voucherMinPurchase) || 50000),
      });
      setVoucherFeedback(res.message);
      if (res.ok) {
        setVoucherCode('');
        setVoucherTitle('');
      }
    } finally {
      setVoucherBusy(false);
    }
  };

  const handleTriggerPosSync = async () => {
    setPosSyncBusy(true);
    try {
      const res = await onSimulatePosSync(posSyncBranchId);
      setPosSyncStatus(res.message);
    } finally {
      setPosSyncBusy(false);
    }
  };

  const filteredOrders = orders.filter((o) => {
    if (selectedRegion !== 'ALL' && o.regionCode !== selectedRegion) return false;
    if (selectedBranchId !== 'ALL' && o.branchId !== selectedBranchId) return false;
    return true;
  });

  const branchMap = new Map(branches.map((b) => [b.id, b]));
  const maxCityRevenue = Math.max(
    1,
    ...analytics.citySummaries.map((c) => c.revenue)
  );

  const invBranch = branchMap.get(inventoryBranchId) ?? branches[0];
  const branchInventoryRows = inventory.filter((row) => row.branchId === invBranch.id);
  const productMap = new Map(products.map((p) => [p.id, p]));

  return (
    <div className="max-w-7xl mx-auto px-4 md:px-6 pt-5 pb-24 md:pb-16 space-y-6">
      {/* Executive Header & Multi-City Filter Bar */}
      <section className="bg-white border border-slate-200 rounded-2xl p-4 md:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-emerald-700">
            Executive Control Center · Kantor Pusat Jambi
          </p>
          <h1 className="text-xl md:text-2xl font-extrabold text-slate-900 mt-0.5">
            Operasional Cabang &amp; Analitik Lintas Kota
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* City Filter Buttons */}
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl overflow-x-auto">
            <button
              type="button"
              onClick={() => {
                setSelectedRegion('ALL');
                setSelectedBranchId('ALL');
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                selectedRegion === 'ALL'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Semua Kota
            </button>
            {regions.map((reg) => (
              <button
                key={reg.code}
                type="button"
                onClick={() => {
                  setSelectedRegion(reg.code);
                  setSelectedBranchId('ALL');
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  selectedRegion === reg.code
                    ? 'bg-white text-emerald-700 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {reg.name}
              </button>
            ))}
          </div>

          {/* Branch Dropdown */}
          <select
            aria-label="Filter Cabang Spesifik"
            value={selectedBranchId}
            onChange={(e) => setSelectedBranchId(e.target.value)}
            className="px-3 py-2 text-xs font-semibold bg-white border border-slate-200 rounded-xl text-slate-800 focus:outline-none focus:border-emerald-600 cursor-pointer"
          >
            <option value="ALL">Semua Cabang ({regionBranches.length})</option>
            {regionBranches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.branchCode} · {b.name}
              </option>
            ))}
          </select>
        </div>
      </section>

      {/* Mobile Sub-Tab Selector */}
      <div className="flex md:hidden items-center gap-1.5 overflow-x-auto no-scrollbar">
        {(
          [
            { id: 'overview', label: 'Analitik Pusat' },
            { id: 'cashier', label: `Antrean Kasir (${analytics.pendingFulfillmentCount})` },
            { id: 'inventory', label: 'Stok Cabang' },
            { id: 'pos_audit', label: 'POS & Audit' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => onSelectTab(tab.id)}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === tab.id
                ? 'bg-slate-900 text-white'
                : 'bg-white border border-slate-200 text-slate-700'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* 4 Real-Time KPI Cards */}
      <section aria-label="Ringkasan KPI Operasional" className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-5">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Omzet Online Hari Ini</span>
            <TrendingUp className="w-4 h-4 text-emerald-600" aria-hidden="true" />
          </div>
          <p className="text-xl md:text-2xl font-extrabold text-slate-900 tabular-nums mt-2">
            {formatRupiah(analytics.totalRevenue)}
          </p>
          <p className="text-xs text-emerald-700 font-medium mt-1">
            Tersinkronisasi langsung dengan checkout
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Total Transaksi</span>
            <ShoppingCart className="w-4 h-4 text-emerald-600" aria-hidden="true" />
          </div>
          <p className="text-xl md:text-2xl font-extrabold text-slate-900 tabular-nums mt-2">
            {analytics.totalOrders}
          </p>
          <p className="text-xs text-slate-500 mt-1 tabular-nums">
            {analytics.pendingFulfillmentCount} pesanan sedang diproses kasir
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Member Aktif Lintas Kota</span>
            <Users className="w-4 h-4 text-amber-500" aria-hidden="true" />
          </div>
          <p className="text-xl md:text-2xl font-extrabold text-slate-900 tabular-nums mt-2">
            {analytics.activeMembers.toLocaleString('id-ID')}
          </p>
          <p className="text-xs text-slate-500 mt-1">Akun terpadu kasir &amp; aplikasi</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Rata-Rata Keranjang (AOV)</span>
            <Receipt className="w-4 h-4 text-slate-600" aria-hidden="true" />
          </div>
          <p className="text-xl md:text-2xl font-extrabold text-slate-900 tabular-nums mt-2">
            {formatRupiah(analytics.averageOrderValue)}
          </p>
          <p className="text-xs text-slate-500 mt-1">Didorong rak Tebus Murah &amp; Poin</p>
        </div>
      </section>

      {/* TAB 1: OVERVIEW & ANALYTICS */}
      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* City Comparison Chart */}
          <section className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Perbandingan Omzet per Kota
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Agregasi real-time Jambi (HQ), Palembang, dan Kaliwungu
              </p>
            </div>

            <div className="space-y-4">
              {analytics.citySummaries.map((city) => {
                const widthPct = Math.max(8, Math.round((city.revenue / maxCityRevenue) * 100));
                return (
                  <div key={city.regionCode} className="space-y-1.5">
                    <div className="flex items-baseline justify-between text-xs">
                      <span className="font-bold text-slate-900">
                        {city.regionName} ({city.branchCount} Cabang)
                      </span>
                      <span className="font-extrabold text-slate-900 tabular-nums">
                        {formatRupiah(city.revenue)}
                      </span>
                    </div>
                    <div className="h-3 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-emerald-600 rounded-full transition-all duration-300"
                        style={{ width: `${widthPct}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-between text-xs text-slate-500 tabular-nums">
                      <span>{city.orderCount} transaksi</span>
                      <span>AOV {formatRupiah(city.aov)}</span>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
              <span className="text-xs text-slate-500">
                {analytics.pendingFulfillmentCount} pesanan menunggu aksi kasir
              </span>
              <button
                type="button"
                onClick={() => onSelectTab('cashier')}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 hover:underline cursor-pointer"
              >
                <span>Buka Antrean Kasir</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          </section>

          {/* Branch Performance Table */}
          <section className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Performa Cabang Aktif
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Rincian transaksi dan integrasi kasir tiap cabang
                </p>
              </div>
              <button
                type="button"
                onClick={() => onSelectTab('inventory')}
                className="text-xs font-semibold text-emerald-700 hover:underline cursor-pointer"
              >
                Kelola Stok Cabang
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500">
                    <th className="py-2.5 pr-3 font-semibold">Cabang</th>
                    <th className="py-2.5 px-3 font-semibold">Kota</th>
                    <th className="py-2.5 px-3 font-semibold">Adapter POS</th>
                    <th className="py-2.5 px-3 font-semibold text-right">Order</th>
                    <th className="py-2.5 pl-3 font-semibold text-right">Omzet</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {regionBranches.map((br) => {
                    const brOrders = orders.filter(
                      (o) => o.branchId === br.id && o.status !== 'cancelled'
                    );
                    const brRev = brOrders.reduce((s, o) => s + o.grandTotal, 0);
                    return (
                      <tr key={br.id} className="hover:bg-slate-50/70">
                        <td className="py-3 pr-3">
                          <p className="font-semibold text-slate-900">{br.name}</p>
                          <p className="font-mono-code text-[11px] text-slate-500">
                            {br.branchCode}
                          </p>
                        </td>
                        <td className="py-3 px-3 text-slate-700">{br.regionCode}</td>
                        <td className="py-3 px-3 text-slate-600">{br.posAdapterType}</td>
                        <td className="py-3 px-3 text-right font-semibold tabular-nums text-slate-900">
                          {brOrders.length}
                        </td>
                        <td className="py-3 pl-3 text-right font-bold tabular-nums text-emerald-700">
                          {formatRupiah(brRev)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {/* TAB 2: LIVE CASHIER FULFILLMENT QUEUE */}
      {activeTab === 'cashier' && (
        <section className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Antrean Pesanan Masuk Kasir (Live Queue)
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Klik tombol aksi 1-klik untuk memproses pesanan. Status pembeli &amp; pesan WhatsApp otomatis diperbarui.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  const next = !soundEnabled;
                  setSoundEnabled(next);
                  if (next) playCashierAlertChime();
                }}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer ${
                  soundEnabled
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                    : 'bg-slate-50 border-slate-200 text-slate-600'
                }`}
              >
                {soundEnabled ? (
                  <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
                ) : (
                  <VolumeX className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                <span>Suara Order: {soundEnabled ? 'Aktif' : 'Mati'}</span>
              </button>
              <span className="text-xs font-semibold text-slate-600 tabular-nums">
                Menampilkan {filteredOrders.length} pesanan
              </span>
            </div>
          </div>

          {analytics.pendingFulfillmentCount > 0 && (
            <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-between gap-3 text-xs">
              <span className="font-semibold text-amber-900">
                {analytics.pendingFulfillmentCount} pesanan aktif perlu diproses segera agar slot pengiriman tetap tepat waktu.
              </span>
            </div>
          )}

          {filteredOrders.length === 0 ? (
            <div className="py-12 text-center border border-dashed border-slate-200 rounded-xl">
              <p className="text-sm font-semibold text-slate-900">
                Belum ada pesanan pada filter cabang ini
              </p>
              <p className="text-xs text-slate-500 mt-1">
                Ubah filter ke Semua Kota atau buat pesanan baru dari Mode Pembeli.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredOrders.map((ord) => {
                const br = branchMap.get(ord.branchId);
                const nextLabel = getNextActionLabel(ord.status, ord.fulfillmentType);

                return (
                  <article
                    key={ord.id}
                    className={`p-4 md:p-5 rounded-xl border transition-colors ${
                      ord.status === 'pending'
                        ? 'border-amber-300 bg-amber-50/40'
                        : 'border-slate-200 bg-white'
                    }`}
                  >
                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                      <div className="space-y-1.5 min-w-0">
                        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                          <span className="font-mono-code font-bold text-slate-900">
                            {ord.orderNumber}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{br?.name ?? ord.branchId}</span>
                          <span aria-hidden="true">·</span>
                          <span>{ord.createdAt}</span>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-sm md:text-base font-bold text-slate-900">
                            {ord.customerName}
                          </h3>
                          <span className="text-xs text-slate-500">
                            ({ord.fulfillmentType === 'pickup' ? 'Ambil di Toko' : 'Kurir Toko'} ·{' '}
                            {ord.paymentMethod})
                          </span>
                        </div>

                        <div className="text-xs text-slate-600 space-y-0.5">
                          {ord.items.map((it) => (
                            <p key={it.productId}>
                              <span className="font-semibold text-slate-800">
                                {it.qty}x {it.name}
                              </span>
                              {it.notes ? (
                                <span className="text-orange-700 font-medium">
                                  {' '}
                                  — Catatan: &ldquo;{it.notes}&rdquo;
                                </span>
                              ) : null}
                            </p>
                          ))}
                        </div>
                      </div>

                      <div className="flex flex-row lg:flex-col items-center lg:items-end justify-between gap-3 shrink-0">
                        <div className="text-left lg:text-right">
                          <p className="text-xs font-semibold text-emerald-700">
                            {getOrderStatusLabel(ord.status)}
                          </p>
                          <p className="text-base md:text-lg font-extrabold text-slate-900 tabular-nums">
                            {formatRupiah(ord.grandTotal)}
                          </p>
                        </div>

                        {nextLabel ? (
                          <button
                            type="button"
                            onClick={() => onAdvanceOrderStatus(ord.id)}
                            className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-colors cursor-pointer whitespace-nowrap min-h-[40px]"
                          >
                            {nextLabel}
                          </button>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                            <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                            Selesai Diproses
                          </span>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* TAB 3: BRANCH STOCK, REGIONAL PRICE & HQ VOUCHER CONTROL */}
      {activeTab === 'inventory' && (
        <div className="space-y-6">
          <section className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                  <SlidersHorizontal className="w-5 h-5 text-emerald-600" aria-hidden="true" />
                  <span>Kontrol Stok &amp; Harga Promo per Cabang</span>
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Menonaktifkan item di cabang ini tidak memengaruhi ketersediaan stok di kota atau cabang lain.
                </p>
              </div>

              <select
                aria-label="Pilih cabang untuk kelola stok"
                value={invBranch.id}
                onChange={(e) => setInventoryBranchId(e.target.value)}
                className="px-3.5 py-2.5 text-xs font-semibold bg-white border border-slate-300 rounded-xl text-slate-900 focus:outline-none focus:border-emerald-600 cursor-pointer"
              >
                {branches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.regionCode} · {b.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500">
                    <th className="py-2.5 pr-3 font-semibold">SKU &amp; Produk</th>
                    <th className="py-2.5 px-3 font-semibold text-right">Harga Normal</th>
                    <th className="py-2.5 px-3 font-semibold text-right">Harga Promo Cabang</th>
                    <th className="py-2.5 px-3 font-semibold text-right">Stok</th>
                    <th className="py-2.5 pl-3 font-semibold text-right">Status di Aplikasi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {branchInventoryRows.map((row) => {
                    const prod = productMap.get(row.productId);
                    if (!prod) return null;
                    const draftKey = `${row.branchId}-${row.productId}`;
                    const draftVal =
                      priceDrafts[draftKey] ??
                      (row.promoPrice !== null ? String(row.promoPrice) : '');

                    return (
                      <tr key={draftKey} className="hover:bg-slate-50/60">
                        <td className="py-3 pr-3">
                          <p className="font-semibold text-slate-900">{prod.name}</p>
                          <p className="font-mono-code text-[11px] text-slate-500">
                            {prod.sku} · {prod.unit}
                          </p>
                        </td>
                        <td className="py-3 px-3 text-right tabular-nums text-slate-700">
                          {formatRupiah(row.basePrice)}
                        </td>
                        <td className="py-3 px-3 text-right">
                          <div className="inline-flex items-center justify-end gap-1.5">
                            <input
                              type="number"
                              aria-label={`Harga promo ${prod.name}`}
                              value={draftVal}
                              placeholder="Normal"
                              onChange={(e) =>
                                setPriceDrafts((prev) => ({
                                  ...prev,
                                  [draftKey]: e.target.value,
                                }))
                              }
                              className="w-24 px-2 py-1 text-right text-xs tabular-nums border border-slate-300 rounded-lg focus:outline-none focus:border-emerald-600"
                            />
                            <button
                              type="button"
                              onClick={() => {
                                const parsed = Number(draftVal);
                                onUpdateBranchPromoPrice(
                                  row.branchId,
                                  row.productId,
                                  draftVal.trim() === '' || Number.isNaN(parsed) || parsed <= 0
                                    ? null
                                    : parsed
                                );
                              }}
                              className="px-2.5 py-1 rounded-lg bg-slate-900 text-white font-semibold hover:bg-slate-800 cursor-pointer"
                            >
                              Simpan
                            </button>
                          </div>
                        </td>
                        <td className="py-3 px-3 text-right font-semibold tabular-nums text-slate-900">
                          {row.stockQty}
                        </td>
                        <td className="py-3 pl-3 text-right">
                          <button
                            type="button"
                            onClick={() => onToggleBranchStock(row.branchId, row.productId)}
                            className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                              row.isAvailable
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100'
                                : 'bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100'
                            }`}
                          >
                            {row.isAvailable ? 'Tersedia' : 'Stok Habis'}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>

          {/* HQ Regional Voucher Management (HQ-02) */}
          <section className="bg-white border border-slate-200 rounded-2xl p-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-5 space-y-4">
              <div className="flex items-center gap-2">
                <Ticket className="w-5 h-5 text-emerald-600" aria-hidden="true" />
                <h2 className="text-base font-bold text-slate-900">
                  Terbitkan Voucher Promo Regional (HQ)
                </h2>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                Voucher yang diterbitkan langsung tersedia di Dompet Voucher &amp; Checkout pelanggan sesuai target kota.
              </p>

              <form onSubmit={handleVoucherSubmit} className="space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="hq-voucher-code"
                      className="block text-xs font-semibold text-slate-700 mb-1"
                    >
                      Kode Voucher
                    </label>
                    <input
                      id="hq-voucher-code"
                      type="text"
                      required
                      value={voucherCode}
                      onChange={(e) => setVoucherCode(e.target.value)}
                      placeholder="FRESHJAMBI15"
                      className="w-full px-3 py-2 text-xs font-mono-code uppercase border border-slate-300 rounded-xl focus:outline-none focus:border-emerald-600"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="hq-voucher-region"
                      className="block text-xs font-semibold text-slate-700 mb-1"
                    >
                      Wilayah Berlaku
                    </label>
                    <select
                      id="hq-voucher-region"
                      value={voucherRegion}
                      onChange={(e) => setVoucherRegion(e.target.value as RegionCode | 'ALL')}
                      className="w-full px-3 py-2 text-xs font-semibold border border-slate-300 rounded-xl bg-white focus:outline-none focus:border-emerald-600"
                    >
                      <option value="ALL">Nasional (Semua Kota)</option>
                      {regions.map((r) => (
                        <option key={r.code} value={r.code}>
                          Khusus {r.name} ({r.code})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="hq-voucher-title"
                    className="block text-xs font-semibold text-slate-700 mb-1"
                  >
                    Judul Promo
                  </label>
                  <input
                    id="hq-voucher-title"
                    type="text"
                    required
                    value={voucherTitle}
                    onChange={(e) => setVoucherTitle(e.target.value)}
                    placeholder="Diskon Akhir Pekan Rp 15.000"
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl focus:outline-none focus:border-emerald-600"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="hq-voucher-discount"
                      className="block text-xs font-semibold text-slate-700 mb-1"
                    >
                      Potongan (Rp)
                    </label>
                    <input
                      id="hq-voucher-discount"
                      type="number"
                      min={1000}
                      step={500}
                      value={voucherDiscount}
                      onChange={(e) => setVoucherDiscount(e.target.value)}
                      className="w-full px-3 py-2 text-xs tabular-nums border border-slate-300 rounded-xl focus:outline-none focus:border-emerald-600"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="hq-voucher-min"
                      className="block text-xs font-semibold text-slate-700 mb-1"
                    >
                      Min. Belanja (Rp)
                    </label>
                    <input
                      id="hq-voucher-min"
                      type="number"
                      min={0}
                      step={5000}
                      value={voucherMinPurchase}
                      onChange={(e) => setVoucherMinPurchase(e.target.value)}
                      className="w-full px-3 py-2 text-xs tabular-nums border border-slate-300 rounded-xl focus:outline-none focus:border-emerald-600"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={voucherBusy}
                  className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 text-white text-xs font-bold cursor-pointer"
                >
                  {voucherBusy ? 'Menerbitkan...' : 'Terbitkan Voucher'}
                </button>
              </form>

              {voucherFeedback && (
                <p className="text-xs font-medium text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-xl p-3">
                  {voucherFeedback}
                </p>
              )}
            </div>

            <div className="lg:col-span-7 space-y-3">
              <h3 className="text-sm font-bold text-slate-900">
                Daftar Voucher Aktif ({vouchers.length})
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {vouchers.map((v) => (
                  <div
                    key={v.code}
                    className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/70"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-mono-code font-bold text-emerald-700">{v.code}</span>
                      <span className="text-slate-500">
                        {v.regionCode ? `Khusus ${v.regionCode}` : 'Nasional'}
                      </span>
                    </div>
                    <p className="text-sm font-bold text-slate-900 mt-1">{v.title}</p>
                    <p className="text-xs text-slate-500 mt-0.5">{v.subtitle}</p>
                  </div>
                ))}
              </div>
            </div>
          </section>
        </div>
      )}

      {/* TAB 4: POS ADAPTER TOPOLOGY & AUDIT LOGS */}
      {activeTab === 'pos_audit' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <section className="lg:col-span-6 bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
            <div className="flex items-center gap-2">
              <Server className="w-5 h-5 text-emerald-600" aria-hidden="true" />
              <h2 className="text-base font-bold text-slate-900">
                Topologi Integrasi POS Lintas Cabang
              </h2>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              Arsitektur POS-Agnostic Adapter memungkinkan setiap cabang terhubung tanpa harus mengganti software kasir lama yang sudah berjalan.
            </p>
            <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl px-4">
              {branches.map((br) => (
                <div
                  key={br.id}
                  className="py-3 flex items-center justify-between gap-3 text-xs"
                >
                  <div>
                    <p className="font-bold text-slate-900">{br.name}</p>
                    <p className="text-slate-500">
                      {br.regionCode} · {br.posSoftwareName}
                    </p>
                  </div>
                  <span className="font-semibold text-emerald-700 text-right shrink-0">
                    {br.posAdapterType}
                  </span>
                </div>
              ))}
            </div>

            {/* Live POS Sync HMAC-SHA256 Tester */}
            <div className="pt-4 border-t border-slate-100 space-y-3">
              <p className="text-xs font-bold text-slate-900">
                Uji Webhook Sinkronisasi POS (HMAC-SHA256 + Anti-Replay 5 Menit)
              </p>
              <div className="flex flex-col sm:flex-row gap-2">
                <select
                  aria-label="Pilih cabang untuk simulasi POS Sync"
                  value={posSyncBranchId}
                  onChange={(e) => setPosSyncBranchId(e.target.value)}
                  className="flex-1 px-3 py-2 text-xs font-semibold border border-slate-300 rounded-xl bg-white focus:outline-none focus:border-emerald-600"
                >
                  {branches.map((br) => (
                    <option key={br.id} value={br.id}>
                      {br.branchCode} · {br.name}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  disabled={posSyncBusy}
                  onClick={handleTriggerPosSync}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:bg-slate-400 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
                >
                  <RefreshCw
                    className={`w-3.5 h-3.5 ${posSyncBusy ? 'animate-spin' : ''}`}
                    aria-hidden="true"
                  />
                  <span>
                    {posSyncBusy ? 'Menyinkronkan...' : 'Simulasi Sinkronisasi POS'}
                  </span>
                </button>
              </div>
              {posSyncStatus && (
                <p className="text-xs font-medium text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-xl p-2.5">
                  {posSyncStatus}
                </p>
              )}
            </div>
          </section>

          <section className="lg:col-span-6 bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-emerald-600" aria-hidden="true" />
              <h2 className="text-base font-bold text-slate-900">
                Log Keamanan &amp; Audit Transaksi (Immutable)
              </h2>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              Mencatat verifikasi harga Zero-Trust, penguncian saldo poin, pembaruan kasir, dan perubahan stok cabang secara berurutan.
            </p>
            <div className="space-y-2.5 max-h-[420px] overflow-y-auto">
              {auditLogs.map((log) => (
                <div
                  key={log.id}
                  className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono-code font-bold text-slate-900">
                      {log.action} · {log.branchCode}
                    </span>
                    <span className="text-slate-400 tabular-nums">{log.timestamp}</span>
                  </div>
                  <p className="text-slate-700">{log.detail}</p>
                  <p className="text-slate-500">Aktor: {log.actor}</p>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}
    </div>
  );
};
