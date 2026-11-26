import { useState, type FormEvent } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Clock,
  Fish,
  Heart,
  Leaf,
  Milk,
  Percent,
  ScanLine,
  Search,
  ShieldCheck,
  ShoppingBasket,
  Timer,
  Truck,
  Wheat,
  Zap,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { Branch, Product } from '../data/seed';
import { HERO_IMAGE, PRODUCTS } from '../data/seed';
import { money } from '../lib/format';
import { quick, tap } from '../lib/motion';
import type { SessionMember } from '../lib/session';
import type { Fulfillment, Screen } from '../types';
import FlashCard from './FlashCard';
import MemberStrip from './MemberStrip';
import ProductCard from './ProductCard';

const CATEGORIES: Array<{ key: string; label: string; Icon: LucideIcon; promo?: boolean }> = [
  { key: 'Sayur & Buah', label: 'Sayur', Icon: Leaf },
  { key: 'Sembako', label: 'Sembako', Icon: Wheat },
  { key: 'Daging & Ikan', label: 'Daging', Icon: Fish },
  { key: 'Susu & Sarapan', label: 'Susu', Icon: Milk },
  { key: 'Kebutuhan Harian', label: 'Harian', Icon: ShoppingBasket },
  { key: 'Promo JSM', label: 'Promo', Icon: Percent, promo: true },
];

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
  onNavigate: (screen: Screen) => void;
  onSearch: (query: string) => void;
  onToast: (message: string) => void;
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
  onNavigate,
  onSearch,
  onToast,
}: HomeScreenProps) {
  const [query, setQuery] = useState('');
  const flashProducts = PRODUCTS.filter((product) => product.jsm).slice(0, 4);
  const bestOffers = PRODUCTS.slice(4, 8);
  const qtyOf = (product: Product) => cart[product.id] ?? 0;

  const submitSearch = (event: FormEvent) => {
    event.preventDefault();
    const term = query.trim();
    if (!term) {
      onToast('Ketik nama produk untuk mencari.');
      return;
    }
    onSearch(term);
  };

  return (
    <main className="app-main">
      <div className="app-container">
        <form className="home-search" role="search" onSubmit={submitSearch}>
          <div className="search-box">
            <Search size={16} className="search-ico" aria-hidden="true" />
            <input
              type="search"
              placeholder="Cari beras, sayur, susu…"
              aria-label="Cari produk"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </div>
          <motion.button
            className="scan-btn"
            type="button"
            onClick={() => onToast('Scan barcode belum tersedia di PoC web.')}
            aria-label="Scan barcode"
            title="Scan barcode"
            whileTap={tap}
            transition={quick}
          >
            <ScanLine size={18} aria-hidden="true" />
          </motion.button>
          <motion.button
            className="fav-btn"
            type="button"
            onClick={() => onNavigate('belanja')}
            aria-label="Buka belanja favorit"
            title="Belanja favorit"
            whileTap={tap}
            transition={quick}
          >
            <Heart size={18} aria-hidden="true" />
          </motion.button>
        </form>

        <MemberStrip member={member} onOpenMember={onOpenMember} onLogin={onLogin} />

        <section className="hero" aria-label="Sorotan belanja">
          <div className="hero-copy">
            <span className="eyebrow">
              <Leaf size={11} aria-hidden="true" />
              Festival Segar · 20–22 November
            </span>
            <h1>Harga akhir pekan untuk belanja harian.</h1>
            <p>
              {fulfillment === 'delivery'
                ? `Diskon hingga 22% dan gratis ongkir min. ${money(branch.freeShip)} di ${branch.name}, ${branch.city}.`
                : `Diskon hingga 22%. Pesan sekarang dan ambil hari ini di ${branch.name}, ${branch.city}.`}
            </p>
            <div className="hero-cta">
              <button className="btn-primary" type="button" onClick={() => onNavigate('belanja')}>
                Mulai belanja
                <ArrowRight size={15} aria-hidden="true" />
              </button>
              <button className="text-link" type="button" onClick={() => onNavigate('promo')}>
                Lihat promo JSM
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
            <button className="text-link" type="button" onClick={() => onNavigate('belanja')}>
              Semua produk
              <ArrowRight size={14} aria-hidden="true" />
            </button>
          </div>
          <div className="cat-row">
            {CATEGORIES.map(({ key, label, Icon, promo }) => (
              <motion.button
                key={key}
                className={`cat${promo ? ' cat--promo' : ''}`}
                type="button"
                aria-label={key}
                onClick={() => onNavigate(promo ? 'promo' : 'belanja')}
                whileTap={tap}
                transition={quick}
              >
                <span className="cat-ico">
                  <Icon size={17} aria-hidden="true" />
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
            <span className="countdown">
              <Timer size={11} aria-hidden="true" />
              Berakhir <b className="tabular">21.00</b> WIB
            </span>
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

        <section className="section" aria-labelledby="promo-title">
          <div className="sec-head">
            <h2 id="promo-title">Promo akhir pekan</h2>
            <button className="text-link" type="button" onClick={() => onNavigate('promo')}>
              Lihat semua
              <ArrowRight size={14} aria-hidden="true" />
            </button>
          </div>
          <div className="promo-row">
            {flashProducts.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                qty={qtyOf(product)}
                soldOut={availability[product.id] === false}
                onAdd={onAdd}
                onDec={onDec}
                showLabelBar
                showTier
              />
            ))}
          </div>
        </section>

        <section className="section" aria-labelledby="all-title">
          <div className="sec-head">
            <h2 id="all-title">Penawaran terbaik</h2>
            <button className="text-link" type="button" onClick={() => onNavigate('belanja')}>
              Semua produk
              <ArrowRight size={14} aria-hidden="true" />
            </button>
          </div>
          <div className="p-grid">
            {bestOffers.map((product) => (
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
