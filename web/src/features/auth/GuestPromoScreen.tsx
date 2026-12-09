import { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, Copy, Check, MapPin, ShieldCheck, Tag, Truck } from 'lucide-react';
import { OFFICIAL_BRANCHES, type OfficialCity } from '../../core/branch-logic';
import type { Branch, Product } from '../../data/seed';
import {
  fetchPublicBranchCatalog,
  fetchPublicBranches,
  fetchPublicPromotions,
  type ApiPromotion,
} from '../../lib/api';
import { discountPercent, money } from '../../lib/format';
import { branchApiId, branchFromApi, productFromApi } from '../../lib/mapping';
import { quick, tap } from '../../lib/motion';

export interface GuestPromoScreenProps {
  onClose: () => void;
  onStartAuth: () => void;
}

const GUEST_CITIES: readonly OfficialCity[] = ['Jambi', 'Palembang', 'Tangerang'];

function officialFallbackBranches(): Branch[] {
  return OFFICIAL_BRANCHES.map((spec) => ({
    id: spec.id,
    code: spec.branchCode,
    city: spec.city,
    name: spec.name,
    area: spec.area,
    hours: `${spec.openHour}–${spec.closeHour}`,
    distance: '-',
    lat: spec.coordinates.lat,
    lng: spec.coordinates.lng,
    freeShip: spec.freeShippingThreshold,
    deliveryFee: spec.deliveryFee,
    tebusMin: spec.tebusMurahThreshold,
    address: spec.address,
    whatsapp: spec.whatsapp,
  }));
}

export default function GuestPromoScreen({ onClose, onStartAuth }: GuestPromoScreenProps) {
  const [city, setCity] = useState<OfficialCity>('Jambi');
  const [branches, setBranches] = useState<Branch[]>(() => officialFallbackBranches());
  const [reloadTick, setReloadTick] = useState(0);
  const [promoState, setPromoState] = useState<{
    branchId: string;
    products: Product[];
    vouchers: ApiPromotion[];
    fetchFailed: boolean;
  } | null>(null);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  useEffect(() => {
    let active = true;
    fetchPublicBranches()
      .then(({ branches: apiBranches }) => {
        if (!active) return;
        const mapped = apiBranches.map(branchFromApi);
        if (mapped.length > 0) setBranches(mapped);
      })
      .catch(() => {
        // Tetap gunakan daftar cabang resmi apabila jaringan gagal.
      });
    return () => {
      active = false;
    };
  }, []);

  const cityBranches = useMemo(
    () => branches.filter((item) => item.city.trim().toLowerCase() === city.toLowerCase()),
    [branches, city],
  );

  const selectedBranch = cityBranches[0] ?? branches[0];
  const selectedBranchId = selectedBranch?.id ?? '';

  useEffect(() => {
    if (!selectedBranchId) return;
    let active = true;

    let apiBranchId: string | null = null;
    try {
      apiBranchId = branchApiId(selectedBranchId);
    } catch {
      // Tetap null jika ID cabang tidak memiliki UUID API
    }

    if (!apiBranchId) {
      void Promise.resolve().then(() => {
        if (!active) return;
        setPromoState({
          branchId: selectedBranchId,
          products: [],
          vouchers: [],
          fetchFailed: true,
        });
      });
      return () => {
        active = false;
      };
    }

    void Promise.allSettled([
      fetchPublicBranchCatalog(apiBranchId),
      fetchPublicPromotions(apiBranchId),
    ]).then(([catalogResult, promoResult]) => {
      if (!active) return;

      const allMapped =
        catalogResult.status === 'fulfilled'
          ? catalogResult.value.items
              .filter((item) => !item.is_tebus_murah)
              .map((item) => productFromApi(item))
              .filter((item) => !item.soldOut)
          : [];
      const discounted = allMapped.filter((item) => item.price < item.base);
      const products = (discounted.length > 0 ? discounted : allMapped).slice(0, 12);
      const fetchFailed = catalogResult.status !== 'fulfilled';
      const vouchers =
        promoResult.status === 'fulfilled' ? (promoResult.value.promotions ?? []) : [];

      setPromoState({
        branchId: selectedBranchId,
        products,
        vouchers,
        fetchFailed,
      });
    });

    return () => {
      active = false;
    };
  }, [selectedBranchId, reloadTick]);

  const loading = Boolean(selectedBranchId) && promoState?.branchId !== selectedBranchId;
  const promoProducts = promoState?.branchId === selectedBranchId ? promoState.products : [];
  const vouchers = promoState?.branchId === selectedBranchId ? promoState.vouchers : [];
  const fetchFailed = promoState?.branchId === selectedBranchId ? promoState.fetchFailed : false;

  const copyCode = (code: string) => {
    if (navigator.clipboard?.writeText) {
      void navigator.clipboard.writeText(code);
    }
    setCopiedCode(code);
    window.setTimeout(() => setCopiedCode(null), 1800);
  };

  return (
    <motion.div
      className="cb-screen"
      role="dialog"
      aria-modal="true"
      aria-labelledby="guest-promo-title"
      initial={{ opacity: 0, x: 18 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 18 }}
      transition={{ duration: 0.22, ease: [0.2, 0, 0, 1] }}
    >
      <header className="cb-header">
        <div className="cb-header-inner">
          <button
            type="button"
            className="cb-close-btn"
            onClick={onClose}
            aria-label="Kembali dari Promo"
          >
            <ArrowLeft size={20} strokeWidth={1.75} aria-hidden="true" />
          </button>
          <h1 id="guest-promo-title" className="cb-header-title">
            Promo
          </h1>
        </div>
      </header>

      <div className="cb-body">
        <div className="cb-container">
          <div className="gpromo-city-wrap">
            <span className="gpromo-city-label">Pilih kota gerai Fresh Swalayan</span>
            <div className="cb-city-chips" role="tablist" aria-label="Pilih kota promo">
              {GUEST_CITIES.map((item) => (
                <button
                  key={item}
                  type="button"
                  role="tab"
                  aria-selected={city === item}
                  className={`cb-city-chip${city === item ? ' is-active' : ''}`}
                  onClick={() => setCity(item)}
                >
                  {item}
                </button>
              ))}
            </div>
          </div>

          {selectedBranch ? (
            <section className="gpromo-branch-card" aria-label="Ringkasan promo cabang">
              <div className="gpromo-branch-top">
                <span className="gpromo-branch-ico" aria-hidden="true">
                  <MapPin size={16} strokeWidth={1.75} />
                </span>
                <div>
                  <strong>{selectedBranch.name}</strong>
                  <p>
                    {selectedBranch.city} · {selectedBranch.hours}
                  </p>
                </div>
              </div>
              <div className="gpromo-perks">
                <div className="gpromo-perk-item">
                  <Truck size={15} strokeWidth={1.75} aria-hidden="true" />
                  <span className="tabular-num">
                    Gratis ongkir min. belanja {money(selectedBranch.freeShip)}
                  </span>
                </div>
                <div className="gpromo-perk-item">
                  <Tag size={15} strokeWidth={1.75} aria-hidden="true" />
                  <span className="tabular-num">
                    Tebus Murah mulai belanja {money(selectedBranch.tebusMin)}
                  </span>
                </div>
                <div className="gpromo-perk-item">
                  <ShieldCheck size={15} strokeWidth={1.75} aria-hidden="true" />
                  <span>Harga jujur setara rak toko plus Fresh Poin setiap transaksi</span>
                </div>
              </div>
            </section>
          ) : null}

          {vouchers.length > 0 ? (
            <section className="gpromo-section" aria-label="Kode voucher aktif">
              <h2 className="cb-section-title">Voucher aktif di {city}</h2>
              <div className="gpromo-voucher-list">
                {vouchers.map((voucher) => (
                  <article key={voucher.id} className="gpromo-voucher-card">
                    <div className="gpromo-voucher-copy">
                      <strong>{voucher.title}</strong>
                      <p>{voucher.description}</p>
                      <span className="gpromo-voucher-code mono">{voucher.code}</span>
                    </div>
                    <button
                      type="button"
                      className="gpromo-copy-btn"
                      onClick={() => copyCode(voucher.code)}
                    >
                      {copiedCode === voucher.code ? (
                        <>
                          <Check size={14} strokeWidth={2} aria-hidden="true" />
                          <span>Tersalin</span>
                        </>
                      ) : (
                        <>
                          <Copy size={14} strokeWidth={1.75} aria-hidden="true" />
                          <span>Salin</span>
                        </>
                      )}
                    </button>
                  </article>
                ))}
              </div>
            </section>
          ) : null}

          <section className="gpromo-section" aria-label="Produk promo gerai">
            <h2 className="cb-section-title">
              Produk promo {selectedBranch ? selectedBranch.name : city}
            </h2>

            {loading ? (
              <div className="gpromo-grid" aria-label="Memuat promo gerai">
                {[0, 1, 2, 3].map((slot) => (
                  <div key={slot} className="gpromo-card gpromo-card--sk" aria-hidden="true">
                    <span className="sk gpromo-sk-img" />
                    <span className="sk gpromo-sk-line" />
                    <span className="sk gpromo-sk-price" />
                  </div>
                ))}
              </div>
            ) : promoProducts.length > 0 ? (
              <>
                <div className="gpromo-grid">
                  {promoProducts.map((product) => {
                    const pct = discountPercent(product);
                    return (
                      <article key={product.id} className="gpromo-card">
                        <div className="gpromo-card-media">
                          <img
                            src={product.img}
                            alt={product.name}
                            width={160}
                            height={160}
                            loading="lazy"
                            decoding="async"
                          />
                          {pct > 0 ? (
                            <span className="gpromo-disc-badge tabular-num">-{pct}%</span>
                          ) : null}
                        </div>
                        <h3 className="gpromo-card-name">{product.name}</h3>
                        <div className="gpromo-card-prices">
                          <strong className="tabular-num">{money(product.price)}</strong>
                          {product.base > product.price ? (
                            <s className="tabular-num">{money(product.base)}</s>
                          ) : null}
                        </div>
                      </article>
                    );
                  })}
                </div>

                <div className="gpromo-member-cta-card gpromo-member-cta-card--footer">
                  <h3>Belanja dan kumpulkan Fresh Poin</h3>
                  <p>
                    Masuk atau daftar member untuk memasukkan produk promo ini ke keranjang dan
                    klaim voucher khusus gerai {selectedBranch?.name ?? city}.
                  </p>
                  <motion.button
                    type="button"
                    className="cb-addr-empty-cta"
                    onClick={onStartAuth}
                    whileTap={tap}
                    transition={quick}
                  >
                    Masuk atau Daftar Member
                  </motion.button>
                </div>
              </>
            ) : (
              <div className="gpromo-member-cta-card">
                <h3>
                  {fetchFailed
                    ? `Promo ${selectedBranch?.name ?? city} belum dapat dimuat`
                    : `Belum ada promo aktif di ${selectedBranch?.name ?? city}`}
                </h3>
                <p>
                  {fetchFailed
                    ? 'Periksa koneksi internet Anda lalu muat ulang katalog gerai, atau masuk ke akun member Anda.'
                    : 'Coba pilih kota gerai lainnya atau masuk sebagai member untuk memantau voucher terbaru.'}
                </p>
                <div className="gpromo-empty-actions">
                  {fetchFailed ? (
                    <motion.button
                      type="button"
                      className="cb-addr-empty-cta"
                      onClick={() => {
                        setPromoState(null);
                        setReloadTick((tick) => tick + 1);
                      }}
                      whileTap={tap}
                      transition={quick}
                    >
                      Muat ulang promo
                    </motion.button>
                  ) : null}
                  <motion.button
                    type="button"
                    className={fetchFailed ? 'authw-secondary-btn' : 'cb-addr-empty-cta'}
                    onClick={onStartAuth}
                    whileTap={tap}
                    transition={quick}
                  >
                    Masuk atau Daftar Member
                  </motion.button>
                </div>
              </div>
            )}
          </section>
        </div>
      </div>
    </motion.div>
  );
}
