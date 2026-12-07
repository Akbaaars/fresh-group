import type { FormEvent } from 'react';
import { SquaresFour, type Icon as PhosphorIcon } from '@phosphor-icons/react';
import { motion } from 'framer-motion';
import { ArrowLeft, ArrowRight, Clock3, ScanLine, Search, ShoppingCart, X } from 'lucide-react';
import type { Branch, Product } from '../data/seed';
import { PRODUCT_CATEGORIES } from '../data/product-catalog';
import { PRODUCT_CATEGORY_ICONS } from '../lib/categoryIcons';
import { quick, tap } from '../lib/motion';
import StaggeredProductGrid from './StaggeredProductGrid';

const SUGGESTIONS = [
  'Beras',
  'Minyak Goreng',
  'Telur Ayam',
  'Susu UHT',
  'Mi Instan',
  'Buah Segar',
  'Sayuran',
  'Deterjen',
];

const CATEGORIES: Array<{ key: string; label: string; Icon: PhosphorIcon }> = [
  ...PRODUCT_CATEGORIES.map(({ code, name, label }) => ({
    key: name,
    label,
    Icon: PRODUCT_CATEGORY_ICONS[code],
  })),
  { key: 'Semua', label: 'Semua produk', Icon: SquaresFour },
];

interface SearchScreenProps {
  branch: Branch;
  products?: readonly Product[];
  loading?: boolean;
  error?: string | null;
  onRetry?: () => void;
  cart: Record<string, number>;
  availability: Record<string, boolean>;
  query: string;
  recent: string[];
  onQueryChange: (value: string) => void;
  onCommit: (term: string) => void;
  onClearRecent: () => void;
  onBack: () => void;
  onOpenCart: () => void;
  onOpenScan?: () => void;
  onAdd: (id: string) => void;
  onDec: (id: string) => void;
  onSelectProduct?: (product: Product) => void;
  onCategory: (category: string) => void;
  onToast: (message: string) => void;
}

export default function SearchScreen({
  branch,
  products = [],
  loading = false,
  error = null,
  onRetry,
  cart,
  availability,
  query,
  recent,
  onQueryChange,
  onCommit,
  onClearRecent,
  onBack,
  onOpenCart,
  onOpenScan,
  onAdd,
  onDec,
  onSelectProduct,
  onCategory,
  onToast,
}: SearchScreenProps) {
  const term = query.trim();
  const needles = term.toLowerCase();
  const results = needles
    ? products.filter(
        (product) =>
          product.name.toLowerCase().includes(needles) ||
          product.brand.toLowerCase().includes(needles) ||
          product.subCategory.toLowerCase().includes(needles) ||
          product.cat.toLowerCase().includes(needles) ||
          product.unit.toLowerCase().includes(needles),
      )
    : [];
  const cartCount = Object.values(cart).reduce((sum, qty) => sum + qty, 0);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!term) {
      onToast('Ketik nama produk untuk mencari.');
      return;
    }
    onCommit(term);
  };

  return (
    <main className="app-main">
      <header className="search-head">
        <div className="app-container">
          <div className="search-head-row">
            <button className="search-back" type="button" onClick={onBack} aria-label="Kembali">
              <ArrowLeft size={18} strokeWidth={1.75} aria-hidden="true" />
            </button>
            <form className="search-field" role="search" onSubmit={submit}>
              <Search size={16} strokeWidth={1.75} className="search-ico" aria-hidden="true" />
              <input
                type="search"
                autoFocus
                placeholder="Cari beras, minyak goreng, sayur segar..."
                aria-label="Cari produk"
                value={query}
                onChange={(event) => onQueryChange(event.target.value)}
              />
              {query ? (
                <button
                  className="search-clear"
                  type="button"
                  onClick={() => onQueryChange('')}
                  aria-label="Hapus pencarian"
                >
                  <X size={14} strokeWidth={1.75} aria-hidden="true" />
                </button>
              ) : null}
            </form>
            {onOpenScan ? (
              <button
                className="search-cart"
                type="button"
                onClick={onOpenScan}
                aria-label="Pindai barcode produk"
                title="Cek harga barcode"
              >
                <ScanLine size={17} strokeWidth={1.75} aria-hidden="true" />
              </button>
            ) : null}
            <button
              className="search-cart"
              type="button"
              onClick={onOpenCart}
              aria-label={`Buka keranjang, ${cartCount} item`}
            >
              <ShoppingCart size={17} strokeWidth={1.75} aria-hidden="true" />
              {cartCount > 0 ? (
                <span className="search-cart-count tabular">{cartCount}</span>
              ) : null}
            </button>
          </div>
        </div>
      </header>

      <div className="app-container search-body">
        {needles ? (
          <section aria-label="Hasil pencarian">
            <div className="catalog-meta">
              <span>
                {results.length} produk untuk “{term}”
              </span>
              <span>Cabang {branch.name}</span>
            </div>
            {error ? (
              <div className="fapi-error-card" role="alert">
                <h3>Katalog {branch.name} belum dapat dimuat</h3>
                <p>{error}</p>
                {onRetry ? (
                  <button className="btn-primary" type="button" onClick={onRetry}>
                    Muat ulang
                  </button>
                ) : null}
              </div>
            ) : loading || results.length > 0 ? (
              <StaggeredProductGrid
                gridKey={`${branch.id}:search:${needles}`}
                products={results}
                cart={cart}
                availability={availability}
                onAdd={onAdd}
                onDec={onDec}
                onSelectProduct={onSelectProduct}
                showTier
                skeletonCount={6}
                loading={loading}
              />
            ) : (
              <div className="fbrand-empty" role="status">
                <img
                  src="/assets/empty/staff-fresh-empty.webp"
                  alt="Produk tidak ditemukan"
                  className="fbrand-empty-img"
                  width={148}
                  height={148}
                  decoding="async"
                />
                <h3>Produk tidak ditemukan</h3>
                <p>Coba gunakan kata kunci lain atau periksa ejaan pencarian Anda.</p>
                <button className="btn-primary" type="button" onClick={() => onQueryChange('')}>
                  Hapus pencarian
                </button>
              </div>
            )}
          </section>
        ) : (
          <>
            {recent.length > 0 ? (
              <section className="search-sec" aria-label="Pencarian terakhir">
                <div className="search-sec-head">
                  <h2>Terakhir dicari</h2>
                  <button className="text-link" type="button" onClick={onClearRecent}>
                    Hapus
                  </button>
                </div>
                <div className="search-chips">
                  {recent.map((item) => (
                    <motion.button
                      key={item}
                      className="search-chip"
                      type="button"
                      onClick={() => onCommit(item)}
                      whileTap={tap}
                      transition={quick}
                    >
                      <Clock3 size={12} strokeWidth={1.75} aria-hidden="true" />
                      {item}
                    </motion.button>
                  ))}
                </div>
              </section>
            ) : null}

            <section className="search-sec" aria-label="Saran pencarian">
              <div className="search-sec-head">
                <h2>Saran Pencarian</h2>
              </div>
              <div className="search-chips">
                {SUGGESTIONS.map((item) => (
                  <motion.button
                    key={item}
                    className="search-chip"
                    type="button"
                    onClick={() => onCommit(item)}
                    whileTap={tap}
                    transition={quick}
                  >
                    {item}
                  </motion.button>
                ))}
              </div>
            </section>

            <section className="search-sec" aria-label="Kategori pilihan">
              <div className="search-sec-head">
                <h2>Kategori pilihan</h2>
              </div>
              <div className="search-cats">
                {CATEGORIES.map(({ key, label, Icon }) => (
                  <motion.button
                    key={key}
                    className="search-cat"
                    type="button"
                    onClick={() => onCategory(key)}
                    whileTap={tap}
                    transition={quick}
                  >
                    <span className="search-cat-ico">
                      <Icon size={20} weight="duotone" aria-hidden="true" />
                    </span>
                    <span className="search-cat-label">{label}</span>
                    <ArrowRight
                      size={15}
                      strokeWidth={1.75}
                      className="search-cat-arrow"
                      aria-hidden="true"
                    />
                  </motion.button>
                ))}
              </div>
            </section>
          </>
        )}
      </div>
    </main>
  );
}
