import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';
import AccountScreen from '../../components/AccountScreen';
import BottomNav from '../../components/BottomNav';
import HomeScreen from '../../components/HomeScreen';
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
import GuestPromoScreen from './GuestPromoScreen';

interface GuestStorefrontShellProps {
  onRequestAuth: () => void;
}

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
  const [screen, setScreen] = useState<'home' | 'account'>('home');
  const [overlay, setOverlay] = useState<'promo' | 'stores' | null>(null);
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
        // Gunakan daftar gerai resmi saat endpoint membutuhkan autentikasi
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

  const promptLogin = (reason: string) => {
    toast(reason, { duration: 2400 });
    onRequestAuth();
  };

  const handleNavigate = (next: Screen) => {
    if (next === 'home') {
      setOverlay(null);
      setScreen('home');
      window.scrollTo(0, 0);
      return;
    }
    if (next === 'account') {
      setOverlay(null);
      setScreen('account');
      window.scrollTo(0, 0);
      return;
    }
    if (next === 'promo') {
      setOverlay('promo');
      return;
    }
    promptLogin('Masuk atau daftar member untuk mengakses katalog lengkap dan pesanan Anda.');
  };

  const emptySavedIds = useMemo(() => new Set<string>(), []);

  return (
    <FlyToCartProvider>
      <MemberStoreProvider member={null}>
        <div className={`app app--${screen}`}>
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
              onSelectProduct={() =>
                promptLogin('Masuk untuk melihat detail produk dan berbelanja.')
              }
              onOpenBranch={() => setOverlay('stores')}
              onOpenSearch={() => promptLogin('Masuk untuk mencari seluruh katalog gerai.')}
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
              onCategory={() =>
                promptLogin('Masuk untuk menjelajahi produk per kategori di gerai aktif.')
              }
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
              onOpenShop={onRequestAuth}
              onOpenOrders={onRequestAuth}
              onNavigate={handleNavigate}
              onLogin={onRequestAuth}
              onLogout={onRequestAuth}
            />
          )}

          {!overlay ? <BottomNav screen={screen} onNavigate={handleNavigate} /> : null}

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
          </AnimatePresence>
        </div>
      </MemberStoreProvider>
    </FlyToCartProvider>
  );
}
