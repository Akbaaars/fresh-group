import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Check, LocateFixed, Lock, MapPin, Store, Truck, X } from 'lucide-react';
import type { Branch, City } from '../../data/seed';
import { firstOf } from '../../lib/collections';
import { money } from '../../lib/format';
import {
  citiesOfBranches,
  detectCurrentCoordinates,
  formatKm,
  geoErrorMessage,
  geoPermissionState,
  nearestBranch,
  rankBranches,
  type Coordinates,
} from '../../lib/geo';
import { quick, spring, tap } from '../../lib/motion';
import type { Fulfillment } from '../../types';

interface BranchSheetProps {
  branches: readonly Branch[];
  branch: Branch;
  fulfillment: Fulfillment;
  variant?: 'customer' | 'admin';
  locked?: boolean;
  onFulfillment: (fulfillment: Fulfillment) => void;
  onSelect: (branch: Branch) => void;
  onClearCart?: () => void;
  onClose: () => void;
}

type GeoState =
  | { kind: 'idle' }
  | { kind: 'loading' }
  | { kind: 'ok'; name: string; km: number }
  | { kind: 'error'; message: string };

export default function BranchSheet({
  branches,
  branch,
  fulfillment,
  variant = 'customer',
  locked = false,
  onFulfillment,
  onSelect,
  onClearCart,
  onClose,
}: BranchSheetProps) {
  const isAdmin = variant === 'admin';
  const cities = citiesOfBranches(branches);
  const [city, setCity] = useState<City>(branch.city);
  const activeCity = cities.includes(city) ? city : (cities[0] ?? branch.city);
  const [confirmClear, setConfirmClear] = useState(false);
  const [coords, setCoords] = useState<Coordinates | null>(null);
  const [geo, setGeo] = useState<GeoState>({ kind: 'idle' });

  const cityBranches = branches.filter((item) => item.city === activeCity);
  const ranked = coords ? rankBranches(branches, coords) : null;
  const nearestId = ranked ? firstOf(ranked).branch.id : null;
  const kmById = new Map<string, number>(
    ranked ? ranked.map((row) => [row.branch.id, row.km]) : [],
  );
  const branchLocked = locked && !isAdmin;

  useEffect(() => {
    if (isAdmin) return;
    let active = true;
    geoPermissionState()
      .then((state) => {
        if (!active || state !== 'granted') return;
        setGeo({ kind: 'loading' });
        return detectCurrentCoordinates()
          .then((point) => {
            if (!active) return;
            const nearest = nearestBranch(branches, point);
            setCoords(point);
            setGeo({ kind: 'ok', name: nearest.branch.name, km: nearest.km });
          })
          .catch(() => {
            if (active) setGeo({ kind: 'idle' });
          });
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [branches, isAdmin]);

  const locate = () => {
    setGeo({ kind: 'loading' });
    detectCurrentCoordinates()
      .then((point) => {
        const nearest = nearestBranch(branches, point);
        setCoords(point);
        setCity(nearest.branch.city);
        setGeo({ kind: 'ok', name: nearest.branch.name, km: nearest.km });
        if (!branchLocked) {
          onSelect(nearest.branch);
        }
      })
      .catch((error: unknown) => {
        setCoords(null);
        if (error instanceof Error && error.message === 'UNSUPPORTED') {
          setGeo({
            kind: 'error',
            message: 'Perangkat ini tidak mendukung lokasi. Pilih cabang manual di bawah.',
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
    <div className="sheet-layer">
      <motion.button
        className="sheet-scrim"
        type="button"
        onClick={onClose}
        aria-label="Tutup"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.18 }}
      />
      <motion.div
        className="sheet-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="branch-sheet-title"
        initial={{ y: 36, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 28, opacity: 0 }}
        transition={spring}
      >
        <div className="sheet-grab" aria-hidden="true" />
        <div className="sheet-head">
          <div>
            <h2 id="branch-sheet-title">{isAdmin ? 'Cabang bertugas' : 'Cabang & metode'}</h2>
            <p>
              {isAdmin
                ? 'Pilih cabang untuk melihat informasi ketersediaan produknya.'
                : branchLocked
                  ? 'Cabang terkunci karena keranjang sudah berisi.'
                  : 'Daftar cabang diambil dari database. Izinkan lokasi untuk cabang terdekat.'}
            </p>
          </div>
          <button className="icon-btn" type="button" onClick={onClose} aria-label="Tutup">
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <div className="sheet-body">
          {branchLocked ? (
            <div className="branch-lock" role="status">
              <span className="bl-ico">
                <Lock size={14} aria-hidden="true" />
              </span>
              <div>
                <strong>Cabang terkunci</strong>
                <span>
                  Keranjang sudah berisi, jadi harga dan stok dihitung dari cabang ini. Kosongkan
                  keranjang terlebih dahulu untuk memilih cabang lain.
                </span>
              </div>
            </div>
          ) : null}

          {isAdmin ? null : (
            <>
              <div
                className={`loc-geo${geo.kind === 'ok' ? ' is-ok' : geo.kind === 'error' ? ' is-error' : ''}`}
              >
                <button
                  className="loc-near"
                  type="button"
                  onClick={locate}
                  disabled={geo.kind === 'loading' || branchLocked}
                >
                  {geo.kind === 'loading' ? (
                    <span className="loc-spin" aria-hidden="true" />
                  ) : (
                    <LocateFixed size={16} strokeWidth={1.75} aria-hidden="true" />
                  )}
                  <span>
                    {geo.kind === 'loading'
                      ? 'Mencari cabang terdekat…'
                      : geo.kind === 'ok'
                        ? 'Perbarui lokasi terdekat'
                        : 'Gunakan lokasi terdekat'}
                  </span>
                </button>
                <p className="loc-geo-note" role="status">
                  {geo.kind === 'ok'
                    ? `Cabang terdekat: ${geo.name} · ${formatKm(geo.km)} dari lokasi Anda.`
                    : geo.kind === 'error'
                      ? geo.message
                      : 'Izinkan akses lokasi untuk menemukan dan memilih cabang terdekat.'}
                </p>
              </div>

              <div className="seg" role="group" aria-label="Metode pemenuhan">
                <motion.button
                  type="button"
                  className={fulfillment === 'delivery' ? 'is-active' : ''}
                  aria-pressed={fulfillment === 'delivery'}
                  whileTap={tap}
                  transition={quick}
                  onClick={() => onFulfillment('delivery')}
                >
                  {fulfillment === 'delivery' ? (
                    <motion.span
                      className="tab-ind"
                      layoutId="branch-fulfillment"
                      transition={spring}
                    />
                  ) : null}
                  <Truck size={14} aria-hidden="true" />
                  <span>Pesan Antar</span>
                </motion.button>
                <motion.button
                  type="button"
                  className={fulfillment === 'pickup' ? 'is-active' : ''}
                  aria-pressed={fulfillment === 'pickup'}
                  whileTap={tap}
                  transition={quick}
                  onClick={() => onFulfillment('pickup')}
                >
                  {fulfillment === 'pickup' ? (
                    <motion.span
                      className="tab-ind"
                      layoutId="branch-fulfillment"
                      transition={spring}
                    />
                  ) : null}
                  <Store size={14} aria-hidden="true" />
                  <span>Ambil di Toko</span>
                </motion.button>
              </div>
            </>
          )}

          <div className="city-chips" role="tablist" aria-label="Kota cabang">
            {cities.map((item) => (
              <motion.button
                key={item}
                type="button"
                role="tab"
                aria-selected={activeCity === item}
                className={`chip${activeCity === item ? ' is-active' : ''}`}
                whileTap={tap}
                transition={quick}
                onClick={() => setCity(item)}
              >
                {item}
              </motion.button>
            ))}
          </div>

          <div className="branch-list">
            {cityBranches.map((item) => {
              const active = item.id === branch.id;
              const disabled = branchLocked && !active;
              return (
                <motion.button
                  key={item.id}
                  type="button"
                  className={`branch-card${active ? ' is-active' : ''}`}
                  onClick={() => {
                    if (!disabled) onSelect(item);
                  }}
                  disabled={disabled}
                  aria-pressed={active}
                  whileTap={disabled ? undefined : { scale: 0.98 }}
                  transition={quick}
                >
                  <span className="b-ico">
                    <MapPin size={15} aria-hidden="true" />
                  </span>
                  <span className="b-info">
                    <span className="b-title">
                      <strong>{item.name}</strong>
                      {item.id === nearestId ? <span className="b-near">Terdekat</span> : null}
                    </span>
                    <small>{item.address}</small>
                    <small className="b-meta">
                      {kmById.has(item.id) ? `${formatKm(kmById.get(item.id) ?? 0)} · ` : ''}
                      Buka {item.hours} · Gratis ongkir ≥ {money(item.freeShip)}
                    </small>
                  </span>
                  {active ? (
                    <span className="b-check">
                      <Check size={15} aria-hidden="true" />
                    </span>
                  ) : null}
                </motion.button>
              );
            })}
          </div>

          {branchLocked ? (
            <div className="branch-unlock">
              {confirmClear ? (
                <>
                  <p>Isi keranjang akan dihapus dari akun, lalu cabang bisa diganti.</p>
                  <div className="unlock-actions">
                    <button
                      className="text-link"
                      type="button"
                      onClick={() => setConfirmClear(false)}
                    >
                      Batal
                    </button>
                    <motion.button
                      className="btn-primary"
                      type="button"
                      onClick={() => {
                        setConfirmClear(false);
                        onClearCart?.();
                      }}
                      whileTap={tap}
                      transition={quick}
                    >
                      Ya, kosongkan keranjang
                    </motion.button>
                  </div>
                </>
              ) : (
                <button className="text-link" type="button" onClick={() => setConfirmClear(true)}>
                  Kosongkan keranjang &amp; ganti cabang
                </button>
              )}
            </div>
          ) : null}

          <p className="sheet-hint">
            {isAdmin
              ? `Admin hanya mengubah ketersediaan stok ${branch.name}. Antrean pesanan belum tersedia.`
              : fulfillment === 'delivery'
                ? `Ongkir ${money(branch.deliveryFee)} · gratis mulai ${money(branch.freeShip)}.`
                : 'Ambil di toko tanpa biaya kirim. Siapkan kode pesanan saat tiba.'}
          </p>
        </div>
      </motion.div>
    </div>
  );
}
