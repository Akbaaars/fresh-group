import { useState } from 'react';
import { Check, MapPin, Store, Truck, X } from 'lucide-react';
import type { Branch, City } from '../../data/seed';
import { BRANCHES, CITIES } from '../../data/seed';
import { money } from '../../lib/format';
import type { Fulfillment } from '../../types';

interface BranchSheetProps {
  branch: Branch;
  fulfillment: Fulfillment;
  variant?: 'customer' | 'admin';
  onFulfillment: (fulfillment: Fulfillment) => void;
  onSelect: (branch: Branch) => void;
  onClose: () => void;
}

export default function BranchSheet({
  branch,
  fulfillment,
  variant = 'customer',
  onFulfillment,
  onSelect,
  onClose,
}: BranchSheetProps) {
  const isAdmin = variant === 'admin';
  const [city, setCity] = useState<City>(branch.city);
  const cityBranches = BRANCHES.filter((item) => item.city === city);

  return (
    <div className="sheet-layer">
      <button className="sheet-scrim" type="button" onClick={onClose} aria-label="Tutup" />
      <div
        className="sheet-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="branch-sheet-title"
      >
        <div className="sheet-grab" aria-hidden="true" />
        <div className="sheet-head">
          <div>
            <h2 id="branch-sheet-title">{isAdmin ? 'Cabang bertugas' : 'Cabang & metode'}</h2>
            <p>
              {isAdmin
                ? 'Simulasi login admin. Hanya data cabang terpilih yang dimuat.'
                : 'Harga dan stok mengikuti cabang aktif.'}
            </p>
          </div>
          <button className="icon-btn" type="button" onClick={onClose} aria-label="Tutup">
            <X size={18} aria-hidden="true" />
          </button>
        </div>
        <div className="sheet-body">
          {isAdmin ? null : (
            <div className="seg" role="group" aria-label="Metode pemenuhan">
              <button
                type="button"
                className={fulfillment === 'delivery' ? 'is-active' : ''}
                aria-pressed={fulfillment === 'delivery'}
                onClick={() => onFulfillment('delivery')}
              >
                <Truck size={14} aria-hidden="true" />
                Antar
              </button>
              <button
                type="button"
                className={fulfillment === 'pickup' ? 'is-active' : ''}
                aria-pressed={fulfillment === 'pickup'}
                onClick={() => onFulfillment('pickup')}
              >
                <Store size={14} aria-hidden="true" />
                Ambil
              </button>
            </div>
          )}

          <div className="city-chips" role="tablist" aria-label="Kota cabang">
            {CITIES.map((item) => (
              <button
                key={item}
                type="button"
                role="tab"
                aria-selected={city === item}
                className={`chip${city === item ? ' is-active' : ''}`}
                onClick={() => setCity(item)}
              >
                {item}
              </button>
            ))}
          </div>

          <div className="branch-list">
            {cityBranches.map((item) => {
              const active = item.id === branch.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  className={`branch-card${active ? ' is-active' : ''}`}
                  onClick={() => onSelect(item)}
                  aria-pressed={active}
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
                </button>
              );
            })}
          </div>

          <p className="sheet-hint">
            {isAdmin
              ? `Admin hanya melihat pesanan dan stok ${branch.name}. Cabang lain tidak dimuat.`
              : fulfillment === 'delivery'
                ? `Ongkir ${money(branch.deliveryFee)} · gratis mulai ${money(branch.freeShip)}.`
                : 'Ambil di toko tanpa biaya kirim. Siapkan kode pesanan saat tiba.'}
          </p>
        </div>
      </div>
    </div>
  );
}
