import { SealPercent, SquaresFour, type Icon as PhosphorIcon } from '@phosphor-icons/react';
import { motion } from 'framer-motion';
import { ArrowRight, Clock, Leaf, ShieldCheck, Truck, Zap } from 'lucide-react';
import type { Branch, Product } from '../data/seed';
import { HERO_IMAGE, PRODUCTS } from '../data/seed';
import { PRODUCT_CATEGORIES } from '../data/product-catalog';
import { PRODUCT_CATEGORY_ICONS } from '../lib/categoryIcons';
import { money } from '../lib/format';
import { quick, tap } from '../lib/motion';
import type { SessionMember } from '../lib/session';
import type { Fulfillment, Screen } from '../types';
import FlashCard from './FlashCard';
import MemberStrip from './MemberStrip';
import StaggeredProductGrid from './StaggeredProductGrid';

interface Category {
  key: string;
  label: string;
  Icon: PhosphorIcon;
  promo?: boolean;
}

const CATEGORIES: Category[] = [
  ...PRODUCT_CATEGORIES.map(({ code, name, label }) => ({
    key: name,
    label,
    Icon: PRODUCT_CATEGORY_ICONS[code],
  })),
  { key: 'Promo', label: 'Promo', Icon: SealPercent, promo: true },
  { key: 'Semua', label: 'Semua', Icon: SquaresFour },
];

interface HomeScreenProps {
  branch: Branch;
  fulfillment: Fulfillment;
  products?: readonly Product[];
  cart: Record<string, number>;
  availability: Record<string, boolean>;
  member: SessionMember | null;
  onAdd: (id: string) => void;
  onDec: (id: string) => void;
  onSelectProduct?: (product: Product) => void;
  onOpenMember: () => void;
  onOpenPoints?: () => void;
  onOpenVouchers?: () => void;
  onLogin: () => void;
  onNavigate: (screen: Screen) => void;
  onCategory: (category: string) => void;
}

export default function HomeScreen({
  branch,
  fulfillment,
  products = PRODUCTS,
  cart,
  availability,
  member,
  onAdd,
  onDec,
  onSelectProduct,
  onOpenMember,
  onOpenPoints,
  onOpenVouchers,
  onLogin,
  onNavigate,
  onCategory,
}: HomeScreenProps) {
  const flashProducts = products.filter((product) => product.jsm).slice(0, 4);
  const branchProducts = products.slice(4, 8);
  const qtyOf = (product: Product) => cart[product.id] ?? 0;

  return (
    <main className="app-main home-main">
      <div className="home-band">
        <div className="app-container">
          <MemberStrip
            member={member}
            onOpenMember={onOpenMember}
            onOpenPoints={onOpenPoints}
            onOpenVouchers={onOpenVouchers}
            onLogin={onLogin}
          />
        </div>
      </div>

      <div className="app-container">
        <section className="hero" aria-label="Sorotan belanja">
          <div className="hero-copy">
            <span className="eyebrow">
              <Leaf size={11} strokeWidth={1.75} aria-hidden="true" />
              Belanja dari cabang
            </span>
            <h1>Harga hemat untuk belanja harian.</h1>
            <p>
              {fulfillment === 'delivery'
                ? `Penuhi kebutuhan harian Anda dengan harga dari ${branch.name}. Gratis ongkir mulai ${money(branch.freeShip)}.`
                : `Penuhi kebutuhan harian Anda dengan harga dari ${branch.name}. Pesan untuk diambil di toko.`}
            </p>
            <div className="hero-cta">
              <motion.button
                className="btn-primary"
                type="button"
                onClick={() => onNavigate('belanja')}
                whileTap={tap}
                transition={quick}
              >
                Mulai belanja
                <ArrowRight size={15} strokeWidth={1.75} aria-hidden="true" />
              </motion.button>
              <motion.button
                className="text-link"
                type="button"
                onClick={() => onNavigate('promo')}
                whileTap={tap}
                transition={quick}
              >
                Lihat promo
                <ArrowRight size={14} strokeWidth={1.75} aria-hidden="true" />
              </motion.button>
            </div>
          </div>
          <div className="hero-media">
            <img
              src={HERO_IMAGE}
              alt="Suasana belanja dan area kasir di gerai Fresh Swalayan"
              width={1200}
              height={525}
              fetchPriority="high"
            />
          </div>
        </section>

        <div className="trust-row" aria-label="Layanan Fresh Swalayan">
          <span>
            <Truck size={13} strokeWidth={1.75} aria-hidden="true" />
            Gratis ongkir min. {money(branch.freeShip)}
          </span>
          <span>
            <ShieldCheck size={13} strokeWidth={1.75} aria-hidden="true" />
            Garansi segar hari ini
          </span>
          <span>
            <Clock size={13} strokeWidth={1.75} aria-hidden="true" />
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
                  <Icon size={24} weight="duotone" aria-hidden="true" />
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
                <Zap size={13} strokeWidth={1.75} aria-hidden="true" />
              </span>
              Harga Super Hari Ini
            </h2>
            <button className="text-link" type="button" onClick={() => onNavigate('promo')}>
              Semua promo
              <ArrowRight size={14} strokeWidth={1.75} aria-hidden="true" />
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
                onSelect={onSelectProduct}
              />
            ))}
          </div>
        </section>

        <section className="section" aria-labelledby="branch-title">
          <div className="sec-head">
            <h2 id="branch-title">Pilihan dari Cabang Anda</h2>
            <button className="text-link" type="button" onClick={() => onCategory('Semua')}>
              Semua produk
              <ArrowRight size={14} strokeWidth={1.75} aria-hidden="true" />
            </button>
          </div>
          <StaggeredProductGrid
            gridKey={branch.id}
            products={branchProducts}
            cart={cart}
            availability={availability}
            onAdd={onAdd}
            onDec={onDec}
            onSelectProduct={onSelectProduct}
            skeletonCount={4}
          />
        </section>

        <section className="assurance" aria-label="Jaminan mutu">
          <span className="assurance-ico">
            <ShieldCheck size={19} strokeWidth={1.75} aria-hidden="true" />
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
