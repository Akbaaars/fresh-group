import type { FormEvent } from 'react';
import { ArrowLeft, ArrowRight, Clock3, Search, ShoppingCart, X } from 'lucide-react';
import {
  Basket,
  Bread,
  Carrot,
  Fish,
  Grains,
  type Icon as PhosphorIcon,
} from '@phosphor-icons/react';
import type { Branch } from '../data/seed';
import { PRODUCTS } from '../data/seed';
import ProductCard from './ProductCard';

const SUGGESTIONS = ['beras', 'minyak', 'susu', 'telur', 'sayur', 'buah', 'gula', 'ayam'];

const CATEGORIES: Array<{ key: string; label: string; Icon: PhosphorIcon }> = [
  { key: 'Sembako', label: 'Sembako', Icon: Grains },
  { key: 'Sayur & Buah', label: 'Sayur & Buah', Icon: Carrot },
  { key: 'Daging & Ikan', label: 'Daging & Ikan', Icon: Fish },
  { key: 'Susu & Sarapan', label: 'Susu & Sarapan', Icon: Bread },
  { key: 'Semua', label: 'Semua produk', Icon: Basket },
];

interface SearchScreenProps {
  branch: Branch;
  cart: Record<string, number>;
  availability: Record<string, boolean>;
  query: string;
  recent: string[];
  onQueryChange: (value: string) => void;
  onCommit: (term: string) => void;
  onClearRecent: () => void;
  onBack: () => void;
  onOpenCart: () => void;
  onAdd: (id: string) => void;
  onDec: (id: string) => void;
  onCategory: (category: string) => void;
  onToast: (message: string) => void;
}

export default function SearchScreen({
  branch,
  cart,
  availability,
  query,
  recent,
  onQueryChange,
  onCommit,
  onClearRecent,
  onBack,
  onOpenCart,
  onAdd,
  onDec,
  onCategory,
  onToast,
}: SearchScreenProps) {
  const term = query.trim();
  const needles = term.toLowerCase();
  const results = needles
    ? PRODUCTS.filter(
        (product) =>
          product.name.toLowerCase().includes(needles) ||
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
              <ArrowLeft size={18} aria-hidden="true" />
            </button>
            <form className="search-field" role="search" onSubmit={submit}>
              <Search size={16} className="search-ico" aria-hidden="true" />
              <input
                type="search"
                autoFocus
                placeholder="Cari kebutuhan harian…"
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
                  <X size={14} aria-hidden="true" />
                </button>
              ) : null}
            </form>
            <button
              className="search-cart"
              type="button"
              onClick={onOpenCart}
              aria-label={`Buka keranjang, ${cartCount} item`}
            >
              <ShoppingCart size={17} aria-hidden="true" />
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
            {results.length > 0 ? (
              <div className="p-grid">
                {results.map((product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    qty={cart[product.id] ?? 0}
                    soldOut={availability[product.id] === false}
                    onAdd={onAdd}
                    onDec={onDec}
                    showTier
                  />
                ))}
              </div>
            ) : (
              <div className="catalog-empty">
                <span className="catalog-empty-ico">
                  <Search size={20} aria-hidden="true" />
                </span>
                <h2>Produk tidak ditemukan</h2>
                <p>
                  Tidak ada yang cocok dengan “{term}” di {branch.name}. Coba kata lain seperti
                  beras, minyak, atau susu.
                </p>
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
                    <button
                      key={item}
                      className="search-chip"
                      type="button"
                      onClick={() => onCommit(item)}
                    >
                      <Clock3 size={12} aria-hidden="true" />
                      {item}
                    </button>
                  ))}
                </div>
              </section>
            ) : null}

            <section className="search-sec" aria-label="Saran pencarian">
              <div className="search-sec-head">
                <h2>Saran pencarian</h2>
              </div>
              <div className="search-chips">
                {SUGGESTIONS.map((item) => (
                  <button
                    key={item}
                    className="search-chip"
                    type="button"
                    onClick={() => onCommit(item)}
                  >
                    {item}
                  </button>
                ))}
              </div>
            </section>

            <section className="search-sec" aria-label="Kategori pilihan">
              <div className="search-sec-head">
                <h2>Kategori pilihan</h2>
              </div>
              <div className="search-cats">
                {CATEGORIES.map(({ key, label, Icon }) => (
                  <button
                    key={key}
                    className="search-cat"
                    type="button"
                    onClick={() => onCategory(key)}
                  >
                    <span className="search-cat-ico">
                      <Icon size={19} weight="duotone" aria-hidden="true" />
                    </span>
                    <span className="search-cat-label">{label}</span>
                    <ArrowRight size={15} className="search-cat-arrow" aria-hidden="true" />
                  </button>
                ))}
              </div>
            </section>
          </>
        )}
      </div>
    </main>
  );
}
