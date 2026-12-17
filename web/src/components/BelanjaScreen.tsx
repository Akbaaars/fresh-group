import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  CheckCircle2,
  Info,
  LayoutGrid,
  ListChecks,
  Minus,
  Plus,
  Search,
  ShoppingCart,
  UserRound,
  X,
} from 'lucide-react';
import type { Branch, Product, RoutineCadence, RoutineDraft, RoutineList } from '../data/seed';
import { ROUTINE_CADENCES } from '../data/seed';
import { PRODUCT_CATEGORIES } from '../data/product-catalog';
import { money } from '../lib/format';
import { useCaptureFlyOrigin } from '../lib/flyToCart';
import { quick, spring, tap } from '../lib/motion';
import { EmptySearchArt } from './FreshIllustrations';
import RoutineListCard from './RoutineListCard';
import RoutineSheet from './RoutineSheet';
import StaggeredProductGrid from './StaggeredProductGrid';

type ShopTab = 'routine' | 'catalog';

const CATEGORIES = ['Semua', ...PRODUCT_CATEGORIES.map((category) => category.name)];
const CATEGORY_LABELS = new Map([
  ['Semua', 'Semua'],
  ...PRODUCT_CATEGORIES.map((category) => [category.name, category.label] as const),
]);

const pad = (value: number) => String(value).padStart(2, '0');

const nextDateFor = (cadence: RoutineCadence) => {
  const option = ROUTINE_CADENCES.find((item) => item.id === cadence);
  const next = new Date();
  next.setHours(12, 0, 0, 0);
  next.setDate(next.getDate() + (option ? option.days : 30));
  return `${next.getFullYear()}-${pad(next.getMonth() + 1)}-${pad(next.getDate())}`;
};

interface BelanjaScreenProps {
  branch: Branch;
  products?: readonly Product[];
  loading?: boolean;
  error?: string | null;
  onRetry?: () => void;
  cart: Record<string, number>;
  availability: Record<string, boolean>;
  lists: RoutineList[];
  query: string;
  category: string;
  entryCatalog: boolean;
  signedIn: boolean;
  onQueryChange: (value: string) => void;
  onCategoryChange: (value: string) => void;
  onAdd: (id: string) => void;
  onDec: (id: string) => void;
  savedIds?: ReadonlySet<string>;
  onToggleSave?: (product: Product) => void;
  onSelectProduct?: (product: Product) => void;
  onAddMany: (items: Array<{ id: string; qty: number }>) => void;
  onCreateList: (list: RoutineList) => void;
  onUpdateRoutineItem?: (itemId: string, qty: number) => void;
  onDeleteRoutineItem?: (itemId: string) => void;
  onOpenCart?: () => void;
  onLogin: () => void;
  onToast: (message: string) => void;
}

export default function BelanjaScreen({
  branch,
  products = [],
  loading = false,
  error = null,
  onRetry,
  cart,
  availability,
  lists,
  query,
  category,
  entryCatalog,
  signedIn,
  onQueryChange,
  onCategoryChange,
  onAdd,
  onDec,
  savedIds,
  onToggleSave,
  onSelectProduct,
  onAddMany,
  onCreateList,
  onUpdateRoutineItem,
  onDeleteRoutineItem,
  onOpenCart,
  onLogin,
  onToast,
}: BelanjaScreenProps) {
  const captureFlyOrigin = useCaptureFlyOrigin();
  const [tab, setTab] = useState<ShopTab>(() => {
    if (!signedIn) return 'catalog';
    return query || category !== 'Semua' || entryCatalog ? 'catalog' : 'routine';
  });
  const [listSheetOpen, setListSheetOpen] = useState(false);
  const [routineInfoDismissed, setRoutineInfoDismissed] = useState(false);
  const [cartReminderCount, setCartReminderCount] = useState<number | null>(null);

  const frequentList = lists
    .flatMap((list) => list.items)
    .reduce<Array<{ product: Product; defaultQty: number }>>((acc, entry) => {
      const product = products.find(
        (candidate) => candidate.id === entry.productId || candidate.sku === entry.productId,
      );
      if (!product || acc.some((item) => item.product.id === product.id)) return acc;
      acc.push({ product, defaultQty: entry.qty });
      return acc;
    }, []);

  const term = query.trim().toLowerCase();
  const visible = products.filter((product) => {
    const inCategory = category === 'Semua' || product.cat === category;
    const matchesTerm =
      !term ||
      product.name.toLowerCase().includes(term) ||
      product.brand.toLowerCase().includes(term) ||
      product.subCategory.toLowerCase().includes(term) ||
      product.cat.toLowerCase().includes(term) ||
      product.unit.toLowerCase().includes(term) ||
      product.sku.toLowerCase().includes(term) ||
      (product.barcode?.toLowerCase().includes(term) ?? false);
    return inCategory && matchesTerm;
  });

  const createList = (draft: RoutineDraft) => {
    const list: RoutineList = {
      id: `routine-${Date.now()}`,
      name: draft.name,
      cadence: draft.cadence,
      nextDate: nextDateFor(draft.cadence),
      items: draft.items,
    };
    onCreateList(list);
    setListSheetOpen(false);
    onToast(`Daftar ${list.name} dibuat.`);
  };

  const handleBulkAddWithReminder = (items: Array<{ id: string; qty: number }>) => {
    const availableItems = items.filter((item) => availability[item.id] !== false && item.qty > 0);
    if (availableItems.length === 0) {
      onToast('Produk pada daftar sedang habis di gerai aktif.');
      return;
    }
    onAddMany(availableItems);
    const totalUnits = availableItems.reduce((sum, entry) => sum + entry.qty, 0);
    setCartReminderCount(totalUnits);
  };

  const handleAddAllRoutineProducts = () => {
    const entries = frequentList
      .filter(({ product }) => availability[product.id] !== false)
      .map(({ product, defaultQty }) => ({ id: product.id, qty: Math.max(1, defaultQty) }));
    handleBulkAddWithReminder(entries);
  };

  const clearFilters = () => {
    onQueryChange('');
    onCategoryChange('Semua');
  };

  return (
    <main className="app-main">
      <div className="app-container">
        <div className="shop-tabs" role="tablist" aria-label="Mode belanja">
          <motion.button
            id="shop-tab-routine"
            type="button"
            role="tab"
            className={tab === 'routine' ? 'is-active' : ''}
            aria-selected={tab === 'routine'}
            aria-controls="shop-panel-routine"
            onClick={() => setTab('routine')}
            whileTap={tap}
            transition={quick}
          >
            {tab === 'routine' ? (
              <motion.span className="tab-ind" layoutId="shop-tab-indicator" transition={spring} />
            ) : null}
            <ListChecks size={15} aria-hidden="true" />
            <span>Belanja Rutin</span>
          </motion.button>
          <motion.button
            id="shop-tab-catalog"
            type="button"
            role="tab"
            className={tab === 'catalog' ? 'is-active' : ''}
            aria-selected={tab === 'catalog'}
            aria-controls="shop-panel-catalog"
            onClick={() => setTab('catalog')}
            whileTap={tap}
            transition={quick}
          >
            {tab === 'catalog' ? (
              <motion.span className="tab-ind" layoutId="shop-tab-indicator" transition={spring} />
            ) : null}
            <LayoutGrid size={15} aria-hidden="true" />
            <span>Semua Produk</span>
          </motion.button>
        </div>

        <section
          className="shop-panel"
          id="shop-panel-routine"
          role="tabpanel"
          aria-labelledby="shop-tab-routine"
          hidden={tab !== 'routine'}
        >
          {signedIn ? (
            <>
              {!routineInfoDismissed ? (
                <div className="routine-info-banner" role="region" aria-label="Tips Belanja Rutin">
                  <span className="routine-info-ico" aria-hidden="true">
                    <Info size={16} strokeWidth={1.75} />
                  </span>
                  <div className="routine-info-copy">
                    <strong>Belanja kebutuhan bulanan sekali ketuk</strong>
                    <p>
                      Simpan paket beras, minyak, atau susu rutin Anda, lalu masukkan seluruh produk
                      ke keranjang tanpa mencari ulang satu per satu.
                    </p>
                  </div>
                  <button
                    type="button"
                    className="routine-info-close"
                    onClick={() => setRoutineInfoDismissed(true)}
                    aria-label="Tutup informasi belanja rutin"
                  >
                    <X size={15} strokeWidth={1.75} aria-hidden="true" />
                  </button>
                </div>
              ) : null}

              <div className="routine-block">
                <div className="routine-head">
                  <div className="routine-head-copy">
                    <div className="routine-title-row">
                      <h2>Produk rutin Anda</h2>
                      <span className="routine-count tabular">{frequentList.length} produk</span>
                    </div>
                    <p>Produk favorit dan belanja rutin tersimpan dari akun Anda.</p>
                  </div>
                  {frequentList.length > 0 ? (
                    <div className="routine-head-actions">
                      <motion.button
                        type="button"
                        className="btn-add-all-routine"
                        onClick={handleAddAllRoutineProducts}
                        whileTap={tap}
                        transition={quick}
                      >
                        <Plus size={14} strokeWidth={1.75} aria-hidden="true" />
                        <span>Tambah semua</span>
                      </motion.button>
                    </div>
                  ) : null}
                </div>

                {frequentList.length === 0 ? (
                  <div className="fbrand-empty" role="status">
                    <img
                      src="/assets/empty/staff-fresh-empty.webp"
                      alt="Belum ada produk rutin"
                      className="fbrand-empty-img"
                      width={136}
                      height={136}
                      decoding="async"
                    />
                    <h3>Belum ada produk rutin tersimpan</h3>
                    <p>
                      Buat daftar belanja rutin atau jelajahi katalog {branch.name} untuk menambah
                      kebutuhan berkala Anda.
                    </p>
                    <button className="btn-primary" type="button" onClick={() => setTab('catalog')}>
                      Jelajahi semua produk
                    </button>
                  </div>
                ) : (
                  <div className="freq-rail">
                    {frequentList.map(({ product, defaultQty }) => {
                      const qty = cart[product.id] ?? 0;
                      const isOut = availability[product.id] === false;
                      const isPromo = product.price < product.base;
                      return (
                        <article className="freq-card" key={product.id}>
                          {onSelectProduct ? (
                            <button
                              type="button"
                              className="freq-media freq-media-btn"
                              onClick={() => onSelectProduct(product)}
                              aria-label={`Lihat detail ${product.name}`}
                            >
                              <img
                                src={product.img}
                                alt={product.name}
                                width={120}
                                height={120}
                                decoding="async"
                              />
                              <span
                                className="freq-times tabular"
                                aria-label={`Rutin ${defaultQty} pcs`}
                              >
                                Rutin {defaultQty}×
                              </span>
                            </button>
                          ) : (
                            <div className="freq-media">
                              <img
                                src={product.img}
                                alt={product.name}
                                width={120}
                                height={120}
                                decoding="async"
                              />
                              <span
                                className="freq-times tabular"
                                aria-label={`Rutin ${defaultQty} pcs`}
                              >
                                Rutin {defaultQty}×
                              </span>
                            </div>
                          )}
                          <div className="freq-body">
                            <h3>
                              {onSelectProduct ? (
                                <button
                                  type="button"
                                  className="p-title-btn"
                                  onClick={() => onSelectProduct(product)}
                                >
                                  {product.name}
                                </button>
                              ) : (
                                product.name
                              )}
                            </h3>
                            <p className="freq-meta">
                              {product.catLabel} · {product.unit}
                            </p>
                            <div className="freq-price">
                              {isPromo ? <s className="tabular">{money(product.base)}</s> : null}
                              <strong className={`tabular${isPromo ? ' is-promo' : ''}`}>
                                {money(product.price)}
                              </strong>
                            </div>
                            {isOut ? (
                              <button className="btn-add is-soldout-btn" type="button" disabled>
                                Stok habis
                              </button>
                            ) : qty > 0 ? (
                              <div
                                className="stepper"
                                role="group"
                                aria-label={`Jumlah ${product.name}`}
                              >
                                <button
                                  type="button"
                                  onClick={() => onDec(product.id)}
                                  aria-label={`Kurangi ${product.name}`}
                                >
                                  <Minus size={13} strokeWidth={1.75} aria-hidden="true" />
                                </button>
                                <span className="tabular">{qty}</span>
                                <button
                                  type="button"
                                  onClick={(event) => {
                                    captureFlyOrigin(product.id, event.currentTarget, product.img);
                                    onAdd(product.id);
                                  }}
                                  aria-label={`Tambah ${product.name}`}
                                >
                                  <Plus size={13} strokeWidth={1.75} aria-hidden="true" />
                                </button>
                              </div>
                            ) : (
                              <motion.button
                                className="btn-add"
                                type="button"
                                onClick={(event) => {
                                  captureFlyOrigin(product.id, event.currentTarget, product.img);
                                  onAdd(product.id);
                                }}
                                aria-label={`Tambah ${product.name} ke keranjang`}
                                whileTap={tap}
                                transition={quick}
                              >
                                <span>+ Keranjang</span>
                              </motion.button>
                            )}
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="routine-block">
                <div className="routine-head list-head">
                  <div>
                    <h2>Daftar saya</h2>
                    <p>
                      {lists.length === 0
                        ? 'Buat daftar bulanan agar belanja ulang lebih cepat'
                        : `${lists.length} daftar belanja rutin tersimpan`}
                    </p>
                  </div>
                  <motion.button
                    className="btn-new-list"
                    type="button"
                    onClick={() => setListSheetOpen(true)}
                    whileTap={tap}
                    transition={quick}
                  >
                    <Plus size={14} aria-hidden="true" />
                    Buat daftar
                  </motion.button>
                </div>

                <div className="routine-lists">
                  {lists.map((list) => (
                    <RoutineListCard
                      key={list.id}
                      list={list}
                      products={products}
                      onAddMany={handleBulkAddWithReminder}
                      onUpdateRoutineItem={onUpdateRoutineItem}
                      onDeleteRoutineItem={onDeleteRoutineItem}
                      onToast={onToast}
                    />
                  ))}
                </div>
              </div>
            </>
          ) : (
            <div className="routine-guest">
              <span className="routine-guest-ico">
                <UserRound size={20} aria-hidden="true" />
              </span>
              <div className="routine-guest-copy">
                <h2>Belanja rutin khusus member</h2>
                <p>Masuk untuk melihat produk yang sering dibeli dan membuat daftar belanja.</p>
              </div>
              <div className="routine-guest-actions">
                <button className="btn-primary" type="button" onClick={onLogin}>
                  Masuk
                </button>
                <button className="btn-outline" type="button" onClick={() => setTab('catalog')}>
                  Jelajahi katalog
                </button>
              </div>
            </div>
          )}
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
                  ? products.length
                  : products.filter((product) => product.cat === item).length;
              return (
                <motion.button
                  key={item}
                  type="button"
                  className={`chip${category === item ? ' is-active' : ''}`}
                  aria-label={`${item}, ${count} produk`}
                  aria-pressed={category === item}
                  onClick={() => onCategoryChange(item)}
                  whileTap={tap}
                  transition={quick}
                >
                  {CATEGORY_LABELS.get(item) ?? item}
                  <span className="chip-count tabular">{count}</span>
                </motion.button>
              );
            })}
          </div>

          <div className="catalog-meta">
            <span>{visible.length} produk</span>
            <span>Harga cabang {branch.name}</span>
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
          ) : loading || visible.length > 0 ? (
            <StaggeredProductGrid
              gridKey={`${branch.id}:${category}:${term}`}
              products={visible}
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
              <EmptySearchArt
                width={180}
                height={120}
                className="fbrand-empty-art"
                label="Produk tidak ditemukan"
              />
              <h3>Produk tidak ditemukan</h3>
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

      <AnimatePresence>
        {listSheetOpen ? (
          <RoutineSheet
            key="routine-sheet"
            products={products.filter((product) => availability[product.id] !== false)}
            onClose={() => setListSheetOpen(false)}
            onCreate={createList}
          />
        ) : null}

        {cartReminderCount !== null ? (
          <div
            key="cart-reminder-sheet"
            className="sheet-layer"
            role="dialog"
            aria-modal="true"
            aria-labelledby="cart-reminder-title"
          >
            <button
              type="button"
              className="sheet-scrim"
              aria-label="Tutup pengingat keranjang"
              onClick={() => setCartReminderCount(null)}
            />
            <motion.div
              className="sheet-panel routine-reminder-sheet"
              initial={{ opacity: 0, y: 28 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 24 }}
              transition={spring}
            >
              <span className="sheet-grab" aria-hidden="true" />
              <div className="routine-reminder-head">
                <span className="routine-reminder-ico" aria-hidden="true">
                  <CheckCircle2 size={22} strokeWidth={1.75} />
                </span>
                <div>
                  <h2 id="cart-reminder-title">Berhasil menambahkan ke keranjang</h2>
                  <p className="tabular-num">
                    {cartReminderCount} unit produk rutin telah masuk ke keranjang {branch.name}.
                  </p>
                </div>
              </div>
              <div className="routine-reminder-actions">
                <button
                  type="button"
                  className="btn-outline"
                  onClick={() => setCartReminderCount(null)}
                >
                  Lanjut Belanja
                </button>
                <button
                  type="button"
                  className="btn-primary"
                  onClick={() => {
                    setCartReminderCount(null);
                    onOpenCart?.();
                  }}
                >
                  <ShoppingCart size={15} strokeWidth={1.75} aria-hidden="true" />
                  <span>Lihat Keranjang</span>
                </button>
              </div>
            </motion.div>
          </div>
        ) : null}
      </AnimatePresence>
    </main>
  );
}
