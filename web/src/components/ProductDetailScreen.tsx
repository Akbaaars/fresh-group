import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  CheckCircle2,
  Coins,
  Heart,
  Minus,
  Package,
  Plus,
  Share2,
  ShieldCheck,
  ShoppingCart,
  Store,
  Tag,
  Truck,
  XCircle,
} from 'lucide-react';
import type { Branch, Product } from '../data/seed';
import {
  ApiError,
  apiErrorMessage,
  fetchProductBySlug,
  fetchPublicProductBySlug,
} from '../lib/api';
import { discountPercent, money } from '../lib/format';
import { useCaptureFlyOrigin } from '../lib/flyToCart';
import { branchApiId, productFromApi } from '../lib/mapping';
import { quick, tap } from '../lib/motion';
import '../styles/commerce-wave3.css';

interface ProductDetailScreenProps {
  product: Product | null;
  slug: string;
  branch: Branch;
  token: string | null;
  cartCount: number;
  cartQty: number;
  soldOut: boolean;
  isTebusOnly?: boolean;
  isSaved?: boolean;
  relatedProducts?: readonly Product[];
  onSelectProduct?: (product: Product) => void;
  onToggleSave?: (product: Product) => void;
  onAddQty: (id: string, qty: number) => void;
  onBack: () => void;
  onOpenCart: () => void;
  onBrowseCatalog: () => void;
}

interface RemoteEnrichment {
  product: Product;
  description: string;
  stockQty: number;
  isAvailable: boolean;
  isTebusMurah: boolean;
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
  isSaved = false,
  relatedProducts = [],
  onSelectProduct,
  onToggleSave,
  onAddQty,
  onBack,
  onOpenCart,
  onBrowseCatalog,
}: ProductDetailScreenProps) {
  const captureFlyOrigin = useCaptureFlyOrigin();
  const syncKey = `${slug}:${cartQty}`;
  const defaultDraftQty = cartQty > 0 ? cartQty : 1;
  const [draftState, setDraftState] = useState<{ key: string; qty: number }>(() => ({
    key: syncKey,
    qty: defaultDraftQty,
  }));
  const draftQty = draftState.key === syncKey ? draftState.qty : defaultDraftQty;
  const setDraftQty = (updater: number | ((current: number) => number)) => {
    setDraftState((prev) => {
      const baseQty = prev.key === syncKey ? prev.qty : defaultDraftQty;
      const nextQty = typeof updater === 'function' ? updater(baseQty) : updater;
      return { key: syncKey, qty: nextQty };
    });
  };
  const [scrolled, setScrolled] = useState(false);
  const [remote, setRemote] = useState<RemoteEnrichment | null>(null);
  const [loading, setLoading] = useState(!product && Boolean(slug));
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [shareNote, setShareNote] = useState<string | null>(null);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 36);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!slug) return;
    let active = true;
    const load = async () => {
      if (!product) setLoading(true);
      setError(null);
      try {
        const targetSlug = product?.slug ?? slug;
        const apiBranchId = branchApiId(branch.id);
        const result = token
          ? await fetchProductBySlug(token, targetSlug, apiBranchId)
          : await fetchPublicProductBySlug(targetSlug, apiBranchId);
        if (!active) return;
        setRemote({
          product: productFromApi(result.product),
          description: result.product.description.trim(),
          stockQty: result.product.stock_qty,
          isAvailable: result.product.is_available,
          isTebusMurah: result.product.is_tebus_murah,
        });
      } catch (cause) {
        if (!active) return;
        if (cause instanceof ApiError && cause.status === 404) {
          setError(null);
        } else {
          setError(apiErrorMessage(cause));
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, [token, slug, product, branch.id, reloadKey]);

  useEffect(() => {
    if (!shareNote) return;
    const timer = window.setTimeout(() => setShareNote(null), 2400);
    return () => window.clearTimeout(timer);
  }, [shareNote]);

  const resolvedProduct = remote?.product ?? product;
  const effectiveIsTebus = isTebusOnly || Boolean(remote?.isTebusMurah);

  const handleShareProduct = async (name: string) => {
    const shareUrl = window.location.href;
    const shareData = {
      title: `${name} · Fresh Swalayan`,
      text: `Lihat ${name} di Fresh Swalayan (${branch.name})`,
      url: shareUrl,
    };
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share(shareData);
        return;
      } catch {
        // Fallback to clipboard copy below
      }
    }
    try {
      await navigator.clipboard.writeText(shareUrl);
      setShareNote('Tautan produk berhasil disalin');
    } catch {
      setShareNote('Siap dibagikan dari bilah alamat browser');
    }
  };

  if (!resolvedProduct) {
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
            {loading ? (
              <div role="status" aria-label="Memuat detail produk">
                <div className="sk pd-sk-media" aria-hidden="true" />
                <div className="pd-sk-card" aria-hidden="true">
                  <span className="sk sk-line sk-w-40" />
                  <span className="sk sk-line sk-w-90" />
                  <span className="sk sk-line sk-w-70" />
                </div>
              </div>
            ) : error ? (
              <section className="fapi-error-card" role="alert">
                <h3>Detail produk belum dapat dimuat</h3>
                <p>{error}</p>
                <button
                  type="button"
                  className="btn-primary"
                  onClick={() => setReloadKey((current) => current + 1)}
                >
                  Muat ulang
                </button>
              </section>
            ) : (
              <section className="fbrand-empty pd-not-found">
                <img
                  src="/assets/empty/staff-fresh-empty.webp"
                  alt="Produk tidak ditemukan"
                  className="fbrand-empty-img"
                  width={148}
                  height={148}
                  decoding="async"
                />
                <h3>Produk tidak ditemukan</h3>
                <p>
                  Produk yang Anda cari tidak tersedia atau tautan sudah berubah di {branch.name}.
                </p>
                <button type="button" className="btn-primary" onClick={onBrowseCatalog}>
                  Lihat katalog produk
                </button>
              </section>
            )}
          </div>
        </main>
      </div>
    );
  }

  const activeProduct = resolvedProduct;
  const effectiveSoldOut =
    soldOut ||
    (remote !== null ? !remote.isAvailable || remote.stockQty <= 0 : activeProduct.soldOut);
  const isPromo = activeProduct.price < activeProduct.base;
  const pct = discountPercent(activeProduct);
  const saving = Math.max(0, activeProduct.base - activeProduct.price);
  const fullDescription =
    remote?.description && remote.description.length > 0
      ? remote.description
      : activeProduct.description;
  const minStepperQty = cartQty > 0 ? cartQty : 1;
  const qtyDelta = cartQty > 0 ? Math.max(0, draftQty - cartQty) : draftQty;
  const lineTotal = activeProduct.price * (qtyDelta > 0 ? qtyDelta : draftQty);

  const handleAddToCart = (triggerEl: HTMLElement | null) => {
    if (effectiveSoldOut || effectiveIsTebus) return;
    if (cartQty > 0 && qtyDelta === 0) {
      onOpenCart();
      return;
    }
    captureFlyOrigin(activeProduct.id, triggerEl, activeProduct.img);
    onAddQty(activeProduct.id, qtyDelta > 0 ? qtyDelta : draftQty);
    if (cartQty === 0) {
      setDraftQty(1);
    }
  };

  return (
    <div className="pd-page">
      <header className={`pd-sticky-topbar${scrolled ? ' is-solid' : ''}`}>
        <div className="pd-sticky-topbar-inner">
          <div className="pd-sticky-topbar-left">
            <button
              type="button"
              className="pd-float-circle-btn"
              onClick={onBack}
              aria-label="Kembali"
            >
              <ArrowLeft size={19} strokeWidth={1.75} aria-hidden="true" />
            </button>
            <span className="pd-sticky-topbar-title">{activeProduct.name}</span>
          </div>
          <div className="pd-floating-right">
            <button
              type="button"
              className="pd-float-circle-btn"
              onClick={() => void handleShareProduct(activeProduct.name)}
              aria-label={`Bagikan ${activeProduct.name}`}
            >
              <Share2 size={18} strokeWidth={1.75} aria-hidden="true" />
            </button>
            <button
              type="button"
              className="pd-float-circle-btn pd-cart-btn"
              onClick={onOpenCart}
              aria-label={`Buka keranjang, ${cartCount} item`}
            >
              <ShoppingCart size={18} strokeWidth={1.75} aria-hidden="true" />
              {cartCount > 0 ? <span className="pd-cart-badge tabular">{cartCount}</span> : null}
            </button>
          </div>
        </div>
      </header>

      {shareNote ? (
        <div className="pd-share-pill pd-share-pill--top" role="status">
          {shareNote}
        </div>
      ) : null}

      <main className="pd-main">
        <div className="pd-shell">
          <div className="pd-layout-grid">
            <div className="pd-media-col">
              <section className="pd-hero-media" aria-label={`Foto ${activeProduct.name}`}>
                <img
                  src={activeProduct.img}
                  alt={activeProduct.name}
                  width={400}
                  height={400}
                  loading="eager"
                  fetchPriority="high"
                  decoding="async"
                />
                {isPromo ? <span className="pd-disc-badge tabular">-{pct}%</span> : null}
                <div className="pd-cat-ribbon">
                  <Tag size={12} strokeWidth={1.75} aria-hidden="true" />
                  <span>{activeProduct.catLabel}</span>
                  {activeProduct.jsm ? (
                    <span className="pd-ribbon-sep">· Promo Pilihan</span>
                  ) : null}
                  {effectiveIsTebus ? (
                    <span className="pd-ribbon-sep">· Tebus Murah Kasir</span>
                  ) : null}
                </div>
              </section>
            </div>

            <div className="pd-detail-col">
              <section className="pd-info-card" aria-labelledby="pd-product-name">
                <div className="pd-price-block">
                  <div className="pd-price-row">
                    <strong className={`pd-price tabular${isPromo ? ' is-promo' : ''}`}>
                      {money(activeProduct.price)}
                    </strong>
                    {isPromo ? (
                      <s className="pd-price-base tabular">{money(activeProduct.base)}</s>
                    ) : null}
                  </div>
                  {isPromo ? (
                    <span className="pd-saving-badge tabular">Hemat {money(saving)}</span>
                  ) : null}
                </div>

                <div className="pd-title-row">
                  <h2 id="pd-product-name" className="pd-title">
                    {activeProduct.name}
                  </h2>
                  {onToggleSave ? (
                    <motion.button
                      type="button"
                      className={`pd-icon-btn pd-fav-btn pd-title-fav${isSaved ? ' is-saved' : ''}`}
                      onClick={() => onToggleSave(activeProduct)}
                      aria-label={
                        isSaved
                          ? `Hapus ${activeProduct.name} dari produk disimpan`
                          : `Simpan ${activeProduct.name}`
                      }
                      aria-pressed={isSaved}
                      whileTap={{ scale: 0.9 }}
                      transition={quick}
                    >
                      <Heart
                        size={19}
                        strokeWidth={1.75}
                        fill={isSaved ? 'currentColor' : 'none'}
                        aria-hidden="true"
                      />
                    </motion.button>
                  ) : null}
                </div>

                <div className="pd-meta-row">
                  <span className="pd-unit-chip">
                    <Package size={13} strokeWidth={1.75} aria-hidden="true" />
                    <span>{activeProduct.unit}</span>
                  </span>
                  <span className="pd-unit-chip">
                    <Store size={13} strokeWidth={1.75} aria-hidden="true" />
                    <span>
                      {branch.name} · {branch.hours}
                    </span>
                  </span>
                  <span className={`pd-stock-pill tabular-num${effectiveSoldOut ? ' is-out' : ''}`}>
                    {effectiveSoldOut ? (
                      <XCircle size={13} strokeWidth={1.75} aria-hidden="true" />
                    ) : (
                      <CheckCircle2 size={13} strokeWidth={1.75} aria-hidden="true" />
                    )}
                    <span>
                      {effectiveSoldOut
                        ? 'Stok habis'
                        : remote !== null && remote.stockQty > 0
                          ? `${remote.stockQty} tersedia`
                          : 'Tersedia di gerai'}
                    </span>
                  </span>
                  <span className="pd-points-chip tabular-num">
                    <Coins size={13} strokeWidth={1.75} aria-hidden="true" />
                    <span>+{activeProduct.points.toLocaleString('id-ID')} Fresh Poin</span>
                  </span>
                </div>

                {isPromo || effectiveIsTebus || activeProduct.grosir ? (
                  <div
                    className="pd-promo-callout"
                    role="region"
                    aria-label="Promo dan harga grosir produk ini"
                  >
                    <div className="pd-promo-callout-head">
                      <Tag size={15} strokeWidth={1.75} aria-hidden="true" />
                      <strong>
                        {effectiveIsTebus
                          ? 'Tebus Murah Spesial'
                          : isPromo
                            ? 'Promo & Harga Hemat'
                            : 'Harga Hemat Pembelian Banyak'}
                      </strong>
                    </div>
                    <p className="pd-promo-callout-desc">
                      {effectiveIsTebus
                        ? `Tebus Murah spesial ${money(activeProduct.price)} dengan minimal belanja ${money(branch.tebusMin)}.`
                        : isPromo
                          ? `Diskon langsung ${pct}% (hemat ${money(saving)} per ${activeProduct.unit}) di ${branch.name}.`
                          : activeProduct.grosir
                            ? `Beli min. ${activeProduct.grosir.qty} pcs menjadi ${money(activeProduct.grosir.price)}/pcs.`
                            : ''}
                    </p>
                    {(effectiveIsTebus || isPromo) && activeProduct.grosir ? (
                      <p className="pd-promo-grosir-line tabular-num">
                        Harga grosir: min. {activeProduct.grosir.qty} pcs ·{' '}
                        {money(activeProduct.grosir.price)}/pcs
                      </p>
                    ) : null}
                  </div>
                ) : null}

                <div className="pd-shipping-card" role="region" aria-label="Informasi pengiriman">
                  <Truck size={16} strokeWidth={1.75} aria-hidden="true" />
                  <div className="pd-shipping-copy">
                    <strong>Pengiriman Instan 30–60 menit</strong>
                    <p className="tabular-num">
                      Gratis ongkir min. belanja {money(branch.freeShip)} · Tersedia juga Ambil di
                      Toko
                    </p>
                  </div>
                </div>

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
                    <dd>{activeProduct.cat}</dd>
                  </div>
                  <div>
                    <dt>Merek</dt>
                    <dd>{activeProduct.brand}</dd>
                  </div>
                  <div>
                    <dt>Satuan kemasan</dt>
                    <dd>{activeProduct.unit}</dd>
                  </div>
                  <div>
                    <dt>Kode produk</dt>
                    <dd className="tabular-num">{activeProduct.sku}</dd>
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
          </div>

          {relatedProducts.length > 0 && onSelectProduct ? (
            <section className="pd-related-card" aria-labelledby="pd-related-title">
              <div className="pd-related-head">
                <h3 id="pd-related-title">Produk Serupa di {activeProduct.cat}</h3>
                <span>{relatedProducts.length} pilihan</span>
              </div>
              <div className="pd-related-grid">
                {relatedProducts.map((rel) => {
                  const relPct = discountPercent(rel);
                  return (
                    <button
                      key={rel.id}
                      type="button"
                      className="pd-related-item"
                      onClick={() => onSelectProduct(rel)}
                    >
                      <div className="pd-related-media">
                        <img
                          src={rel.img}
                          alt={rel.name}
                          width={120}
                          height={120}
                          loading="lazy"
                          decoding="async"
                        />
                        {rel.price < rel.base && relPct > 0 ? (
                          <span className="p-disc tabular-num">-{relPct}%</span>
                        ) : null}
                      </div>
                      <strong className="pd-related-name">{rel.name}</strong>
                      <span className="pd-related-unit">{rel.unit}</span>
                      <span className="pd-related-price tabular-num">{money(rel.price)}</span>
                    </button>
                  );
                })}
              </div>
            </section>
          ) : null}
        </div>
      </main>

      <footer className="pd-sticky-bar">
        <div className="pd-sticky-inner">
          {effectiveIsTebus ? (
            <button type="button" className="btn-primary pd-add-btn" onClick={onBrowseCatalog}>
              Lengkapi Belanja untuk Tebus di Kasir
            </button>
          ) : (
            <>
              <div className="pd-stepper" role="group" aria-label={`Jumlah ${activeProduct.name}`}>
                <motion.button
                  type="button"
                  onClick={() => setDraftQty((current) => Math.max(minStepperQty, current - 1))}
                  disabled={effectiveSoldOut || draftQty <= minStepperQty}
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
                onClick={(event) => handleAddToCart(event.currentTarget)}
                whileTap={tap}
                transition={quick}
              >
                {effectiveSoldOut ? (
                  <span>Stok Habis</span>
                ) : cartQty > 0 && qtyDelta === 0 ? (
                  <>
                    <span>Lihat Keranjang ({cartQty})</span>
                    <span className="pd-add-total tabular">{money(lineTotal)}</span>
                  </>
                ) : (
                  <>
                    <span>
                      {cartQty > 0 ? `Tambah +${qtyDelta} ke Keranjang` : 'Tambah ke Keranjang'}
                    </span>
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
