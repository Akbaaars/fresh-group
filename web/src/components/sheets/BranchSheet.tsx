import { useState } from 'react';
import { motion } from 'framer-motion';
import { Check, Lock, MapPin, Store, Truck, X } from 'lucide-react';
import type { Branch, City } from '../../data/seed';
import { BRANCHES, CITIES } from '../../data/seed';
import { money } from '../../lib/format';
import { quick, spring, tap } from '../../lib/motion';
import type { Fulfillment } from '../../types';

interface BranchSheetProps {
  branch: Branch;
  fulfillment: Fulfillment;
  variant?: 'customer' | 'admin';
  locked?: boolean;
  onFulfillment: (fulfillment: Fulfillment) => void;
  onSelect: (branch: Branch) => void;
  onClearCart?: () => void;
  onClose: () => void;
}

export default function BranchSheet({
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
  const [city, setCity] = useState<City>(branch.city);
  const [confirmClear, setConfirmClear] = useState(false);
  const cityBranches = BRANCHES.filter((item) => item.city === city);
  const branchLocked = locked && !isAdmin;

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
                  : 'Harga dan ketersediaan mengikuti cabang aktif.'}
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
          )}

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
                    <strong>{item.name}</strong>
                    <small>{item.address}</small>
                    <small className="b-meta">
                      Jarak contoh {item.distance} · Buka {item.hours} · Gratis ongkir ≥{' '}
                      {money(item.freeShip)}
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
                  Kosongkan keranjang & ganti cabang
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
