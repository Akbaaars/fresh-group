import { motion } from 'framer-motion';
import {
  Basket,
  Bread,
  Carrot,
  Fish,
  Grains,
  SealPercent,
  type Icon as PhosphorIcon,
} from '@phosphor-icons/react';
import { ArrowRight, Clock, Leaf, ShieldCheck, Truck, Zap } from 'lucide-react';
import type { Branch, Product } from '../data/seed';
import { HERO_IMAGE, PRODUCTS } from '../data/seed';
import { money } from '../lib/format';
import { quick, tap } from '../lib/motion';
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
  onNavigate,
  onCategory,
}: HomeScreenProps) {
  const flashProducts = PRODUCTS.filter((product) => product.jsm).slice(0, 4);
  const branchProducts = PRODUCTS.slice(4, 8);
  const qtyOf = (product: Product) => cart[product.id] ?? 0;

  return (
    <main className="app-main home-main">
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
