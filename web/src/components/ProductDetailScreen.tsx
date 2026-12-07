import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  Coins,
  Minus,
  Package,
  Plus,
  ShieldCheck,
  ShoppingCart,
  Store,
  Tag,
  XCircle,
} from 'lucide-react';
import type { Branch, Product } from '../data/seed';
import { fetchProductBySlug } from '../lib/api';
import { discountPercent, money } from '../lib/format';
import { branchApiId } from '../lib/mapping';
import { quick, tap } from '../lib/motion';
import { BentoGrid, BentoTile } from './bento/BentoPrimitives';

interface ProductDetailScreenProps {
  product: Product | null;
  slug: string;
  branch: Branch;
  token: string;
  cartCount: number;
  cartQty: number;
  soldOut: boolean;
  isTebusOnly?: boolean;
  onAddQty: (id: string, qty: number) => void;
  onBack: () => void;
  onOpenCart: () => void;
  onBrowseCatalog: () => void;
}

interface RemoteEnrichment {
  description: string;
  stockQty: number;
  isAvailable: boolean;
}

export default function ProductDetailScreen({
  product,
  slug,
  branch,
  token,
  cartCount,
  cartQty,
  soldOut,
  isTebusOnly = false,
  onAddQty,
  onBack,
  onOpenCart,
  onBrowseCatalog,
}: ProductDetailScreenProps) {
  const [draftQty, setDraftQty] = useState(1);
  const [remote, setRemote] = useState<RemoteEnrichment | null>(null);

  useEffect(() => {
    if (!token || !slug) return;
    let active = true;
    fetchProductBySlug(token, product?.slug ?? slug, branchApiId(branch.id))
      .then((result) => {
        if (!active) return;
        setRemote({
          description: result.product.description.trim(),
          stockQty: result.product.stock_qty,
          isAvailable: result.product.is_available,
        });
      })
      .catch(() => {
        // Pertahankan deskripsi dan harga cabang lokal saat API detail belum tersedia.
      });
    return () => {
      active = false;
    };
  }, [token, slug, product?.slug, branch.id]);

  if (!product) {
    return (
      <div className="pd-page">
        <header className="pd-appbar">
          <div className="app-container pd-appbar-row">
            <button type="button" className="pd-icon-btn" onClick={onBack} aria-label="Kembali">
              <ArrowLeft size={19} strokeWidth={1.75} aria-hidden="true" />
            </button>
            <h1 className="pd-appbar-title">Detail Produk</h1>
            <button
              type="button"
              className="pd-icon-btn pd-cart-btn"
              onClick={onOpenCart}
              aria-label={`Buka keranjang, ${cartCount} item`}
            >
              <ShoppingCart size={18} strokeWidth={1.75} aria-hidden="true" />
              {cartCount > 0 ? <span className="pd-cart-badge tabular">{cartCount}</span> : null}
            </button>
          </div>
        </header>
        <main className="pd-main">
          <div className="app-container pd-shell">
            <section className="catalog-empty pd-not-found">
              <span className="catalog-empty-ico">
                <Package size={22} strokeWidth={1.75} aria-hidden="true" />
              </span>
              <h2>Produk tidak ditemukan</h2>
              <p>
                Produk yang Anda cari tidak tersedia atau tautan sudah berubah di {branch.name}.
              </p>
              <button type="button" className="btn-primary" onClick={onBrowseCatalog}>
                Lihat katalog produk
              </button>
            </section>
          </div>
        </main>
      </div>
    );
  }

  const effectiveSoldOut =
    soldOut || (remote !== null && (!remote.isAvailable || remote.stockQty <= 0));
  const isPromo = product.price < product.base;
  const pct = discountPercent(product);
  const saving = Math.max(0, product.base - product.price);
  const fullDescription =
    remote?.description && remote.description.length > 0 ? remote.description : product.description;
  const lineTotal = product.price * draftQty;
  const stockLabel = effectiveSoldOut
    ? `Stok Habis di ${branch.name}`
    : remote !== null && remote.stockQty > 0
      ? `Tersedia di ${branch.name} (${remote.stockQty} unit)`
      : `Tersedia di ${branch.name}`;

  const handleAddToCart = () => {
    if (effectiveSoldOut || isTebusOnly) return;
    onAddQty(product.id, draftQty);
    setDraftQty(1);
  };

  return (
    <div className="pd-page">
      <header className="pd-appbar">
        <div className="app-container pd-appbar-row">
          <button type="button" className="pd-icon-btn" onClick={onBack} aria-label="Kembali">
            <ArrowLeft size={19} strokeWidth={1.75} aria-hidden="true" />
          </button>
          <h1 className="pd-appbar-title">Detail Produk</h1>
          <button
            type="button"
            className="pd-icon-btn pd-cart-btn"
            onClick={onOpenCart}
            aria-label={`Buka keranjang, ${cartCount} item`}
          >
            <ShoppingCart size={18} strokeWidth={1.75} aria-hidden="true" />
            {cartCount > 0 ? <span className="pd-cart-badge tabular">{cartCount}</span> : null}
          </button>
        </div>
      </header>

      <main className="pd-main">
        <div className="pd-shell">
          <section className="pd-hero-media" aria-label={`Foto ${product.name}`}>
            <img src={product.img} alt={product.name} width={400} height={400} decoding="async" />
            {isPromo ? <span className="pd-disc-badge tabular">-{pct}%</span> : null}
            <div className="pd-cat-ribbon">
              <Tag size={12} strokeWidth={1.75} aria-hidden="true" />
              <span>{product.catLabel}</span>
              {product.jsm ? <span className="pd-ribbon-sep">· Promo Pilihan</span> : null}
              {isTebusOnly ? <span className="pd-ribbon-sep">· Tebus Murah Kasir</span> : null}
            </div>
          </section>

          <section className="pd-info-card" aria-labelledby="pd-product-name">
            <div className="pd-price-block">
              <div className="pd-price-row">
                <strong className={`pd-price tabular${isPromo ? ' is-promo' : ''}`}>
                  {money(product.price)}
                </strong>
                {isPromo ? <s className="pd-price-base tabular">{money(product.base)}</s> : null}
              </div>
              {isPromo ? (
                <span className="pd-saving-badge tabular">Hemat {money(saving)}</span>
              ) : null}
            </div>

            <h2 id="pd-product-name" className="pd-title">
              {product.name}
            </h2>

            <div className="pd-meta-row">
              <span className="pd-unit-chip">
                <Package size={13} strokeWidth={1.75} aria-hidden="true" />
                <span>{product.unit}</span>
              </span>
              <span className="pd-unit-chip">
                <Store size={13} strokeWidth={1.75} aria-hidden="true" />
                <span>
                  {branch.name} · {branch.hours}
                </span>
              </span>
            </div>

            <BentoGrid className="pdp-assurance-bento" ariaLabel="Informasi jaminan produk">
              <BentoTile tone={effectiveSoldOut ? 'promo' : 'fresh'} className="pdp-assurance-tile">
                <span className="pdp-assurance-head">
                  {effectiveSoldOut ? (
                    <XCircle size={12} strokeWidth={1.75} aria-hidden="true" />
                  ) : (
                    <CheckCircle2 size={12} strokeWidth={1.75} aria-hidden="true" />
                  )}
                  <span>Stok cabang</span>
                </span>
                <strong
                  className={`pdp-assurance-val tabular ${effectiveSoldOut ? 'pdp-assurance-val--promo' : 'pdp-assurance-val--fresh'}`}
                >
                  {effectiveSoldOut
                    ? 'Stok habis'
                    : remote !== null && remote.stockQty > 0
                      ? `${remote.stockQty} tersedia`
                      : 'Tersedia'}
                </strong>
              </BentoTile>

              <BentoTile tone="subtle" className="pdp-assurance-tile">
                <span className="pdp-assurance-head">
                  <Clock size={12} strokeWidth={1.75} aria-hidden="true" />
                  <span>Estimasi siap</span>
                </span>
                <strong className="pdp-assurance-val tabular">30–60 menit</strong>
              </BentoTile>

              <BentoTile tone="brand" className="pdp-assurance-tile">
                <span className="pdp-assurance-head">
                  <Coins size={12} strokeWidth={1.75} aria-hidden="true" />
                  <span>Fresh Poin</span>
                </span>
                <strong className="pdp-assurance-val pdp-assurance-val--brand bento-mono">
                  +{product.points} poin
                </strong>
              </BentoTile>
            </BentoGrid>

            <div
              className={`pd-stock-bar${effectiveSoldOut ? ' is-out' : ' is-available'}`}
              role="status"
            >
              {effectiveSoldOut ? (
                <XCircle size={16} strokeWidth={1.75} aria-hidden="true" />
              ) : (
                <CheckCircle2 size={16} strokeWidth={1.75} aria-hidden="true" />
              )}
              <div>
                <strong>{stockLabel}</strong>
                <small>
                  <Store size={11} strokeWidth={1.75} aria-hidden="true" />
                  <span>
                    {branch.city} · Buka {branch.hours}
                  </span>
                </small>
              </div>
            </div>

            {product.grosir ? (
              <div className="pd-grosir-note">
                <strong>Harga hemat pembelian banyak</strong>
                <span className="tabular">
                  Beli min. {product.grosir.qty} pcs · {money(product.grosir.price)}/pcs
                </span>
              </div>
            ) : null}

            {cartQty > 0 ? (
              <p className="pd-in-cart tabular">
                Saat ini ada <strong>{cartQty}</strong> unit di keranjang Anda.
              </p>
            ) : null}
          </section>

          <section className="pd-desc-card" aria-labelledby="pd-desc-title">
            <h3 id="pd-desc-title">Deskripsi produk</h3>
            <p className="pd-desc-text">{fullDescription}</p>

            <dl className="pd-spec-list">
              <div>
                <dt>Kategori</dt>
                <dd>{product.cat}</dd>
              </div>
              <div>
                <dt>Merek</dt>
                <dd>{product.brand}</dd>
              </div>
              <div>
                <dt>Satuan kemasan</dt>
                <dd>{product.unit}</dd>
              </div>
              <div>
                <dt>Kode produk</dt>
                <dd className="mono">{product.sku}</dd>
              </div>
            </dl>

            <div className="pd-guarantee">
              <ShieldCheck size={16} strokeWidth={1.75} aria-hidden="true" />
              <span>
                Jaminan mutu Fresh Swalayan: produk diperiksa tanggal kedaluwarsa dan kondisi
                kemasannya sebelum diserahkan kepada Anda.
              </span>
            </div>
          </section>
        </div>
      </main>

      <footer className="pd-sticky-bar">
        <div className="pd-sticky-inner">
          {isTebusOnly ? (
            <button type="button" className="btn-primary pd-add-btn" onClick={onBrowseCatalog}>
              Lengkapi Belanja untuk Tebus di Kasir
            </button>
          ) : (
            <>
              <div className="pd-stepper" role="group" aria-label={`Jumlah ${product.name}`}>
                <motion.button
                  type="button"
                  onClick={() => setDraftQty((current) => Math.max(1, current - 1))}
                  disabled={effectiveSoldOut || draftQty <= 1}
                  aria-label="Kurangi jumlah"
                  whileTap={tap}
                  transition={quick}
                >
                  <Minus size={15} strokeWidth={1.75} aria-hidden="true" />
                </motion.button>
                <span className="tabular">{draftQty}</span>
                <motion.button
                  type="button"
                  onClick={() => setDraftQty((current) => Math.min(99, current + 1))}
                  disabled={effectiveSoldOut || draftQty >= 99}
                  aria-label="Tambah jumlah"
                  whileTap={tap}
                  transition={quick}
                >
                  <Plus size={15} strokeWidth={1.75} aria-hidden="true" />
                </motion.button>
              </div>

              <motion.button
                type="button"
                className="btn-primary pd-add-btn"
                disabled={effectiveSoldOut}
                onClick={handleAddToCart}
                whileTap={tap}
                transition={quick}
              >
                {effectiveSoldOut ? (
                  <span>Stok Habis</span>
                ) : (
                  <>
                    <span>Tambah ke Keranjang</span>
                    <span className="pd-add-total tabular">{money(lineTotal)}</span>
                  </>
                )}
              </motion.button>
            </>
          )}
        </div>
      </footer>
    </div>
  );
}
