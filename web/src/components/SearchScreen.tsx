import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  Clock3,
  Flame,
  LayoutGrid,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import type { Branch, Product } from '../data/seed';
import { PRODUCT_CATEGORIES } from '../data/product-catalog';
import { CATEGORY_ASSETS } from '../lib/assets';
import { discountPercent } from '../lib/format';
import { quick, tap } from '../lib/motion';
import { AlfagiftScanIcon } from './AlfagiftScanIcon';
import StaggeredProductGrid from './StaggeredProductGrid';

const RECENT_STORAGE_KEY = 'fresh-group.recent-searches.v1';

const EVERYDAY_SEARCH_PHRASES: ReadonlyArray<{ label: string; query: string }> = [
  { label: 'Kebutuhan sarapan pagi', query: 'Roti' },
  { label: 'Stok sembako dapur', query: 'Beras' },
  { label: 'Camilan & susu anak', query: 'Susu' },
  { label: 'Buah & sayur segar', query: 'Segar' },
];

const TRENDING_TERMS = [
  'Minyak Goreng 2L',
  'Beras Premium 5kg',
  'Telur Ayam Negeri',
  'Susu UHT Full Cream',
  'Pisang Cavendish',
  'Deterjen Cair',
] as const;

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

type SearchSort = 'relevant' | 'cheapest' | 'biggest_discount';

function readStoredRecent(): string[] | null {
  try {
    const raw = window.localStorage.getItem(RECENT_STORAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return null;
    return parsed.filter((item): item is string => typeof item === 'string' && item.length > 0);
  } catch {
    return null;
  }
}

function writeStoredRecent(items: readonly string[]): void {
  try {
    window.localStorage.setItem(RECENT_STORAGE_KEY, JSON.stringify(items.slice(0, 8)));
  } catch {
    // Ignore restricted storage mode
  }
}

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
  savedIds?: ReadonlySet<string>;
  onToggleSave?: (product: Product) => void;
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
  onOpenScan,
  onAdd,
  onDec,
  savedIds,
  onToggleSave,
  onSelectProduct,
  onCategory,
  onToast,
}: SearchScreenProps) {
  const [sortBy, setSortBy] = useState<SearchSort>('relevant');
  const [persistedRecent, setPersistedRecent] = useState<string[]>(() => {
    const stored = readStoredRecent();
    return stored && stored.length > 0 ? stored : recent;
  });

  useEffect(() => {
    writeStoredRecent(persistedRecent);
  }, [persistedRecent]);

  const term = query.trim();
  const needles = term.toLowerCase();

  const filteredResults = useMemo(() => {
    if (!needles) return [];
    const base = products.filter(
      (product) =>
        product.name.toLowerCase().includes(needles) ||
        product.brand.toLowerCase().includes(needles) ||
        product.subCategory.toLowerCase().includes(needles) ||
        product.cat.toLowerCase().includes(needles) ||
        product.unit.toLowerCase().includes(needles),
    );
    if (sortBy === 'cheapest') {
      return [...base].sort((a, b) => a.price - b.price);
    }
    if (sortBy === 'biggest_discount') {
      return [...base].sort((a, b) => discountPercent(b) - discountPercent(a));
    }
    return base;
  }, [products, needles, sortBy]);

  const handleCommitTerm = (nextTerm: string) => {
    const clean = nextTerm.trim();
    if (!clean) return;
    setPersistedRecent((prev) => [clean, ...prev.filter((item) => item !== clean)].slice(0, 6));
    onCommit(clean);
  };

  const handleClearRecentAll = () => {
    setPersistedRecent([]);
    writeStoredRecent([]);
    onClearRecent();
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!term) {
      onToast('Ketik nama produk untuk mencari.');
      return;
    }
    handleCommitTerm(term);
  };

  return (
    <main className="app-main">
      <header className="search-head">
        <div className="app-container">
          <div className="search-head-row">
            <button className="search-back" type="button" onClick={onBack} aria-label="Kembali">
              <ArrowLeft size={20} strokeWidth={1.75} aria-hidden="true" />
            </button>
            <form className="search-field" role="search" onSubmit={submit}>
              <Search size={16} strokeWidth={1.75} className="search-ico" aria-hidden="true" />
              <input
                type="search"
                autoFocus
                placeholder="Cari beras, minyak, sayur..."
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
                title="Pindai barcode produk"
              >
                <AlfagiftScanIcon size={20} />
              </button>
            ) : null}
          </div>
        </div>
      </header>

      <div className="app-container search-body">
        {needles ? (
          <section aria-label="Hasil pencarian">
            <div className="catalog-meta">
              <span>
                {filteredResults.length} produk untuk “{term}”
              </span>
              <span>Cabang {branch.name}</span>
            </div>

            <div className="search-sort-pills" role="group" aria-label="Urutkan hasil pencarian">
              {(
                [
                  { id: 'relevant', label: 'Relevan' },
                  { id: 'cheapest', label: 'Termurah' },
                  { id: 'biggest_discount', label: 'Diskon Terbesar' },
                ] as const
              ).map((option) => (
                <button
                  key={option.id}
                  type="button"
                  className={`search-sort-pill${sortBy === option.id ? ' is-active' : ''}`}
                  aria-pressed={sortBy === option.id}
                  onClick={() => setSortBy(option.id)}
                >
                  {option.label}
                </button>
              ))}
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
            ) : loading || filteredResults.length > 0 ? (
              <StaggeredProductGrid
                gridKey={`${branch.id}:search:${needles}:${sortBy}`}
                products={filteredResults}
                cart={cart}
                availability={availability}
                savedIds={savedIds}
                onAdd={onAdd}
                onDec={onDec}
                onSelectProduct={onSelectProduct}
                onToggleSave={onToggleSave}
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
            {persistedRecent.length > 0 ? (
              <section className="search-sec" aria-label="Pencarian terakhir">
                <div className="search-sec-head">
                  <h2>Terakhir dicari</h2>
                  <button className="text-link" type="button" onClick={handleClearRecentAll}>
                    Hapus
                  </button>
                </div>
                <div className="search-chips">
                  {persistedRecent.map((item) => (
                    <motion.button
                      key={item}
                      className="search-chip"
                      type="button"
                      onClick={() => handleCommitTerm(item)}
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

            <section className="search-sec" aria-label="Inspirasi belanja harian">
              <div className="search-sec-head">
                <h2>Cari dengan bahasa sehari-hari</h2>
              </div>
              <div className="search-chips">
                {EVERYDAY_SEARCH_PHRASES.map((phrase) => (
                  <motion.button
                    key={phrase.label}
                    className="search-chip search-chip--phrase"
                    type="button"
                    onClick={() => handleCommitTerm(phrase.query)}
                    whileTap={tap}
                    transition={quick}
                  >
                    <Sparkles size={12} strokeWidth={1.75} aria-hidden="true" />
                    <span>{phrase.label}</span>
                  </motion.button>
                ))}
              </div>
            </section>

            <section className="search-sec" aria-label="Sedang Trend">
              <div className="search-sec-head">
                <h2>Sedang Trend</h2>
              </div>
              <div className="search-chips">
                {TRENDING_TERMS.map((item) => (
                  <motion.button
                    key={item}
                    className="search-chip search-chip--trend"
                    type="button"
                    onClick={() => handleCommitTerm(item)}
                    whileTap={tap}
                    transition={quick}
                  >
                    <Flame size={12} strokeWidth={1.75} aria-hidden="true" />
                    <span>{item}</span>
                  </motion.button>
                ))}
              </div>
            </section>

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
                    onClick={() => handleCommitTerm(item)}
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
                {PRODUCT_CATEGORIES.map(({ code, name, label }) => (
                  <motion.button
                    key={name}
                    className="search-cat"
                    type="button"
                    onClick={() => onCategory(name)}
                    whileTap={tap}
                    transition={quick}
                  >
                    <span className="search-cat-ico search-cat-ico--3d">
                      <img
                        src={CATEGORY_ASSETS[code]}
                        alt=""
                        width={28}
                        height={28}
                        className="search-cat-3d-img mix-blend-multiply"
                        decoding="async"
                      />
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
                <motion.button
                  key="Semua"
                  className="search-cat"
                  type="button"
                  onClick={() => onCategory('Semua')}
                  whileTap={tap}
                  transition={quick}
                >
                  <span className="search-cat-ico">
                    <LayoutGrid size={19} strokeWidth={1.75} aria-hidden="true" />
                  </span>
                  <span className="search-cat-label">Semua produk</span>
                  <ArrowRight
                    size={15}
                    strokeWidth={1.75}
                    className="search-cat-arrow"
                    aria-hidden="true"
                  />
                </motion.button>
              </div>
            </section>
          </>
        )}
      </div>
    </main>
  );
}
