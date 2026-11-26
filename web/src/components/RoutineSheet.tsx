import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { motion } from 'framer-motion';
import { Minus, Plus, Search, X } from 'lucide-react';
import { z } from 'zod';
import type { Product, RoutineCadence, RoutineDraft } from '../data/seed';
import { ROUTINE_CADENCES } from '../data/seed';
import { money } from '../lib/format';
import { spring } from '../lib/motion';

const routineDraftSchema: z.ZodType<RoutineDraft> = z.object({
  name: z.string().trim().min(1, 'Isi nama daftar.').max(30, 'Nama maksimal 30 karakter.'),
  cadence: z.enum(
    ROUTINE_CADENCES.map((option) => option.id) as [RoutineCadence, ...RoutineCadence[]],
  ),
  items: z
    .array(
      z.object({
        productId: z.string().min(1),
        qty: z.number().int().min(1).max(99),
      }),
    )
    .min(1, 'Pilih minimal satu produk.'),
});

interface RoutineSheetProps {
  products: Product[];
  onClose: () => void;
  onCreate: (draft: RoutineDraft) => void;
}

export default function RoutineSheet({ products, onClose, onCreate }: RoutineSheetProps) {
  const [name, setName] = useState('');
  const [cadence, setCadence] = useState<RoutineCadence>('monthly');
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<Record<string, number>>({});

  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener('keydown', onKey);
    };
  }, [onClose]);

  const term = query.trim().toLowerCase();
  const visible = products.filter(
    (product) =>
      !term ||
      product.name.toLowerCase().includes(term) ||
      product.cat.toLowerCase().includes(term) ||
      product.unit.toLowerCase().includes(term),
  );
  const pickedCount = Object.keys(selected).length;
  const itemCount = Object.values(selected).reduce((sum, qty) => sum + qty, 0);
  const total = products.reduce(
    (sum, product) => sum + (selected[product.id] ?? 0) * product.price,
    0,
  );
  const validation = routineDraftSchema.safeParse({
    name,
    cadence,
    items: Object.entries(selected).map(([productId, qty]) => ({ productId, qty })),
  });
  const canSave = validation.success;
  const hint = validation.success
    ? 'Estimasi harga cabang aktif.'
    : (validation.error.issues[0]?.message ?? 'Periksa kembali daftar.');

  const toggle = (productId: string) =>
    setSelected((current) => {
      const next = { ...current };
      if (next[productId]) {
        delete next[productId];
      } else {
        next[productId] = 1;
      }
      return next;
    });

  const changeQty = (productId: string, delta: number) =>
    setSelected((current) => ({
      ...current,
      [productId]: Math.min(99, Math.max(1, (current[productId] ?? 1) + delta)),
    }));

  const save = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!validation.success) return;
    onCreate(validation.data);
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
        className="sheet-panel list-sheet"
        role="dialog"
        aria-modal="true"
        aria-labelledby="list-sheet-title"
        initial={{ y: 36, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 28, opacity: 0 }}
        transition={spring}
      >
        <div className="sheet-grab" aria-hidden="true" />
        <div className="sheet-head">
          <div>
            <h2 id="list-sheet-title">Buat daftar belanja</h2>
            <p>Pilih produk dan atur jadwal. Daftar aktif selama sesi ini.</p>
          </div>
          <button className="icon-btn" type="button" onClick={onClose} aria-label="Tutup">
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <form className="list-form" onSubmit={save}>
          <div className="sheet-body">
            <label className="field-label" htmlFor="list-name">
              Nama daftar
            </label>
            <input
              id="list-name"
              className="field-input"
              type="text"
              value={name}
              maxLength={30}
              placeholder="Contoh: Belanja Bulanan"
              onChange={(event) => setName(event.target.value)}
              autoFocus
            />

            <span className="field-label">Jadwal</span>
            <div className="seg list-cadence" role="group" aria-label="Jadwal daftar">
              {ROUTINE_CADENCES.map((option) => (
                <button
                  key={option.id}
                  type="button"
                  className={cadence === option.id ? 'is-active' : ''}
                  aria-pressed={cadence === option.id}
                  onClick={() => setCadence(option.id)}
                >
                  {option.label}
                </button>
              ))}
            </div>

            <div className="pick-head">
              <span>Pilih produk</span>
              <span>{pickedCount} produk dipilih</span>
            </div>

            <div className="search-box list-search" role="search">
              <Search size={16} className="search-ico" aria-hidden="true" />
              <input
                type="search"
                placeholder="Cari produk untuk daftar…"
                aria-label="Cari produk untuk daftar"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
              />
              {query ? (
                <button
                  className="search-clear"
                  type="button"
                  onClick={() => setQuery('')}
                  aria-label="Hapus pencarian"
                >
                  <X size={15} aria-hidden="true" />
                </button>
              ) : null}
            </div>

            {visible.length > 0 ? (
              <div className="pick-list">
                {visible.map((product) => {
                  const qty = selected[product.id] ?? 0;
                  const checked = qty > 0;
                  return (
                    <div className={`pick-row${checked ? ' is-selected' : ''}`} key={product.id}>
                      <label className="pick-main">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggle(product.id)}
                        />
                        <img src={product.img} alt="" />
                        <span className="pick-info">
                          <strong>{product.name}</strong>
                          <small>
                            {product.unit} · <span className="tabular">{money(product.price)}</span>
                          </small>
                        </span>
                      </label>
                      {checked ? (
                        <div
                          className="pick-qty"
                          role="group"
                          aria-label={`Jumlah ${product.name}`}
                        >
                          <button
                            type="button"
                            disabled={qty <= 1}
                            onClick={() => changeQty(product.id, -1)}
                            aria-label={`Kurangi ${product.name}`}
                          >
                            <Minus size={13} aria-hidden="true" />
                          </button>
                          <span className="tabular">{qty}</span>
                          <button
                            type="button"
                            onClick={() => changeQty(product.id, 1)}
                            aria-label={`Tambah ${product.name}`}
                          >
                            <Plus size={13} aria-hidden="true" />
                          </button>
                        </div>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="pick-empty">Produk tidak ditemukan. Coba kata lain.</p>
            )}
          </div>

          <div className="list-sheet-foot">
            <div className="list-sheet-total">
              <span>
                {itemCount} item · {pickedCount} produk
              </span>
              <strong className="tabular">{money(total)}</strong>
              <small className={canSave ? '' : 'is-warning'} aria-live="polite">
                {hint}
              </small>
            </div>
            <button className="btn-primary" type="submit" disabled={!canSave}>
              Buat daftar
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}
