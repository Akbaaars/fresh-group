import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Check,
  ChevronRight,
  Clock,
  ExternalLink,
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
  getCoordinatesForCity,
  OFFICIAL_CITIES,
  sortBranchesByDistance,
} from '../../core/branch-logic';
import {
  citiesOfBranches,
  detectCurrentCoordinates,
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

function buildBranchMapsUrl(branch: Branch): string {
  const hasCoords =
    Number.isFinite(branch.lat) &&
    Number.isFinite(branch.lng) &&
    (branch.lat !== 0 || branch.lng !== 0);
  const query = hasCoords ? `${branch.lat},${branch.lng}` : `${branch.name}, ${branch.address}`;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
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
  const [locating, setLocating] = useState(false);
  const [locationHint, setLocationHint] = useState<string | null>(null);

  const handleDetectLocation = async () => {
    if (locating) return;
    setLocating(true);
    setLocationHint(null);
    try {
      const coords = await detectCurrentCoordinates();
      onUserCoordsChange(coords);
      setCity(ALL_CITIES_CHIP);
      setLocationHint('Daftar gerai diurutkan dari lokasi terdekat Anda.');
    } catch {
      setLocationHint('Izin lokasi tidak aktif. Pilih kota atau cari gerai secara manual.');
    } finally {
      setLocating(false);
    }
  };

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
        return detectCurrentCoordinates()
          .then((point) => {
            if (!active) return;
            onUserCoordsChange(point);
          })
          .catch(() => undefined);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [userCoords, onUserCoordsChange]);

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

  const openVisibleCount = useMemo(
    () => visibleEntries.filter((entry) => entry.status.isOpen).length,
    [visibleEntries],
  );

  const selectedDraftBranch = useMemo(
    () => branches.find((b) => b.id === draftBranchId) ?? activeBranch,
    [branches, draftBranchId, activeBranch],
  );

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

              <div className="cb-list-head">
                <h2>Gerai Fresh di sekitar Anda</h2>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <button
                    type="button"
                    className="cb-maps-link"
                    onClick={() => void handleDetectLocation()}
                    disabled={locating}
                    aria-label="Gunakan lokasi terdekat"
                  >
                    <MapPin size={13} strokeWidth={1.75} aria-hidden="true" />
                    <span>{locating ? 'Mencari...' : 'Lokasi terdekat'}</span>
                  </button>
                  <span className="cb-open-count tabular-num">{openVisibleCount} gerai buka</span>
                </div>
              </div>
              {locationHint ? (
                <p
                  role="status"
                  style={{
                    fontSize: '0.78rem',
                    color: 'var(--ink-2)',
                    margin: '-4px 0 8px',
                  }}
                >
                  {locationHint}
                </p>
              ) : null}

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
                            <span className="cb-branch-bottom-row">
                              <span className="cb-branch-ship-note">
                                Siap diambil langsung di kasir gerai
                              </span>
                              <a
                                className="cb-maps-link"
                                href={buildBranchMapsUrl(item)}
                                target="_blank"
                                rel="noopener noreferrer"
                                onClick={(event) => event.stopPropagation()}
                                aria-label={`Buka lokasi ${item.name} di Google Maps`}
                              >
                                <ExternalLink size={13} strokeWidth={1.75} aria-hidden="true" />
                                <span>Buka di Maps</span>
                              </a>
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
                                <span>Terpilih</span>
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
