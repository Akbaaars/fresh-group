import { useMemo, useState } from 'react';
import {
  AlertCircle,
  BarChart3,
  CheckCircle2,
  Clock,
  ReceiptText,
  ShoppingBag,
  TrendingUp,
} from 'lucide-react';
import { useFreshStore } from '../state/FreshStoreContext';
import type { RegionCode } from '../types/freshgroup';
import { computeExecutiveAnalytics, formatRupiah } from '../utils/commerce';

type ChartMetric = 'revenue' | 'orders' | 'sla';
type TableSort = 'revenue_desc' | 'orders_desc' | 'sla_asc';

export function OwnerDashboard() {
  const { setMode, regions, branches, orders } = useFreshStore();

  const [selectedRegion, setSelectedRegion] = useState<'ALL' | RegionCode>('ALL');
  const [chartMetric, setChartMetric] = useState<ChartMetric>('revenue');
  const [tableSort, setTableSort] = useState<TableSort>('revenue_desc');

  const analytics = useMemo(
    () => computeExecutiveAnalytics(orders, branches, regions, selectedRegion),
    [branches, orders, regions, selectedRegion]
  );

  const sortedBranches = useMemo(() => {
    const copy = [...analytics.branchMetrics];
    if (tableSort === 'revenue_desc') {
      copy.sort((a, b) => b.revenue - a.revenue);
    } else if (tableSort === 'orders_desc') {
      copy.sort((a, b) => b.orderCount - a.orderCount || b.revenue - a.revenue);
    } else {
      copy.sort((a, b) => (a.avgSlaMinutes || 999) - (b.avgSlaMinutes || 999));
    }
    return copy;
  }, [analytics.branchMetrics, tableSort]);

  const maxChartValue = useMemo(() => {
    if (sortedBranches.length === 0) return 1;
    if (chartMetric === 'revenue') {
      return Math.max(1, ...sortedBranches.map((b) => b.revenue));
    }
    if (chartMetric === 'orders') {
      return Math.max(1, ...sortedBranches.map((b) => b.orderCount));
    }
    return Math.max(analytics.slaTargetMinutes + 10, ...sortedBranches.map((b) => b.avgSlaMinutes));
  }, [analytics.slaTargetMinutes, chartMetric, sortedBranches]);

  return (
    <div className="mx-auto w-full max-w-6xl space-y-4 px-3 py-4 sm:px-6">
      {/* Executive Header + City Scope Filter */}
      <section className="flex flex-col gap-3 rounded-xl border border-[#E2E8F0] bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-bold text-[#047857]">
            Executive View · Fresh Group HQ Jambi
          </p>
          <h1 className="font-display mt-0.5 text-xl font-bold text-[#0F172A]">
            Dasbor Performa Grup & Komparasi Cabang
          </h1>
          <p className="mt-0.5 text-xs text-[#475569]">
            Pemantauan omzet gabungan, volume transaksi lintas kota, dan kepatuhan SLA waktu proses cabang.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div role="group" aria-label="Filter Wilayah Kota" className="flex flex-wrap gap-1 rounded-lg bg-[#F1F5F9] p-1">
            <button
              type="button"
              onClick={() => setSelectedRegion('ALL')}
              className={`min-h-[38px] whitespace-nowrap rounded-md px-2.5 text-xs font-bold ${
                selectedRegion === 'ALL'
                  ? 'bg-[#0F172A] text-white'
                  : 'text-[#475569] hover:text-[#0F172A]'
              }`}
            >
              Semua Kota
            </button>
            {regions.map((r) => (
              <button
                key={r.code}
                type="button"
                onClick={() => setSelectedRegion(r.code)}
                className={`min-h-[38px] whitespace-nowrap rounded-md px-2.5 text-xs font-bold ${
                  selectedRegion === r.code
                    ? 'bg-[#047857] text-white'
                    : 'text-[#475569] hover:text-[#0F172A]'
                }`}
              >
                {r.name}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setMode('customer')}
            className="flex min-h-[40px] items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#E2E8F0] bg-white px-3 text-xs font-bold text-[#0F172A] hover:bg-[#F8FAFC]"
          >
            <ShoppingBag className="h-3.5 w-3.5 text-[#059669]" strokeWidth={1.75} aria-hidden="true" />
            <span>Etalase Pelanggan</span>
          </button>
        </div>
      </section>

      {/* (a) Ringkasan Omzet Gabungan Grup & Total Transaksi Lintas Kota */}
      <section aria-label="Ringkasan Omzet Gabungan Grup" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-3.5">
          <p className="flex items-center gap-1.5 text-xs font-semibold text-[#475569]">
            <TrendingUp className="h-4 w-4 text-[#059669]" strokeWidth={1.75} aria-hidden="true" />
            <span>Omzet Gabungan Grup</span>
          </p>
          <p className="tabular-nums font-display mt-1.5 text-xl font-bold text-[#0F172A]">
            {formatRupiah(analytics.totalRevenue)}
          </p>
          <p className="mt-0.5 text-[11px] text-[#475569]">
            Bertambah real-time saat pelanggan checkout
          </p>
        </div>

        <div className="rounded-xl border border-[#E2E8F0] bg-white p-3.5">
          <p className="flex items-center gap-1.5 text-xs font-semibold text-[#475569]">
            <ReceiptText className="h-4 w-4 text-[#059669]" strokeWidth={1.75} aria-hidden="true" />
            <span>Total Transaksi Lintas Kota</span>
          </p>
          <p className="tabular-nums font-display mt-1.5 text-xl font-bold text-[#0F172A]">
            {analytics.totalOrders} Transaksi
          </p>
          <p className="tabular-nums mt-0.5 text-[11px] text-[#475569]">
            {analytics.completedOrders} selesai · {analytics.activeOrders} sedang berjalan
          </p>
        </div>

        <div className="rounded-xl border border-[#E2E8F0] bg-white p-3.5">
          <p className="flex items-center gap-1.5 text-xs font-semibold text-[#475569]">
            <ShoppingBag className="h-4 w-4 text-[#B45309]" strokeWidth={1.75} aria-hidden="true" />
            <span>Rata-Rata Nilai Belanja</span>
          </p>
          <p className="tabular-nums font-display mt-1.5 text-xl font-bold text-[#0F172A]">
            {formatRupiah(analytics.averageOrderValue)}
          </p>
          <p className="mt-0.5 text-[11px] text-[#475569]">Average order value per struk</p>
        </div>

        <div className="rounded-xl border border-[#E2E8F0] bg-white p-3.5">
          <p className="flex items-center gap-1.5 text-xs font-semibold text-[#475569]">
            <Clock className="h-4 w-4 text-[#059669]" strokeWidth={1.75} aria-hidden="true" />
            <span>Rata-Rata SLA Proses</span>
          </p>
          <p className="tabular-nums font-display mt-1.5 text-xl font-bold text-[#0F172A]">
            {analytics.avgSlaMinutes > 0 ? `${analytics.avgSlaMinutes} Menit` : '—'}
          </p>
          <p className="tabular-nums mt-0.5 text-[11px] text-[#475569]">
            Target standar grup ≤ {analytics.slaTargetMinutes} menit
          </p>
        </div>
      </section>

      {/* Ringkasan Lintas 3 Kota (Jambi, Palembang, Tanggerang) */}
      <section aria-label="Performa Lintas 3 Kota" className="grid grid-cols-1 gap-3 md:grid-cols-3">
        {analytics.citySummaries.map((city) => {
          const allRevenue = Math.max(
            1,
            analytics.citySummaries.reduce((acc, c) => acc + c.revenue, 0)
          );
          const sharePct = Math.round((city.revenue / allRevenue) * 100);
          const isSelected = selectedRegion === city.regionCode;

          return (
            <button
              key={city.regionCode}
              type="button"
              onClick={() =>
                setSelectedRegion(isSelected ? 'ALL' : city.regionCode)
              }
              className={`rounded-xl border bg-white p-4 text-left transition-colors ${
                isSelected
                  ? 'border-[#059669] ring-1 ring-[#059669]'
                  : 'border-[#E2E8F0] hover:border-[#CBD5E1]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div>
                  <span className="font-mono-code text-xs font-bold text-[#047857]">
                    {city.regionCode}
                  </span>
                  <h2 className="font-display text-base font-bold text-[#0F172A]">
                    {city.regionName}
                  </h2>
                </div>
                <span className="tabular-nums text-xs font-semibold text-[#475569]">
                  {city.branchCount} Cabang
                </span>
              </div>

              <p className="tabular-nums font-display mt-3 text-xl font-bold text-[#0F172A]">
                {formatRupiah(city.revenue)}
              </p>
              <p className="tabular-nums mt-0.5 text-xs text-[#475569]">
                {city.orderCount} order · AOV {formatRupiah(city.aov)} · SLA {city.avgSlaMinutes} mnt
              </p>

              <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-[#F1F5F9]">
                <div
                  className="h-full origin-left bg-[#059669] transition-transform duration-200"
                  style={{ transform: `scaleX(${Math.max(0.06, sharePct / 100)})` }}
                />
              </div>
              <p className="tabular-nums mt-1.5 text-[11px] font-semibold text-[#475569]">
                Kontribusi omzet grup: {sharePct}%
              </p>
            </button>
          );
        })}
      </section>

      {/* (b) Grafik Perbandingan Performa Antar Cabang */}
      <section aria-label="Grafik Perbandingan Performa Cabang" className="rounded-xl border border-[#E2E8F0] bg-white p-4">
        <div className="flex flex-col gap-2 border-b border-[#E2E8F0] pb-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-display flex items-center gap-1.5 text-base font-bold text-[#0F172A]">
              <BarChart3 className="h-4 w-4 text-[#059669]" strokeWidth={1.75} aria-hidden="true" />
              <span>Grafik Perbandingan Antar Cabang</span>
            </h2>
            <p className="text-xs text-[#475569]">
              Bandingkan capaian omzet, jumlah order, dan rata-rata waktu proses (SLA) tiap toko.
            </p>
          </div>

          <div role="tablist" aria-label="Metrik Grafik Cabang" className="flex flex-wrap gap-1 rounded-lg bg-[#F1F5F9] p-1">
            {[
              { id: 'revenue' as const, label: 'Omzet Cabang' },
              { id: 'orders' as const, label: 'Jumlah Order' },
              { id: 'sla' as const, label: 'Waktu Proses (SLA)' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={chartMetric === tab.id}
                onClick={() => setChartMetric(tab.id)}
                className={`min-h-[36px] whitespace-nowrap rounded-md px-2.5 text-xs font-bold transition-colors ${
                  chartMetric === tab.id
                    ? 'bg-white text-[#0F172A] shadow-xs'
                    : 'text-[#475569] hover:text-[#0F172A]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-4 space-y-3">
          {sortedBranches.map((branch) => {
            const rawVal =
              chartMetric === 'revenue'
                ? branch.revenue
                : chartMetric === 'orders'
                ? branch.orderCount
                : branch.avgSlaMinutes;
            const ratio = Math.min(1, Math.max(0.03, rawVal / maxChartValue));

            const barColorClass =
              chartMetric === 'sla'
                ? branch.slaStatus === 'attention'
                  ? 'bg-[#EA580C]'
                  : 'bg-[#059669]'
                : chartMetric === 'orders'
                ? 'bg-[#0F172A]'
                : 'bg-[#059669]';

            const displayValue =
              chartMetric === 'revenue'
                ? formatRupiah(branch.revenue)
                : chartMetric === 'orders'
                ? `${branch.orderCount} Order`
                : branch.avgSlaMinutes > 0
                ? `${branch.avgSlaMinutes} menit`
                : 'Belum ada';

            return (
              <div key={branch.branchId} className="space-y-1">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <div className="min-w-0">
                    <span className="font-mono-code font-bold text-[#475569]">
                      {branch.branchCode}
                    </span>{' '}
                    <span className="font-bold text-[#0F172A]">{branch.branchName}</span>{' '}
                    <span className="text-[#475569]">· {branch.regionName}</span>
                  </div>
                  <span className="tabular-nums shrink-0 font-bold text-[#0F172A]">
                    {displayValue}
                  </span>
                </div>

                <div className="relative h-3 w-full overflow-hidden rounded-md bg-[#F1F5F9]">
                  {chartMetric === 'sla' && (
                    <div
                      aria-hidden="true"
                      title={`Batas target SLA ${analytics.slaTargetMinutes} menit`}
                      className="absolute top-0 bottom-0 z-10 w-0.5 bg-[#DC2626]"
                      style={{
                        left: `${Math.min(
                          96,
                          Math.round((analytics.slaTargetMinutes / maxChartValue) * 100)
                        )}%`,
                      }}
                    />
                  )}
                  <div
                    className={`h-full origin-left rounded-md transition-transform duration-200 ${barColorClass}`}
                    style={{ transform: `scaleX(${ratio})` }}
                  />
                </div>
              </div>
            );
          })}
        </div>

        {chartMetric === 'sla' && (
          <p className="mt-3 text-[11px] text-[#475569]">
            Garis merah menandakan batas target SLA grup ({analytics.slaTargetMinutes} menit). Batang oranye menunjukkan cabang dengan rata-rata waktu proses di atas target.
          </p>
        )}
      </section>

      {/* (b) Tabel Perbandingan Performa Antar Cabang */}
      <section aria-label="Tabel Perbandingan Performa Cabang" className="rounded-xl border border-[#E2E8F0] bg-white p-4">
        <div className="flex flex-col gap-2 border-b border-[#E2E8F0] pb-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-display text-base font-bold text-[#0F172A]">
              Tabel Komparasi Performa Cabang
            </h2>
            <p className="text-xs text-[#475569]">
              Tampilan baca-saja tingkat eksekutif tanpa aksi operasional kasir harian.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <label htmlFor="sort-branch-table" className="text-xs font-semibold text-[#475569]">
              Urutkan:
            </label>
            <select
              id="sort-branch-table"
              value={tableSort}
              onChange={(e) => setTableSort(e.target.value as TableSort)}
              className="h-9 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 text-xs font-bold text-[#0F172A]"
            >
              <option value="revenue_desc">Omzet Tertinggi</option>
              <option value="orders_desc">Jumlah Order Terbanyak</option>
              <option value="sla_asc">SLA Tercepat</option>
            </select>
          </div>
        </div>

        <div className="mt-2 overflow-x-auto">
          <table className="w-full min-w-[680px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[#E2E8F0] text-[11px] font-bold text-[#475569]">
                <th scope="col" className="py-2.5 pr-3">Kode & Cabang</th>
                <th scope="col" className="px-3 py-2.5">Kota</th>
                <th scope="col" className="px-3 py-2.5 text-right">Jumlah Order</th>
                <th scope="col" className="px-3 py-2.5 text-right">Omzet Cabang</th>
                <th scope="col" className="px-3 py-2.5 text-right">Rata-Rata Belanja</th>
                <th scope="col" className="py-2.5 pl-3 text-right">Rata-Rata SLA Proses</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {sortedBranches.map((branch) => (
                <tr key={branch.branchId} className="hover:bg-[#F8FAFC]">
                  <td className="py-3 pr-3">
                    <p className="font-bold text-[#0F172A]">{branch.branchName}</p>
                    <p className="font-mono-code text-[11px] text-[#475569]">
                      {branch.branchCode}
                    </p>
                  </td>
                  <td className="px-3 py-3 font-semibold text-[#475569]">
                    {branch.regionName}
                  </td>
                  <td className="tabular-nums px-3 py-3 text-right">
                    <span className="font-bold text-[#0F172A]">{branch.orderCount}</span>
                    <span className="block text-[11px] text-[#475569]">
                      {branch.completedCount} selesai · {branch.activeCount} aktif
                    </span>
                  </td>
                  <td className="tabular-nums px-3 py-3 text-right">
                    <span className="font-bold text-[#0F172A]">
                      {formatRupiah(branch.revenue)}
                    </span>
                    <span className="block text-[11px] text-[#475569]">
                      {branch.revenueSharePct}% porsi
                    </span>
                  </td>
                  <td className="tabular-nums px-3 py-3 text-right font-semibold text-[#0F172A]">
                    {formatRupiah(branch.aov)}
                  </td>
                  <td className="tabular-nums py-3 pl-3 text-right">
                    <div className="inline-flex items-center justify-end gap-1.5">
                      {branch.slaStatus === 'attention' ? (
                        <AlertCircle
                          className="h-3.5 w-3.5 text-[#EA580C]"
                          strokeWidth={2}
                          aria-hidden="true"
                        />
                      ) : (
                        <CheckCircle2
                          className="h-3.5 w-3.5 text-[#059669]"
                          strokeWidth={2}
                          aria-hidden="true"
                        />
                      )}
                      <span
                        className={`font-bold ${
                          branch.slaStatus === 'attention'
                            ? 'text-[#9A3412]'
                            : 'text-[#065F46]'
                        }`}
                      >
                        {branch.avgSlaMinutes > 0 ? `${branch.avgSlaMinutes} mnt` : '—'}
                      </span>
                    </div>
                    <span className="block text-[11px] text-[#475569]">
                      {branch.slaStatus === 'attention'
                        ? `Di atas target (${analytics.slaTargetMinutes} mnt)`
                        : `Sesuai SLA (≤ ${analytics.slaTargetMinutes} mnt)`}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
