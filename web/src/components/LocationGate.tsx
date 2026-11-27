import { useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, Check, LocateFixed, MapPin, ShieldCheck, Store, Truck } from 'lucide-react';
import type { Branch, City } from '../data/seed';
import { BRANCHES, CITIES, LOGO_IMAGE } from '../data/seed';
import { firstOf } from '../lib/collections';
import { money } from '../lib/format';
import type { Coordinates } from '../lib/geo';
import { formatKm, nearestBranch, rankBranches } from '../lib/geo';
import { quick, spring, tap } from '../lib/motion';
import type { Fulfillment } from '../types';

interface LocationGateProps {
  fulfillment: Fulfillment;
  cartCount: number;
  onConfirm: (branch: Branch, fulfillment: Fulfillment) => void;
  onClearCart: () => void;
}

const DEFAULT_CITY: City = 'Jambi';

function firstBranchOf(city: City): Branch {
  return firstOf(BRANCHES.filter((item) => item.city === city));
}

type GeoState =
  | { kind: 'idle' }
  | { kind: 'loading' }
  | { kind: 'ok'; name: string; km: number }
  | { kind: 'error'; message: string };

function geoErrorMessage(code: number): string {
  if (code === 1) {
    return 'Izin lokasi ditolak. Pilih cabang manual di bawah — tidak ada lokasi yang disimpan atau dikirim.';
  }
  if (code === 2) {
    return 'Lokasi tidak tersedia saat ini. Coba lagi atau pilih cabang manual di bawah.';
  }
  return 'Pencarian lokasi terlalu lama. Coba lagi atau pilih cabang manual di bawah.';
}

export default function LocationGate({
  fulfillment: initialFulfillment,
  cartCount,
  onConfirm,
  onClearCart,
}: LocationGateProps) {
  const [city, setCity] = useState<City>(DEFAULT_CITY);
  const [branchId, setBranchId] = useState(() => firstBranchOf(DEFAULT_CITY).id);
  const [fulfillment, setFulfillment] = useState<Fulfillment>(initialFulfillment);
  const [clearPrompt, setClearPrompt] = useState(false);
  const [coords, setCoords] = useState<Coordinates | null>(null);
  const [geo, setGeo] = useState<GeoState>({ kind: 'idle' });

  const cityBranches = BRANCHES.filter((item) => item.city === city);
  const selected = BRANCHES.find((item) => item.id === branchId) ?? firstOf(cityBranches);
  const ranked = coords ? rankBranches(BRANCHES, coords) : null;
  const nearestId = ranked ? firstOf(ranked).branch.id : null;
  const kmById = new Map<string, number>(
    ranked ? ranked.map((row) => [row.branch.id, row.km]) : [],
  );

  const pickCity = (next: City) => {
    setCity(next);
    setBranchId(firstBranchOf(next).id);
  };

  const locate = () => {
    if (!('geolocation' in navigator)) {
      setGeo({
        kind: 'error',
        message: 'Perangkat ini tidak mendukung lokasi. Pilih cabang manual di bawah.',
      });
      return;
    }
    setGeo({ kind: 'loading' });
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const point = { lat: position.coords.latitude, lng: position.coords.longitude };
        const nearest = nearestBranch(BRANCHES, point);
        setCoords(point);
        setCity(nearest.branch.city);
        setBranchId(nearest.branch.id);
        setGeo({ kind: 'ok', name: nearest.branch.name, km: nearest.km });
      },
      (error) => {
        setCoords(null);
        setGeo({ kind: 'error', message: geoErrorMessage(error.code) });
      },
      { enableHighAccuracy: false, timeout: 10_000, maximumAge: 0 },
    );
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
          Harga, stok, dan ongkir mengikuti cabang yang kamu pilih. Pilih lokasi dulu sebelum
          melihat barang.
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
                  ? 'Perbarui lokasi'
                  : 'Gunakan lokasi terdekat'}
            </span>
          </button>
          <p className="loc-geo-note" role="status">
            {geo.kind === 'ok'
              ? `Cabang terdekat: ${geo.name} · ${formatKm(geo.km)} dari lokasi kamu.`
              : geo.kind === 'error'
                ? geo.message
                : 'Kami minta izin lokasi sekali untuk menyarankan cabang terdekat. Lokasi tidak disimpan atau dikirim ke server.'}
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
          {CITIES.map((item) => (
            <motion.button
              key={item}
              type="button"
              role="tab"
              aria-selected={city === item}
              className={`chip${city === item ? ' is-active' : ''}`}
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
                    {kmById.has(item.id)
                      ? `${formatKm(kmById.get(item.id) ?? 0)} dari lokasi kamu`
                      : item.distance}{' '}
                    · Buka {item.hours} · Gratis ongkir ≥ {money(item.freeShip)}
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
              Keranjang akunmu masih berisi {cartCount} item. Memilih lokasi baru akan mengosongkan
              keranjang supaya harga dari cabang lain tidak tercampur.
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
                Kosongkan & mulai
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
