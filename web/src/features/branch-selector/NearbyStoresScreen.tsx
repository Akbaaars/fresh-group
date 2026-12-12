import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  Clock,
  Crosshair,
  ExternalLink,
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

type CityFilter = 'Palembang' | 'Jambi' | 'Tangerang';
type ServiceFilter = 'delivery' | 'pickup' | 'freeShip';

const CITY_CHIP_OPTIONS: readonly CityFilter[] = ['Palembang', 'Jambi', 'Tangerang'];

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

function buildBranchMapsUrl(branch: Branch): string {
  const hasCoords =
    Number.isFinite(branch.lat) &&
    Number.isFinite(branch.lng) &&
    (branch.lat !== 0 || branch.lng !== 0);
  const query = hasCoords ? `${branch.lat},${branch.lng}` : `${branch.name}, ${branch.address}`;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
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

  const openBranchCount = useMemo(
    () => sortedBranches.filter((entry) => getBranchOperationalStatus(entry.branch).isOpen).length,
    [sortedBranches],
  );

  const [selectedId, setSelectedId] = useState<string | null>(activeBranchId ?? null);

  const activeCardId = useMemo(() => {
    if (selectedId && sortedBranches.some((entry) => entry.branch.id === selectedId)) {
      return selectedId;
    }
    return sortedBranches[0]?.branch.id ?? null;
  }, [selectedId, sortedBranches]);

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

  const handleQuickCityChip = (city: CityFilter | null) => {
    if (city === null) {
      setSelectedCities([]);
      return;
    }
    setSelectedCities((prev) => (prev.length === 1 && prev[0] === city ? [] : [city]));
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
              onClick={() => void handleLocateMe()}
              disabled={geoBusy}
              aria-label="Urutkan gerai berdasarkan lokasi GPS saya"
            >
              {geoBusy ? (
                <span className="loc-spin" aria-hidden="true" />
              ) : (
                <Crosshair size={18} strokeWidth={1.75} aria-hidden="true" />
              )}
            </button>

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
          </div>
        </div>
      </header>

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
                      { key: 'Palembang', label: 'Kota Palembang' },
                      { key: 'Jambi', label: 'Kota Jambi' },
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
        <section className="nst-panel nst-panel-flat" aria-label="Daftar gerai terdekat">
          <div className="nst-panel-inner">
            <div className="cb-search-box nst-search-input" role="search">
              <Search size={16} strokeWidth={1.75} className="cb-search-ico" aria-hidden="true" />
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Cari nama gerai, area, atau alamat"
                aria-label="Cari gerai Fresh Swalayan"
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

            <div
              className="cb-city-chips no-scrollbar"
              role="tablist"
              aria-label="Filter kota gerai"
            >
              <button
                type="button"
                role="tab"
                aria-selected={selectedCities.length === 0}
                className={`cb-city-chip${selectedCities.length === 0 ? ' is-active' : ''}`}
                onClick={() => handleQuickCityChip(null)}
              >
                Semua
              </button>
              {CITY_CHIP_OPTIONS.map((cityItem) => {
                const isSelectedCity = selectedCities.includes(cityItem);
                return (
                  <button
                    key={cityItem}
                    type="button"
                    role="tab"
                    aria-selected={isSelectedCity}
                    className={`cb-city-chip${isSelectedCity ? ' is-active' : ''}`}
                    onClick={() => handleQuickCityChip(cityItem)}
                  >
                    {cityItem}
                  </button>
                );
              })}
            </div>

            <div className="nst-panel-head">
              <div>
                <h2>Gerai Fresh Swalayan</h2>
                <p className="tabular-num">
                  {loading
                    ? 'Memuat daftar gerai...'
                    : `${sortedBranches.length} gerai · ${openBranchCount} gerai buka${coords ? ' · Diurutkan dari lokasi Anda' : ''}`}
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
                  const isSelected = branch.id === activeCardId;
                  const isCurrentActive = branch.id === activeBranchId;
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
                          {isCurrentActive ? (
                            <span className="cb-branch-active-tag">Aktif</span>
                          ) : null}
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
                      </div>

                      <p className="nst-facilities tabular-num">
                        Pesan Antar · Ambil di Toko · Gratis ongkir min. {money(branch.freeShip)}
                      </p>

                      <div className="nst-store-actions">
                        <a
                          className="cb-maps-link"
                          href={buildBranchMapsUrl(branch)}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={(event) => event.stopPropagation()}
                          aria-label={`Buka lokasi ${branch.name} di Google Maps`}
                        >
                          <ExternalLink size={13} strokeWidth={1.75} aria-hidden="true" />
                          <span>Buka di Maps</span>
                        </a>

                        {onSelectBranch ? (
                          <button
                            type="button"
                            className={`nst-pick-btn${isCurrentActive ? ' is-active' : ''}`}
                            onClick={(event) => {
                              event.stopPropagation();
                              onSelectBranch(branch);
                            }}
                          >
                            {isCurrentActive ? 'Gerai aktif' : 'Pilih Gerai'}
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
