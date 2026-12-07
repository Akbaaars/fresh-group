import { motion } from 'framer-motion';
import { Heart, Plus, X } from 'lucide-react';
import type { Product, RoutineList } from '../../data/seed';
import { ROUTINE_CADENCES } from '../../data/seed';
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
  products = [],
  cart,
  availability,
  lists,
  onAdd,
  onAddMany,
  onToast,
  onOpenRoutine,
  onClose,
}: FavoriteSheetProps) {
  const favoriteProducts = lists
    .flatMap((list) => list.items)
    .reduce<Array<{ product: Product; defaultQty: number }>>((acc, item) => {
      const product = products.find(
        (candidate) => candidate.id === item.productId || candidate.sku === item.productId,
      );
      if (!product || acc.some((entry) => entry.product.id === product.id)) return acc;
      acc.push({ product, defaultQty: item.qty });
      return acc;
    }, []);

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
            <p>Produk favorit dan daftar belanja rutin yang tersimpan di akun Anda.</p>
          </div>
          <button className="icon-btn" type="button" onClick={onClose} aria-label="Tutup">
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <div className="sheet-body">
          {favoriteProducts.length === 0 && lists.length === 0 ? (
            <div className="fbrand-empty">
              <img
                src="/assets/empty/staff-fresh-empty.webp"
                alt="Belum ada daftar favorit tersimpan"
                className="fbrand-empty-img"
                width={136}
                height={136}
                decoding="async"
              />
              <h3>Belum ada produk favorit</h3>
              <p>
                Simpan produk rutin di halaman Belanja agar Anda bisa belanja ulang lebih cepat.
              </p>
              <button className="btn-primary" type="button" onClick={onOpenRoutine}>
                Buka halaman Belanja Rutin
              </button>
            </div>
          ) : (
            <>
              {favoriteProducts.length > 0 ? (
                <>
                  <p className="suggest-label">Produk favorit Anda</p>
                  <ul className="fav-rows">
                    {favoriteProducts.map(({ product, defaultQty }) => {
                      const qty = cart[product.id] ?? 0;
                      const isOut = availability[product.id] === false;
                      return (
                        <li className="fav-row" key={product.id}>
                          <img src={product.img} alt="" width={56} height={56} />
                          <div className="fav-row-copy">
                            <strong>{product.name}</strong>
                            <small>
                              {product.unit} · rutin {defaultQty} pcs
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
                </>
              ) : null}

              {lists.length > 0 ? (
                <>
                  <p className="suggest-label fav-lists-label">Daftar belanja rutin</p>
                  <ul className="fav-rows">
                    {lists.map((list) => {
                      const cadence = ROUTINE_CADENCES.find((option) => option.id === list.cadence);
                      const resolvedItems = list.items.flatMap((item) => {
                        const match = products.find(
                          (p) => p.id === item.productId || p.sku === item.productId,
                        );
                        return match ? [{ id: match.id, qty: item.qty }] : [];
                      });
                      const totalQty = resolvedItems.reduce((sum, item) => sum + item.qty, 0);
                      return (
                        <li className="fav-list" key={list.id}>
                          <span className="fav-list-ico">
                            <Heart size={15} aria-hidden="true" />
                          </span>
                          <div className="fav-row-copy">
                            <strong>{list.name}</strong>
                            <small>
                              {cadence?.label ?? list.cadence} · {resolvedItems.length} produk ·{' '}
                              {totalQty} item
                            </small>
                          </div>
                          <button
                            className="btn-outline fav-list-add"
                            type="button"
                            disabled={resolvedItems.length === 0}
                            onClick={() => {
                              onAddMany(resolvedItems);
                              onToast(`${list.name}: ${totalQty} item ditambahkan.`);
                            }}
                          >
                            Tambah semua
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </>
              ) : null}

              <button
                className="btn-outline btn-block fav-open"
                type="button"
                onClick={onOpenRoutine}
              >
                Buka halaman Belanja Rutin
              </button>
            </>
          )}
        </div>
      </motion.div>
    </div>
  );
}
