import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Check,
  ChevronRight,
  Clock,
  Crosshair,
  MapPin,
  Plus,
  Search,
  ShieldCheck,
  Store,
  Truck,
  X,
} from 'lucide-react';
import type { Branch } from '../../data/seed';
import type { Fulfillment } from '../../types';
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
import type { SavedAddress } from '../user-settings/schema';

export interface CaraBelanjaScreenProps {
  branches: readonly Branch[];
  activeBranch: Branch;
  fulfillment: Fulfillment;
  userCoords: Coordinates | null;
  addresses: readonly SavedAddress[];
  selectedAddressId?: string | null;
  cartCount: number;
  pendingItemName?: string | null;
  conflictOverlay?: ReactNode;
  onUserCoordsChange: (coords: Coordinates | null) => void;
  onCreateAddress: () => void;
  onEditAddress: (address: SavedAddress) => void;
  onSelectDeliveryAddress: (address: SavedAddress) => void;
  onConfirmPickupBranch: (branch: Branch) => void;
  onClose: () => void;
}

type GeoState =
  | { kind: 'idle' }
  | { kind: 'loading' }
  | { kind: 'ok'; name: string; km: number }
  | { kind: 'error'; message: string };

const ALL_CITIES_CHIP = 'Semua';

const DELIVERY_BENEFITS = [
  'Kurir gerai mengantar langsung ke alamat pilihan Anda.',
  'Gratis ongkos kirim otomatis saat minimal belanja gerai terpenuhi.',
  'Harga, promo, dan ketersediaan stok mengikuti gerai terdekat Anda.',
] as const;

const PICKUP_BENEFITS = [
  'Bebas ongkos kirim tanpa minimal belanja.',
  'Pesanan disiapkan staf gerai dan langsung diambil di kasir pickup.',
  'Tetap mendapatkan harga promo aplikasi dan poin member Fresh.',
] as const;

interface PlottedPin {
  branch: Branch;
  x: number;
  y: number;
  selected: boolean;
}

function projectBranchesToMap(
  visibleBranches: readonly Branch[],
  selectedBranchId: string,
  userCoords: Coordinates | null,
): { pins: PlottedPin[]; userDot: { x: number; y: number } | null } {
  const width = 360;
  const height = 180;
  const padX = 42;
  const padY = 34;

  if (visibleBranches.length === 0) {
    return { pins: [], userDot: null };
  }

  const lats = visibleBranches.map((b) => b.lat);
  const lngs = visibleBranches.map((b) => b.lng);
  const minLat = Math.min(...lats);
  const maxLat = Math.max(...lats);
  const minLng = Math.min(...lngs);
  const maxLng = Math.max(...lngs);

  const spanLat = Math.max(0.015, maxLat - minLat);
  const spanLng = Math.max(0.015, maxLng - minLng);

  const rawPins = visibleBranches.map((branch, idx) => {
    const normX = visibleBranches.length === 1 ? 0.5 : (branch.lng - minLng) / spanLng;
    const normY = visibleBranches.length === 1 ? 0.5 : 1 - (branch.lat - minLat) / spanLat;
    let x = padX + normX * (width - padX * 2);
    let y = padY + normY * (height - padY * 2);
    if (!Number.isFinite(x) || !Number.isFinite(y)) {
      x = padX + ((idx + 1) / (visibleBranches.length + 1)) * (width - padX * 2);
      y = height / 2;
    }
    return {
      branch,
      x,
      y,
      selected: branch.id === selectedBranchId,
    };
  });

  for (let pass = 0; pass < 4; pass += 1) {
    for (let i = 0; i < rawPins.length; i += 1) {
      for (let j = i + 1; j < rawPins.length; j += 1) {
        const a = rawPins[i];
        const b = rawPins[j];
        if (!a || !b) continue;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const dist = Math.hypot(dx, dy);
        const minDist = 30;
        if (dist < minDist) {
          const angle = dist < 0.001 ? (i + j) * 1.1 : Math.atan2(dy, dx);
          const push = (minDist - dist) / 2;
          a.x = Math.max(padX, Math.min(width - padX, a.x - Math.cos(angle) * push));
          a.y = Math.max(padY, Math.min(height - padY, a.y - Math.sin(angle) * push));
          b.x = Math.max(padX, Math.min(width - padX, b.x + Math.cos(angle) * push));
          b.y = Math.max(padY, Math.min(height - padY, b.y + Math.sin(angle) * push));
        }
      }
    }
  }

  let userDot: { x: number; y: number } | null = null;
  if (userCoords) {
    const ux = padX + ((userCoords.lng - minLng) / spanLng) * (width - padX * 2);
    const uy = padY + (1 - (userCoords.lat - minLat) / spanLat) * (height - padY * 2);
    if (ux >= 14 && ux <= width - 14 && uy >= 14 && uy <= height - 14) {
      userDot = { x: ux, y: uy };
    }
  }

  return { pins: rawPins, userDot };
}

export default function CaraBelanjaScreen({
  branches,
  activeBranch,
  fulfillment,
  userCoords,
  addresses,
  selectedAddressId,
  cartCount,
  pendingItemName,
  conflictOverlay,
  onUserCoordsChange,
  onCreateAddress,
  onEditAddress,
  onSelectDeliveryAddress,
  onConfirmPickupBranch,
  onClose,
}: CaraBelanjaScreenProps) {
  const [draftMode, setDraftMode] = useState<Fulfillment>(fulfillment);
  const [draftBranchId, setDraftBranchId] = useState<string>(activeBranch.id);
  const [city, setCity] = useState<string>(ALL_CITIES_CHIP);
  const [query, setQuery] = useState('');
  const [benefitOpen, setBenefitOpen] = useState(false);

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

  const primaryAddress = useMemo(
    () => addresses.find((item) => item.isPrimary) ?? addresses[0] ?? null,
    [addresses],
  );

  const fallbackCoords = useMemo(
    () => (primaryAddress?.city ? getCoordinatesForCity(primaryAddress.city) : null),
    [primaryAddress],
  );
  const referenceCoords = userCoords ?? fallbackCoords;
  const hasGpsCoords = Boolean(userCoords);

  const sortedEntries = useMemo(
    () =>
      sortBranchesByDistance(branches, referenceCoords, draftBranchId, new Date(), hasGpsCoords),
    [branches, referenceCoords, draftBranchId, hasGpsCoords],
  );

  const visibleEntries = useMemo(
    () => filterBranches(sortedEntries, query, city),
    [sortedEntries, query, city],
  );

  const selectedDraftBranch = useMemo(
    () => branches.find((b) => b.id === draftBranchId) ?? activeBranch,
    [branches, draftBranchId, activeBranch],
  );

  const mapBranches = useMemo(() => {
    const fromVisible = visibleEntries.map((entry) => entry.branch);
    if (fromVisible.length === 0) return branches;
    if (city !== ALL_CITIES_CHIP || query.trim().length > 0) {
      return fromVisible;
    }
    const sameCity = fromVisible.filter((item) => item.city === selectedDraftBranch.city);
    return sameCity.length > 0 ? sameCity : fromVisible;
  }, [visibleEntries, branches, city, query, selectedDraftBranch.city]);

  const { pins, userDot } = useMemo(
    () => projectBranchesToMap(mapBranches, selectedDraftBranch.id, userCoords),
    [mapBranches, selectedDraftBranch.id, userCoords],
  );

  const handleLocateNearest = () => {
    setGeo({ kind: 'loading' });
    detectCurrentCoordinates()
      .then((point) => {
        onUserCoordsChange(point);
        setCity(ALL_CITIES_CHIP);
        setQuery('');
        const ranked = sortBranchesByDistance(branches, point, draftBranchId, new Date(), true);
        const nearest = ranked[0];
        if (nearest && nearest.km !== null) {
          setDraftBranchId(nearest.branch.id);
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

  const benefits = draftMode === 'delivery' ? DELIVERY_BENEFITS : PICKUP_BENEFITS;
  const isSwitchingBranch = selectedDraftBranch.id !== activeBranch.id;

  return (
    <motion.div
      className="cb-screen"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cara-belanja-title"
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 18 }}
      transition={{ duration: 0.22, ease: [0.2, 0, 0, 1] }}
    >
      <header className="cb-header">
        <div className="cb-header-inner">
          <button
            type="button"
            className="cb-close-btn"
            onClick={onClose}
            aria-label="Tutup Cara Belanja"
          >
            <X size={21} strokeWidth={1.75} aria-hidden="true" />
          </button>
          <h1 id="cara-belanja-title" className="cb-header-title">
            Cara Belanja
          </h1>
        </div>
      </header>

      <div className="cb-body">
        <div className="cb-container">
          {pendingItemName ? (
            <div className="cb-context-banner" role="status">
              <Store size={16} strokeWidth={1.75} aria-hidden="true" />
              <p>
                Pilih cara belanja dan lokasi terlebih dahulu sebelum memasukkan{' '}
                <strong>{pendingItemName}</strong> ke keranjang.
              </p>
            </div>
          ) : null}

          <div className="cb-mode-toggle" role="tablist" aria-label="Pilih cara belanja">
            <button
              type="button"
              role="tab"
              aria-selected={draftMode === 'delivery'}
              className={`cb-mode-btn${draftMode === 'delivery' ? ' is-active' : ''}`}
              onClick={() => {
                setDraftMode('delivery');
                setBenefitOpen(false);
              }}
            >
              <Truck size={16} strokeWidth={1.75} aria-hidden="true" />
              <span>Pesan Antar</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={draftMode === 'pickup'}
              className={`cb-mode-btn${draftMode === 'pickup' ? ' is-active' : ''}`}
              onClick={() => {
                setDraftMode('pickup');
                setBenefitOpen(false);
              }}
            >
              <Store size={16} strokeWidth={1.75} aria-hidden="true" />
              <span>Ambil di Toko</span>
            </button>
          </div>

          {draftMode === 'delivery' ? (
            addresses.length === 0 ? (
              <div className="cb-addr-empty">
                <img
                  src="/assets/empty/staff-fresh-empty.webp"
                  alt=""
                  className="cb-addr-empty-img"
                  width={156}
                  height={156}
                  decoding="async"
                />
                <h2>Belum ada alamat terdaftar</h2>
                <p>
                  Tambahkan alamat rumah, kos, atau kantor agar belanjaan dapat diantar dari gerai
                  Fresh terdekat
                </p>
                <motion.button
                  type="button"
                  className="cb-addr-empty-cta"
                  onClick={onCreateAddress}
                  whileTap={tap}
                  transition={quick}
                >
                  <Plus size={16} strokeWidth={1.9} aria-hidden="true" />
                  <span>Tambah Alamat</span>
                </motion.button>
              </div>
            ) : (
              <>
                <div className={`cb-benefit-card${benefitOpen ? ' is-open' : ''}`}>
                  <button
                    type="button"
                    className="cb-benefit-trigger"
                    aria-expanded={benefitOpen}
                    onClick={() => setBenefitOpen((open) => !open)}
                  >
                    <span className="cb-benefit-left">
                      <ShieldCheck size={16} strokeWidth={1.75} aria-hidden="true" />
                      <span>Lihat benefit pesan antar</span>
                    </span>
                    <ChevronRight
                      size={16}
                      strokeWidth={1.75}
                      className={`cb-benefit-chev${benefitOpen ? ' is-open' : ''}`}
                      aria-hidden="true"
                    />
                  </button>
                  <AnimatePresence initial={false}>
                    {benefitOpen ? (
                      <motion.ul
                        className="cb-benefit-list"
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.2, ease: [0.2, 0, 0, 1] }}
                      >
                        {benefits.map((line) => (
                          <li key={line}>
                            <Check size={13} strokeWidth={2} aria-hidden="true" />
                            <span>{line}</span>
                          </li>
                        ))}
                      </motion.ul>
                    ) : null}
                  </AnimatePresence>
                </div>

                <div className="cb-section-row">
                  <h2 className="cb-section-title">Daftar Alamat</h2>
                  <button type="button" className="cb-text-add-btn" onClick={onCreateAddress}>
                    <Plus size={14} strokeWidth={2} aria-hidden="true" />
                    <span>Tambah Alamat</span>
                  </button>
                </div>

                <div className="cb-saved-addr-list">
                  {addresses.map((item) => {
                    const isActiveAddr =
                      (selectedAddressId ? item.id === selectedAddressId : item.isPrimary) &&
                      fulfillment === 'delivery';
                    return (
                      <article
                        key={item.id}
                        className={`cb-saved-addr-card${isActiveAddr ? ' is-selected' : ''}`}
                      >
                        {isActiveAddr ? (
                          <span className="cb-addr-selected-ribbon">Alamat Terpilih</span>
                        ) : null}
                        <div className="cb-saved-addr-main">
                          <div className="cb-saved-addr-body">
                            <div className="cb-saved-addr-head">
                              <strong>{item.label}</strong>
                              {item.isPrimary ? (
                                <span className="cb-primary-pill">Utama</span>
                              ) : null}
                            </div>
                            <p className="cb-saved-addr-recipient">
                              {item.recipientName} ·{' '}
                              <span className="tabular-num">{item.whatsapp}</span>
                            </p>
                            <p className="cb-saved-addr-detail">{item.streetDetail}</p>
                            <p className="cb-saved-addr-city">{item.city}</p>
                          </div>

                          <motion.button
                            type="button"
                            className="cb-addr-select-btn"
                            onClick={() => onSelectDeliveryAddress(item)}
                            whileTap={tap}
                            transition={quick}
                          >
                            {isActiveAddr ? 'Aktif' : 'Pilih'}
                          </motion.button>
                        </div>

                        <div className="cb-saved-addr-foot">
                          <button
                            type="button"
                            className="cb-saved-addr-edit"
                            onClick={() => onEditAddress(item)}
                          >
                            Ubah
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </>
            )
          ) : (
            <>
              <div className={`cb-benefit-card${benefitOpen ? ' is-open' : ''}`}>
                <button
                  type="button"
                  className="cb-benefit-trigger"
                  aria-expanded={benefitOpen}
                  onClick={() => setBenefitOpen((open) => !open)}
                >
                  <span className="cb-benefit-left">
                    <ShieldCheck size={16} strokeWidth={1.75} aria-hidden="true" />
                    <span>Lihat benefit ambil di toko</span>
                  </span>
                  <ChevronRight
                    size={16}
                    strokeWidth={1.75}
                    className={`cb-benefit-chev${benefitOpen ? ' is-open' : ''}`}
                    aria-hidden="true"
                  />
                </button>
                <AnimatePresence initial={false}>
                  {benefitOpen ? (
                    <motion.ul
                      className="cb-benefit-list"
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.2, ease: [0.2, 0, 0, 1] }}
                    >
                      {benefits.map((line) => (
                        <li key={line}>
                          <Check size={13} strokeWidth={2} aria-hidden="true" />
                          <span>{line}</span>
                        </li>
                      ))}
                    </motion.ul>
                  ) : null}
                </AnimatePresence>
              </div>

              <div className="cb-search-box" role="search">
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
                    aria-label="Hapus pencarian gerai"
                  >
                    <X size={14} strokeWidth={1.75} aria-hidden="true" />
                  </button>
                ) : null}
              </div>

              <section className="cb-map-section" aria-label="Peta sebaran gerai Fresh Swalayan">
                <div className="cb-map-head">
                  <h2>Gerai Fresh di sekitar Anda</h2>
                  <span className="cb-map-city-note">
                    Area {city === ALL_CITIES_CHIP ? selectedDraftBranch.city : city}
                  </span>
                </div>

                <div className="cb-map-frame">
                  <svg
                    className="cb-map-svg"
                    viewBox="0 0 360 180"
                    preserveAspectRatio="xMidYMid slice"
                    role="img"
                    aria-label={`Peta lokasi gerai Fresh Swalayan area ${selectedDraftBranch.city}`}
                  >
                    <rect x="0" y="0" width="360" height="180" className="cb-map-land" />
                    <path
                      d="M -10 132 C 74 114, 152 146, 232 124 C 286 110, 326 122, 372 108"
                      className="cb-map-river"
                    />
                    <path d="M 18 28 L 342 52" className="cb-map-road" />
                    <path d="M 46 168 L 164 12" className="cb-map-road" />
                    <path d="M 218 8 L 284 174" className="cb-map-road" />
                    <path d="M 12 96 L 350 88" className="cb-map-road-minor" />
                    <path d="M 116 14 L 138 172" className="cb-map-road-minor" />

                    {userDot ? (
                      <g transform={`translate(${userDot.x}, ${userDot.y})`}>
                        <circle r="11" className="cb-map-user-halo" />
                        <circle r="4.5" className="cb-map-user-dot" />
                      </g>
                    ) : null}

                    {pins.map((pin) => {
                      const labelX = Math.max(66, Math.min(294, pin.x));
                      const labelY = pin.y < 52 ? pin.y + 24 : pin.y - 22;
                      return (
                        <g
                          key={pin.branch.id}
                          className={`cb-map-pin${pin.selected ? ' is-selected' : ''}`}
                          onClick={() => setDraftBranchId(pin.branch.id)}
                          role="button"
                          tabIndex={0}
                          aria-label={`Pilih gerai ${pin.branch.name}`}
                          onKeyDown={(event) => {
                            if (event.key === 'Enter' || event.key === ' ') {
                              event.preventDefault();
                              setDraftBranchId(pin.branch.id);
                            }
                          }}
                        >
                          {pin.selected ? (
                            <circle cx={pin.x} cy={pin.y} r="15" className="cb-map-pin-ring" />
                          ) : null}
                          <circle
                            cx={pin.x}
                            cy={pin.y}
                            r={pin.selected ? 8.5 : 6}
                            className={
                              pin.selected ? 'cb-map-pin-circle is-selected' : 'cb-map-pin-circle'
                            }
                          />
                          <circle
                            cx={pin.x}
                            cy={pin.y}
                            r={pin.selected ? 3 : 2.2}
                            className="cb-map-pin-core"
                          />
                          {pin.selected ? (
                            <g transform={`translate(${labelX}, ${labelY})`}>
                              <rect
                                x="-64"
                                y="-11"
                                width="128"
                                height="20"
                                rx="6"
                                className="cb-map-label-bg"
                              />
                              <text x="0" y="2.5" textAnchor="middle" className="cb-map-label-text">
                                {pin.branch.name.length > 20
                                  ? `${pin.branch.name.slice(0, 19)}…`
                                  : pin.branch.name}
                              </text>
                            </g>
                          ) : null}
                        </g>
                      );
                    })}
                  </svg>

                  <motion.button
                    type="button"
                    className="cb-map-locate-btn"
                    onClick={handleLocateNearest}
                    disabled={geo.kind === 'loading'}
                    aria-label="Deteksi lokasi terdekat"
                    whileTap={tap}
                    transition={quick}
                  >
                    {geo.kind === 'loading' ? (
                      <span className="loc-spin" aria-hidden="true" />
                    ) : (
                      <Crosshair size={18} strokeWidth={1.75} aria-hidden="true" />
                    )}
                  </motion.button>
                </div>

                {geo.kind === 'ok' || geo.kind === 'error' ? (
                  <p
                    className={`cb-geo-status${geo.kind === 'error' ? ' is-error' : ''}`}
                    role="status"
                  >
                    {geo.kind === 'ok'
                      ? `Gerai terdekat dari lokasi Anda: ${geo.name} (${formatDistanceKm(geo.km)}).`
                      : geo.message}
                  </p>
                ) : null}
              </section>

              <div
                className="cb-city-chips no-scrollbar"
                role="tablist"
                aria-label="Filter kota gerai"
              >
                {cityTabs.map((item) => (
                  <button
                    key={item}
                    type="button"
                    role="tab"
                    aria-selected={city === item}
                    className={`cb-city-chip${city === item ? ' is-active' : ''}`}
                    onClick={() => setCity(item)}
                  >
                    {item}
                  </button>
                ))}
              </div>

              {cartCount > 0 && isSwitchingBranch ? (
                <div className="cb-switch-note" role="status">
                  <p>
                    Keranjang Anda berisi <strong className="tabular-num">{cartCount}</strong>{' '}
                    produk. Saat berpindah ke <strong>{selectedDraftBranch.name}</strong>,
                    ketersediaan dan harga barang akan disesuaikan otomatis.
                  </p>
                </div>
              ) : null}

              <section className="cb-branch-section" aria-label="Daftar gerai Fresh Swalayan">
                {visibleEntries.length === 0 ? (
                  <div className="cb-empty-box">
                    <MapPin size={20} strokeWidth={1.75} aria-hidden="true" />
                    <strong>Gerai tidak ditemukan</strong>
                    <p>
                      Coba kata kunci lain atau pilih Semua kota untuk melihat seluruh gerai resmi.
                    </p>
                    <button
                      type="button"
                      className="cb-empty-reset"
                      onClick={() => {
                        setQuery('');
                        setCity(ALL_CITIES_CHIP);
                      }}
                    >
                      Tampilkan semua gerai
                    </button>
                  </div>
                ) : (
                  <div className="cb-branch-list">
                    {visibleEntries.map((entry) => {
                      const { branch: item, distanceLabel, isNearest, status } = entry;
                      const selected = item.id === selectedDraftBranch.id;
                      const isCurrentActive = item.id === activeBranch.id;
                      return (
                        <article
                          key={item.id}
                          className={`cb-branch-card${selected ? ' is-selected' : ''}`}
                          onClick={() => setDraftBranchId(item.id)}
                        >
                          <span className="cb-branch-ico" aria-hidden="true">
                            <MapPin size={16} strokeWidth={1.75} />
                          </span>
                          <span className="cb-branch-info">
                            <span className="cb-branch-title-row">
                              <strong>{item.name}</strong>
                              <span className="cb-branch-city-tag">{item.city}</span>
                              {isCurrentActive ? (
                                <span className="cb-branch-active-tag">Aktif</span>
                              ) : null}
                              {isNearest ? (
                                <span className="cb-branch-near-tag">Terdekat</span>
                              ) : null}
                            </span>
                            <span className="cb-branch-address">{item.address}</span>
                            <span className="cb-branch-meta-row">
                              <span
                                className={`cb-branch-hours${status.isOpen ? ' is-open' : ' is-closed'}`}
                              >
                                <Clock size={11} strokeWidth={1.75} aria-hidden="true" />
                                <span>{status.detailText}</span>
                              </span>
                              {entry.km !== null || distanceLabel !== item.city ? (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span className="tabular-num cb-branch-dist">
                                    {distanceLabel}
                                  </span>
                                </>
                              ) : null}
                            </span>
                            <span className="cb-branch-ship-note">
                              Gratis ongkir mulai{' '}
                              <span className="tabular-num">{money(item.freeShip)}</span>
                            </span>
                          </span>
                          <button
                            type="button"
                            className={`cb-branch-quick-btn${selected ? ' is-selected' : ''}`}
                            onClick={(event) => {
                              event.stopPropagation();
                              setDraftBranchId(item.id);
                              onConfirmPickupBranch(item);
                            }}
                            aria-label={`Pilih langsung gerai ${item.name}`}
                          >
                            {selected ? (
                              <>
                                <Check size={13} strokeWidth={2.1} aria-hidden="true" />
                                <span>Pilih</span>
                              </>
                            ) : (
                              <span>Pilih</span>
                            )}
                          </button>
                        </article>
                      );
                    })}
                  </div>
                )}
              </section>
            </>
          )}
        </div>
      </div>

      {draftMode === 'pickup' ? (
        <footer className="cb-footer">
          <div className="cb-footer-inner">
            <div className="cb-footer-summary">
              <span className="cb-footer-mode">Ambil di Toko</span>
              <strong className="cb-footer-branch">{selectedDraftBranch.name}</strong>
            </div>
            <motion.button
              type="button"
              className="cb-confirm-btn"
              onClick={() => onConfirmPickupBranch(selectedDraftBranch)}
              whileTap={tap}
              transition={quick}
            >
              Ambil di {selectedDraftBranch.name}
            </motion.button>
          </div>
        </footer>
      ) : null}

      {conflictOverlay}
    </motion.div>
  );
}
