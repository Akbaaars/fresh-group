import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import AppHeader from './components/AppHeader';
import BottomNav from './components/BottomNav';
import FloatingActions from './components/FloatingActions';
import type { PromoTab } from './components/PromoScreen';
import Toast from './components/Toast';
import type { Branch, Product, RoutineList } from './data/seed';
import { BRANCHES, LOGO_IMAGE, PRODUCTS, ROUTINE_LISTS } from './data/seed';
import type { CreateOrderResult } from './lib/api';
import { ApiError, fetchBranches, fetchMe } from './lib/api';
import { branchFromApi, resolveBranchById } from './lib/mapping';
import { readBranchPref, saveBranchPref } from './lib/branchPref';
import { firstOf } from './lib/collections';
import { displayMemberName, type Session } from './lib/session';
import { clearSession, loadSession, memberFromProfile, saveSession } from './lib/session';
import type { StockState } from './lib/stock';
import { isAvailable } from './lib/stock';
import { useDialogInteractions } from './lib/useDialogInteractions';
import { useAccountCart } from './lib/useAccountCart';
import type { Fulfillment, Role, Screen, Sheet } from './types';

const AccountScreen = lazy(() => import('./components/AccountScreen'));
const AdminScreen = lazy(() => import('./components/AdminScreen'));
const BelanjaScreen = lazy(() => import('./components/BelanjaScreen'));
const CheckoutScreen = lazy(() => import('./components/CheckoutScreen'));
const DemoHeader = lazy(() => import('./components/DemoHeader'));
const HomeScreen = lazy(() => import('./components/HomeScreen'));
const LocationGate = lazy(() => import('./components/LocationGate'));
const LoginGate = lazy(() => import('./components/LoginGate'));
const LoginSheet = lazy(() => import('./components/LoginSheet'));
const OrdersScreen = lazy(() => import('./components/OrdersScreen'));
const OwnerScreen = lazy(() => import('./components/OwnerScreen'));
const PromoScreen = lazy(() => import('./components/PromoScreen'));
const SearchScreen = lazy(() => import('./components/SearchScreen'));
const AddressSheet = lazy(() => import('./components/sheets/AddressSheet'));
const BranchSheet = lazy(() => import('./components/sheets/BranchSheet'));
const FavoriteSheet = lazy(() => import('./components/sheets/FavoriteSheet'));
const MemberSheet = lazy(() => import('./components/sheets/MemberSheet'));
const NoticeSheet = lazy(() => import('./components/sheets/NoticeSheet'));
const RoleSheet = lazy(() => import('./components/sheets/RoleSheet'));
const ScanSheet = lazy(() => import('./components/sheets/ScanSheet'));

function ScreenFallback() {
  return (
    <main className="app-main screen-loading" role="status" aria-label="Menyiapkan tampilan">
      <div className="app-container" aria-hidden="true">
        <span className="boot-skeleton boot-skeleton--title" />
        <span className="boot-skeleton" />
      </div>
    </main>
  );
}

function SheetFallback() {
  return (
    <div className="sheet-layer" role="status" aria-label="Menyiapkan tampilan">
      <div className="sheet-scrim" aria-hidden="true" />
      <div className="sheet-panel sheet-panel-loading" aria-hidden="true">
        <span className="sheet-grab" />
        <span className="boot-skeleton boot-skeleton--title" />
        <span className="boot-skeleton" />
      </div>
    </div>
  );
}

const DEFAULT_BRANCH = firstOf(BRANCHES);

type LogoutReason = 'manual' | 'expired';

interface CustomerAppProps {
  session: Session;
  onSession: (session: Session) => void;
  onLogout: (reason: LogoutReason) => void;
}

function CustomerApp({ session, onSession, onLogout }: CustomerAppProps) {
  const [role, setRole] = useState<Role>('customer');
  const [screen, setScreen] = useState<Screen>('home');
  const [branchId, setBranchId] = useState<string | null>(() => readBranchPref()?.branchId ?? null);
  const [adminBranchId, setAdminBranchId] = useState(DEFAULT_BRANCH.id);
  const [stock, setStock] = useState<StockState>({});
  const [fulfillment, setFulfillment] = useState<Fulfillment>(
    () => readBranchPref()?.fulfillment ?? 'delivery',
  );
  const [catalogQuery, setCatalogQuery] = useState('');
  const [catalogCategory, setCatalogCategory] = useState('Semua');
  const [catalogOnEntry, setCatalogOnEntry] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const [promoEntryTab, setPromoEntryTab] = useState<PromoTab>('special');
  const [routineLists, setRoutineLists] = useState<RoutineList[]>(ROUTINE_LISTS);
  const [returnTo, setReturnTo] = useState<Screen>('home');
  const [sheet, setSheet] = useState<Sheet>(null);
  const [branches, setBranches] = useState<Branch[]>(BRANCHES);
  const [toast, setToast] = useState<{ id: number; text: string } | null>(null);

  const fallbackBranch = firstOf(branches);
  const branch = resolveBranchById(branches, branchId) ?? fallbackBranch;
  const adminBranch = resolveBranchById(branches, adminBranchId) ?? fallbackBranch;
  const showToast = (text: string) => setToast({ id: Date.now(), text });

  useEffect(() => {
    let active = true;
    fetchBranches()
      .then(({ branches: apiBranches }) => {
        if (!active || apiBranches.length === 0) return;
        setBranches(apiBranches.map(branchFromApi));
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  // Selalu segarkan profil member (poin, voucher, level Silver/Gold) dari database saat sesi aktif.
  const [profileSynced, setProfileSynced] = useState(false);
  useEffect(() => {
    if (profileSynced) return;
    let active = true;
    fetchMe(session.token)
      .then(({ member }) => {
        if (!active) return;
        setProfileSynced(true);
        onSession({ ...session, member: memberFromProfile(member) });
      })
      .catch((cause: unknown) => {
        if (!active) return;
        setProfileSynced(true);
        if (cause instanceof ApiError && cause.status === 401) onLogout('expired');
      });
    return () => {
      active = false;
    };
  }, [profileSynced, session, onSession, onLogout]);

  const {
    cart,
    setCart,
    ready: cartReady,
    loadError: cartLoadError,
    retryLoad: retryCartLoad,
    saveError: cartSaveError,
    retrySave: retryCartSave,
  } = useAccountCart({
    token: session.token,
    onExpired: () => onLogout('expired'),
  });

  const cartCount = Object.values(cart).reduce((sum, qty) => sum + qty, 0);
  const branchLocked = cartCount > 0;
  const availability = useMemo(() => {
    const map: Record<string, boolean> = {};
    for (const product of PRODUCTS) map[product.id] = isAvailable(stock, branch.id, product);
    return map;
  }, [stock, branch.id]);

  const add = (id: string) => {
    if (!cart[id]) showToast('Produk ditambahkan ke keranjang.');
    setCart((current) => ({
      ...current,
      [id]: Math.min(99, (current[id] ?? 0) + 1),
    }));
  };

  const dec = (id: string) =>
    setCart((current) => {
      const next = { ...current };
      const qty = (next[id] ?? 0) - 1;
      if (qty <= 0) {
        delete next[id];
      } else {
        next[id] = qty;
      }
      return next;
    });

  const addMany = (items: Array<{ id: string; qty: number }>) =>
    setCart((current) => {
      const next = { ...current };
      for (const item of items) {
        if (item.qty > 0) next[item.id] = Math.min(99, (next[item.id] ?? 0) + item.qty);
      }
      return next;
    });

  const addRoutineList = (list: RoutineList) => setRoutineLists((current) => [list, ...current]);

  const navigate = (next: Screen) => {
    if (next === 'belanja') {
      setCatalogQuery('');
      setCatalogCategory('Semua');
      setCatalogOnEntry(false);
    }
    if (next === 'promo') setPromoEntryTab('special');
    if (next !== 'checkout') setReturnTo(next);
    setScreen(next);
    window.scrollTo(0, 0);
  };

  const openCheckout = () => {
    if (screen !== 'checkout') setReturnTo(screen);
    setScreen('checkout');
    window.scrollTo(0, 0);
  };

  const completeLogin = (next: Session) => {
    onSession(next);
    setSheet(null);
    showToast(`Selamat datang, ${displayMemberName(next.member.name)}.`);
  };

  const handleOrderCreated = (result: CreateOrderResult) => {
    setCart({});
    onSession({
      ...session,
      member: { ...session.member, points: result.member.points_balance },
    });
    setProfileSynced(false);
    showToast(`Pesanan ${result.order.order_number} berhasil dibuat.`);
  };

  const openVouchers = () => {
    setPromoEntryTab('voucher');
    setScreen('promo');
    window.scrollTo(0, 0);
  };

  const openSearch = () => {
    setSearchQuery('');
    setScreen('search');
    window.scrollTo(0, 0);
  };

  const commitSearch = (term: string) => {
    setSearchQuery(term);
    setRecentSearches((current) => [term, ...current.filter((item) => item !== term)].slice(0, 5));
  };

  const openCategory = (category: string) => {
    setCatalogQuery('');
    setCatalogCategory(category);
    setCatalogOnEntry(true);
    setScreen('belanja');
    window.scrollTo(0, 0);
  };

  const changeFulfillment = (next: Fulfillment) => {
    setFulfillment(next);
    if (branchId) saveBranchPref({ branchId, fulfillment: next });
  };

  const selectBranch = (next: Branch) => {
    if (branchLocked && next.id !== branch.id) return;
    setBranchId(next.id);
    saveBranchPref({ branchId: next.id, fulfillment });
    setSheet(null);
    showToast(`Cabang aktif: ${next.name}, ${next.city}.`);
  };

  const clearCartForBranchChange = () => {
    setCart({});
    showToast('Keranjang dikosongkan. Anda kini dapat memilih cabang lain.');
  };

  const enterRole = (next: Role) => {
    setSheet(null);
    if (next === 'admin') setAdminBranchId(branch.id);
    setRole(next);
    setScreen('home');
    setReturnTo('home');
    window.scrollTo(0, 0);
    showToast(
      next === 'admin'
        ? 'Tampilan Operasional Toko.'
        : next === 'owner'
          ? 'Tampilan Ringkasan Bisnis.'
          : 'Tampilan Aplikasi Pelanggan.',
    );
  };

  const exitDemo = () => {
    setRole('customer');
    setScreen('home');
    setReturnTo('home');
    window.scrollTo(0, 0);
    showToast('Anda kembali ke Aplikasi Pelanggan.');
  };

  const selectAdminBranch = (next: Branch) => {
    setAdminBranchId(next.id);
    setSheet(null);
    showToast(`Admin bertugas: ${next.name}, ${next.city}.`);
  };

  const toggleStock = (product: Product) => {
    const available = isAvailable(stock, adminBranchId, product);
    setStock((current) => ({
      ...current,
      [adminBranchId]: { ...current[adminBranchId], [product.id]: !available },
    }));
    showToast(`${product.name}: ${available ? 'habis' : 'tersedia'} di ${adminBranch.name}.`);
  };

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 2800);
    return () => window.clearTimeout(timer);
  }, [toast]);

  useDialogInteractions(Boolean(sheet), () => setSheet(null), sheet);

  if (!cartReady || cartLoadError) {
    const loading = !cartReady && !cartLoadError;
    return (
      <div className="app app--boot">
        <div className="boot-splash" role={loading ? 'status' : undefined} aria-live="polite">
          <img className="boot-logo" src={LOGO_IMAGE} alt="" />
          {loading ? (
            <>
              <span className="boot-skeleton boot-skeleton--title" aria-hidden="true" />
              <span className="boot-skeleton" aria-hidden="true" />
              <p>Menyiapkan keranjang akun…</p>
            </>
          ) : (
            <>
              <p className="boot-error" role="alert">
                {cartLoadError}
              </p>
              <button className="boot-retry" type="button" onClick={retryCartLoad}>
                Coba lagi
              </button>
            </>
          )}
        </div>
        <Toast id={toast?.id ?? 0} message={toast?.text ?? null} />
      </div>
    );
  }

  if (!branchId) {
    return (
      <div className="app">
        <Suspense fallback={<ScreenFallback />}>
          <LocationGate
            branches={branches}
            fulfillment={fulfillment}
            cartCount={cartCount}
            onConfirm={(next, method) => {
              setBranchId(next.id);
              setFulfillment(method);
              saveBranchPref({ branchId: next.id, fulfillment: method });
              showToast(`Lokasi belanja: ${next.name}, ${next.city}.`);
            }}
            onClearCart={clearCartForBranchChange}
          />
        </Suspense>
        <Toast id={toast?.id ?? 0} message={toast?.text ?? null} />
      </div>
    );
  }

  return (
    <div
      className={`app${screen === 'home' ? ' app--home' : ''}${screen === 'account' ? ' app--account' : ''}`}
    >
      {role === 'customer' ? (
        <>
          {screen !== 'search' ? (
            <AppHeader
              branch={branch}
              branchLocked={branchLocked}
              screen={screen}
              onOpenSearch={openSearch}
              onOpenBranch={() => setSheet('branch')}
              onOpenNotices={() => setSheet('notices')}
              onOpenScan={() => setSheet('scan')}
              onOpenFavorites={() => setSheet('favorites')}
              onNavigate={navigate}
            />
          ) : null}

          {cartSaveError ? (
            <div className="cart-sync-notice" role="alert">
              <span>{cartSaveError}</span>
              <button type="button" onClick={retryCartSave}>
                Coba lagi
              </button>
            </div>
          ) : null}

          <Suspense fallback={<ScreenFallback />}>
            {screen === 'home' ? (
              <HomeScreen
                branch={branch}
                fulfillment={fulfillment}
                cart={cart}
                availability={availability}
                member={session.member}
                onAdd={add}
                onDec={dec}
                onOpenMember={() => setSheet('member')}
                onLogin={() => setSheet('login')}
                onNavigate={navigate}
                onCategory={openCategory}
              />
            ) : screen === 'search' ? (
              <SearchScreen
                branch={branch}
                cart={cart}
                availability={availability}
                query={searchQuery}
                recent={recentSearches}
                onQueryChange={setSearchQuery}
                onCommit={commitSearch}
                onClearRecent={() => setRecentSearches([])}
                onBack={() => navigate(returnTo)}
                onOpenCart={openCheckout}
                onAdd={add}
                onDec={dec}
                onCategory={openCategory}
                onToast={showToast}
              />
            ) : screen === 'belanja' ? (
              <BelanjaScreen
                branch={branch}
                cart={cart}
                availability={availability}
                lists={routineLists}
                query={catalogQuery}
                category={catalogCategory}
                entryCatalog={catalogOnEntry}
                signedIn
                onQueryChange={setCatalogQuery}
                onCategoryChange={setCatalogCategory}
                onAdd={add}
                onDec={dec}
                onAddMany={addMany}
                onCreateList={addRoutineList}
                onLogin={() => setSheet('login')}
                onToast={showToast}
              />
            ) : screen === 'promo' ? (
              <PromoScreen
                branch={branch}
                cart={cart}
                availability={availability}
                token={session.token}
                onAdd={add}
                onDec={dec}
                initialTab={promoEntryTab}
                onShop={() => navigate('belanja')}
                onToast={showToast}
              />
            ) : screen === 'orders' ? (
              <OrdersScreen
                session={session}
                onLogin={() => setSheet('login')}
                onShop={() => navigate('belanja')}
                onOpenMember={() => setSheet('member')}
              />
            ) : screen === 'checkout' ? (
              <CheckoutScreen
                branch={branch}
                fulfillment={fulfillment}
                cart={cart}
                session={session}
                onFulfillment={changeFulfillment}
                onLogin={() => setSheet('login')}
                onBack={() => navigate(returnTo)}
                onShop={() => navigate('belanja')}
                onOrders={() => navigate('orders')}
                onOrderCreated={handleOrderCreated}
              />
            ) : (
              <AccountScreen
                routineCount={routineLists.length}
                member={session.member}
                onOpenAddress={() => setSheet('address')}
                onOpenMember={() => setSheet('member')}
                onOpenPromo={openVouchers}
                onOpenShop={() => navigate('belanja')}
                onOpenOrders={() => navigate('orders')}
                onLogin={() => setSheet('login')}
                onOpenRoles={() => setSheet('roles')}
                onLogout={() => onLogout('manual')}
              />
            )}
          </Suspense>

          {screen !== 'checkout' && screen !== 'account' ? (
            <FloatingActions cartCount={cartCount} onCheckout={openCheckout} />
          ) : null}

          <BottomNav screen={screen} onNavigate={navigate} />
        </>
      ) : (
        <Suspense fallback={<ScreenFallback />}>
          <>
            <DemoHeader
              role={role}
              branch={role === 'admin' ? adminBranch : undefined}
              onExit={exitDemo}
            />
            {role === 'admin' ? (
              <AdminScreen
                branch={adminBranch}
                stock={stock}
                onToggleStock={toggleStock}
                onChangeBranch={() => setSheet('adminBranch')}
              />
            ) : (
              <OwnerScreen branches={branches} stock={stock} />
            )}
          </>
        </Suspense>
      )}

      <AnimatePresence>
        <Suspense fallback={<SheetFallback />}>
          {role === 'customer' && sheet === 'branch' ? (
            <BranchSheet
              key="branch"
              branches={branches}
              branch={branch}
              fulfillment={fulfillment}
              variant="customer"
              locked={branchLocked}
              onFulfillment={changeFulfillment}
              onSelect={selectBranch}
              onClearCart={clearCartForBranchChange}
              onClose={() => setSheet(null)}
            />
          ) : null}
          {role === 'customer' && sheet === 'scan' ? (
            <ScanSheet
              key="scan"
              branch={branch}
              availability={availability}
              onAdd={add}
              onToast={showToast}
              onClose={() => setSheet(null)}
            />
          ) : null}
          {role === 'customer' && sheet === 'favorites' ? (
            <FavoriteSheet
              key="favorites"
              cart={cart}
              availability={availability}
              lists={routineLists}
              onAdd={add}
              onAddMany={addMany}
              onToast={showToast}
              onOpenRoutine={() => {
                setSheet(null);
                navigate('belanja');
              }}
              onClose={() => setSheet(null)}
            />
          ) : null}
          {role === 'customer' && sheet === 'notices' ? (
            <NoticeSheet
              key="notices"
              onOpenOrders={() => {
                setSheet(null);
                navigate('orders');
              }}
              onClose={() => setSheet(null)}
            />
          ) : null}
          {role === 'customer' && sheet === 'member' ? (
            <MemberSheet
              key="member"
              member={session.member}
              onLogin={() => setSheet('login')}
              onClose={() => setSheet(null)}
            />
          ) : null}
          {role === 'customer' && sheet === 'address' ? (
            <AddressSheet
              key="address"
              member={session.member}
              onLogin={() => setSheet('login')}
              onClose={() => setSheet(null)}
            />
          ) : null}
          {role === 'customer' && sheet === 'login' ? (
            <LoginSheet key="login" onClose={() => setSheet(null)} onSuccess={completeLogin} />
          ) : null}
          {role === 'admin' && sheet === 'adminBranch' ? (
            <BranchSheet
              key="admin-branch"
              branches={branches}
              branch={adminBranch}
              fulfillment={fulfillment}
              variant="admin"
              onFulfillment={setFulfillment}
              onSelect={selectAdminBranch}
              onClose={() => setSheet(null)}
            />
          ) : null}
          {role === 'customer' && sheet === 'roles' ? (
            <RoleSheet
              key="roles"
              role={role}
              onSelect={enterRole}
              onClose={() => setSheet(null)}
            />
          ) : null}
        </Suspense>
      </AnimatePresence>

      <Toast id={toast?.id ?? 0} message={toast?.text ?? null} />
    </div>
  );
}

export default function App() {
  const [session, setSession] = useState<Session | null>(() => loadSession());
  const [notice, setNotice] = useState<string | null>(null);

  const applySession = (next: Session) => {
    saveSession(next);
    setSession(next);
    setNotice(null);
  };

  const endSession = (reason: LogoutReason) => {
    clearSession();
    setSession(null);
    setNotice(reason === 'expired' ? 'Sesi Anda berakhir. Masuk kembali untuk melanjutkan.' : null);
  };

  if (!session) {
    return (
      <Suspense fallback={<ScreenFallback />}>
        <LoginGate notice={notice} onSuccess={applySession} />
      </Suspense>
    );
  }

  return <CustomerApp session={session} onSession={applySession} onLogout={endSession} />;
}
