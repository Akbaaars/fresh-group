import { useMemo } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, Plus } from 'lucide-react';
import type { Branch, Product } from '../../data/seed';
import { quick, spring, tap } from '../../lib/motion';
import StaggeredProductGrid from '../StaggeredProductGrid';

interface FavoriteSheetProps {
  branch: Branch;
  products?: readonly Product[];
  savedIds: ReadonlySet<string>;
  cart: Record<string, number>;
  availability: Record<string, boolean>;
  onAdd: (id: string) => void;
  onDec: (id: string) => void;
  onAddMany: (items: Array<{ id: string; qty: number }>) => void;
  onSelectProduct: (product: Product) => void;
  onToggleSave: (product: Product) => void;
  onToast: (message: string) => void;
  onBrowseCatalog: () => void;
  onClose: () => void;
}

export default function FavoriteSheet({
  branch,
  products = [],
  savedIds,
  cart,
  availability,
  onAdd,
  onDec,
  onAddMany,
  onSelectProduct,
  onToggleSave,
  onToast,
  onBrowseCatalog,
  onClose,
}: FavoriteSheetProps) {
  const savedProducts = useMemo(
    () => products.filter((product) => savedIds.has(product.id)),
    [products, savedIds],
  );

  const availableSavedProducts = useMemo(
    () => savedProducts.filter((product) => availability[product.id] !== false && !product.soldOut),
    [savedProducts, availability],
  );

  const handleAddAll = () => {
    if (availableSavedProducts.length === 0) {
      onToast('Seluruh produk tersimpan sedang habis di cabang ini.');
      return;
    }
    onAddMany(availableSavedProducts.map((item) => ({ id: item.id, qty: 1 })));
    onToast(`${availableSavedProducts.length} produk disimpan ditambahkan ke keranjang.`);
  };

  return (
    <div
      className="focus-overlay-layer"
      role="dialog"
      aria-modal="true"
      aria-labelledby="saved-products-title"
    >
      <motion.div
        className="focus-overlay-shell"
        initial={{ y: 20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 20, opacity: 0 }}
        transition={spring}
      >
        <header className="focus-toolbar">
          <div className="app-container focus-toolbar-row">
            <button
              type="button"
              className="focus-toolbar-btn"
              onClick={onClose}
              aria-label="Kembali"
            >
              <ArrowLeft size={19} strokeWidth={1.75} aria-hidden="true" />
            </button>
            <div className="focus-toolbar-copy">
              <h1 id="saved-products-title">Produk Disimpan</h1>
              <p className="tabular-num">
                {savedProducts.length} produk · Harga &amp; stok {branch.name}
              </p>
            </div>
          </div>
        </header>

        <div className="focus-overlay-body">
          <div className="app-container saved-stack">
            {savedProducts.length === 0 ? (
              <div className="fbrand-empty" role="status">
                <img
                  src="/assets/empty/staff-fresh-empty.webp"
                  alt="Belum ada produk disimpan"
                  className="fbrand-empty-img"
                  width={148}
                  height={148}
                  decoding="async"
                />
                <h3>Belum ada produk disimpan</h3>
                <p>
                  Ketuk ikon hati di sudut kartu produk untuk menyimpannya agar lebih cepat dibeli
                  kembali.
                </p>
                <button className="btn-primary" type="button" onClick={onBrowseCatalog}>
                  Jelajahi Katalog
                </button>
              </div>
            ) : (
              <>
                <div className="saved-summary-bar">
                  <div className="saved-summary-copy">
                    <strong className="tabular-num">{savedProducts.length} produk tersimpan</strong>
                    <span>
                      {availableSavedProducts.length === savedProducts.length
                        ? `Semua tersedia di ${branch.name}`
                        : `${availableSavedProducts.length} dari ${savedProducts.length} tersedia di ${branch.name}`}
                    </span>
                  </div>
                  <motion.button
                    type="button"
                    className="saved-add-all-btn"
                    disabled={availableSavedProducts.length === 0}
                    onClick={handleAddAll}
                    whileTap={tap}
                    transition={quick}
                  >
                    <Plus size={14} strokeWidth={1.75} aria-hidden="true" />
                    <span>Tambah Semua</span>
                  </motion.button>
                </div>

                <StaggeredProductGrid
                  gridKey={`${branch.id}:saved:${savedProducts.length}`}
                  products={savedProducts}
                  cart={cart}
                  availability={availability}
                  savedIds={savedIds}
                  onAdd={onAdd}
                  onDec={onDec}
                  onSelectProduct={(product) => {
                    onClose();
                    onSelectProduct(product);
                  }}
                  onToggleSave={onToggleSave}
                />
              </>
            )}
          </div>
        </div>
      </motion.div>
    </div>
  );
}
