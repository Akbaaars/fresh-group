import { useState } from 'react';
import type { ApiHqSalesPoint } from '../../lib/api';
import { formatCompactRp, formatRp } from './cmsUtils';

interface SalesChartProps {
  points: ApiHqSalesPoint[];
}

export default function SalesChart({ points }: SalesChartProps) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  if (points.length === 0) {
    return <div className="cms-empty">Data tren penjualan belum tersedia.</div>;
  }

  const width = 760;
  const height = 220;
  const padLeft = 66;
  const padRight = 22;
  const padTop = 20;
  const padBottom = 32;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const maxRaw = Math.max(...points.map((point) => Math.max(point.revenue, point.prev)), 0);
  const hasRevenue = maxRaw > 0;
  const maxVal = hasRevenue ? Math.ceil((maxRaw * 1.15) / 1000) * 1000 : 100_000;

  const stepX = points.length > 1 ? plotW / (points.length - 1) : 0;
  const toX = (index: number) =>
    points.length > 1 ? padLeft + index * stepX : padLeft + plotW / 2;
  const toY = (val: number) => padTop + plotH - (Math.max(0, val) / maxVal) * plotH;

  const currentLine = points
    .map(
      (point, index) =>
        `${index === 0 ? 'M' : 'L'} ${toX(index).toFixed(1)} ${toY(point.revenue).toFixed(1)}`,
    )
    .join(' ');

  const prevLine = points
    .map(
      (point, index) =>
        `${index === 0 ? 'M' : 'L'} ${toX(index).toFixed(1)} ${toY(point.prev).toFixed(1)}`,
    )
    .join(' ');

  const areaPath =
    points.length > 1
      ? `${currentLine} L ${toX(points.length - 1).toFixed(1)} ${(padTop + plotH).toFixed(1)} L ${toX(0).toFixed(1)} ${(padTop + plotH).toFixed(1)} Z`
      : '';

  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((ratio) => ({
    value: Math.round(maxVal * ratio),
    y: padTop + plotH * (1 - ratio),
  }));

  const activePoint = hoverIdx !== null ? points[hoverIdx] : null;
  const activeX = hoverIdx !== null ? toX(hoverIdx) : 0;
  const activeY = activePoint ? toY(activePoint.revenue) : 0;
  const tooltipW = 192;
  const tooltipH = 66;
  const tooltipX = Math.min(Math.max(activeX - tooltipW / 2, padLeft), width - padRight - tooltipW);
  const tooltipY = activeY > padTop + tooltipH + 14 ? activeY - tooltipH - 12 : activeY + 14;

  return (
    <div className="cms-chart-wrap">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="cms-chart-svg"
        role="img"
        aria-label="Grafik tren penjualan berdasarkan data pesanan"
        onMouseLeave={() => setHoverIdx(null)}
      >
        <defs>
          <linearGradient id="cmsSalesArea" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#2e7d1e" stopOpacity="0.16" />
            <stop offset="100%" stopColor="#2e7d1e" stopOpacity="0.01" />
          </linearGradient>
        </defs>

        {yTicks.map((tick) => (
          <g key={tick.value}>
            <line
              x1={padLeft}
              x2={width - padRight}
              y1={tick.y}
              y2={tick.y}
              stroke="rgba(24,24,27,0.07)"
              strokeDasharray={tick.value === 0 ? undefined : '3 4'}
            />
            <text
              x={padLeft - 10}
              y={tick.y + 4}
              textAnchor="end"
              fontSize="11"
              fill="#8c857e"
              className="cms-tabular"
            >
              {tick.value === 0 ? 'Rp 0' : formatCompactRp(tick.value)}
            </text>
          </g>
        ))}

        {areaPath ? <path d={areaPath} fill="url(#cmsSalesArea)" /> : null}

        <path d={prevLine} fill="none" stroke="#a8a29e" strokeWidth="1.75" strokeDasharray="4 4" />
        <path d={currentLine} fill="none" stroke="#2e7d1e" strokeWidth="2.25" />

        {points.map((point, index) => {
          const cx = toX(index);
          const cy = toY(point.revenue);
          const isHovered = hoverIdx === index;
          return (
            <g key={`${point.label}-${index}`}>
              <text
                x={cx}
                y={height - 8}
                textAnchor="middle"
                fontSize="11"
                fill={isHovered ? '#18181b' : '#8c857e'}
                fontWeight={isHovered ? 600 : 400}
              >
                {point.label}
              </text>

              {isHovered ? (
                <line
                  x1={cx}
                  x2={cx}
                  y1={padTop}
                  y2={padTop + plotH}
                  stroke="rgba(46,125,30,0.35)"
                  strokeDasharray="3 3"
                />
              ) : null}

              <circle
                cx={cx}
                cy={cy}
                r={isHovered ? 5 : 3}
                fill={isHovered ? '#2e7d1e' : '#ffffff'}
                stroke="#2e7d1e"
                strokeWidth="2"
              />

              <rect
                x={cx - Math.max(stepX / 2, 24)}
                y={padTop}
                width={Math.max(stepX, 48)}
                height={plotH + 24}
                fill="transparent"
                style={{ cursor: 'pointer' }}
                onMouseEnter={() => setHoverIdx(index)}
                onClick={() => setHoverIdx(index)}
              />
            </g>
          );
        })}

        {activePoint ? (
          <g transform={`translate(${tooltipX}, ${tooltipY})`} pointerEvents="none">
            <rect width={tooltipW} height={tooltipH} rx="8" fill="#18181b" />
            <text x="12" y="18" fontSize="11" fill="#a8a29e" fontWeight="500">
              {activePoint.label} ({activePoint.orders} pesanan)
            </text>
            <text
              x="12"
              y="37"
              fontSize="13"
              fill="#ffffff"
              fontWeight="600"
              className="cms-tabular"
            >
              {formatRp(activePoint.revenue)}
            </text>
            <text x="12" y="54" fontSize="11" fill="#d6d3d1" className="cms-tabular">
              Periode lalu: {formatRp(activePoint.prev)}
            </text>
          </g>
        ) : null}
      </svg>

      {!hasRevenue ? (
        <p className="cms-muted-text" style={{ marginTop: 8, textAlign: 'center' }}>
          Belum ada transaksi tercatat pada rentang waktu ini. Grafik akan terisi otomatis saat
          pesanan masuk.
        </p>
      ) : null}
    </div>
  );
}
