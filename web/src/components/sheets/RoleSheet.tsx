import { motion } from 'framer-motion';
import { Check, Eye, Store, Truck, UserRound, X } from 'lucide-react';
import { quick, spring } from '../../lib/motion';
import type { Role } from '../../types';

const ROLES = [
  {
    id: 'customer',
    label: 'Aplikasi Pelanggan',
    hint: 'Alur belanja, promo, dan checkout.',
    Icon: UserRound,
  },
  {
    id: 'admin',
    label: 'Operasional Toko',
    hint: 'Ketersediaan produk pada cabang pilihan.',
    Icon: Store,
  },
  {
    id: 'courier',
    label: 'Kurir Pengantaran',
    hint: 'Antrean pengantaran dan pembaruan status pengiriman.',
    Icon: Truck,
  },
  {
    id: 'owner',
    label: 'Ringkasan Bisnis',
    hint: 'Pantau informasi seluruh cabang.',
    Icon: Eye,
  },
] as const;

interface RoleSheetProps {
  role: Role;
  onSelect: (role: Role) => void;
  onClose: () => void;
}

export default function RoleSheet({ role, onSelect, onClose }: RoleSheetProps) {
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
        aria-labelledby="role-sheet-title"
        initial={{ y: 36, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 28, opacity: 0 }}
        transition={spring}
      >
        <div className="sheet-grab" aria-hidden="true" />
        <div className="sheet-head">
          <div>
            <h2 id="role-sheet-title">Pilih Tampilan</h2>
            <p>Pilih tampilan yang ingin Anda buka.</p>
          </div>
          <button className="icon-btn" type="button" onClick={onClose} aria-label="Tutup">
            <X size={18} aria-hidden="true" />
          </button>
        </div>
        <div className="sheet-body">
          <div className="role-list">
            {ROLES.map(({ id, label, hint, Icon }) => {
              const active = role === id;
              return (
                <motion.button
                  key={id}
                  type="button"
                  className={`role-row${active ? ' is-active' : ''}`}
                  aria-pressed={active}
                  whileTap={{ scale: 0.98 }}
                  transition={quick}
                  onClick={() => onSelect(id)}
                >
                  <span className="role-ico">
                    <Icon size={16} aria-hidden="true" />
                  </span>
                  <span className="role-text">
                    <strong>{label}</strong>
                    <small>{hint}</small>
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
          <p className="sheet-hint">
            Tampilan Operasional Toko mengikuti cabang yang dipilih. Ringkasan Bisnis hanya
            menampilkan informasi dan tidak mengubah data pelanggan.
          </p>
        </div>
      </motion.div>
    </div>
  );
}
