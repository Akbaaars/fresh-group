import { motion } from 'framer-motion';
import { ArrowRight, Heart, Plus, X } from 'lucide-react';
import type { Product, RoutineList } from '../../data/seed';
import { FREQUENT_ITEMS, PRODUCTS, ROUTINE_CADENCES } from '../../data/seed';
import { money } from '../../lib/format';
import { spring } from '../../lib/motion';

interface FavoriteSheetProps {
  products?: readonly Product[];
  cart: Record<string, number>;
  availability: Record<string, boolean>;
  lists: RoutineList[];
  onAdd: (id: string) => void;
  onAddMany: (items: Array<{ id: string; qty: number }>) => void;
  onToast: (message: string) => void;
  onOpenRoutine: () => void;
  onClose: () => void;
}

export default function FavoriteSheet({
  products = PRODUCTS,
  cart,
  availability,
  lists,
  onAdd,
  onAddMany,
  onToast,
  onOpenRoutine,
  onClose,
}: FavoriteSheetProps) {
  const frequentList = FREQUENT_ITEMS.flatMap((entry) => {
    const product = products.find((candidate) => candidate.id === entry.productId);
    return product ? [{ ...entry, product }] : [];
  });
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
        aria-labelledby="favorite-sheet-title"
        initial={{ y: 36, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 28, opacity: 0 }}
        transition={spring}
      >
        <div className="sheet-grab" aria-hidden="true" />
        <div className="sheet-head">
          <div>
            <h2 id="favorite-sheet-title">Favorit &amp; belanja rutin</h2>
            <p>Produk contoh yang sering dibeli dan daftar rutin sesi ini.</p>
          </div>
          <button className="icon-btn" type="button" onClick={onClose} aria-label="Tutup">
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <div className="sheet-body">
          <p className="suggest-label">Sering dibeli</p>
          <ul className="fav-rows">
            {frequentList.map(({ product, timesPerMonth }) => {
              const qty = cart[product.id] ?? 0;
              const isOut = availability[product.id] === false;
              return (
                <li className="fav-row" key={product.id}>
                  <img src={product.img} alt="" width={56} height={56} />
                  <div className="fav-row-copy">
                    <strong>{product.name}</strong>
                    <small>
                      {product.unit} · {timesPerMonth}× sebulan
                      {qty > 0 ? ` · ${qty} di keranjang` : ''}
                    </small>
                    <span className="fav-row-price tabular">{money(product.price)}</span>
                  </div>
                  {isOut ? (
                    <span className="fav-out">Habis</span>
                  ) : (
                    <button
                      className="fav-add"
                      type="button"
                      onClick={() => onAdd(product.id)}
                      aria-label={`Tambah ${product.name} ke keranjang`}
                    >
                      <Plus size={15} aria-hidden="true" />
                    </button>
                  )}
                </li>
              );
            })}
          </ul>

          <p className="suggest-label fav-lists-label">Daftar belanja rutin</p>
          <ul className="fav-rows">
            {lists.map((list) => {
              const cadence = ROUTINE_CADENCES.find((option) => option.id === list.cadence);
              const totalQty = list.items.reduce((sum, item) => sum + item.qty, 0);
              return (
                <li className="fav-list" key={list.id}>
                  <span className="fav-list-ico">
                    <Heart size={15} aria-hidden="true" />
                  </span>
                  <div className="fav-row-copy">
                    <strong>{list.name}</strong>
                    <small>
                      {cadence?.label ?? list.cadence} · {list.items.length} produk · {totalQty}{' '}
                      item
                    </small>
                  </div>
                  <button
                    className="btn-outline fav-list-add"
                    type="button"
                    onClick={() => {
                      onAddMany(list.items.map((item) => ({ id: item.productId, qty: item.qty })));
                      onToast(`${list.name}: ${totalQty} item ditambahkan.`);
                    }}
                  >
                    Tambah semua
                  </button>
                </li>
              );
            })}
          </ul>

          <button className="btn-outline btn-block fav-open" type="button" onClick={onOpenRoutine}>
            Buka halaman Belanja Rutin
            <ArrowRight size={14} aria-hidden="true" />
          </button>

          <p className="sheet-hint">
            Urutan “sering dibeli” memakai frekuensi contoh, bukan riwayat akun. Daftar rutin yang
            dibuat pada sesi ini dapat ditambahkan dari halaman Belanja.
          </p>
        </div>
      </motion.div>
    </div>
  );
}
