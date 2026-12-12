import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  ChevronRight,
  Clock,
  Crosshair,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import {
  OFFICIAL_BRANCHES,
  formatDistanceKm,
  getBranchOperationalStatus,
  sortBranchesByDistance,
} from '../../core/branch-logic';
import type { Branch } from '../../data/seed';
import { fetchPublicBranches } from '../../lib/api';
import { money } from '../../lib/format';
import { detectCurrentCoordinates, geoErrorMessage, type Coordinates } from '../../lib/geo';
import { branchFromApi } from '../../lib/mapping';
import { quick, tap } from '../../lib/motion';

export interface NearbyStoresScreenProps {
  /** Daftar gerai live dari GET /v1/branches (jika pengguna sudah login). */
  branches?: readonly Branch[];
  activeBranchId?: string | null;
  userCoords?: Coordinates | null;
  onUserCoordsChange?: (coords: Coordinates | null) => void;
  onSelectBranch?: (branch: Branch) => void;
  onClose: () => void;
}

type CityFilter = 'Jambi' | 'Palembang' | 'Tangerang';
type ServiceFilter = 'delivery' | 'pickup' | 'freeShip';

interface PlottedStorePin {
  branch: Branch;
  x: number;
  y: number;
  selected: boolean;
}

interface PlottedCityLabel {
  city: string;
  x: number;
  y: number;
}

const MAP_WIDTH = 360;
const MAP_HEIGHT = 280;
// Safe zone agar pin & label tidak pernah menyentuh tepi peta atau tombol GPS kanan bawah
const SAFE_MIN_X = Math.round(MAP_WIDTH * 0.18);
const SAFE_MAX_X = Math.min(Math.round(MAP_WIDTH * 0.8), MAP_WIDTH - 64);
const SAFE_MIN_Y = Math.round(MAP_HEIGHT * 0.2);
const SAFE_MAX_Y = Math.min(Math.round(MAP_HEIGHT * 0.72), MAP_HEIGHT - 64);

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function fallbackOfficialBranches(): Branch[] {
  return OFFICIAL_BRANCHES.map((spec) => ({
    id: spec.id,
    code: spec.branchCode,
    city: spec.city,
    name: spec.name,
    area: spec.area,
    hours: `${spec.openHour}–${spec.closeHour}`,
    distance: '-',
    lat: spec.coordinates.lat,
    lng: spec.coordinates.lng,
    freeShip: spec.freeShippingThreshold,
    deliveryFee: spec.deliveryFee,
    tebusMin: spec.tebusMurahThreshold,
    address: spec.address,
    whatsapp: spec.whatsapp,
  }));
}

function projectStorePins(
  visibleBranches: readonly Branch[],
  selectedId: string | null,
  userCoords: Coordinates | null,
): {
  pins: PlottedStorePin[];
  cityLabels: PlottedCityLabel[];
  userDot: { x: number; y: number } | null;
} {
  if (visibleBranches.length === 0) {
    return { pins: [], cityLabels: [], userDot: null };
  }

  const lats = visibleBranches.map((b) => b.lat);
  const lngs = visibleBranches.map((b) => b.lng);
  const minLat = Math.min(...lats);
  const maxLat = Math.max(...lats);
  const minLng = Math.min(...lngs);
  const maxLng = Math.max(...lngs);

  const spanLat = Math.max(0.02, maxLat - minLat);
  const spanLng = Math.max(0.02, maxLng - minLng);

  const safeW = SAFE_MAX_X - SAFE_MIN_X;
  const safeH = SAFE_MAX_Y - SAFE_MIN_Y;

  const pins: PlottedStorePin[] = visibleBranches.map((branch, index) => {
    const normX = visibleBranches.length === 1 ? 0.5 : (branch.lng - minLng) / spanLng;
    const normY = visibleBranches.length === 1 ? 0.5 : 1 - (branch.lat - minLat) / spanLat;
    let x = SAFE_MIN_X + normX * safeW;
    let y = SAFE_MIN_Y + normY * safeH;
    if (!Number.isFinite(x) || !Number.isFinite(y)) {
      x = SAFE_MIN_X + ((index + 1) / (visibleBranches.length + 1)) * safeW;
      y = MAP_HEIGHT / 2;
    }
    return {
      branch,
      x: clamp(x, SAFE_MIN_X, SAFE_MAX_X),
      y: clamp(y, SAFE_MIN_Y, SAFE_MAX_Y),
      selected: branch.id === selectedId,
    };
  });

  // Pisahkan pin yang terlalu berdekatan sambil tetap menjaganya di dalam safe zone
  const minGap = 28;
  for (let pass = 0; pass < 4; pass += 1) {
    for (let i = 0; i < pins.length; i += 1) {
      for (let j = i + 1; j < pins.length; j += 1) {
        const a = pins[i];
        const b = pins[j];
        if (!a || !b) continue;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const dist = Math.hypot(dx, dy);
        if (dist < minGap) {
          const angle = dist > 0.1 ? Math.atan2(dy, dx) : (j * Math.PI) / 3;
          const push = (minGap - dist) * 0.58;
          const ox = Math.cos(angle) * push;
          const oy = Math.sin(angle) * push;
          a.x = clamp(a.x - ox, SAFE_MIN_X, SAFE_MAX_X);
          a.y = clamp(a.y - oy, SAFE_MIN_Y, SAFE_MAX_Y);
          b.x = clamp(b.x + ox, SAFE_MIN_X, SAFE_MAX_X);
          b.y = clamp(b.y + oy, SAFE_MIN_Y, SAFE_MAX_Y);
        }
      }
    }
  }

  // Hitung label kota halus di bawah cluster pin kota yang tampil dengan margin aman >= 56px dari kanan bawah
  const cityBuckets = new Map<string, { sumX: number; maxY: number; count: number }>();
  for (const pin of pins) {
    const key = pin.branch.city.trim();
    const prev = cityBuckets.get(key);
    if (prev) {
      prev.sumX += pin.x;
      prev.maxY = Math.max(prev.maxY, pin.y);
      prev.count += 1;
    } else {
      cityBuckets.set(key, { sumX: pin.x, maxY: pin.y, count: 1 });
    }
  }

  const cityLabels: PlottedCityLabel[] = Array.from(cityBuckets.entries()).map(([city, info]) => {
    const rawX = info.sumX / info.count;
    const rawY = info.maxY + 18;
    const nearBottomRight = rawX > MAP_WIDTH - 130 && rawY > MAP_HEIGHT - 84;
    return {
      city,
      x: clamp(rawX, SAFE_MIN_X, nearBottomRight ? MAP_WIDTH - 88 : MAP_WIDTH - 64),
      y: clamp(rawY, SAFE_MIN_Y, MAP_HEIGHT - 56),
    };
  });

  // Urutkan pin aktif paling akhir agar selalu berada di lapisan teratas SVG
  pins.sort((a, b) => Number(a.selected) - Number(b.selected));

  let userDot: { x: number; y: number } | null = null;
  if (userCoords) {
    const uNormX = clamp((userCoords.lng - minLng) / spanLng, 0, 1);
    const uNormY = clamp(1 - (userCoords.lat - minLat) / spanLat, 0, 1);
    userDot = {
      x: clamp(SAFE_MIN_X + uNormX * safeW, SAFE_MIN_X, SAFE_MAX_X),
      y: clamp(SAFE_MIN_Y + uNormY * safeH, SAFE_MIN_Y, SAFE_MAX_Y),
    };
  }

  return { pins, cityLabels, userDot };
}

export default function NearbyStoresScreen({
  branches: providedBranches,
  activeBranchId,
  userCoords: externalCoords = null,
  onUserCoordsChange,
  onSelectBranch,
  onClose,
}: NearbyStoresScreenProps) {
  const [fetchedBranches, setFetchedBranches] = useState<Branch[] | null>(null);
  const [localCoords, setLocalCoords] = useState<Coordinates | null>(externalCoords);
  const [geoMessage, setGeoMessage] = useState<string | null>(null);
  const [geoError, setGeoError] = useState(false);
  const [geoBusy, setGeoBusy] = useState(false);

  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');

  const [filterOpen, setFilterOpen] = useState(false);
  const [openOnly, setOpenOnly] = useState(false);
  const [selectedCities, setSelectedCities] = useState<CityFilter[]>([]);
  const [selectedServices, setSelectedServices] = useState<ServiceFilter[]>([]);

  const [draftOpenOnly, setDraftOpenOnly] = useState(false);
  const [draftCities, setDraftCities] = useState<CityFilter[]>([]);
  const [draftServices, setDraftServices] = useState<ServiceFilter[]>([]);

  const coords = externalCoords ?? localCoords;
  const hasProvidedBranches = Boolean(providedBranches && providedBranches.length > 0);
  const loading = !hasProvidedBranches && fetchedBranches === null;

  useEffect(() => {
    if (hasProvidedBranches) return;
    let active = true;
    fetchPublicBranches()
      .then(({ branches: apiBranches }) => {
        if (!active) return;
        const mapped = apiBranches.map(branchFromApi);
        setFetchedBranches(mapped.length > 0 ? mapped : fallbackOfficialBranches());
      })
      .catch(() => {
        if (!active) return;
        setFetchedBranches(fallbackOfficialBranches());
      });
    return () => {
      active = false;
    };
  }, [hasProvidedBranches]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      if (filterOpen) {
        setFilterOpen(false);
        return;
      }
      onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [filterOpen, onClose]);

  const allBranches = useMemo(
    () =>
      providedBranches && providedBranches.length > 0
        ? providedBranches
        : (fetchedBranches ?? fallbackOfficialBranches()),
    [providedBranches, fetchedBranches],
  );

  const sortedBranches = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = allBranches.filter((branch) => {
      if (selectedCities.length > 0) {
        const matchedCity = selectedCities.some(
          (city) => branch.city.trim().toLowerCase() === city.toLowerCase(),
        );
        if (!matchedCity) return false;
      }
      if (openOnly) {
        if (!getBranchOperationalStatus(branch).isOpen) return false;
      }
      if (selectedServices.includes('freeShip') && branch.freeShip <= 0) {
        return false;
      }
      if (q) {
        const hay = `${branch.name} ${branch.city} ${branch.area} ${branch.address}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
    return sortBranchesByDistance(filtered, coords);
  }, [allBranches, query, selectedCities, openOnly, selectedServices, coords]);

  const [selectedId, setSelectedId] = useState<string | null>(activeBranchId ?? null);

  const activePinId = useMemo(() => {
    if (selectedId && sortedBranches.some((entry) => entry.branch.id === selectedId)) {
      return selectedId;
    }
    return sortedBranches[0]?.branch.id ?? null;
  }, [selectedId, sortedBranches]);

  const mapProjection = useMemo(
    () =>
      projectStorePins(
        sortedBranches.map((entry) => entry.branch),
        activePinId,
        coords,
      ),
    [sortedBranches, activePinId, coords],
  );

  const activeFilterCount = (openOnly ? 1 : 0) + selectedCities.length + selectedServices.length;

  const openFilterDrawer = () => {
    setDraftOpenOnly(openOnly);
    setDraftCities(selectedCities);
    setDraftServices(selectedServices);
    setFilterOpen(true);
  };

  const applyFilterDrawer = () => {
    setOpenOnly(draftOpenOnly);
    setSelectedCities(draftCities);
    setSelectedServices(draftServices);
    setFilterOpen(false);
  };

  const resetFilterDrawer = () => {
    setDraftOpenOnly(false);
    setDraftCities([]);
    setDraftServices([]);
  };

  const toggleDraftCity = (city: CityFilter) => {
    setDraftCities((prev) =>
      prev.includes(city) ? prev.filter((item) => item !== city) : [...prev, city],
    );
  };

  const toggleDraftService = (service: ServiceFilter) => {
    setDraftServices((prev) =>
      prev.includes(service) ? prev.filter((item) => item !== service) : [...prev, service],
    );
  };

  const handleLocateMe = async () => {
    setGeoBusy(true);
    setGeoError(false);
    setGeoMessage(null);
    try {
      const detected = await detectCurrentCoordinates();
      setLocalCoords(detected);
      onUserCoordsChange?.(detected);
      const nearest = sortBranchesByDistance(allBranches, detected)[0];
      if (nearest) {
        setSelectedId(nearest.branch.id);
        setGeoMessage(
          `Gerai terdekat: ${nearest.branch.name} (${formatDistanceKm(nearest.km ?? 0)})`,
        );
      }
    } catch (cause) {
      setGeoError(true);
      const code =
        typeof cause === 'object' &&
        cause !== null &&
        'code' in cause &&
        typeof (cause as { code: unknown }).code === 'number'
          ? (cause as { code: number }).code
          : 2;
      setGeoMessage(geoErrorMessage(code));
    } finally {
      setGeoBusy(false);
    }
  };

  return (
    <motion.div
      className="cb-screen nst-screen"
      role="dialog"
      aria-modal="true"
      aria-labelledby="nearby-stores-title"
      initial={{ opacity: 0, x: 18 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 18 }}
      transition={{ duration: 0.22, ease: [0.2, 0, 0, 1] }}
    >
      <header className="cb-header">
        <div className="cb-header-inner nst-header-inner">
          <div className="nst-header-left">
            <button
              type="button"
              className="cb-close-btn"
              onClick={onClose}
              aria-label="Kembali dari Gerai Terdekat"
            >
              <ArrowLeft size={20} strokeWidth={1.75} aria-hidden="true" />
            </button>
            <h1 id="nearby-stores-title" className="cb-header-title">
              Gerai Terdekat
            </h1>
          </div>

          <div className="nst-header-actions">
            <button
              type="button"
              className="nst-header-ico-btn"
              onClick={() => (filterOpen ? setFilterOpen(false) : openFilterDrawer())}
              aria-label="Filter gerai"
              aria-expanded={filterOpen}
            >
              <SlidersHorizontal size={18} strokeWidth={1.75} aria-hidden="true" />
              {activeFilterCount > 0 ? (
                <span className="nst-filter-badge tabular-num">{activeFilterCount}</span>
              ) : null}
            </button>

            <button
              type="button"
              className="nst-header-ico-btn"
              onClick={() => setSearchOpen((prev) => !prev)}
              aria-label={searchOpen ? 'Tutup pencarian gerai' : 'Cari gerai'}
              aria-expanded={searchOpen}
            >
              {searchOpen ? (
                <X size={18} strokeWidth={1.75} aria-hidden="true" />
              ) : (
                <Search size={18} strokeWidth={1.75} aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        <AnimatePresence initial={false}>
          {searchOpen ? (
            <motion.div
              className="nst-search-bar"
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.18 }}
            >
              <div className="nst-search-inner">
                <div className="cb-search-box nst-search-input" role="search">
                  <Search
                    size={16}
                    strokeWidth={1.75}
                    className="cb-search-ico"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder="Cari nama gerai, kota, atau alamat"
                    aria-label="Cari gerai Fresh Swalayan"
                    autoFocus
                  />
                  {query ? (
                    <button
                      type="button"
                      className="cb-search-clear"
                      onClick={() => setQuery('')}
                      aria-label="Hapus pencarian"
                    >
                      <X size={14} strokeWidth={1.75} aria-hidden="true" />
                    </button>
                  ) : null}
                </div>
              </div>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </header>

      {/* Laci Filter Turun dari Atas */}
      <AnimatePresence>
        {filterOpen ? (
          <div
            className="nst-filter-layer"
            role="dialog"
            aria-modal="true"
            aria-label="Filter gerai"
          >
            <button
              type="button"
              className="nst-filter-scrim"
              onClick={() => setFilterOpen(false)}
              aria-label="Tutup laci filter"
            />
            <motion.div
              className="nst-filter-drawer"
              initial={{ y: -24, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: -24, opacity: 0 }}
              transition={{ duration: 0.2, ease: [0.2, 0, 0, 1] }}
            >
              <div className="nst-filter-inner">
                <div className="nst-filter-head">
                  <h2>Filter gerai</h2>
                  <button type="button" className="nst-filter-reset" onClick={resetFilterDrawer}>
                    Atur ulang
                  </button>
                </div>

                <div className="af-switch-row">
                  <div>
                    <strong>Hanya tampilkan gerai buka sekarang</strong>
                    <span>Sesuai jam operasional harian masing-masing gerai</span>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={draftOpenOnly}
                    aria-label="Hanya tampilkan gerai buka sekarang"
                    className={`af-switch${draftOpenOnly ? ' is-on' : ''}`}
                    onClick={() => setDraftOpenOnly((prev) => !prev)}
                  >
                    <span className="af-switch-thumb" />
                  </button>
                </div>

                <div className="nst-filter-grid">
                  {(
                    [
                      { key: 'Jambi', label: 'Kota Jambi' },
                      { key: 'Palembang', label: 'Kota Palembang' },
                      { key: 'Tangerang', label: 'Kota Tangerang' },
                    ] as const
                  ).map((item) => {
                    const active = draftCities.includes(item.key);
                    return (
                      <button
                        key={item.key}
                        type="button"
                        aria-pressed={active}
                        className={`nst-filter-chip${active ? ' is-active' : ''}`}
                        onClick={() => toggleDraftCity(item.key)}
                      >
                        {item.label}
                      </button>
                    );
                  })}

                  {(
                    [
                      { key: 'delivery', label: 'Pesan Antar' },
                      { key: 'pickup', label: 'Ambil di Toko' },
                      { key: 'freeShip', label: 'Gratis Ongkir' },
                    ] as const
                  ).map((item) => {
                    const active = draftServices.includes(item.key);
                    return (
                      <button
                        key={item.key}
                        type="button"
                        aria-pressed={active}
                        className={`nst-filter-chip${active ? ' is-active' : ''}`}
                        onClick={() => toggleDraftService(item.key)}
                      >
                        {item.label}
                      </button>
                    );
                  })}
                </div>

                <motion.button
                  type="button"
                  className="nst-filter-apply"
                  onClick={applyFilterDrawer}
                  whileTap={tap}
                  transition={quick}
                >
                  Terapkan filter
                </motion.button>
              </div>
            </motion.div>
          </div>
        ) : null}
      </AnimatePresence>

      <div className="nst-content">
        {/* Peta Interaktif SVG/CSS (height: 280px, min-height: 260px) */}
        <section className="nst-map-stage" aria-label="Peta lokasi gerai Fresh Swalayan">
          <svg
            className="cb-map-svg"
            viewBox={`0 0 ${MAP_WIDTH} ${MAP_HEIGHT}`}
            preserveAspectRatio="xMidYMid meet"
            role="img"
            aria-label={`Peta menampilkan ${sortedBranches.length} gerai Fresh Swalayan`}
          >
            {/* Latar daratan lembut */}
            <rect x="0" y="0" width={MAP_WIDTH} height={MAP_HEIGHT} className="cb-map-land" />

            {/* Blok taman kota lembut */}
            <rect x="18" y="18" width="84" height="58" rx="14" className="cb-map-park" />
            <rect x="256" y="24" width="88" height="64" rx="16" className="cb-map-park" />
            <rect x="24" y="196" width="96" height="62" rx="14" className="cb-map-park" />
            <rect x="242" y="198" width="98" height="58" rx="16" className="cb-map-park" />

            {/* Sungai melengkung halus */}
            <path
              d="M -14 190 C 66 160, 148 220, 232 188 S 324 146, 378 168"
              className="cb-map-river"
            />

            {/* Jaringan jalan utama (outline + isi putih) */}
            <path d="M 10 38 L 352 242" className="cb-map-road-casing" />
            <path d="M 32 258 L 332 26" className="cb-map-road-casing" />
            <path d="M 10 38 L 352 242" className="cb-map-road" />
            <path d="M 32 258 L 332 26" className="cb-map-road" />

            {/* Jalan penghubung sekunder */}
            <path d="M 0 136 L 360 116" className="cb-map-road-minor" />
            <path d="M 186 0 L 166 280" className="cb-map-road-minor" />
            <path d="M 96 0 L 116 280" className="cb-map-road-minor" />
            <path d="M 268 0 L 254 280" className="cb-map-road-minor" />

            {/* Label kota halus di area cluster pin */}
            {mapProjection.cityLabels.map((item) => (
              <text
                key={item.city}
                x={item.x}
                y={item.y}
                textAnchor="middle"
                className="cb-map-city-lbl"
              >
                {item.city}
              </text>
            ))}

            {mapProjection.userDot ? (
              <g>
                <circle
                  cx={mapProjection.userDot.x}
                  cy={mapProjection.userDot.y}
                  r="14"
                  className="cb-map-user-halo"
                />
                <circle
                  cx={mapProjection.userDot.x}
                  cy={mapProjection.userDot.y}
                  r="5.5"
                  className="cb-map-user-dot"
                />
              </g>
            ) : null}

            {mapProjection.pins.map((pin) => {
              const labelText =
                pin.branch.name.length > 18
                  ? `${pin.branch.name.slice(0, 17)}...`
                  : pin.branch.name;
              const labelWidth = Math.max(88, Math.min(132, labelText.length * 6.1 + 16));
              const labelX = clamp(pin.x - labelWidth / 2, 16, MAP_WIDTH - labelWidth - 16);
              const labelAboveY = pin.y - 46;
              const labelY = labelAboveY >= 12 ? labelAboveY : pin.y + 12;

              return (
                <g
                  key={pin.branch.id}
                  className={`cb-map-pin${pin.selected ? ' is-selected' : ''}`}
                  role="button"
                  tabIndex={0}
                  aria-label={`Pilih pin ${pin.branch.name}, ${pin.branch.city}`}
                  onClick={() => setSelectedId(pin.branch.id)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' || event.key === ' ') {
                      event.preventDefault();
                      setSelectedId(pin.branch.id);
                    }
                  }}
                >
                  {pin.selected ? (
                    <circle cx={pin.x} cy={pin.y} r="18" className="cb-map-pin-ring" />
                  ) : null}
                  <ellipse
                    cx={pin.x}
                    cy={pin.y + 2}
                    rx="6.5"
                    ry="2.4"
                    className="cb-map-pin-shadow"
                  />
                  <g
                    transform={`translate(${pin.x}, ${pin.y}) scale(${pin.selected ? 1.16 : 0.92})`}
                  >
                    <path
                      d="M 0 -22 C -6.8 -22 -12 -16.8 -12 -10 C -12 -2.2 0 4 0 4 C 0 4 12 -2.2 12 -10 C 12 -16.8 6.8 -22 0 -22 Z"
                      className={`cb-map-pin-shape${pin.selected ? ' is-selected' : ''}`}
                    />
                    <circle cx="0" cy="-10" r="3.6" className="cb-map-pin-core" />
                  </g>
                  {pin.selected ? (
                    <g transform={`translate(${labelX}, ${labelY})`}>
                      <rect width={labelWidth} height="20" rx="6" className="cb-map-label-bg" />
                      <text
                        x={labelWidth / 2}
                        y="13.5"
                        textAnchor="middle"
                        className="cb-map-label-text"
                      >
                        {labelText}
                      </text>
                    </g>
                  ) : null}
                </g>
              );
            })}
          </svg>

          <motion.button
            type="button"
            className="nst-gps-btn"
            onClick={() => void handleLocateMe()}
            disabled={geoBusy}
            aria-label="Deteksi lokasi saya untuk mengurutkan gerai terdekat"
            whileTap={tap}
            transition={quick}
          >
            <Crosshair size={20} strokeWidth={1.75} aria-hidden="true" />
          </motion.button>
        </section>

        {/* Panel Bawah: Terdekat dengan Anda */}
        <section className="nst-panel" aria-label="Daftar gerai terdekat">
          <div className="nst-panel-inner">
            <div className="nst-panel-head">
              <div>
                <h2>Terdekat dengan Anda</h2>
                <p className="tabular-num">
                  {loading
                    ? 'Memuat daftar gerai...'
                    : `${sortedBranches.length} gerai tersedia${coords ? ' · Diurutkan dari lokasi Anda' : ''}`}
                </p>
              </div>
              {activeFilterCount > 0 ? (
                <button
                  type="button"
                  className="nst-clear-filter-btn"
                  onClick={() => {
                    setOpenOnly(false);
                    setSelectedCities([]);
                    setSelectedServices([]);
                  }}
                >
                  Hapus filter
                </button>
              ) : null}
            </div>

            {geoMessage ? (
              <p className={`cb-geo-status${geoError ? ' is-error' : ''}`} role="status">
                {geoMessage}
              </p>
            ) : null}

            {sortedBranches.length === 0 ? (
              <div className="cb-empty-box">
                <p>Tidak ada gerai yang sesuai dengan filter atau pencarian Anda.</p>
                <button
                  type="button"
                  className="nst-clear-filter-btn"
                  onClick={() => {
                    setQuery('');
                    setOpenOnly(false);
                    setSelectedCities([]);
                    setSelectedServices([]);
                  }}
                >
                  Tampilkan semua gerai
                </button>
              </div>
            ) : (
              <div className="nst-store-list">
                {sortedBranches.map(({ branch, km }) => {
                  const status = getBranchOperationalStatus(branch);
                  const isSelected = branch.id === activePinId;
                  const mapsUrl = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(`${branch.lat},${branch.lng}`)}`;
                  return (
                    <article
                      key={branch.id}
                      className={`nst-store-card${isSelected ? ' is-selected' : ''}`}
                      onClick={() => setSelectedId(branch.id)}
                    >
                      <div className="nst-store-top">
                        <div className="nst-store-title-wrap">
                          <strong>{branch.name}</strong>
                          <span className="cb-branch-city-tag">{branch.city}</span>
                        </div>
                        {km !== null ? (
                          <span className="nst-store-km tabular-num">{formatDistanceKm(km)}</span>
                        ) : null}
                      </div>

                      <p className="nst-store-address">{branch.address}</p>

                      <div className="nst-store-meta">
                        <span
                          className={`cb-branch-hours${status.isOpen ? ' is-open' : ' is-closed'}`}
                        >
                          <Clock size={12} strokeWidth={1.75} aria-hidden="true" />
                          <span>
                            {status.label} · {branch.hours}
                          </span>
                        </span>
                        <span className="nst-store-ship tabular-num">
                          Gratis ongkir min. {money(branch.freeShip)}
                        </span>
                      </div>

                      <div className="nst-store-actions">
                        <a
                          className="nst-dir-link"
                          href={mapsUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={(event) => event.stopPropagation()}
                          aria-label={`Tunjukkan arah ke ${branch.name} di Google Maps`}
                        >
                          <span>Tunjukkan Arah</span>
                          <ChevronRight size={15} strokeWidth={1.75} aria-hidden="true" />
                        </a>

                        {onSelectBranch ? (
                          <button
                            type="button"
                            className="nst-pick-btn"
                            onClick={(event) => {
                              event.stopPropagation();
                              onSelectBranch(branch);
                            }}
                          >
                            {branch.id === activeBranchId ? 'Gerai aktif' : 'Belanja di sini'}
                          </button>
                        ) : null}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      </div>
    </motion.div>
  );
}
