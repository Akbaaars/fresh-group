import { useState, type FormEvent } from 'react';
import { motion } from 'framer-motion';
import { Check, Plus, ScanBarcode, X } from 'lucide-react';
import type { Branch, Product } from '../../data/seed';
import { PRODUCTS } from '../../data/seed';
import { money } from '../../lib/format';
import { spring } from '../../lib/motion';

const SAMPLES = PRODUCTS.slice(0, 4);

interface ScanSheetProps {
  branch: Branch;
  availability: Record<string, boolean>;
  onAdd: (id: string) => void;
  onToast: (message: string) => void;
  onClose: () => void;
}

export default function ScanSheet({
  branch,
  availability,
  onAdd,
  onToast,
  onClose,
}: ScanSheetProps) {
  const [code, setCode] = useState('');
  const [addedId, setAddedId] = useState<string | null>(null);
  const trimmed = code.trim();
  const matched = trimmed
    ? PRODUCTS.find(
        (product) =>
          product.barcode === trimmed || product.sku.toLowerCase() === trimmed.toLowerCase(),
      )
    : undefined;
  const soldOut = matched ? availability[matched.id] === false : false;

  const add = (product: Product) => {
    onAdd(product.id);
    setAddedId(product.id);
    onToast(`${product.name} masuk keranjang.`);
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (matched && !soldOut) add(matched);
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
        aria-labelledby="scan-sheet-title"
        initial={{ y: 36, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 28, opacity: 0 }}
        transition={spring}
      >
        <div className="sheet-grab" aria-hidden="true" />
        <div className="sheet-head">
          <div>
            <h2 id="scan-sheet-title">Pindai Barcode Produk</h2>
            <p>
              Cabang {branch.name}. Pemindaian kamera belum tersedia. Masukkan nomor barcode pada
              kemasan atau pilih produk di bawah.
            </p>
          </div>
          <button className="icon-btn" type="button" onClick={onClose} aria-label="Tutup">
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <div className="sheet-body">
          <form className="scan-form" onSubmit={submit}>
            <label className="field-label" htmlFor="scan-code">
              Nomor barcode atau kode produk
            </label>
            <div className="scan-row">
              <input
                id="scan-code"
                className="field-input mono scan-input"
                type="text"
                inputMode="text"
                autoComplete="off"
                placeholder="Ketik barcode atau kode produk"
                value={code}
                onChange={(event) => {
                  setCode(event.target.value);
                  setAddedId(null);
                }}
              />
              <button className="btn-primary scan-add" type="submit" disabled={!matched || soldOut}>
                {addedId && matched && addedId === matched.id ? (
                  <Check size={15} aria-hidden="true" />
                ) : (
                  <Plus size={15} aria-hidden="true" />
                )}
                {addedId && matched && addedId === matched.id ? 'Tambah lagi' : 'Tambah'}
              </button>
            </div>
          </form>

          <div className="scan-result" aria-live="polite">
            {!trimmed ? (
              <p className="scan-idle">
                <ScanBarcode size={16} aria-hidden="true" />
                Hasil pencocokan kode muncul di sini.
              </p>
            ) : matched ? (
              <article className="scan-hit">
                <img src={matched.img} alt="" />
                <div className="scan-hit-copy">
                  <strong>{matched.name}</strong>
                  <small>
                    <span className="mono">
                      {matched.barcode ? `Barcode ${matched.barcode}` : `Kode ${matched.sku}`}
                    </span>{' '}
                    · {matched.unit}
                  </small>
                  <span className={`scan-stock${soldOut ? ' is-out' : ''}`}>
                    {soldOut ? 'Stok habis di cabang ini' : 'Tersedia'}
                  </span>
                </div>
                <strong className="scan-hit-price tabular">{money(matched.price)}</strong>
              </article>
            ) : (
              <p className="scan-miss">
                Kode <span className="mono">{trimmed}</span> tidak ada di katalog {branch.name}.
              </p>
            )}
          </div>

          <p className="suggest-label scan-label">Contoh kode produk</p>
          <div className="scan-samples">
            {SAMPLES.map((product) => (
              <button
                key={product.id}
                className="scan-sample"
                type="button"
                onClick={() => {
                  setCode(product.barcode ?? product.sku);
                  setAddedId(null);
                }}
              >
                <span className="mono">{product.barcode ?? product.sku}</span>
                <small>{product.name}</small>
              </button>
            ))}
          </div>

          <p className="sheet-hint">
            Harga dan ketersediaan mengikuti cabang aktif. Keranjang Anda tersimpan di akun.
          </p>
        </div>
      </motion.div>
    </div>
  );
}
