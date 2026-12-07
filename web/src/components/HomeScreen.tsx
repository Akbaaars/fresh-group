import { useEffect, useState } from 'react';
import { type Icon as PhosphorIcon } from '@phosphor-icons/react';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Award,
  Clock,
  Gift,
  Leaf,
  QrCode,
  Repeat,
  ShieldCheck,
  Ticket,
  Truck,
  Zap,
} from 'lucide-react';
import type { Branch, Product } from '../data/seed';
import { PRODUCTS, VOUCHERS } from '../data/seed';
import { PRODUCT_CATEGORIES } from '../data/product-catalog';
import { PRODUCT_CATEGORY_ICONS } from '../lib/categoryIcons';
import { discountPercent, money } from '../lib/format';
import { quick, tap } from '../lib/motion';
import { memberTierLabel, type SessionMember } from '../lib/session';
import type { Fulfillment, Screen } from '../types';
import { BentoGrid, BentoTile } from './bento/BentoPrimitives';
import type { PromoTab } from './PromoScreen';
import StaggeredProductGrid from './StaggeredProductGrid';

interface OfficialCategory {
  key: string;
  label: string;
  subtitle: string;
  Icon: PhosphorIcon;
  spotlight?: boolean;
}

const SPOTLIGHT_DESCRIPTIONS: Record<string, string> = {
  Sembako: 'Beras, minyak & gula',
  'Buah Segar': 'Dipilih segar setiap pagi',
};

const OFFICIAL_CATEGORIES: OfficialCategory[] = PRODUCT_CATEGORIES.map(({ code, name, label }) => ({
  key: name,
  label,
  subtitle: SPOTLIGHT_DESCRIPTIONS[label] ?? 'Pilihan harian',
  Icon: PRODUCT_CATEGORY_ICONS[code],
  spotlight: label === 'Sembako' || label === 'Buah Segar',
}));

function formatEndOfDayRemaining(): string {
  const now = new Date();
  const end = new Date(now);
  end.setHours(23, 59, 59, 999);
  const diffSec = Math.max(0, Math.floor((end.getTime() - now.getTime()) / 1000));
  const h = String(Math.floor(diffSec / 3600)).padStart(2, '0');
  const m = String(Math.floor((diffSec % 3600) / 60)).padStart(2, '0');
  const s = String(diffSec % 60).padStart(2, '0');
  return `${h}:${m}:${s}`;
}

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
  onOpenPromoTab?: (tab: PromoTab) => void;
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
  onOpenPromoTab,
  onCategory,
}: HomeScreenProps) {
  const [remainingTime, setRemainingTime] = useState(formatEndOfDayRemaining);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setRemainingTime(formatEndOfDayRemaining());
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const flashProducts = products.filter((product) => product.jsm).slice(0, 4);
  const promoProducts = products.filter((product) => product.price < product.base);
  const maxDiscount =
    promoProducts.length > 0 ? Math.max(...promoProducts.map(discountPercent)) : 0;
  const branchProducts = products.slice(0, 8);

  const spotlightCats = OFFICIAL_CATEGORIES.filter((cat) => cat.spotlight);
  const compactCats = OFFICIAL_CATEGORIES.filter((cat) => !cat.spotlight);

  const openPromoSection = (tab: PromoTab) => {
    if (onOpenPromoTab) {
      onOpenPromoTab(tab);
      return;
    }
    onNavigate('promo');
  };

  const isGold = memberTierLabel(member?.tier) === 'Gold';
  const tierLabel = isGold ? 'Priority Gold' : 'Member Silver';

  return (
    <main className="app-main home-main">
      <div className="home-band">
        <div className="app-container">
          <BentoGrid className="home-loyalty-bento" ariaLabel="Loyalitas dan aksi cepat">
            <BentoTile tone="fresh" highlight sheen className="home-loyalty-main">
              <div className="home-loyalty-left">
                <div className="home-loyalty-top">
                  <span className={`home-tier-badge${isGold ? '' : ' home-tier-badge--silver'}`}>
                    <Award size={12} strokeWidth={1.75} aria-hidden="true" />
                    <span>{member ? tierLabel : 'Member Fresh'}</span>
                  </span>
                  {member ? (
                    <button
                      type="button"
                      className="text-link"
                      onClick={onOpenPoints ?? onOpenMember}
                      aria-label="Lihat riwayat Fresh Poin"
                    >
                      Riwayat
                    </button>
                  ) : null}
                </div>

                {member ? (
                  <div className="home-loyalty-points">
                    <span className="home-loyalty-label">Saldo Fresh Poin Anda</span>
                    <div>
                      <span className="home-loyalty-value">
                        {member.points.toLocaleString('id-ID')}
                      </span>
                      <span className="home-loyalty-unit">poin</span>
                    </div>
                    <span className="home-loyalty-sub">
                      {fulfillment === 'delivery'
                        ? `Gratis ongkir mulai ${money(branch.freeShip)} di ${branch.name}`
                        : `Ambil langsung di ${branch.name} tanpa antre`}
                    </span>
                  </div>
                ) : (
                  <div className="home-loyalty-points">
                    <span className="home-loyalty-label">Kartu member digital</span>
                    <strong className="home-quick-title">Kumpulkan poin di setiap belanja</strong>
                    <span className="home-loyalty-sub">
                      Masuk untuk melihat poin, voucher aktif, dan QR kasir Anda.
                    </span>
                  </div>
                )}
              </div>

              <div className="home-loyalty-actions">
                <motion.button
                  type="button"
                  className="home-qr-btn"
                  onClick={member ? onOpenMember : onLogin}
                  whileTap={tap}
                  transition={quick}
                >
                  <QrCode size={15} strokeWidth={1.75} aria-hidden="true" />
                  <span>{member ? 'QR Member' : 'Masuk akun'}</span>
                </motion.button>
              </div>
            </BentoTile>

            <BentoTile
              tone="brand"
              highlight
              className="home-quick-tile"
              onClick={onOpenVouchers ?? (() => openPromoSection('voucher'))}
              ariaLabel="Buka voucher aktif Anda"
            >
              <div className="home-quick-head">
                <span className="home-quick-ico home-quick-ico--brand">
                  <Ticket size={15} strokeWidth={1.75} aria-hidden="true" />
                </span>
                <ArrowRight size={14} strokeWidth={1.75} aria-hidden="true" />
              </div>
              <div>
                <h2 className="home-quick-title">Voucher aktif</h2>
                <span className="home-quick-meta home-quick-meta--brand tabular">
                  {VOUCHERS.length} siap dipakai
                </span>
              </div>
            </BentoTile>

            <BentoTile
              tone="fresh"
              className="home-quick-tile"
              onClick={() => onNavigate('belanja')}
              ariaLabel="Buka belanja rutin di cabang aktif"
            >
              <div className="home-quick-head">
                <span className="home-quick-ico home-quick-ico--fresh">
                  <Repeat size={15} strokeWidth={1.75} aria-hidden="true" />
                </span>
                <ArrowRight size={14} strokeWidth={1.75} aria-hidden="true" />
              </div>
              <div>
                <h2 className="home-quick-title">Belanja rutin</h2>
                <span className="home-quick-meta home-quick-meta--fresh">
                  Pesan ulang kebutuhan
                </span>
              </div>
            </BentoTile>
          </BentoGrid>
        </div>
      </div>

      <div className="app-container">
        <section className="section" aria-label="Sorotan promo cabang">
          <BentoGrid className="home-promo-bento" ariaLabel="Penawaran hari ini">
            <BentoTile
              tone="promo"
              highlight
              className="home-promo-hero"
              onClick={() => openPromoSection('special')}
              ariaLabel="Buka Harga super hari ini"
            >
              <div className="home-promo-hero-head">
                <span className="home-promo-pill">
                  <Zap size={11} strokeWidth={1.75} aria-hidden="true" />
                  <span>Harga super hari ini</span>
                </span>
                <span className="home-promo-timer" aria-label={`Berakhir dalam ${remainingTime}`}>
                  <Clock size={11} strokeWidth={1.75} aria-hidden="true" />
                  <span>{remainingTime}</span>
                </span>
              </div>

              <div>
                <h1 className="home-promo-hero-title">
                  Hemat hingga {maxDiscount}% di {branch.name}
                </h1>
                <p className="home-promo-hero-sub">
                  {promoProducts.length} produk kebutuhan harian dengan harga spesial hari ini.
                </p>
              </div>

              <div className="home-promo-thumb-row">
                <div className="home-promo-thumbs" aria-hidden="true">
                  {flashProducts.slice(0, 3).map((item) => (
                    <img
                      key={item.id}
                      className="home-promo-thumb"
                      src={item.img}
                      alt=""
                      width={34}
                      height={34}
                      loading="eager"
                    />
                  ))}
                </div>
                <span className="home-promo-cta">
                  <span>Lihat promo</span>
                  <ArrowRight size={13} strokeWidth={1.75} aria-hidden="true" />
                </span>
              </div>
            </BentoTile>

            <BentoTile
              tone="brand"
              className="home-promo-subtile"
              onClick={() => openPromoSection('tebus')}
              ariaLabel="Buka promo Tebus murah"
            >
              <span className="home-promo-subtile-tag home-promo-subtile-tag--brand">
                <Gift size={13} strokeWidth={1.75} aria-hidden="true" />
                <span>Tebus murah</span>
              </span>
              <div>
                <h3>Harga spesial kasir</h3>
                <p className="tabular">Mulai belanja {money(branch.tebusMin)}</p>
              </div>
            </BentoTile>

            <BentoTile
              tone="fresh"
              className="home-promo-subtile"
              onClick={() => onCategory('Buah Segar')}
              ariaLabel="Buka kategori Buah Segar dan sayur"
            >
              <span className="home-promo-subtile-tag home-promo-subtile-tag--fresh">
                <Leaf size={13} strokeWidth={1.75} aria-hidden="true" />
                <span>Produk segar</span>
              </span>
              <div>
                <h3>Buah & sayur segar</h3>
                <p>Dipetik dan diseleksi hari ini</p>
              </div>
            </BentoTile>
          </BentoGrid>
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
            Siap diambil dalam 30–60 menit
          </span>
        </div>

        <section className="section" aria-labelledby="cat-title">
          <div className="sec-head">
            <h2 id="cat-title">Kategori belanja</h2>
            <button className="text-link" type="button" onClick={() => onCategory('Semua')}>
              Semua produk
              <ArrowRight size={14} strokeWidth={1.75} aria-hidden="true" />
            </button>
          </div>

          <div className="home-cat-bento">
            <div className="home-cat-spotlight">
              {spotlightCats.map(({ key, label, subtitle, Icon }) => (
                <BentoTile
                  key={key}
                  className="home-cat-tile home-cat-tile--spot"
                  onClick={() => onCategory(key)}
                  ariaLabel={`Kategori ${key}`}
                >
                  <span className="home-cat-ico">
                    <Icon size={22} weight="duotone" aria-hidden="true" />
                  </span>
                  <div>
                    <span className="home-cat-name">{label}</span>
                    <span className="home-cat-desc">{subtitle}</span>
                  </div>
                </BentoTile>
              ))}
            </div>

            <div className="home-cat-compact">
              {compactCats.map(({ key, label, Icon }) => (
                <BentoTile
                  key={key}
                  className="home-cat-tile"
                  onClick={() => onCategory(key)}
                  ariaLabel={`Kategori ${key}`}
                >
                  <span className="home-cat-ico">
                    <Icon size={20} weight="duotone" aria-hidden="true" />
                  </span>
                  <span className="home-cat-name">{label}</span>
                </BentoTile>
              ))}
            </div>

            <div className="home-cat-desktop">
              {OFFICIAL_CATEGORIES.map(({ key, label, Icon }) => (
                <BentoTile
                  key={key}
                  className="home-cat-tile"
                  onClick={() => onCategory(key)}
                  ariaLabel={`Kategori ${key}`}
                >
                  <span className="home-cat-ico">
                    <Icon size={22} weight="duotone" aria-hidden="true" />
                  </span>
                  <span className="home-cat-name">{label}</span>
                </BentoTile>
              ))}
            </div>
          </div>
        </section>

        <section className="section" aria-labelledby="flash-title">
          <div className="flash-head">
            <h2 className="flash-title" id="flash-title">
              <span className="flash-bolt">
                <Zap size={13} strokeWidth={1.75} aria-hidden="true" />
              </span>
              Harga super hari ini
            </h2>
            <button className="text-link" type="button" onClick={() => openPromoSection('special')}>
              Semua promo
              <ArrowRight size={14} strokeWidth={1.75} aria-hidden="true" />
            </button>
          </div>
          <StaggeredProductGrid
            gridKey={`${branch.id}:home-flash`}
            products={flashProducts}
            cart={cart}
            availability={availability}
            onAdd={onAdd}
            onDec={onDec}
            onSelectProduct={onSelectProduct}
            skeletonCount={4}
          />
        </section>

        <section className="section" aria-labelledby="branch-title">
          <div className="sec-head">
            <h2 id="branch-title">Pilihan dari cabang Anda</h2>
            <button className="text-link" type="button" onClick={() => onCategory('Semua')}>
              Lihat semua
              <ArrowRight size={14} strokeWidth={1.75} aria-hidden="true" />
            </button>
          </div>
          <StaggeredProductGrid
            gridKey={`${branch.id}:home-branch`}
            products={branchProducts}
            cart={cart}
            availability={availability}
            onAdd={onAdd}
            onDec={onDec}
            onSelectProduct={onSelectProduct}
            skeletonCount={8}
          />
        </section>

        <section className="assurance" aria-label="Jaminan mutu">
          <span className="assurance-ico">
            <ShieldCheck size={19} strokeWidth={1.75} aria-hidden="true" />
          </span>
          <div>
            <strong>Garansi 100% segar hari ini</strong>
            <p>
              Sayur dan buah dipilih setiap pagi di cabang {branch.city}. Ganti baru jika tidak
              segar.
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}
