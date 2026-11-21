import { useState } from 'react';
import { LayoutGrid, ListChecks, Minus, Plus, Search, X } from 'lucide-react';
import type { Branch, Product } from '../data/seed';
import { PRODUCTS } from '../data/seed';
import { money } from '../lib/format';
import ProductCard from './ProductCard';

const ROUTINE = ['beras', 'susu', 'minyak', 'sayur'].flatMap((id) =>
  PRODUCTS.filter((product) => product.id === id),
);

const FREQ_OPTIONS = [
  { value: 'mingguan', label: 'Mingguan' },
  { value: 'dua-minggu', label: '2 minggu' },
  { value: 'bulanan', label: 'Bulanan' },
] as const;

type Frequency = (typeof FREQ_OPTIONS)[number]['value'];
type ShopTab = 'routine' | 'catalog';

const makePlan = () =>
  ROUTINE.reduce<Record<string, number>>((plan, product) => {
    plan[product.id] = 1;
    return plan;
  }, {});

const makeFrequency = () =>
  ROUTINE.reduce<Record<string, Frequency>>((frequency, product) => {
    frequency[product.id] = 'mingguan';
    return frequency;
  }, {});

const CATEGORIES = ['Semua', ...Array.from(new Set(PRODUCTS.map((product) => product.cat)))];

interface BelanjaScreenProps {
  branch: Branch;
  cart: Record<string, number>;
  query: string;
  onQueryChange: (value: string) => void;
  onAdd: (id: string) => void;
  onDec: (id: string) => void;
  onAddMany: (items: Array<{ id: string; qty: number }>) => void;
  onToast: (message: string) => void;
}

export default function BelanjaScreen({
  branch,
  cart,
  query,
  onQueryChange,
  onAdd,
  onDec,
  onAddMany,
  onToast,
}: BelanjaScreenProps) {
  const [tab, setTab] = useState<ShopTab>(query ? 'catalog' : 'routine');
  const [category, setCategory] = useState('Semua');
  const [plan, setPlan] = useState<Record<string, number>>(makePlan);
  const [frequency, setFrequency] = useState<Record<string, Frequency>>(makeFrequency);

  const term = query.trim().toLowerCase();
  const visible = PRODUCTS.filter((product) => {
    const inCategory = category === 'Semua' || product.cat === category;
    const matchesTerm =
      !term ||
      product.name.toLowerCase().includes(term) ||
      product.cat.toLowerCase().includes(term) ||
      product.unit.toLowerCase().includes(term);
    return inCategory && matchesTerm;
  });

  const planned = ROUTINE.map((product) => ({
    product,
    qty: plan[product.id] ?? 0,
  })).filter((item) => item.qty > 0);
  const plannedQty = planned.reduce((sum, item) => sum + item.qty, 0);
  const plannedTotal = planned.reduce((sum, item) => sum + item.product.price * item.qty, 0);
  const freqSummary = FREQ_OPTIONS.map(({ value, label }) => {
    const count = planned.filter((item) => frequency[item.product.id] === value).length;
    return count > 0 ? `${count}× ${label.toLowerCase()}` : null;
  })
    .filter((entry): entry is string => entry !== null)
    .join(' · ');

  const changePlan = (id: string, delta: number) =>
    setPlan((current) => ({
      ...current,
      [id]: Math.min(99, Math.max(0, (current[id] ?? 0) + delta)),
    }));

  const addAll = () => {
    if (planned.length === 0) return;
    onAddMany(planned.map((item) => ({ id: item.product.id, qty: item.qty })));
    onToast(`${plannedQty} item rutin ditambahkan ke keranjang.`);
  };

  const clearFilters = () => {
    onQueryChange('');
    setCategory('Semua');
  };

  return (
    <main className="app-main">
      <div className="app-container">
        <div className="shop-head">
          <h1>Belanja</h1>
          <p>
            Rutinitas dan katalog {branch.name}, {branch.city}. Harga dan stok mengikuti cabang
            aktif.
          </p>
        </div>

        <div className="shop-tabs" role="tablist" aria-label="Mode belanja">
          <button
            id="shop-tab-routine"
            type="button"
            role="tab"
            className={tab === 'routine' ? 'is-active' : ''}
            aria-selected={tab === 'routine'}
            aria-controls="shop-panel-routine"
            onClick={() => setTab('routine')}
          >
            <ListChecks size={15} aria-hidden="true" />
            Belanja Rutin
          </button>
          <button
            id="shop-tab-catalog"
            type="button"
            role="tab"
            className={tab === 'catalog' ? 'is-active' : ''}
            aria-selected={tab === 'catalog'}
            aria-controls="shop-panel-catalog"
            onClick={() => setTab('catalog')}
          >
            <LayoutGrid size={15} aria-hidden="true" />
            Katalog
          </button>
        </div>

        <section
          className="shop-panel"
          id="shop-panel-routine"
          role="tabpanel"
          aria-labelledby="shop-tab-routine"
          hidden={tab !== 'routine'}
        >
          <div className="routine-head">
            <div>
              <h2>Rekomendasi rutin</h2>
              <p>Atur frekuensi dan jumlah, lalu tambahkan sekaligus.</p>
            </div>
            <span className="routine-count">{ROUTINE.length} item</span>
          </div>

          <div className="routine-list">
            {ROUTINE.map((product: Product) => {
              const qty = plan[product.id] ?? 0;
              return (
                <article className="routine-card" key={product.id}>
                  <img src={product.img} alt={product.name} />
                  <div className="routine-main">
                    <h3>{product.name}</h3>
                    <p>
                      {product.unit} · <span className="tabular">{money(product.price)}</span>
                    </p>
                  </div>
                  <div className="routine-qty" role="group" aria-label={`Jumlah ${product.name}`}>
                    <button
                      type="button"
                      disabled={qty === 0}
                      onClick={() => changePlan(product.id, -1)}
                      aria-label={`Kurangi ${product.name}`}
                    >
                      <Minus size={14} aria-hidden="true" />
                    </button>
                    <span className="tabular">{qty}</span>
                    <button
                      type="button"
                      onClick={() => changePlan(product.id, 1)}
                      aria-label={`Tambah ${product.name}`}
                    >
                      <Plus size={14} aria-hidden="true" />
                    </button>
                  </div>
                  <div className="routine-freq" role="group" aria-label={`Frekuensi ${product.name}`}>
                    {FREQ_OPTIONS.map((option) => (
                      <button
                        key={option.value}
                        type="button"
                        className={frequency[product.id] === option.value ? 'is-active' : ''}
                        aria-pressed={frequency[product.id] === option.value}
                        onClick={() =>
                          setFrequency((current) => ({ ...current, [product.id]: option.value }))
                        }
                      >
                        {option.label}
                      </button>
                    ))}
                  </div>
                </article>
              );
            })}
          </div>

          <div className="routine-summary">
            <div>
              <span className="routine-label">Rencana belanja</span>
              <strong className="tabular">{money(plannedTotal)}</strong>
              <small>
                {plannedQty} item{freqSummary ? ` · ${freqSummary}` : ''}
              </small>
            </div>
            <button className="btn-primary" type="button" onClick={addAll} disabled={plannedQty === 0}>
              <Plus size={15} aria-hidden="true" />
              Tambah semua
            </button>
          </div>
        </section>

        <section
          className="shop-panel"
          id="shop-panel-catalog"
          role="tabpanel"
          aria-labelledby="shop-tab-catalog"
          hidden={tab !== 'catalog'}
        >
          <div className="search-box catalog-search" role="search">
            <Search size={16} className="search-ico" aria-hidden="true" />
            <input
              type="search"
              placeholder="Cari beras, susu, sayur…"
              aria-label="Cari produk di katalog"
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
                <X size={15} aria-hidden="true" />
              </button>
            ) : null}
          </div>

          <div className="shop-chips" role="group" aria-label="Filter kategori">
            {CATEGORIES.map((item) => {
              const count =
                item === 'Semua'
                  ? PRODUCTS.length
                  : PRODUCTS.filter((product) => product.cat === item).length;
              return (
                <button
                  key={item}
                  type="button"
                  className={`chip${category === item ? ' is-active' : ''}`}
                  aria-label={`${item}, ${count} produk`}
                  aria-pressed={category === item}
                  onClick={() => setCategory(item)}
                >
                  {item}
                  <span className="chip-count tabular">{count}</span>
                </button>
              );
            })}
          </div>

          <div className="catalog-meta">
            <span>{visible.length} produk</span>
            <span>Harga cabang {branch.name}</span>
          </div>

          {visible.length > 0 ? (
            <div className="p-grid">
              {visible.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  qty={cart[product.id] ?? 0}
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
                Tidak ada produk yang cocok dengan pencarian atau kategori ini di {branch.name}.
              </p>
              <button className="btn-primary" type="button" onClick={clearFilters}>
                Hapus filter
              </button>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
