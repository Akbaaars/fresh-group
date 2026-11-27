import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import AccountScreen from './components/AccountScreen';
import AdminScreen from './components/AdminScreen';
import AppHeader from './components/AppHeader';
import BelanjaScreen from './components/BelanjaScreen';
import BottomNav from './components/BottomNav';
import BranchPage from './components/BranchPage';
import CheckoutScreen from './components/CheckoutScreen';
import DemoHeader from './components/DemoHeader';
import FloatingActions from './components/FloatingActions';
import HomeScreen from './components/HomeScreen';
import LoginSheet from './components/LoginSheet';
import OrdersScreen from './components/OrdersScreen';
import OwnerScreen from './components/OwnerScreen';
import PromoScreen from './components/PromoScreen';
import type { PromoTab } from './components/PromoScreen';
import Toast from './components/Toast';
import BranchSheet from './components/sheets/BranchSheet';
import MemberSheet from './components/sheets/MemberSheet';
import RoleSheet from './components/sheets/RoleSheet';
import type { Branch, Product, RoutineList } from './data/seed';
import { BRANCHES, PRODUCTS, ROUTINE_LISTS } from './data/seed';
import type { CreateOrderResult } from './lib/api';
import { firstOf } from './lib/collections';
import type { Session } from './lib/session';
import { clearSession, loadSession, saveSession } from './lib/session';
import type { StockState } from './lib/stock';
import { isAvailable } from './lib/stock';
import type { Fulfillment, Role, Screen, Sheet } from './types';

const DEFAULT_BRANCH = firstOf(BRANCHES);

export default function App() {
  const [role, setRole] = useState<Role>('customer');
  const [screen, setScreen] = useState<Screen>('home');
  const [branchId, setBranchId] = useState(DEFAULT_BRANCH.id);
  const [adminBranchId, setAdminBranchId] = useState(DEFAULT_BRANCH.id);
  const [stock, setStock] = useState<StockState>({});
  const [fulfillment, setFulfillment] = useState<Fulfillment>('delivery');
  const [cart, setCart] = useState<Record<string, number>>({ beras: 1, susu: 2 });
  const [catalogQuery, setCatalogQuery] = useState('');
  const [catalogCategory, setCatalogCategory] = useState('Semua');
  const [catalogOnEntry, setCatalogOnEntry] = useState(false);
  const [promoEntryTab, setPromoEntryTab] = useState<PromoTab>('special');
  const [routineLists, setRoutineLists] = useState<RoutineList[]>(ROUTINE_LISTS);
  const [returnTo, setReturnTo] = useState<Screen>('home');
  const [sheet, setSheet] = useState<Sheet>(null);
  const [toast, setToast] = useState<{ id: number; text: string } | null>(null);
  const [session, setSession] = useState<Session | null>(() => loadSession());
  const [pendingCheckout, setPendingCheckout] = useState(false);

  const branch = BRANCHES.find((item) => item.id === branchId) ?? DEFAULT_BRANCH;
  const adminBranch = BRANCHES.find((item) => item.id === adminBranchId) ?? DEFAULT_BRANCH;
  const cartCount = Object.values(cart).reduce((sum, qty) => sum + qty, 0);
  const availability = useMemo(() => {
    const map: Record<string, boolean> = {};
    for (const product of PRODUCTS) map[product.id] = isAvailable(stock, branchId, product);
    return map;
  }, [stock, branchId]);

  const showToast = (text: string) => setToast({ id: Date.now(), text });

  const add = (id: string) => setCart((current) => ({ ...current, [id]: (current[id] ?? 0) + 1 }));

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
        if (item.qty > 0) next[item.id] = (next[item.id] ?? 0) + item.qty;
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
    if (!session) {
      setPendingCheckout(true);
      setSheet('login');
      showToast('Masuk dulu untuk membuat pesanan.');
      return;
    }
    if (screen !== 'checkout') setReturnTo(screen);
    setScreen('checkout');
    window.scrollTo(0, 0);
  };

  const completeLogin = (next: Session) => {
    saveSession(next);
    setSession(next);
    setSheet(null);
    showToast(`Masuk sebagai ${next.member.name}.`);
    if (pendingCheckout) {
      setPendingCheckout(false);
      setReturnTo(screen);
      setScreen('checkout');
      window.scrollTo(0, 0);
    }
  };

  const logout = () => {
    clearSession();
    setSession(null);
    showToast('Sesi di perangkat ini diakhiri.');
  };

  const handleOrderCreated = (result: CreateOrderResult) => {
    setCart({});
    setSession((current) => {
      if (!current) return current;
      const next: Session = {
        ...current,
        member: { ...current.member, points: result.member.points_balance },
      };
      saveSession(next);
      return next;
    });
    showToast(`Pesanan ${result.order.order_number} tersimpan.`);
  };

  const openVouchers = () => {
    setPromoEntryTab('voucher');
    setScreen('promo');
    window.scrollTo(0, 0);
  };

  const openCatalog = (query: string) => {
    setCatalogQuery(query);
    setCatalogCategory('Semua');
    setCatalogOnEntry(true);
    setScreen('belanja');
    window.scrollTo(0, 0);
  };

  const openCategory = (category: string) => {
    setCatalogQuery('');
    setCatalogCategory(category);
    setCatalogOnEntry(true);
    setScreen('belanja');
    window.scrollTo(0, 0);
  };

  const selectBranch = (next: Branch) => {
    setBranchId(next.id);
    setSheet(null);
    showToast(`Cabang aktif: ${next.name}, ${next.city}.`);
  };

  const enterRole = (next: Role) => {
    setSheet(null);
    if (next === 'admin') setAdminBranchId(branchId);
    setRole(next);
    setScreen('home');
    setReturnTo('home');
    window.scrollTo(0, 0);
    showToast(
      next === 'admin'
        ? 'Mode demo admin cabang.'
        : next === 'owner'
          ? 'Mode demo owner: hanya pantau.'
          : 'Tampilan pelanggan.',
    );
  };

  const exitDemo = () => {
    setRole('customer');
    setScreen('home');
    setReturnTo('home');
    window.scrollTo(0, 0);
    showToast('Kembali ke tampilan pelanggan.');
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

  useEffect(() => {
    if (!sheet) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setSheet(null);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener('keydown', onKey);
    };
  }, [sheet]);

  return (
    <div className={screen === 'home' ? 'app app--home' : 'app'}>
      {role === 'customer' ? (
        <>
          <AppHeader
            branch={branch}
            screen={screen}
            onOpenBranch={() => setSheet('branch')}
            onNavigate={navigate}
          />

          {screen === 'home' ? (
            <HomeScreen
              branch={branch}
              fulfillment={fulfillment}
              cart={cart}
              availability={availability}
              member={session?.member ?? null}
              onAdd={add}
              onDec={dec}
              onOpenMember={() => setSheet('member')}
              onLogin={() => setSheet('login')}
              onNavigate={navigate}
              onSearch={openCatalog}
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
              signedIn={Boolean(session)}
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
              onFulfillment={setFulfillment}
              onOpenBranch={() => setSheet('branch')}
              onLogin={() => setSheet('login')}
              onBack={() => navigate(returnTo)}
              onShop={() => navigate('belanja')}
              onOrders={() => navigate('orders')}
              onOrderCreated={handleOrderCreated}
            />
          ) : (
            <AccountScreen
              branch={branch}
              fulfillment={fulfillment}
              routineCount={session ? routineLists.length : 0}
              member={session?.member ?? null}
              onOpenBranch={() => setSheet('branch')}
              onOpenMember={() => setSheet('member')}
              onOpenPromo={openVouchers}
              onOpenShop={() => navigate('belanja')}
              onOpenOrders={() => navigate('orders')}
              onLogin={() => setSheet('login')}
              onLogout={logout}
            />
          )}

          {screen !== 'checkout' ? (
            <FloatingActions
              cartCount={cartCount}
              onCheckout={openCheckout}
              onOpenRoles={() => setSheet('roles')}
            />
          ) : null}

          <BottomNav screen={screen} onNavigate={navigate} />
        </>
      ) : (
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
            <OwnerScreen stock={stock} />
          )}
        </>
      )}

      <AnimatePresence>
        {role === 'customer' && sheet === 'branch' ? (
          <BranchPage
            key="branch"
            branch={branch}
            fulfillment={fulfillment}
            onFulfillment={setFulfillment}
            onSelect={selectBranch}
            onClose={() => setSheet(null)}
          />
        ) : null}
        {role === 'customer' && sheet === 'member' ? (
          <MemberSheet
            key="member"
            member={session?.member ?? null}
            onLogin={() => setSheet('login')}
            onClose={() => setSheet(null)}
          />
        ) : null}
        {role === 'customer' && sheet === 'login' ? (
          <LoginSheet
            key="login"
            onClose={() => {
              setSheet(null);
              setPendingCheckout(false);
            }}
            onSuccess={completeLogin}
          />
        ) : null}
        {role === 'admin' && sheet === 'adminBranch' ? (
          <BranchSheet
            key="admin-branch"
            branch={adminBranch}
            fulfillment={fulfillment}
            variant="admin"
            onFulfillment={setFulfillment}
            onSelect={selectAdminBranch}
            onClose={() => setSheet(null)}
          />
        ) : null}
        {role === 'customer' && sheet === 'roles' ? (
          <RoleSheet key="roles" role={role} onSelect={enterRole} onClose={() => setSheet(null)} />
        ) : null}
      </AnimatePresence>

      <Toast id={toast?.id ?? 0} message={toast?.text ?? null} />
    </div>
  );
}
