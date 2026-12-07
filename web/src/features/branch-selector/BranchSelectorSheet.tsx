import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { motion } from 'framer-motion';
import { Check, Clock, LocateFixed, Lock, MapPin, Search, Trash2, X } from 'lucide-react';
import DraggableBottomSheet, {
  SheetDescription,
  SheetTitle,
} from '../../components/DraggableBottomSheet';
import type { Branch } from '../../data/seed';
import {
  filterBranches,
  formatDistanceKm,
  getCoordinatesForCity,
  OFFICIAL_CITIES,
  sortBranchesByDistance,
} from '../../core/branch-logic';
import { money } from '../../lib/format';
import {
  citiesOfBranches,
  detectCurrentCoordinates,
  geoErrorMessage,
  geoPermissionState,
  type Coordinates,
} from '../../lib/geo';
import { quick, tap } from '../../lib/motion';

interface BranchSelectorSheetProps {
  branches: readonly Branch[];
  activeBranch: Branch;
  userCoords: Coordinates | null;
  primaryAddressCity?: string;
  cartCount?: number;
  conflictOverlay?: ReactNode;
  onUserCoordsChange: (coords: Coordinates | null) => void;
  onSelectBranch: (branch: Branch) => void;
  onClearCart?: () => void;
  onClose: () => void;
}

type GeoState =
  | { kind: 'idle' }
  | { kind: 'loading' }
  | { kind: 'ok'; name: string; km: number }
  | { kind: 'error'; message: string };

const ALL_CITIES_CHIP = 'Semua';

export default function BranchSelectorSheet({
  branches,
  activeBranch,
  userCoords,
  primaryAddressCity,
  cartCount = 0,
  conflictOverlay,
  onUserCoordsChange,
  onSelectBranch,
  onClearCart,
  onClose,
}: BranchSelectorSheetProps) {
  const [city, setCity] = useState<string>(ALL_CITIES_CHIP);
  const [query, setQuery] = useState('');
  const [lockNotice, setLockNotice] = useState<string | null>(null);
  const isBranchLocked = cartCount > 0 && Boolean(onClearCart);
  const [geo, setGeo] = useState<GeoState>(() => {
    if (!userCoords) return { kind: 'idle' };
    const ranked = sortBranchesByDistance(branches, userCoords, activeBranch.id, new Date(), true);
    const nearest = ranked[0];
    return nearest && nearest.km !== null
      ? { kind: 'ok', name: nearest.branch.name, km: nearest.km }
      : { kind: 'idle' };
  });

  const cityTabs = useMemo(() => {
    const branchCities = citiesOfBranches(branches);
    const ordered = OFFICIAL_CITIES.filter((item) => branchCities.includes(item));
    const extras = branchCities.filter(
      (item) => !OFFICIAL_CITIES.includes(item as (typeof OFFICIAL_CITIES)[number]),
    );
    return [ALL_CITIES_CHIP, ...ordered, ...extras];
  }, [branches]);

  useEffect(() => {
    if (userCoords) return;
    let active = true;
    geoPermissionState()
      .then((state) => {
        if (!active || state !== 'granted') return;
        setGeo({ kind: 'loading' });
        return detectCurrentCoordinates()
          .then((point) => {
            if (!active) return;
            onUserCoordsChange(point);
            const ranked = sortBranchesByDistance(
              branches,
              point,
              activeBranch.id,
              new Date(),
              true,
            );
            const nearest = ranked[0];
            if (nearest && nearest.km !== null) {
              setGeo({ kind: 'ok', name: nearest.branch.name, km: nearest.km });
            } else {
              setGeo({ kind: 'idle' });
            }
          })
          .catch(() => {
            if (active) setGeo({ kind: 'idle' });
          });
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [branches, activeBranch.id, userCoords, onUserCoordsChange]);

  const fallbackCoords = useMemo(
    () => (primaryAddressCity ? getCoordinatesForCity(primaryAddressCity) : null),
    [primaryAddressCity],
  );
  const referenceCoords = userCoords ?? fallbackCoords;
  const hasGpsCoords = Boolean(userCoords);

  const sortedEntries = useMemo(
    () =>
      sortBranchesByDistance(branches, referenceCoords, activeBranch.id, new Date(), hasGpsCoords),
    [branches, referenceCoords, activeBranch.id, hasGpsCoords],
  );

  const visibleEntries = useMemo(
    () => filterBranches(sortedEntries, query, city),
    [sortedEntries, query, city],
  );

  const handleLocateNearest = () => {
    setGeo({ kind: 'loading' });
    detectCurrentCoordinates()
      .then((point) => {
        onUserCoordsChange(point);
        setCity(ALL_CITIES_CHIP);
        setQuery('');
        const ranked = sortBranchesByDistance(branches, point, activeBranch.id, new Date(), true);
        const nearest = ranked[0];
        if (nearest && nearest.km !== null) {
          setGeo({ kind: 'ok', name: nearest.branch.name, km: nearest.km });
        } else {
          setGeo({ kind: 'idle' });
        }
      })
      .catch((error: unknown) => {
        onUserCoordsChange(null);
        if (error instanceof Error && error.message === 'UNSUPPORTED') {
          setGeo({
            kind: 'error',
            message: 'Perangkat Anda belum mendukung akses lokasi. Silakan pilih gerai di bawah.',
          });
          return;
        }
        const code =
          typeof error === 'object' && error !== null && 'code' in error
            ? Number((error as { code?: unknown }).code)
            : 2;
        setGeo({ kind: 'error', message: geoErrorMessage(code) });
      });
  };

  return (
    <DraggableBottomSheet
      onClose={onClose}
      ariaLabelledBy="branch-selector-title"
      panelClassName="feature-sheet-panel"
      dismissible={!conflictOverlay}
      subOverlay={conflictOverlay}
    >
      <div className="sheet-head">
        <div>
          <SheetTitle asChild>
            <h2 id="branch-selector-title">Pilih Gerai Belanja</h2>
          </SheetTitle>
          <SheetDescription asChild>
            <p>
              Harga, ketersediaan stok, dan ongkos kirim langsung mengikuti gerai yang Anda pilih.
            </p>
          </SheetDescription>
        </div>
        <button className="icon-btn" type="button" onClick={onClose} aria-label="Tutup">
          <X size={18} strokeWidth={1.75} aria-hidden="true" />
        </button>
      </div>

      <div className="sheet-body feature-sheet-body">
        {isBranchLocked ? (
          <div className="fbranch-lock-banner" role="status">
            <div className="fbranch-lock-top">
              <span className="fbranch-lock-ico" aria-hidden="true">
                <Lock size={15} strokeWidth={1.75} />
              </span>
              <div className="fbranch-lock-copy">
                <strong>
                  Cabang terkunci selama keranjang berisi{' '}
                  <span className="tabular-num">{cartCount}</span> produk
                </strong>
                <p>
                  {lockNotice ??
                    'Harga dan stok mengikuti gerai aktif. Kosongkan keranjang terlebih dahulu jika Anda ingin pindah gerai.'}
                </p>
              </div>
            </div>
            <button
              type="button"
              className="fbranch-lock-btn"
              onClick={() => {
                onClearCart?.();
                setLockNotice(null);
              }}
            >
              <Trash2 size={13} strokeWidth={1.75} aria-hidden="true" />
              <span>Kosongkan keranjang &amp; ganti cabang</span>
            </button>
          </div>
        ) : null}

        <div
          className={`loc-geo feature-branch-geo${geo.kind === 'ok' ? ' is-ok' : geo.kind === 'error' ? ' is-error' : ''}`}
        >
          <motion.button
            className="loc-near"
            type="button"
            onClick={handleLocateNearest}
            disabled={geo.kind === 'loading'}
            whileTap={tap}
            transition={quick}
          >
            {geo.kind === 'loading' ? (
              <span className="loc-spin" aria-hidden="true" />
            ) : (
              <LocateFixed size={16} strokeWidth={1.75} aria-hidden="true" />
            )}
            <span>
              {geo.kind === 'loading'
                ? 'Mencari gerai terdekat…'
                : geo.kind === 'ok'
                  ? 'Perbarui lokasi terdekat'
                  : 'Gunakan lokasi terdekat'}
            </span>
          </motion.button>
          <p className="loc-geo-note" role="status">
            {geo.kind === 'ok'
              ? `Gerai terdekat dari Anda: ${geo.name} (${formatDistanceKm(geo.km)}).`
              : geo.kind === 'error'
                ? geo.message
                : primaryAddressCity
                  ? `Jarak dihitung dari area ${primaryAddressCity}. Aktifkan lokasi agar lebih akurat.`
                  : 'Aktifkan lokasi agar gerai diurutkan dari jarak terdekat Anda.'}
          </p>
        </div>

        <div className="feature-branch-search" role="search">
          <Search size={15} strokeWidth={1.75} className="search-ico" aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Cari nama gerai, area, atau kota…"
            aria-label="Cari gerai Fresh Swalayan"
          />
          {query ? (
            <button
              type="button"
              className="search-clear"
              onClick={() => setQuery('')}
              aria-label="Hapus kata kunci cabang"
            >
              <X size={14} strokeWidth={1.75} aria-hidden="true" />
            </button>
          ) : null}
        </div>

        <div className="city-chips feature-branch-cities" role="tablist" aria-label="Kota gerai">
          {cityTabs.map((item) => (
            <motion.button
              key={item}
              type="button"
              role="tab"
              aria-selected={city === item}
              className={`chip${city === item ? ' is-active' : ''}`}
              whileTap={tap}
              transition={quick}
              onClick={() => setCity(item)}
            >
              {item}
            </motion.button>
          ))}
        </div>

        {visibleEntries.length === 0 ? (
          <div className="feature-empty-box">
            <MapPin size={20} strokeWidth={1.75} aria-hidden="true" />
            <strong>Gerai tidak ditemukan</strong>
            <p>Coba kata kunci lain atau pilih Semua untuk melihat 9 gerai resmi kami.</p>
            <button
              type="button"
              className="feature-btn-ghost"
              onClick={() => {
                setQuery('');
                setCity(ALL_CITIES_CHIP);
              }}
            >
              Tampilkan semua gerai
            </button>
          </div>
        ) : (
          <div className="branch-list feature-branch-list">
            {visibleEntries.map((entry) => {
              const { branch: item, distanceLabel, isNearest, status } = entry;
              const active = item.id === activeBranch.id;
              const lockedOther = isBranchLocked && !active;
              return (
                <motion.button
                  key={item.id}
                  type="button"
                  className={`branch-card feature-branch-card${active ? ' is-active' : ''}${lockedOther ? ' is-locked-other' : ''}`}
                  aria-pressed={active}
                  onClick={() => {
                    if (lockedOther) {
                      setLockNotice(
                        `Untuk pindah ke ${item.name}, kosongkan ${cartCount} produk di keranjang Anda terlebih dahulu.`,
                      );
                      return;
                    }
                    onSelectBranch(item);
                  }}
                  whileTap={{ scale: 0.985 }}
                  transition={quick}
                >
                  <span className="b-ico">
                    {lockedOther ? (
                      <Lock size={14} strokeWidth={1.75} aria-hidden="true" />
                    ) : (
                      <MapPin size={15} strokeWidth={1.75} aria-hidden="true" />
                    )}
                  </span>
                  <span className="b-info">
                    <span className="b-title">
                      <strong>{item.name}</strong>
                      <span className="feature-branch-city-pill">{item.city}</span>
                      {active ? <span className="feature-branch-active-pill">Aktif</span> : null}
                      {isNearest ? <span className="b-near">Terdekat</span> : null}
                    </span>
                    <small>{item.address}</small>
                    <span className="feature-branch-meta-row">
                      <span
                        className={`feature-branch-status${status.isOpen ? ' is-open' : ' is-closed'}`}
                      >
                        <Clock size={11} strokeWidth={1.75} aria-hidden="true" />
                        <span>{status.label}</span>
                      </span>
                      <span>{status.detailText}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-num feature-branch-dist">{distanceLabel}</span>
                    </span>
                    <small className="b-meta">
                      Gratis ongkir mulai{' '}
                      <span className="tabular-num">{money(item.freeShip)}</span>
                    </small>
                  </span>
                  {active ? (
                    <span className="b-check" aria-hidden="true">
                      <Check size={15} strokeWidth={1.75} />
                    </span>
                  ) : null}
                </motion.button>
              );
            })}
          </div>
        )}
      </div>
    </DraggableBottomSheet>
  );
}
