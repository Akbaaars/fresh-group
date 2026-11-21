import { useEffect, useState } from 'react';
import AppHeader from './components/AppHeader';
import BottomNav from './components/BottomNav';
import ComingSoon from './components/ComingSoon';
import HomeScreen from './components/HomeScreen';
import Toast from './components/Toast';
import BranchSheet from './components/sheets/BranchSheet';
import MemberSheet from './components/sheets/MemberSheet';
import type { Branch } from './data/seed';
import { BRANCHES } from './data/seed';
import type { Fulfillment, Screen, Sheet } from './types';

export default function App() {
  const [screen, setScreen] = useState<Screen>('home');
  const [branchId, setBranchId] = useState(BRANCHES[0].id);
  const [fulfillment, setFulfillment] = useState<Fulfillment>('delivery');
  const [cart, setCart] = useState<Record<string, number>>({ beras: 1, susu: 2 });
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

  const navigate = (next: Screen) => {
    setScreen(next);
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
        onCheckout={() => showToast('Checkout dibangun setelah layar Belanja.')}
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
          onToast={showToast}
        />
      ) : (
        <ComingSoon screen={screen} onHome={() => navigate('home')} />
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
