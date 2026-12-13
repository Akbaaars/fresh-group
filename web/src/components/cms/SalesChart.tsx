import { useId } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { ApiHqSalesPoint } from '../../lib/api';
import { formatCompactRp, formatRp } from './cmsUtils';

interface SalesChartProps {
  points: ApiHqSalesPoint[];
}

interface SalesTooltipPayloadItem {
  payload?: ApiHqSalesPoint;
}

interface SalesTooltipProps {
  active?: boolean;
  payload?: ReadonlyArray<SalesTooltipPayloadItem>;
}

function SalesTooltip({ active, payload }: SalesTooltipProps) {
  const point = active ? payload?.[0]?.payload : undefined;
  if (!point) return null;

  return (
    <div className="cms-chart-tooltip">
      <div className="cms-chart-tooltip-head">
        {point.label} ({point.orders} pesanan)
      </div>
      <div className="cms-chart-tooltip-val">{formatRp(point.revenue)}</div>
      <div className="cms-chart-tooltip-prev">Periode lalu: {formatRp(point.prev)}</div>
    </div>
  );
}

export default function SalesChart({ points }: SalesChartProps) {
  const gradId = useId().replace(/:/g, '');
  const areaGradientId = `cmsSalesArea-${gradId}`;

  if (points.length === 0) {
    return <div className="cms-empty">Data tren penjualan belum tersedia.</div>;
  }

  const maxRaw = Math.max(...points.map((point) => Math.max(point.revenue, point.prev)), 0);
  const hasRevenue = maxRaw > 0;
  const maxVal = hasRevenue ? Math.ceil((maxRaw * 1.15) / 1000) * 1000 : 100_000;

  return (
    <div
      className="cms-chart-wrap"
      role="img"
      aria-label="Grafik tren penjualan berdasarkan data pesanan"
    >
      <div className="cms-recharts-box">
        <ResponsiveContainer width="100%" height="100%" minWidth={0}>
          <AreaChart data={points} margin={{ top: 14, right: 16, left: 4, bottom: 4 }}>
            <defs>
              <linearGradient id={areaGradientId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#2E7D1E" stopOpacity={0.18} />
                <stop offset="100%" stopColor="#2E7D1E" stopOpacity={0.01} />
              </linearGradient>
            </defs>

            <CartesianGrid stroke="rgba(28, 25, 23, 0.08)" strokeDasharray="3 4" vertical={false} />

            <XAxis
              dataKey="label"
              axisLine={{ stroke: '#E7E5E4' }}
              tickLine={false}
              tick={{ fill: '#78716C', fontSize: 11 }}
              dy={6}
            />

            <YAxis
              domain={[0, maxVal]}
              axisLine={false}
              tickLine={false}
              width={64}
              tick={{
                fill: '#78716C',
                fontSize: 11,
                style: { fontVariantNumeric: 'tabular-nums' },
              }}
              tickFormatter={(value: number) => (value === 0 ? 'Rp 0' : formatCompactRp(value))}
            />

            <Tooltip
              content={<SalesTooltip />}
              cursor={{ stroke: 'rgba(46, 125, 30, 0.35)', strokeDasharray: '3 3' }}
            />

            <Area
              type="monotone"
              dataKey="prev"
              name="Periode lalu"
              stroke="#A8A29E"
              strokeWidth={1.75}
              strokeDasharray="4 4"
              fill="none"
              fillOpacity={0}
              dot={false}
              activeDot={{ r: 4, fill: '#A8A29E', stroke: '#FAFAF9', strokeWidth: 1.5 }}
              isAnimationActive={false}
            />

            <Area
              type="monotone"
              dataKey="revenue"
              name="Periode ini"
              stroke="#2E7D1E"
              strokeWidth={2.25}
              fill={`url(#${areaGradientId})`}
              dot={{ r: 3, fill: '#FFFFFF', stroke: '#2E7D1E', strokeWidth: 2 }}
              activeDot={{ r: 5, fill: '#2E7D1E', stroke: '#FFFFFF', strokeWidth: 2 }}
              isAnimationActive={false}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {!hasRevenue ? (
        <p className="cms-muted-text" style={{ marginTop: 8, textAlign: 'center' }}>
          Belum ada transaksi tercatat pada rentang waktu ini. Grafik akan terisi otomatis saat
          pesanan masuk.
        </p>
      ) : null}
    </div>
  );
}
