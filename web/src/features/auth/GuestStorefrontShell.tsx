import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';
import AccountScreen from '../../components/AccountScreen';
import AppHeader from '../../components/AppHeader';
import BelanjaScreen from '../../components/BelanjaScreen';
import BottomNav from '../../components/BottomNav';
import HomeScreen from '../../components/HomeScreen';
import ProductDetailScreen from '../../components/ProductDetailScreen';
import SearchScreen from '../../components/SearchScreen';
import { OFFICIAL_BRANCHES } from '../../core/branch-logic';
import type { Branch, Product } from '../../data/seed';
import { fetchPublicBranchCatalog, fetchPublicBranches } from '../../lib/api';
import { firstOf } from '../../lib/collections';
import { FlyToCartProvider } from '../../lib/flyToCart';
import type { Coordinates } from '../../lib/geo';
import { branchApiId, branchFromApi, productFromApi } from '../../lib/mapping';
import { MemberStoreProvider } from '../../state/MemberStore';
import type { Screen } from '../../types';
import NearbyStoresScreen from '../branch-selector/NearbyStoresScreen';
import CustomerServiceScreen from '../help/CustomerServiceScreen';
import GuestPromoScreen from './GuestPromoScreen';

interface GuestStorefrontShellProps {
  onRequestAuth: () => void;
}

type GuestScreen = 'home' | 'belanja' | 'search' | 'product' | 'account';

function buildOfficialFallbackBranches(): Branch[] {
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

export default function GuestStorefrontShell({ onRequestAuth }: GuestStorefrontShellProps) {
  const [screen, setScreen] = useState<GuestScreen>('home');
  const [returnTo, setReturnTo] = useState<GuestScreen>('home');
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [catalogCategory, setCatalogCategory] = useState('Semua');
  const [catalogQuery, setCatalogQuery] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const [overlay, setOverlay] = useState<'promo' | 'stores' | 'help' | null>(null);
  const [branches, setBranches] = useState<Branch[]>(() => buildOfficialFallbackBranches());
  const [branchId, setBranchId] = useState<string>(() => OFFICIAL_BRANCHES[0]?.id ?? 'jbi-sentot');
  const [userCoords, setUserCoords] = useState<Coordinates | null>(null);
  const [reloadTick, setReloadTick] = useState(0);
  const [catalogState, setCatalogState] = useState<{
    branchId: string;
    products: Product[];
    availability: Record<string, boolean>;
  } | null>(null);

  useEffect(() => {
    let active = true;
    fetchPublicBranches()
      .then(({ branches: apiBranches }) => {
        if (!active) return;
        const mapped = apiBranches.map(branchFromApi);
        if (mapped.length > 0) {
          setBranches(mapped);
          setBranchId((current) =>
            mapped.some((b) => b.id === current) ? current : (mapped[0]?.id ?? current),
          );
        }
      })
      .catch(() => {
        // Gunakan daftar gerai resmi saat jaringan terputus
      });
    return () => {
      active = false;
    };
  }, []);

  const activeBranch: Branch = useMemo(
    () =>
      branches.find((item) => item.id === branchId) ??
      firstOf(branches.length > 0 ? branches : buildOfficialFallbackBranches()),
    [branches, branchId],
  );
  const activeBranchId = activeBranch.id;

  useEffect(() => {
    if (!activeBranchId) return;
    let active = true;

    let apiBranchId: string | null = null;
    try {
      apiBranchId = branchApiId(activeBranchId);
    } catch {
      // Tetap null jika ID cabang tidak memiliki UUID API
    }

    if (!apiBranchId) {
      void Promise.resolve().then(() => {
        if (!active) return;
        setCatalogState({ branchId: activeBranchId, products: [], availability: {} });
      });
      return () => {
        active = false;
      };
    }

    fetchPublicBranchCatalog(apiBranchId)
      .then(({ items }) => {
        if (!active) return;
        const mapped: Product[] = [];
        const nextAvail: Record<string, boolean> = {};
        for (const item of items) {
          if (item.is_tebus_murah) continue;
          const prod = productFromApi(item);
          mapped.push(prod);
          nextAvail[prod.id] = item.is_available && item.stock_qty > 0;
        }
        setCatalogState({ branchId: activeBranchId, products: mapped, availability: nextAvail });
      })
      .catch(() => {
        if (!active) return;
        setCatalogState({ branchId: activeBranchId, products: [], availability: {} });
      });

    return () => {
      active = false;
    };
  }, [activeBranchId, reloadTick]);

  const loading = Boolean(activeBranchId) && catalogState?.branchId !== activeBranchId;
  const products = catalogState?.branchId === activeBranchId ? catalogState.products : [];
  const availability = catalogState?.branchId === activeBranchId ? catalogState.availability : {};

  const showToast = (msg: string) => {
    toast(msg, { duration: 2400 });
  };

  const promptLogin = (reason: string) => {
    toast(reason, { duration: 2400 });
    onRequestAuth();
  };

  const openProductDetail = (product: Product) => {
    if (screen !== 'product') {
      setReturnTo(screen);
    }
    setSelectedProduct(product);
    setScreen('product');
    window.scrollTo(0, 0);
  };

  const openCategory = (category: string) => {
    setCatalogCategory(category);
    setCatalogQuery('');
    setReturnTo('home');
    setScreen('belanja');
    window.scrollTo(0, 0);
  };

  const handleNavigate = (next: Screen) => {
    if (next === 'home' || next === 'belanja' || next === 'account' || next === 'search') {
      setOverlay(null);
      if (next !== 'search') setReturnTo(next);
      setScreen(next);
      window.scrollTo(0, 0);
      return;
    }
    if (next === 'promo') {
      setOverlay('promo');
      return;
    }
    promptLogin('Masuk atau daftar member untuk mengelola keranjang dan riwayat pesanan Anda.');
  };

  const emptySavedIds = useMemo(() => new Set<string>(), []);

  return (
    <FlyToCartProvider>
      <MemberStoreProvider member={null}>
        <div className={`app app--${screen}`}>
          {screen === 'belanja' ? (
            <AppHeader
              branch={activeBranch}
              userCoords={userCoords}
              screen="belanja"
              onOpenSearch={() => setScreen('search')}
              onOpenBranch={() => setOverlay('stores')}
              onOpenNotices={() => promptLogin('Masuk untuk melihat notifikasi akun.')}
              onOpenScan={() => promptLogin('Masuk untuk memindai barcode produk.')}
              onOpenFavorites={() => promptLogin('Masuk untuk membuka Produk Disimpan.')}
              onNavigate={handleNavigate}
            />
          ) : null}

          {screen === 'home' ? (
            <HomeScreen
              branch={activeBranch}
              fulfillment="delivery"
              shoppingMethodConfirmed={false}
              products={products}
              loading={loading}
              error={null}
              onRetry={() => {
                setCatalogState(null);
                setReloadTick((tick) => tick + 1);
              }}
              cart={{}}
              availability={availability}
              savedIds={emptySavedIds}
              savedCount={0}
              unreadNoticeCount={0}
              member={null}
              onAdd={() =>
                promptLogin('Masuk atau daftar member untuk mulai menambahkan ke keranjang.')
              }
              onDec={() => undefined}
              onToggleSave={() => promptLogin('Masuk untuk menyimpan produk favorit Anda.')}
              onSelectProduct={openProductDetail}
              onOpenBranch={() => setOverlay('stores')}
              onOpenSearch={() => {
                setReturnTo('home');
                setScreen('search');
              }}
              onOpenScan={() => promptLogin('Masuk untuk memindai barcode produk.')}
              onOpenFavorites={() => promptLogin('Masuk untuk membuka Produk Disimpan.')}
              onOpenNotices={() => promptLogin('Masuk untuk melihat notifikasi akun.')}
              onOpenMember={() => promptLogin('Masuk untuk menampilkan QR Member Anda.')}
              onOpenMembership={() => promptLogin('Masuk untuk melihat keuntungan grade member.')}
              onOpenMissions={() => promptLogin('Masuk untuk mengikuti Misi Belanja.')}
              onOpenPoints={() => promptLogin('Masuk untuk melihat saldo Fresh Poin Anda.')}
              onOpenVouchers={() => setOverlay('promo')}
              onLogin={onRequestAuth}
              onNavigate={handleNavigate}
              onOpenPromoTab={() => setOverlay('promo')}
              onCategory={openCategory}
            />
          ) : screen === 'belanja' ? (
            <BelanjaScreen
              branch={activeBranch}
              products={products}
              cart={{}}
              availability={availability}
              savedIds={emptySavedIds}
              lists={[]}
              query={catalogQuery}
              category={catalogCategory}
              entryCatalog
              signedIn={false}
              loading={loading}
              error={null}
              onRetry={() => {
                setCatalogState(null);
                setReloadTick((tick) => tick + 1);
              }}
              onQueryChange={setCatalogQuery}
              onCategoryChange={setCatalogCategory}
              onAdd={() =>
                promptLogin('Masuk atau daftar member untuk mulai menambahkan ke keranjang.')
              }
              onDec={() => undefined}
              onToggleSave={() => promptLogin('Masuk untuk menyimpan produk favorit Anda.')}
              onSelectProduct={openProductDetail}
              onAddMany={() =>
                promptLogin('Masuk atau daftar member untuk menambahkan daftar ke keranjang.')
              }
              onCreateList={() => promptLogin('Masuk untuk membuat daftar belanja rutin.')}
              onLogin={onRequestAuth}
              onToast={showToast}
            />
          ) : screen === 'search' ? (
            <SearchScreen
              branch={activeBranch}
              products={products}
              cart={{}}
              availability={availability}
              savedIds={emptySavedIds}
              query={searchQuery}
              recent={recentSearches}
              loading={loading}
              error={null}
              onRetry={() => {
                setCatalogState(null);
                setReloadTick((tick) => tick + 1);
              }}
              onQueryChange={setSearchQuery}
              onCommit={(term) => {
                setSearchQuery(term);
                setRecentSearches((prev) =>
                  [term, ...prev.filter((item) => item !== term)].slice(0, 5),
                );
              }}
              onClearRecent={() => setRecentSearches([])}
              onBack={() => setScreen(returnTo === 'search' ? 'home' : returnTo)}
              onOpenCart={() =>
                promptLogin('Masuk atau daftar member untuk membuka keranjang belanja.')
              }
              onOpenScan={() => promptLogin('Masuk untuk memindai barcode produk.')}
              onAdd={() =>
                promptLogin('Masuk atau daftar member untuk mulai menambahkan ke keranjang.')
              }
              onDec={() => undefined}
              onToggleSave={() => promptLogin('Masuk untuk menyimpan produk favorit Anda.')}
              onSelectProduct={openProductDetail}
              onCategory={openCategory}
              onToast={showToast}
            />
          ) : screen === 'product' ? (
            <ProductDetailScreen
              product={selectedProduct}
              slug={selectedProduct?.slug ?? selectedProduct?.sku ?? ''}
              branch={activeBranch}
              token={null}
              cartCount={0}
              cartQty={0}
              soldOut={selectedProduct ? availability[selectedProduct.id] === false : false}
              isSaved={false}
              onToggleSave={() => promptLogin('Masuk untuk menyimpan produk favorit Anda.')}
              onAddQty={() =>
                promptLogin('Masuk atau daftar member untuk mulai menambahkan ke keranjang.')
              }
              onBack={() => setScreen(returnTo === 'product' ? 'home' : returnTo)}
              onOpenCart={() =>
                promptLogin('Masuk atau daftar member untuk membuka keranjang belanja.')
              }
              onBrowseCatalog={() => setScreen('belanja')}
            />
          ) : (
            <AccountScreen
              routineCount={0}
              member={null}
              activeBranchName={activeBranch.name}
              onOpenAddress={onRequestAuth}
              onOpenSettings={onRequestAuth}
              onOpenBranch={() => setOverlay('stores')}
              onOpenNearbyStores={() => setOverlay('stores')}
              onOpenMember={onRequestAuth}
              onOpenPromo={() => setOverlay('promo')}
              onOpenShop={() => setScreen('belanja')}
              onOpenOrders={onRequestAuth}
              onOpenHelp={() => setOverlay('help')}
              onNavigate={handleNavigate}
              onLogin={onRequestAuth}
              onLogout={onRequestAuth}
            />
          )}

          {!overlay && screen !== 'product' && screen !== 'search' ? (
            <BottomNav screen={screen} onNavigate={handleNavigate} />
          ) : null}

          <AnimatePresence>
            {overlay === 'promo' ? (
              <GuestPromoScreen
                key="guest-shell-promo"
                onClose={() => setOverlay(null)}
                onStartAuth={onRequestAuth}
              />
            ) : null}
            {overlay === 'stores' ? (
              <NearbyStoresScreen
                key="guest-shell-stores"
                branches={branches}
                activeBranchId={activeBranch.id}
                userCoords={userCoords}
                onUserCoordsChange={setUserCoords}
                onSelectBranch={(picked) => {
                  setBranchId(picked.id);
                  setOverlay(null);
                  toast(`Gerai aktif diubah ke ${picked.name}.`, { duration: 2200 });
                }}
                onClose={() => setOverlay(null)}
              />
            ) : null}
            {overlay === 'help' ? (
              <CustomerServiceScreen
                key="guest-shell-help"
                branchName={activeBranch.name}
                branchWhatsapp={activeBranch.whatsapp ?? '0852-8368-5588'}
                onClose={() => setOverlay(null)}
              />
            ) : null}
          </AnimatePresence>
        </div>
      </MemberStoreProvider>
    </FlyToCartProvider>
  );
}
