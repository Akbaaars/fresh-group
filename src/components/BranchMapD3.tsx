import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as d3 from 'd3';
import type { Feature, FeatureCollection, Polygon } from 'geojson';
import { ZoomIn, ZoomOut, RotateCcw, Compass } from 'lucide-react';
import { Branch, Region, RegionCode } from '../types/freshgroup';
import { formatRupiah } from '../utils/commerce';

interface BranchMapD3Props {
  regions: Region[];
  branches: Branch[];
  selectedCity: RegionCode;
  activeBranchId: string;
  hoveredBranchId: string | null;
  onHoverBranch: (branchId: string | null) => void;
  onSelectCity: (code: RegionCode) => void;
  onSelectBranch: (branchId: string) => void;
}

type MapScope = 'national' | 'city';

const MAP_WIDTH = 560;
const MAP_HEIGHT = 340;

// Clockwise GeoJSON polygons ([lng, lat]) as expected by d3-geo spherical projection
const NUSANTARA_CORRIDOR_GEO: FeatureCollection<Polygon, { name: string }> = {
  type: 'FeatureCollection',
  features: [
    {
      type: 'Feature',
      properties: { name: 'Sumatera' },
      geometry: {
        type: 'Polygon',
        coordinates: [
          [
            [95.3, 5.55],
            [97.9, 4.65],
            [99.2, 3.45],
            [100.6, 2.25],
            [102.2, 1.45],
            [103.4, 0.3],
            [104.1, -0.8],
            [104.35, -1.65],
            [104.8, -2.35],
            [105.6, -3.1],
            [105.95, -4.5],
            [105.85, -5.8],
            [104.6, -5.85],
            [103.6, -5.0],
            [102.2, -3.75],
            [101.1, -2.2],
            [100.2, -0.5],
            [98.9, 1.35],
            [97.8, 2.55],
            [96.1, 4.15],
            [95.3, 5.55],
          ],
        ],
      },
    },
    {
      type: 'Feature',
      properties: { name: 'Bangka' },
      geometry: {
        type: 'Polygon',
        coordinates: [
          [
            [105.15, -1.6],
            [105.65, -1.45],
            [106.35, -1.75],
            [106.75, -2.6],
            [106.2, -3.0],
            [105.45, -2.3],
            [105.15, -1.6],
          ],
        ],
      },
    },
    {
      type: 'Feature',
      properties: { name: 'Jawa' },
      geometry: {
        type: 'Polygon',
        coordinates: [
          [
            [105.4, -6.5],
            [106.05, -6.0],
            [106.95, -6.05],
            [108.2, -6.35],
            [109.1, -6.85],
            [110.1, -6.92],
            [110.65, -6.45],
            [111.4, -6.7],
            [112.6, -7.1],
            [113.4, -7.6],
            [114.55, -7.75],
            [114.45, -8.55],
            [112.8, -8.35],
            [110.9, -8.1],
            [109.2, -7.75],
            [107.8, -7.65],
            [106.3, -7.05],
            [105.4, -6.5],
          ],
        ],
      },
    },
  ],
};

const CITY_CENTERS: Record<RegionCode, { lng: number; lat: number; label: string }> = {
  JBI: { lng: 103.59, lat: -1.608, label: 'Jambi (HQ)' },
  PLM: { lng: 104.782, lat: -2.997, label: 'Palembang' },
  KLW: { lng: 110.233, lat: -6.963, label: 'Kaliwungu' },
};

export const BranchMapD3: React.FC<BranchMapD3Props> = ({
  regions,
  branches,
  selectedCity,
  activeBranchId,
  hoveredBranchId,
  onHoverBranch,
  onSelectCity,
  onSelectBranch,
}) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const zoomBehaviorRef = useRef<d3.ZoomBehavior<SVGSVGElement, unknown> | null>(null);

  const [scope, setScope] = useState<MapScope>('national');
  const [zoomTransform, setZoomTransform] = useState<d3.ZoomTransform>(d3.zoomIdentity);

  const projection = useMemo(() => {
    return d3
      .geoMercator()
      .fitExtent(
        [
          [32, 22],
          [MAP_WIDTH - 32, MAP_HEIGHT - 22],
        ],
        NUSANTARA_CORRIDOR_GEO
      );
  }, []);

  const pathGenerator = useMemo(() => d3.geoPath(projection), [projection]);
  const graticulePath = useMemo(() => pathGenerator(d3.geoGraticule10()) ?? '', [pathGenerator]);

  const landPaths = useMemo(() => {
    return NUSANTARA_CORRIDOR_GEO.features.map((feat: Feature<Polygon, { name: string }>) => ({
      name: feat.properties.name,
      d: pathGenerator(feat) ?? '',
    }));
  }, [pathGenerator]);

  const projectedBranches = useMemo(() => {
    return branches
      .filter((b) => Boolean(b.coordinates))
      .map((branch) => {
        const coords = projection([branch.coordinates!.lng, branch.coordinates!.lat]) ?? [0, 0];
        return {
          branch,
          x: coords[0],
          y: coords[1],
        };
      });
  }, [branches, projection]);

  const projectedCities = useMemo(() => {
    return regions.map((region) => {
      const center = CITY_CENTERS[region.code];
      const coords = projection([center.lng, center.lat]) ?? [0, 0];
      const count = branches.filter((b) => b.regionCode === region.code).length;
      return {
        region,
        x: coords[0],
        y: coords[1],
        count,
      };
    });
  }, [regions, branches, projection]);

  // Logistics / HQ links from Jambi HQ to Palembang & Kaliwungu
  const corridorLinks = useMemo(() => {
    const jbi = projection([CITY_CENTERS.JBI.lng, CITY_CENTERS.JBI.lat]);
    const plm = projection([CITY_CENTERS.PLM.lng, CITY_CENTERS.PLM.lat]);
    const klw = projection([CITY_CENTERS.KLW.lng, CITY_CENTERS.KLW.lat]);
    if (!jbi || !plm || !klw) return [];

    const buildArc = (from: [number, number], to: [number, number]) => {
      const mx = (from[0] + to[0]) / 2;
      const my = (from[1] + to[1]) / 2 - 22;
      return `M ${from[0]},${from[1]} Q ${mx},${my} ${to[0]},${to[1]}`;
    };

    return [
      { id: 'jbi-plm', d: buildArc(jbi, plm) },
      { id: 'jbi-klw', d: buildArc(jbi, klw) },
    ];
  }, [projection]);

  // Initialize d3.zoom behavior
  useEffect(() => {
    if (!svgRef.current) return;
    const svg = d3.select(svgRef.current);

    const zoom = d3
      .zoom<SVGSVGElement, unknown>()
      .scaleExtent([1, 160])
      .translateExtent([
        [-60, -60],
        [MAP_WIDTH + 60, MAP_HEIGHT + 60],
      ])
      .on('zoom', (event: d3.D3ZoomEvent<SVGSVGElement, unknown>) => {
        setZoomTransform(event.transform);
      });

    zoomBehaviorRef.current = zoom;
    svg.call(zoom);

    return () => {
      svg.on('.zoom', null);
    };
  }, []);

  // Compute target transform for city focus vs national overview
  const applyTargetView = (targetScope: MapScope, cityCode: RegionCode) => {
    if (!svgRef.current || !zoomBehaviorRef.current) return;
    const svg = d3.select(svgRef.current);

    if (targetScope === 'national') {
      svg
        .transition()
        .duration(450)
        .call(zoomBehaviorRef.current.transform, d3.zoomIdentity);
      return;
    }

    const cityPoints = projectedBranches.filter((pb) => pb.branch.regionCode === cityCode);
    if (cityPoints.length === 0) return;

    const xs = cityPoints.map((p) => p.x);
    const ys = cityPoints.map((p) => p.y);
    const minX = Math.min(...xs);
    const maxX = Math.max(...xs);
    const minY = Math.min(...ys);
    const maxY = Math.max(...ys);

    const spanX = Math.max(1.2, maxX - minX);
    const spanY = Math.max(1.2, maxY - minY);
    const scale = Math.min(130, Math.max(25, 0.5 / Math.max(spanX / MAP_WIDTH, spanY / MAP_HEIGHT)));
    const cx = (minX + maxX) / 2;
    const cy = (minY + maxY) / 2;

    const targetTransform = d3.zoomIdentity
      .translate(MAP_WIDTH / 2, MAP_HEIGHT / 2)
      .scale(scale)
      .translate(-cx, -cy);

    svg.transition().duration(500).call(zoomBehaviorRef.current.transform, targetTransform);
  };

  // Sync map camera when scope or selectedCity changes
  useEffect(() => {
    applyTargetView(scope, selectedCity);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scope, selectedCity]);

  const handleManualZoom = (factor: number) => {
    if (!svgRef.current || !zoomBehaviorRef.current) return;
    d3.select(svgRef.current).transition().duration(250).call(zoomBehaviorRef.current.scaleBy, factor);
  };

  const handleResetNational = () => {
    setScope('national');
    applyTargetView('national', selectedCity);
  };

  const k = zoomTransform.k;
  const invK = 1 / k;

  const focusedBranch =
    branches.find((b) => b.id === hoveredBranchId) ??
    branches.find((b) => b.id === activeBranchId) ??
    branches[0];

  return (
    <div className="space-y-3">
      {/* Map Scope & City Quick Focus Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-xl">
          <button
            type="button"
            onClick={() => setScope('national')}
            className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              scope === 'national'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Peta Nasional
          </button>
          <button
            type="button"
            onClick={() => setScope('city')}
            className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              scope === 'city'
                ? 'bg-white text-emerald-700 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Fokus Kota {selectedCity}
          </button>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => handleManualZoom(1.8)}
            aria-label="Perbesar peta cabang"
            className="w-10 h-10 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 flex items-center justify-center text-slate-700 cursor-pointer"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => handleManualZoom(0.55)}
            aria-label="Perkecil peta cabang"
            className="w-10 h-10 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 flex items-center justify-center text-slate-700 cursor-pointer"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleResetNational}
            aria-label="Reset tampilan peta nasional"
            className="w-10 h-10 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 flex items-center justify-center text-slate-700 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* D3 SVG Map Canvas */}
      <div className="relative rounded-2xl border border-slate-200 bg-sky-50/50 overflow-hidden">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${MAP_WIDTH} ${MAP_HEIGHT}`}
          role="img"
          aria-label="Peta distribusi cabang Fresh Group di Jambi, Palembang, dan Kaliwungu"
          className="w-full h-auto block touch-none select-none cursor-grab active:cursor-grabbing"
        >
          <rect width={MAP_WIDTH} height={MAP_HEIGHT} fill="#f0f7ff" pointerEvents="none" />

          <g transform={zoomTransform.toString()}>
            {/* Subtle Coordinate Graticule */}
            <path
              d={graticulePath}
              fill="none"
              stroke="#dbeafe"
              strokeWidth={0.75 * invK}
              strokeDasharray={`${3 * invK},${3 * invK}`}
              pointerEvents="none"
            />

            {/* Sumatra, Bangka & Java Landforms */}
            {landPaths.map((land) => (
              <path
                key={land.name}
                d={land.d}
                fill="#ecfdf5"
                stroke="#94a3b8"
                strokeWidth={1.1 * invK}
                strokeLinejoin="round"
                pointerEvents="none"
              />
            ))}

            {/* Island Names at National Scale */}
            {k < 4 && (
              <g pointerEvents="none" opacity={0.5}>
                <text
                  x={projection([101.2, -0.5])?.[0] ?? 160}
                  y={projection([101.2, -0.5])?.[1] ?? 130}
                  fontSize={10 * invK}
                  fontWeight={700}
                  letterSpacing={2 * invK}
                  fill="#64748b"
                  textAnchor="middle"
                >
                  SUMATERA
                </text>
                <text
                  x={projection([109.9, -7.45])?.[0] ?? 420}
                  y={projection([109.9, -7.45])?.[1] ?? 280}
                  fontSize={10 * invK}
                  fontWeight={700}
                  letterSpacing={2 * invK}
                  fill="#64748b"
                  textAnchor="middle"
                >
                  JAWA
                </text>
              </g>
            )}

            {/* HQ Supply Corridor Arcs */}
            {corridorLinks.map((link) => (
              <path
                key={link.id}
                d={link.d}
                fill="none"
                stroke="#10b981"
                strokeOpacity={0.5}
                strokeWidth={1.6 * invK}
                strokeDasharray={`${5 * invK},${4 * invK}`}
                pointerEvents="none"
              />
            ))}

            {/* City Cluster Labels & Click Targets (when national view) */}
            {k < 5 &&
              projectedCities.map(({ region, x, y, count }) => {
                const isCitySelected = region.code === selectedCity;
                const labelX = region.code === 'JBI' ? 54 : region.code === 'PLM' ? 58 : -54;
                const labelY = region.code === 'JBI' ? -14 : region.code === 'PLM' ? 16 : -18;
                return (
                  <g
                    key={region.code}
                    transform={`translate(${x},${y}) scale(${invK})`}
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectCity(region.code);
                      setScope('city');
                    }}
                    className="cursor-pointer"
                  >
                    <circle
                      r={14}
                      fill={isCitySelected ? '#059669' : '#0f172a'}
                      fillOpacity={isCitySelected ? 0.14 : 0.08}
                    />
                    <g transform={`translate(${labelX}, ${labelY})`}>
                      <rect
                        x={-50}
                        y={-10}
                        width={100}
                        height={20}
                        rx={6}
                        fill={isCitySelected ? '#047857' : '#ffffff'}
                        stroke={isCitySelected ? '#047857' : '#cbd5e1'}
                        strokeWidth={1}
                      />
                      <text
                        textAnchor="middle"
                        dy="0.32em"
                        fontSize={10}
                        fontWeight={700}
                        fill={isCitySelected ? '#ffffff' : '#0f172a'}
                      >
                        {region.name} ({count})
                      </text>
                    </g>
                  </g>
                );
              })}

            {/* Individual Branch Service Pins (counter-scaled for crisp display at any zoom) */}
            {projectedBranches.map(({ branch, x, y }, idx) => {
              const isActive = branch.id === activeBranchId;
              const isHovered = branch.id === hoveredBranchId;
              const isCityMatch = branch.regionCode === selectedCity;
              const showDetailLabel = (k >= 6 && isCityMatch) || isHovered || (k >= 6 && isActive);
              const labelY = idx % 2 === 0 ? -16 : 20;

              return (
                <g
                  key={branch.id}
                  transform={`translate(${x},${y}) scale(${invK})`}
                  onMouseEnter={() => onHoverBranch(branch.id)}
                  onMouseLeave={() => onHoverBranch(null)}
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectCity(branch.regionCode);
                    onSelectBranch(branch.id);
                  }}
                  role="button"
                  tabIndex={0}
                  aria-label={`Pilih cabang ${branch.name} di ${branch.regionCode}`}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onSelectCity(branch.regionCode);
                      onSelectBranch(branch.id);
                    }
                  }}
                  className="cursor-pointer focus:outline-none"
                >
                  <circle r={15} fill="transparent" />
                  {(isActive || isHovered) && (
                    <circle
                      r={11}
                      fill="none"
                      stroke={isActive ? '#059669' : '#f59e0b'}
                      strokeWidth={2}
                      strokeOpacity={0.75}
                    />
                  )}
                  <circle
                    r={isActive ? 6.5 : isCityMatch ? 5.5 : 4.5}
                    fill={isActive ? '#059669' : isCityMatch ? '#0f172a' : '#64748b'}
                    stroke="#ffffff"
                    strokeWidth={1.8}
                  />
                  {showDetailLabel && (
                    <g transform={`translate(0, ${labelY})`}>
                      <rect
                        x={-64}
                        y={-10}
                        width={128}
                        height={18}
                        rx={5}
                        fill="#0f172a"
                        fillOpacity={0.92}
                      />
                      <text
                        textAnchor="middle"
                        dy="0.32em"
                        fontSize={9.5}
                        fontWeight={600}
                        fill="#ffffff"
                      >
                        {branch.branchCode} · {branch.distanceKm} km
                      </text>
                    </g>
                  )}
                </g>
              );
            })}
          </g>
        </svg>

        {/* Top-left Coordinate Legend Pill */}
        <div className="pointer-events-none absolute top-2.5 left-2.5 inline-flex items-center gap-1.5 rounded-lg bg-white/90 backdrop-blur-sm border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-slate-700 shadow-xs">
          <Compass className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
          <span>
            {scope === 'national' ? 'Koridor 3 Kota · 7 Cabang' : `Distrik ${selectedCity}`}
          </span>
        </div>

        {/* Bottom Legend Bar */}
        <div className="bg-white border-t border-slate-200 px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
          <div className="min-w-0">
            <p className="font-bold text-slate-900 truncate">
              {focusedBranch.branchCode} · {focusedBranch.name}
            </p>
            <p className="text-[11px] text-slate-500 truncate tabular-nums">
              {focusedBranch.distanceKm} km · {focusedBranch.hours} · Gratis ongkir min.{' '}
              {formatRupiah(focusedBranch.freeShippingThreshold)}
            </p>
          </div>
          <div className="flex items-center gap-3 text-[11px] text-slate-600 shrink-0">
            <span className="inline-flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-600 inline-block" />
              Cabang Aktif
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full bg-slate-900 inline-block" />
              Kota Terpilih
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
