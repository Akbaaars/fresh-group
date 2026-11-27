import { useEffect, useRef, useState, type FocusEvent, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Basket,
  Bread,
  Carrot,
  Fish,
  Grains,
  SealPercent,
  type Icon as PhosphorIcon,
} from '@phosphor-icons/react';
import {
  ArrowRight,
  Clock,
  Heart,
  History,
  Leaf,
  ScanBarcode,
  Search,
  ShieldCheck,
  Truck,
  X,
  Zap,
} from 'lucide-react';
import type { Branch, Product } from '../data/seed';
import { HERO_IMAGE, PRODUCTS } from '../data/seed';
import { money } from '../lib/format';
import { quick, tap } from '../lib/motion';
import { clearSearchHistory, readSearchHistory, recordSearch } from '../lib/searchHistory';
import type { SessionMember } from '../lib/session';
import type { Fulfillment, Screen } from '../types';
import FlashCard from './FlashCard';
import MemberStrip from './MemberStrip';
import ProductCard from './ProductCard';

interface Category {
  key: string;
  label: string;
  Icon: PhosphorIcon;
  promo?: boolean;
}

const CATEGORIES: Category[] = [
  { key: 'Sayur & Buah', label: 'Sayur', Icon: Carrot },
  { key: 'Sembako', label: 'Sembako', Icon: Grains },
  { key: 'Daging & Ikan', label: 'Daging', Icon: Fish },
  { key: 'Susu & Sarapan', label: 'Sarapan', Icon: Bread },
  { key: 'Semua', label: 'Semua', Icon: Basket },
  { key: 'Promo JSM', label: 'Promo', Icon: SealPercent, promo: true },
];

const POPULAR_TERMS = ['Beras', 'Minyak', 'Telur', 'Sayur', 'Susu', 'Gula'];
const SUGGESTION_LIMIT = 5;

const matchesTerm = (product: Product, term: string) =>
  product.name.toLowerCase().includes(term) ||
  product.cat.toLowerCase().includes(term) ||
  product.unit.toLowerCase().includes(term) ||
  product.sku.toLowerCase().includes(term) ||
  product.barcode.includes(term);

interface HomeScreenProps {
  branch: Branch;
  fulfillment: Fulfillment;
  cart: Record<string, number>;
  availability: Record<string, boolean>;
  member: SessionMember | null;
  onAdd: (id: string) => void;
  onDec: (id: string) => void;
  onOpenMember: () => void;
  onLogin: () => void;
  onOpenScan: () => void;
  onOpenFavorites: () => void;
  onNavigate: (screen: Screen) => void;
  onSearch: (query: string) => void;
  onCategory: (category: string) => void;
}

export default function HomeScreen({
  branch,
  fulfillment,
  cart,
  availability,
  member,
  onAdd,
  onDec,
  onOpenMember,
  onLogin,
  onOpenScan,
  onOpenFavorites,
  onNavigate,
  onSearch,
  onCategory,
}: HomeScreenProps) {
  const [query, setQuery] = useState('');
  const [suggestOpen, setSuggestOpen] = useState(false);
  const [history, setHistory] = useState<string[]>(() => readSearchHistory());
  const [stuck, setStuck] = useState(false);
  const barRef = useRef<HTMLDivElement>(null);
  const flashProducts = PRODUCTS.filter((product) => product.jsm).slice(0, 4);
  const branchProducts = PRODUCTS.slice(4, 8);
  const qtyOf = (product: Product) => cart[product.id] ?? 0;
  const term = query.trim().toLowerCase();
  const suggestions = term
    ? PRODUCTS.filter((product) => matchesTerm(product, term)).slice(0, SUGGESTION_LIMIT)
    : [];

  useEffect(() => {
    // Sticky bar: begitu bilah menyentuh tepi atas (kartu member ikut lewat di
    // bawahnya) permukaannya berubah putih. Sebelum itu ia masih hijau di band.
    let frame = 0;

    const sync = () => {
      frame = 0;
      const bar = barRef.current;
      if (!bar) return;
      setStuck(bar.getBoundingClientRect().top <= 0.5);
    };

    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(sync);
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  const runSearch = (value: string) => {
    const clean = value.trim();
    if (!clean) {
      setSuggestOpen(true);
      return;
    }
    setHistory(recordSearch(clean));
    setQuery(clean);
    setSuggestOpen(false);
    onSearch(clean);
  };

  const submitSearch = (event: FormEvent) => {
    event.preventDefault();
    runSearch(query);
  };

  const closeOnOutside = (event: FocusEvent<HTMLFormElement>) => {
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
      setSuggestOpen(false);
    }
  };

  return (
    <main className="app-main home-main">
      <div ref={barRef} className={`home-sticky${stuck ? ' is-stuck' : ''}`}>
        <div className="app-container">
          <form
            className="home-tools"
            role="search"
            onSubmit={submitSearch}
            onBlur={closeOnOutside}
          >
            <div className="search-field">
              <div className="search-box search-box--tools">
                <Search size={17} className="search-ico" aria-hidden="true" />
                <input
                  type="search"
                  placeholder="Cari kebutuhan harian, sayur, daging..."
                  aria-label="Cari produk di cabang aktif"
                  aria-expanded={suggestOpen}
                  aria-controls="home-suggest"
                  autoComplete="off"
                  value={query}
                  onChange={(event) => {
                    setQuery(event.target.value);
                    setSuggestOpen(true);
                  }}
                  onFocus={() => setSuggestOpen(true)}
                  onKeyDown={(event) => {
                    if (event.key === 'Escape') setSuggestOpen(false);
                  }}
                />
                {query ? (
                  <button
                    className="search-clear"
                    type="button"
                    onClick={() => {
                      setQuery('');
                      setSuggestOpen(true);
                    }}
                    aria-label="Hapus pencarian"
                  >
                    <X size={15} aria-hidden="true" />
                  </button>
                ) : null}
              </div>

              <AnimatePresence>
                {suggestOpen ? (
                  <motion.div
                    id="home-suggest"
                    className="search-suggest"
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.14 }}
                  >
                    {term ? (
                      <>
                        <p className="suggest-label">Produk di {branch.name}</p>
                        {suggestions.length > 0 ? (
                          <ul className="suggest-products">
                            {suggestions.map((product) => (
                              <li key={product.id}>
                                <button
                                  className="suggest-product"
                                  type="button"
                                  onClick={() => runSearch(product.name)}
                                >
                                  <img src={product.img} alt="" />
                                  <span className="suggest-product-txt">
                                    <strong>{product.name}</strong>
                                    <small>
                                      {product.unit} · {product.cat}
                                    </small>
                                  </span>
                                  <span className="suggest-product-price">
                                    <strong className="tabular">{money(product.price)}</strong>
                                    {availability[product.id] === false ? (
                                      <em>Stok habis</em>
                                    ) : (
                                      <small className="tabular">
                                        {qtyOf(product)} di keranjang
                                      </small>
                                    )}
                                  </span>
                                </button>
                              </li>
                            ))}
                          </ul>
                        ) : (
                          <p className="suggest-empty">
                            Belum ada produk yang cocok di {branch.name}. Tekan Enter untuk mencari
                            di katalog.
                          </p>
                        )}
                        <button
                          className="suggest-all"
                          type="button"
                          onClick={() => runSearch(query)}
                        >
                          <Search size={14} aria-hidden="true" />
                          Cari “{query.trim()}” di katalog
                        </button>
                      </>
                    ) : (
                      <>
                        <p className="suggest-label">Pencarian populer</p>
                        <div className="suggest-chips">
                          {POPULAR_TERMS.map((item) => (
                            <button
                              key={item}
                              className="suggest-chip"
                              type="button"
                              onClick={() => runSearch(item)}
                            >
                              {item}
                            </button>
                          ))}
                        </div>
                        {history.length > 0 ? (
                          <>
                            <div className="suggest-head">
                              <p className="suggest-label">Riwayat pencarian</p>
                              <button
                                className="text-link suggest-clear"
                                type="button"
                                onClick={() => {
                                  clearSearchHistory();
                                  setHistory([]);
                                }}
                              >
                                Hapus
                              </button>
                            </div>
                            <ul className="suggest-history">
                              {history.map((item) => (
                                <li key={item}>
                                  <button
                                    className="suggest-history-btn"
                                    type="button"
                                    onClick={() => runSearch(item)}
                                  >
                                    <History size={14} aria-hidden="true" />
                                    <span>{item}</span>
                                  </button>
                                </li>
                              ))}
                            </ul>
                          </>
                        ) : null}
                      </>
                    )}
                  </motion.div>
                ) : null}
              </AnimatePresence>
            </div>

            <button
              className="tool-btn"
              type="button"
              onClick={onOpenScan}
              aria-label="Pindai barcode produk"
              title="Scan barcode"
            >
              <ScanBarcode size={20} aria-hidden="true" />
            </button>
            <button
              className="tool-btn"
              type="button"
              onClick={onOpenFavorites}
              aria-label="Buka favorit dan belanja rutin"
              title="Favorit & belanja rutin"
            >
              <Heart size={20} aria-hidden="true" />
            </button>
          </form>
        </div>
      </div>

      <div className="home-band">
        <div className="app-container">
          <MemberStrip member={member} onOpenMember={onOpenMember} onLogin={onLogin} />
        </div>
      </div>

      <div className="app-container">
        <section className="hero" aria-label="Sorotan belanja">
          <div className="hero-copy">
            <span className="eyebrow">
              <Leaf size={11} aria-hidden="true" />
              Harga cabang aktif
            </span>
            <h1>Harga hemat untuk belanja harian.</h1>
            <p>
              {fulfillment === 'delivery'
                ? `Sembako, buah, dan protein pilihan dengan harga cabang ${branch.name}. Gratis ongkir min. ${money(branch.freeShip)}.`
                : `Sembako, buah, dan protein pilihan dengan harga cabang ${branch.name}. Pesan sekarang, ambil hari ini.`}
            </p>
            <div className="hero-cta">
              <button className="btn-primary" type="button" onClick={() => onNavigate('belanja')}>
                Mulai belanja
                <ArrowRight size={15} aria-hidden="true" />
              </button>
              <button className="text-link" type="button" onClick={() => onNavigate('promo')}>
                Lihat promo
                <ArrowRight size={14} aria-hidden="true" />
              </button>
            </div>
          </div>
          <div className="hero-media">
            <img
              src={HERO_IMAGE}
              alt="Rak buah dan sayuran segar di Fresh Swalayan"
              fetchPriority="high"
            />
          </div>
        </section>

        <div className="trust-row" aria-label="Layanan Fresh Swalayan">
          <span>
            <Truck size={13} aria-hidden="true" />
            Gratis ongkir min. {money(branch.freeShip)}
          </span>
          <span>
            <ShieldCheck size={13} aria-hidden="true" />
            Garansi segar hari ini
          </span>
          <span>
            <Clock size={13} aria-hidden="true" />
            Pesan, siap diambil hari ini
          </span>
        </div>

        <section className="section" aria-labelledby="cat-title">
          <div className="sec-head">
            <h2 id="cat-title">Kategori</h2>
          </div>
          <div className="cat-row">
            {CATEGORIES.map(({ key, label, Icon, promo }) => (
              <motion.button
                key={key}
                className={`cat${promo ? ' cat--promo' : ''}`}
                type="button"
                aria-label={key}
                onClick={() => (promo ? onNavigate('promo') : onCategory(key))}
                whileTap={tap}
                transition={quick}
              >
                <span className="cat-ico">
                  <Icon size={22} weight="duotone" aria-hidden="true" />
                </span>
                <span>{label}</span>
              </motion.button>
            ))}
          </div>
        </section>

        <section className="section" aria-labelledby="flash-title">
          <div className="flash-head">
            <h2 className="flash-title" id="flash-title">
              <span className="flash-bolt">
                <Zap size={13} aria-hidden="true" />
              </span>
              Harga Super
            </h2>
            <button className="text-link" type="button" onClick={() => onNavigate('promo')}>
              Semua promo
              <ArrowRight size={14} aria-hidden="true" />
            </button>
          </div>
          <div className="f-grid">
            {flashProducts.map((product) => (
              <FlashCard
                key={product.id}
                product={product}
                qty={qtyOf(product)}
                soldOut={availability[product.id] === false}
                onAdd={onAdd}
                onDec={onDec}
              />
            ))}
          </div>
        </section>

        <section className="section" aria-labelledby="branch-title">
          <div className="sec-head">
            <h2 id="branch-title">Stok cabang</h2>
            <button className="text-link" type="button" onClick={() => onCategory('Semua')}>
              Semua produk
              <ArrowRight size={14} aria-hidden="true" />
            </button>
          </div>
          <div className="p-grid">
            {branchProducts.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                qty={qtyOf(product)}
                soldOut={availability[product.id] === false}
                onAdd={onAdd}
                onDec={onDec}
              />
            ))}
          </div>
        </section>

        <section className="assurance" aria-label="Jaminan mutu">
          <span className="assurance-ico">
            <ShieldCheck size={19} aria-hidden="true" />
          </span>
          <div>
            <strong>Garansi 100% segar hari ini</strong>
            <p>
              Sayur dan buah dipilih dari petani lokal {branch.city}. Ganti baru jika tidak segar.
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}
