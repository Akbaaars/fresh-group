import { motion } from 'framer-motion';
import { AlertTriangle, ArrowRight, PackageMinus, SlidersHorizontal, Tag, X } from 'lucide-react';
import type { CartBranchValidation } from '../../core/branch-logic';
import type { Branch } from '../../data/seed';
import { money } from '../../lib/format';
import { quick, spring, tap } from '../../lib/motion';

interface BranchSwitchConflictDialogProps {
  currentBranch: Branch;
  targetBranch: Branch;
  validation: CartBranchValidation;
  onConfirm: () => void;
  onCancel: () => void;
}

export default function BranchSwitchConflictDialog({
  currentBranch,
  targetBranch,
  validation,
  onConfirm,
  onCancel,
}: BranchSwitchConflictDialogProps) {
  const { removedItems, adjustedItems, priceChangedItems, hasConflicts } = validation;

  return (
    <div className="sheet-layer feature-conflict-layer">
      <motion.button
        className="sheet-scrim"
        type="button"
        onClick={onCancel}
        aria-label="Tutup konfirmasi pindah cabang"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.16 }}
      />
      <motion.div
        className="sheet-panel feature-conflict-dialog"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="branch-conflict-title"
        aria-describedby="branch-conflict-desc"
        initial={{ scale: 0.96, y: 20, opacity: 0 }}
        animate={{ scale: 1, y: 0, opacity: 1 }}
        exit={{ scale: 0.96, y: 16, opacity: 0 }}
        transition={spring}
      >
        <div className="sheet-grab" aria-hidden="true" />
        <div className="sheet-head">
          <div className="feature-conflict-head">
            <span className="feature-conflict-ico" aria-hidden="true">
              <AlertTriangle size={18} strokeWidth={1.75} />
            </span>
            <div>
              <h2 id="branch-conflict-title">
                {hasConflicts ? 'Penyesuaian Keranjang Belanja' : 'Konfirmasi Pindah Gerai'}
              </h2>
              <p id="branch-conflict-desc">
                {hasConflicts ? (
                  <>
                    Pindah dari <strong>{currentBranch.name}</strong> ke{' '}
                    <strong>{targetBranch.name}</strong> memengaruhi sebagian produk di keranjang
                    Anda.
                  </>
                ) : (
                  <>
                    Keranjang Anda sedang berisi produk dari <strong>{currentBranch.name}</strong>.
                    Pindah ke <strong>{targetBranch.name}</strong> akan menyesuaikan promo, stok,
                    dan ongkos kirim mengikuti gerai baru.
                  </>
                )}
              </p>
            </div>
          </div>
          <button className="icon-btn" type="button" onClick={onCancel} aria-label="Tutup">
            <X size={18} strokeWidth={1.75} aria-hidden="true" />
          </button>
        </div>

        <div className="sheet-body feature-conflict-body">
          {removedItems.length > 0 ? (
            <section className="feature-conflict-group" aria-label="Produk stok habis">
              <header className="feature-conflict-group-head is-danger">
                <PackageMinus size={14} strokeWidth={1.75} aria-hidden="true" />
                <span>
                  Stok habis di {targetBranch.name} ({removedItems.length} produk)
                </span>
              </header>
              <ul className="feature-conflict-list">
                {removedItems.map(({ product, qty }) => (
                  <li className="feature-conflict-item" key={product.id}>
                    <img src={product.img} alt="" width={40} height={40} decoding="async" />
                    <div className="feature-conflict-item-copy">
                      <strong>{product.name}</strong>
                      <small>
                        <span className="tabular">{qty}×</span> di keranjang · Akan dihapus dari
                        keranjang
                      </small>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          {adjustedItems.length > 0 ? (
            <section className="feature-conflict-group" aria-label="Produk jumlah disesuaikan">
              <header className="feature-conflict-group-head is-warning">
                <SlidersHorizontal size={14} strokeWidth={1.75} aria-hidden="true" />
                <span>Jumlah melebihi stok gerai ({adjustedItems.length} produk)</span>
              </header>
              <ul className="feature-conflict-list">
                {adjustedItems.map(({ product, previousQty, nextQty }) => (
                  <li className="feature-conflict-item" key={product.id}>
                    <img src={product.img} alt="" width={40} height={40} decoding="async" />
                    <div className="feature-conflict-item-copy">
                      <strong>{product.name}</strong>
                      <small>
                        Disesuaikan dari <span className="tabular">{previousQty}×</span> menjadi{' '}
                        <span className="tabular">{nextQty}×</span> sesuai stok tersisa
                      </small>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          {priceChangedItems.length > 0 ? (
            <section className="feature-conflict-group" aria-label="Produk berubah harga">
              <header className="feature-conflict-group-head is-info">
                <Tag size={14} strokeWidth={1.75} aria-hidden="true" />
                <span>Harga menyesuaikan cabang ({priceChangedItems.length} produk)</span>
              </header>
              <ul className="feature-conflict-list">
                {priceChangedItems.map(({ product, qty, previousPrice, effectivePrice }) => (
                  <li className="feature-conflict-item" key={product.id}>
                    <img src={product.img} alt="" width={40} height={40} decoding="async" />
                    <div className="feature-conflict-item-copy">
                      <strong>{product.name}</strong>
                      <small>
                        <span className="tabular">{qty}×</span> ·{' '}
                        <s className="tabular">{money(previousPrice)}</s>{' '}
                        <ArrowRight size={11} strokeWidth={1.75} aria-hidden="true" />{' '}
                        <strong className="tabular">{money(effectivePrice)}</strong>
                      </small>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </div>

        <div className="feature-conflict-actions">
          <motion.button
            type="button"
            className="btn-primary feature-conflict-confirm"
            onClick={onConfirm}
            whileTap={tap}
            transition={quick}
          >
            {hasConflicts ? 'Pindah & Sesuaikan Keranjang' : `Pindah ke ${targetBranch.name}`}
          </motion.button>
          <motion.button
            type="button"
            className="feature-btn-ghost feature-conflict-cancel"
            onClick={onCancel}
            whileTap={tap}
            transition={quick}
          >
            Batal Pindah
          </motion.button>
        </div>
      </motion.div>
    </div>
  );
}
