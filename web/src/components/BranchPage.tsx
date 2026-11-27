import { useState } from 'react';
import { motion } from 'framer-motion';
import { Check, MapPin, Search, Store, Truck, X } from 'lucide-react';
import type { Branch, City } from '../data/seed';
import { BRANCHES, CITIES } from '../data/seed';
import { money } from '../lib/format';
import { quick, spring, tap } from '../lib/motion';
import type { Fulfillment } from '../types';

interface BranchPageProps {
  branch: Branch;
  fulfillment: Fulfillment;
  onFulfillment: (fulfillment: Fulfillment) => void;
  onSelect: (branch: Branch) => void;
  onClose: () => void;
}

export default function BranchPage({
  branch,
  fulfillment,
  onFulfillment,
  onSelect,
  onClose,
}: BranchPageProps) {
  const [city, setCity] = useState<City>(branch.city);
  const [query, setQuery] = useState('');
  const term = query.trim().toLowerCase();
  const cityBranches = BRANCHES.filter(
    (item) =>
      item.city === city &&
      (term === '' ||
        item.name.toLowerCase().includes(term) ||
        item.address.toLowerCase().includes(term)),
  );

  return (
    <motion.div
      className="branch-page"
      role="dialog"
      aria-modal="true"
      aria-labelledby="branch-page-title"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 8 }}
      transition={{ duration: 0.18 }}
    >
      <header className="bp-head">
        <button className="bp-close" type="button" onClick={onClose} aria-label="Tutup">
          <X size={20} aria-hidden="true" />
        </button>
        <h1 id="branch-page-title">Cara belanja</h1>
      </header>

      <div className="bp-scroll">
        <div className="bp-inner">
          <div className="seg bp-seg" role="group" aria-label="Metode pemenuhan">
            <motion.button
              type="button"
              className={fulfillment === 'delivery' ? 'is-active' : ''}
              aria-pressed={fulfillment === 'delivery'}
              whileTap={tap}
              transition={quick}
              onClick={() => onFulfillment('delivery')}
            >
              {fulfillment === 'delivery' ? (
                <motion.span className="tab-ind" layoutId="bp-fulfillment" transition={spring} />
              ) : null}
              <Truck size={14} aria-hidden="true" />
              <span>Antar</span>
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
                <motion.span className="tab-ind" layoutId="bp-fulfillment" transition={spring} />
              ) : null}
              <Store size={14} aria-hidden="true" />
              <span>Ambil</span>
            </motion.button>
          </div>

          <label className="bp-search">
            <Search size={15} aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Cari nama atau alamat cabang"
              aria-label="Cari cabang"
            />
          </label>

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
                onClick={() => setCity(item)}
              >
                {item}
              </motion.button>
            ))}
          </div>

          <h2 className="bp-sub">Pilih cabang</h2>
          <div className="branch-list">
            {cityBranches.map((item) => {
              const active = item.id === branch.id;
              return (
                <motion.button
                  key={item.id}
                  type="button"
                  className={`branch-card${active ? ' is-active' : ''}`}
                  onClick={() => onSelect(item)}
                  aria-pressed={active}
                  whileTap={{ scale: 0.99 }}
                  transition={quick}
                >
                  <span className="b-ico">
                    <MapPin size={15} aria-hidden="true" />
                  </span>
                  <span className="b-info">
                    <strong>{item.name}</strong>
                    <small>{item.address}</small>
                    <small className="b-meta">
                      {item.distance} · Buka {item.hours} · Gratis ongkir ≥ {money(item.freeShip)}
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

          {cityBranches.length === 0 ? (
            <p className="bp-empty">Tidak ada cabang yang cocok dengan pencarian.</p>
          ) : null}

          <p className="sheet-hint">
            {fulfillment === 'delivery'
              ? `Ongkir ${money(branch.deliveryFee)} · gratis mulai ${money(branch.freeShip)}.`
              : 'Ambil di toko tanpa biaya kirim. Siapkan kode pesanan saat tiba.'}
          </p>
        </div>
      </div>
    </motion.div>
  );
}
