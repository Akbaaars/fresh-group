import { useEffect, useState } from 'react';
import AccountScreen from './components/AccountScreen';
import AppHeader from './components/AppHeader';
import BelanjaScreen from './components/BelanjaScreen';
import BottomNav from './components/BottomNav';
import CheckoutScreen from './components/CheckoutScreen';
import HomeScreen from './components/HomeScreen';
import OrdersScreen from './components/OrdersScreen';
import PromoScreen from './components/PromoScreen';
import type { PromoTab } from './components/PromoScreen';
import Toast from './components/Toast';
import BranchSheet from './components/sheets/BranchSheet';
import MemberSheet from './components/sheets/MemberSheet';
import type { Branch, RoutineList } from './data/seed';
import { BRANCHES, ROUTINE_LISTS } from './data/seed';
import type { Fulfillment, Screen, Sheet } from './types';

export default function App() {
  const [screen, setScreen] = useState<Screen>('home');
  const [branchId, setBranchId] = useState(BRANCHES[0].id);
  const [fulfillment, setFulfillment] = useState<Fulfillment>('delivery');
  const [cart, setCart] = useState<Record<string, number>>({ beras: 1, susu: 2 });
  const [catalogQuery, setCatalogQuery] = useState('');
  const [promoEntryTab, setPromoEntryTab] = useState<PromoTab>('special');
  const [routineLists, setRoutineLists] = useState<RoutineList[]>(ROUTINE_LISTS);
  const [returnTo, setReturnTo] = useState<Screen>('home');
  const [sheet, setSheet] = useState<Sheet>(null);
  const [toast, setToast] = useState<{ id: number; text: string } | null>(null);

  const branch = BRANCHES.find((item) => item.id === branchId) ?? BRANCHES[0];
  const cartCount = Object.values(cart).reduce((sum, qty) => sum + qty, 0);

  const showToast = (text: string) => setToast({ id: Date.now(), text });

  const add = (id: string) =>
    setCart((current) => ({ ...current, [id]: (current[id] ?? 0) + 1 }));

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

  const addRoutineList = (list: RoutineList) =>
    setRoutineLists((current) => [list, ...current]);

  const navigate = (next: Screen) => {
    if (next === 'belanja') setCatalogQuery('');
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

  const openVouchers = () => {
    setPromoEntryTab('voucher');
    setScreen('promo');
    window.scrollTo(0, 0);
  };

  const openCatalog = (query: string) => {
    setCatalogQuery(query);
    setScreen('belanja');
    window.scrollTo(0, 0);
  };

  const selectBranch = (next: Branch) => {
    setBranchId(next.id);
    setSheet(null);
    showToast(`Cabang aktif: ${next.name}, ${next.city}.`);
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
    <div className="app">
      <AppHeader
        branch={branch}
        fulfillment={fulfillment}
        screen={screen}
        cartCount={cartCount}
        onOpenBranch={() => setSheet('branch')}
        onNavigate={navigate}
        onCheckout={openCheckout}
      />

      {screen === 'home' ? (
        <HomeScreen
          branch={branch}
          fulfillment={fulfillment}
          cart={cart}
          onAdd={add}
          onDec={dec}
          onOpenMember={() => setSheet('member')}
          onNavigate={navigate}
          onSearch={openCatalog}
          onToast={showToast}
        />
      ) : screen === 'belanja' ? (
        <BelanjaScreen
          branch={branch}
          cart={cart}
          lists={routineLists}
          query={catalogQuery}
          onQueryChange={setCatalogQuery}
          onAdd={add}
          onDec={dec}
          onAddMany={addMany}
          onCreateList={addRoutineList}
          onToast={showToast}
        />
      ) : screen === 'promo' ? (
        <PromoScreen
          branch={branch}
          cart={cart}
          onAdd={add}
          onDec={dec}
          initialTab={promoEntryTab}
          onShop={() => navigate('belanja')}
          onToast={showToast}
        />
      ) : screen === 'orders' ? (
        <OrdersScreen
          onShop={() => navigate('belanja')}
          onOpenMember={() => setSheet('member')}
        />
      ) : screen === 'checkout' ? (
        <CheckoutScreen
          branch={branch}
          fulfillment={fulfillment}
          cart={cart}
          onFulfillment={setFulfillment}
          onOpenBranch={() => setSheet('branch')}
          onBack={() => navigate(returnTo)}
          onShop={() => navigate('belanja')}
        />
      ) : (
        <AccountScreen
          branch={branch}
          fulfillment={fulfillment}
          routineCount={routineLists.length}
          onOpenBranch={() => setSheet('branch')}
          onOpenMember={() => setSheet('member')}
          onOpenPromo={openVouchers}
          onOpenShop={() => navigate('belanja')}
          onOpenOrders={() => navigate('orders')}
        />
      )}

      <BottomNav screen={screen} onNavigate={navigate} />

      {sheet === 'branch' ? (
        <BranchSheet
          branch={branch}
          fulfillment={fulfillment}
          onFulfillment={setFulfillment}
          onSelect={selectBranch}
          onClose={() => setSheet(null)}
        />
      ) : null}
      {sheet === 'member' ? <MemberSheet onClose={() => setSheet(null)} /> : null}

      <Toast key={toast?.id ?? 'none'} message={toast?.text ?? null} />
    </div>
  );
}
