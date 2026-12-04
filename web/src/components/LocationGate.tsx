import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, Check, LocateFixed, MapPin, ShieldCheck, Store, Truck } from 'lucide-react';
import type { Branch, City } from '../data/seed';
import { LOGO_IMAGE } from '../data/seed';
import { firstOf } from '../lib/collections';
import { money } from '../lib/format';
import {
  citiesOfBranches,
  detectCurrentCoordinates,
  formatKm,
  geoErrorMessage,
  geoPermissionState,
  nearestBranch,
  rankBranches,
  type Coordinates,
} from '../lib/geo';
import { quick, spring, tap } from '../lib/motion';
import type { Fulfillment } from '../types';

interface LocationGateProps {
  branches: readonly Branch[];
  fulfillment: Fulfillment;
  cartCount: number;
  onConfirm: (branch: Branch, fulfillment: Fulfillment) => void;
  onClearCart: () => void;
}

type GeoState =
  | { kind: 'idle' }
  | { kind: 'loading' }
  | { kind: 'ok'; name: string; km: number }
  | { kind: 'error'; message: string };

export default function LocationGate({
  branches,
  fulfillment: initialFulfillment,
  cartCount,
  onConfirm,
  onClearCart,
}: LocationGateProps) {
  const cities = citiesOfBranches(branches);
  const [city, setCity] = useState<City>(() => cities[0] ?? 'Jambi');
  const activeCity = cities.includes(city) ? city : (cities[0] ?? 'Jambi');
  const cityBranches = branches.filter((item) => item.city === activeCity);
  const [branchId, setBranchId] = useState<string>(() => branches[0]?.id ?? '');
  const [fulfillment, setFulfillment] = useState<Fulfillment>(initialFulfillment);
  const [coords, setCoords] = useState<Coordinates | null>(null);
  const [geo, setGeo] = useState<GeoState>({ kind: 'idle' });
  const [clearPrompt, setClearPrompt] = useState(false);

  const selected = branches.find((item) => item.id === branchId) ?? firstOf(cityBranches);
  const ranked = coords ? rankBranches(branches, coords) : null;
  const nearestId = ranked ? firstOf(ranked).branch.id : null;
  const kmById = new Map<string, number>(
    ranked ? ranked.map((row) => [row.branch.id, row.km]) : [],
  );

  const pickCity = (next: City) => {
    setCity(next);
    const firstInCity = branches.find((item) => item.city === next);
    if (firstInCity) setBranchId(firstInCity.id);
  };

  useEffect(() => {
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
            setCity(nearest.branch.city);
            setBranchId(nearest.branch.id);
            setGeo({ kind: 'ok', name: nearest.branch.name, km: nearest.km });
          })
          .catch((error: unknown) => {
            if (!active) return;
            const code =
              typeof error === 'object' && error !== null && 'code' in error
                ? Number((error as { code?: unknown }).code)
                : 2;
            setCoords(null);
            setGeo({ kind: 'error', message: geoErrorMessage(code) });
          });
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [branches]);

  const locate = () => {
    setGeo({ kind: 'loading' });
    detectCurrentCoordinates()
      .then((point) => {
        const nearest = nearestBranch(branches, point);
        setCoords(point);
        setCity(nearest.branch.city);
        setBranchId(nearest.branch.id);
        setGeo({ kind: 'ok', name: nearest.branch.name, km: nearest.km });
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

  const confirm = () => {
    if (cartCount > 0) {
      setClearPrompt(true);
      return;
    }
    onConfirm(selected, fulfillment);
  };

  return (
    <div className="login-gate loc-gate">
      <motion.div
        className="gate-card loc-card"
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={spring}
      >
        <div className="gate-brand">
          <img className="gate-logo" src={LOGO_IMAGE} alt="" />
          <span>Fresh Group</span>
        </div>
        <span className="eyebrow">Pilih lokasi</span>
        <h1 className="gate-title">Belanja dari cabang mana?</h1>
        <p className="gate-copy">
          Harga, stok, dan ongkir mengikuti cabang yang Anda pilih. Lokasi cabang dimuat langsung
          dari database.
        </p>

        <div
          className={`loc-geo${geo.kind === 'ok' ? ' is-ok' : geo.kind === 'error' ? ' is-error' : ''}`}
        >
          <button
            className="loc-near"
            type="button"
            onClick={locate}
            disabled={geo.kind === 'loading'}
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
                : 'Izinkan akses lokasi browser untuk menemukan cabang terdekat secara otomatis.'}
          </p>
        </div>

        <div className="seg loc-seg" role="radiogroup" aria-label="Metode pemenuhan">
          <motion.button
            type="button"
            role="radio"
            aria-checked={fulfillment === 'delivery'}
            className={fulfillment === 'delivery' ? 'is-active' : ''}
            whileTap={tap}
            transition={quick}
            onClick={() => setFulfillment('delivery')}
          >
            {fulfillment === 'delivery' ? (
              <motion.span className="tab-ind" layoutId="loc-fulfillment" transition={spring} />
            ) : null}
            <Truck size={14} aria-hidden="true" />
            <span>Antar ke alamat</span>
          </motion.button>
          <motion.button
            type="button"
            role="radio"
            aria-checked={fulfillment === 'pickup'}
            className={fulfillment === 'pickup' ? 'is-active' : ''}
            whileTap={tap}
            transition={quick}
            onClick={() => setFulfillment('pickup')}
          >
            {fulfillment === 'pickup' ? (
              <motion.span className="tab-ind" layoutId="loc-fulfillment" transition={spring} />
            ) : null}
            <Store size={14} aria-hidden="true" />
            <span>Ambil di toko</span>
          </motion.button>
        </div>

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
              onClick={() => pickCity(item)}
            >
              {item}
            </motion.button>
          ))}
        </div>

        <div className="branch-list loc-branches">
          {cityBranches.map((item) => {
            const active = item.id === selected.id;
            return (
              <motion.button
                key={item.id}
                type="button"
                className={`branch-card${active ? ' is-active' : ''}`}
                aria-pressed={active}
                onClick={() => setBranchId(item.id)}
                whileTap={{ scale: 0.98 }}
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

        <p className="loc-hint">
          {fulfillment === 'delivery'
            ? `Ongkir ${money(selected.deliveryFee)} · gratis mulai ${money(selected.freeShip)}.`
            : 'Ambil di toko tanpa biaya kirim. Siapkan kode pesanan saat tiba.'}
        </p>

        {clearPrompt ? null : (
          <motion.button
            className="btn-primary btn-block loc-cta"
            type="button"
            onClick={confirm}
            whileTap={tap}
            transition={quick}
          >
            Mulai belanja di {selected.name}
            <ArrowRight size={15} aria-hidden="true" />
          </motion.button>
        )}

        {clearPrompt ? (
          <div className="loc-confirm" role="alert">
            <p>
              Keranjang Anda masih berisi {cartCount} item. Memilih lokasi baru akan mengosongkan
              keranjang agar harga dari cabang lain tidak tercampur.
            </p>
            <div className="unlock-actions">
              <button className="text-link" type="button" onClick={() => setClearPrompt(false)}>
                Batal
              </button>
              <motion.button
                className="btn-primary"
                type="button"
                onClick={() => {
                  onClearCart();
                  onConfirm(selected, fulfillment);
                }}
                whileTap={tap}
                transition={quick}
              >
                Kosongkan &amp; mulai
              </motion.button>
            </div>
          </div>
        ) : null}

        <p className="gate-foot">
          <ShieldCheck size={13} strokeWidth={1.75} aria-hidden="true" />
          Cabang bisa diganti selama keranjang masih kosong. Setelah keranjang berisi, cabang
          dikunci agar harga dan total tidak berubah.
        </p>
      </motion.div>
    </div>
  );
}
