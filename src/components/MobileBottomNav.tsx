import { ArrowLeftRight, Home, ReceiptText, ShoppingCart, Tag, User } from 'lucide-react';
import { useFreshStore } from '../state/FreshStoreContext';
import type { CustomerTab } from '../types/freshgroup';
import { calculateCartSummary, formatRupiah } from '../utils/commerce';

interface MobileBottomNavProps {
  onOpenCart: () => void;
}

const NAV_ITEMS: Array<{
  id: CustomerTab;
  label: string;
  Icon: typeof Home;
}> = [
  { id: 'home', label: 'Beranda', Icon: Home },
  { id: 'promo', label: 'Promo', Icon: Tag },
  { id: 'orders', label: 'Pesanan', Icon: ReceiptText },
  { id: 'account', label: 'Akun', Icon: User },
];

export function MobileBottomNav({ onOpenCart }: MobileBottomNavProps) {
  const {
    customerTab,
    setCustomerTab,
    setMode,
    fulfillmentType,
    cartItems,
    cartCount,
    catalog,
    activeBranch,
    orders,
    member,
  } = useFreshStore();

  const activeOrderCount = orders.filter(
    (o) =>
      o.memberCode === member.memberCode &&
      o.status !== 'completed' &&
      o.status !== 'cancelled'
  ).length;

  const summary = calculateCartSummary({
    cartItems,
    catalog,
    branch: activeBranch,
    fulfillmentType,
    voucher: null,
    usePoints: false,
    availablePoints: member.pointsBalance,
  });

  return (
    <div className="sticky bottom-0 z-30 w-full">
      {/* Dark Floating Mini-Cart Bar + Quick Mode Owner Switcher */}
      {cartCount > 0 && (
        <div className="px-3 pb-2">
          <div className="flex items-center justify-between gap-2 rounded-2xl bg-[#0F172A] px-3 py-2 text-white shadow-lg">
            <button
              type="button"
              onClick={onOpenCart}
              aria-label={`Buka keranjang belanja, ${cartCount} barang, total ${formatRupiah(summary.subtotal)}`}
              className="flex min-h-[44px] min-w-0 flex-1 items-center gap-2.5 text-left"
            >
              <span className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#1E293B]">
                <ShoppingCart className="h-4 w-4 text-white" strokeWidth={1.75} aria-hidden="true" />
                <span className="tabular-nums absolute -top-1.5 -right-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#DC2626] px-1 text-[10px] font-bold text-white">
                  {cartCount}
                </span>
              </span>

              <span className="min-w-0">
                <span className="block text-[10px] text-[#CBD5E1]">Subtotal Belanja</span>
                <span className="tabular-nums block truncate text-sm font-bold text-white">
                  {formatRupiah(summary.subtotal)}
                </span>
              </span>

              <span className="tabular-nums shrink-0 rounded-md border border-[#059669]/40 bg-[#065F46] px-1.5 py-0.5 text-[10px] font-bold text-[#ECFDF5]">
                +{summary.pointsEarned} Poin
              </span>
            </button>

            <button
              type="button"
              onClick={() => setMode('branch_admin')}
              aria-label="Alihkan ke Mode Admin Cabang"
              className="flex min-h-[40px] shrink-0 items-center gap-1 rounded-xl border border-[#F59E0B]/40 bg-[#1E293B] px-2.5 text-[11px] font-bold text-[#FDE68A] hover:bg-[#334155]"
            >
              <ArrowLeftRight className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
              <span>Admin</span>
            </button>
          </div>
        </div>
      )}

      <nav
        aria-label="Navigasi Utama Pelanggan"
        className="grid grid-cols-4 border-t border-[#E2E8F0] bg-white"
      >
        {NAV_ITEMS.map(({ id, label, Icon }) => {
          const isActive = customerTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setCustomerTab(id)}
              aria-current={isActive ? 'page' : undefined}
              className={`relative flex min-h-[56px] flex-col items-center justify-center gap-0.5 px-1 py-1.5 text-[11px] font-semibold transition-colors ${
                isActive ? 'text-[#059669]' : 'text-[#475569] hover:text-[#0F172A]'
              }`}
            >
              <span className="relative flex items-center justify-center">
                <Icon
                  className="h-5 w-5"
                  strokeWidth={isActive ? 2.25 : 1.75}
                  aria-hidden="true"
                />
                {id === 'orders' && activeOrderCount > 0 && (
                  <span
                    aria-label={`${activeOrderCount} pesanan aktif`}
                    className="tabular-nums absolute -top-1.5 -right-2.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#DC2626] px-1 text-[10px] font-bold text-white"
                  >
                    {activeOrderCount}
                  </span>
                )}
              </span>
              <span className="whitespace-nowrap">{label}</span>
              {isActive && (
                <span
                  aria-hidden="true"
                  className="absolute top-0 inset-x-4 h-0.5 rounded-b bg-[#059669]"
                />
              )}
            </button>
          );
        })}
      </nav>
    </div>
  );
}
