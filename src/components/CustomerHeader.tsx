import {
  Bell,
  ChevronDown,
  MapPin,
  ScanBarcode,
  Search,
  ShoppingBasket,
  Store,
  Truck,
  User,
  X,
} from 'lucide-react';
import { useFreshStore } from '../state/FreshStoreContext';

interface CustomerHeaderProps {
  searchQuery: string;
  onSearchChange: (value: string) => void;
  onOpenBranchModal: () => void;
  onOpenScannerModal: () => void;
}

export function CustomerHeader({
  searchQuery,
  onSearchChange,
  onOpenBranchModal,
  onOpenScannerModal,
}: CustomerHeaderProps) {
  const {
    activeBranch,
    regions,
    fulfillmentType,
    setFulfillmentType,
    orders,
    member,
    setCustomerTab,
  } = useFreshStore();

  const regionName =
    regions.find((r) => r.code === activeBranch.regionCode)?.name ?? activeBranch.regionCode;

  const activeOrderCount = orders.filter(
    (o) =>
      o.memberCode === member.memberCode &&
      o.status !== 'completed' &&
      o.status !== 'cancelled'
  ).length;

  return (
    <header className="sticky top-[49px] z-30 border-b border-[#E2E8F0]/80 bg-white/85 px-3 pt-2.5 pb-3 shadow-[0_2px_10px_rgba(15,23,42,0.05)] backdrop-blur-md supports-[backdrop-filter]:bg-white/80">
      {/* Row 1: Brand Tile + Branch Selector + Orders Bell & Profile */}
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onOpenBranchModal}
          aria-label={`Cabang belanja ${activeBranch.name} di ${regionName}. Ketuk untuk mengganti cabang.`}
          className="flex min-h-[44px] min-w-0 flex-1 items-center gap-2.5 rounded-lg text-left hover:bg-[#F8FAFC]"
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#059669]/25 bg-[#ECFDF5] text-[#059669]">
            <ShoppingBasket className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[10px] font-bold tracking-wider text-[#475569] uppercase">
              Toko Belanja · {regionName}
            </span>
            <span className="mt-0.5 flex items-center gap-1 text-xs font-bold text-[#0F172A]">
              <MapPin className="h-3.5 w-3.5 shrink-0 text-[#DC2626]" strokeWidth={2} aria-hidden="true" />
              <span className="truncate">{activeBranch.name}</span>
              <ChevronDown className="h-3.5 w-3.5 shrink-0 text-[#475569]" strokeWidth={2} aria-hidden="true" />
            </span>
          </span>
        </button>

        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={() => setCustomerTab('orders')}
            aria-label={`Notifikasi pesanan (${activeOrderCount} pesanan aktif)`}
            className="relative flex h-11 w-11 items-center justify-center rounded-full text-[#0F172A] hover:bg-[#F1F5F9]"
          >
            <Bell className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
            {activeOrderCount > 0 && (
              <span
                aria-hidden="true"
                className="absolute top-2.5 right-2.5 h-2 w-2 rounded-full bg-[#DC2626] ring-2 ring-white"
              />
            )}
          </button>

          <button
            type="button"
            onClick={() => setCustomerTab('account')}
            aria-label={`Profil member ${member.name}`}
            className="flex h-10 w-10 items-center justify-center rounded-full border border-[#059669]/30 bg-[#ECFDF5] text-xs font-bold text-[#065F46] hover:bg-[#D1FAE5]"
          >
            <User className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Row 2: Segmented Fulfillment Switcher */}
      <div
        role="radiogroup"
        aria-label="Pilih cara penerimaan pesanan"
        className="mt-2 grid grid-cols-2 gap-1 rounded-xl border border-[#E2E8F0] bg-[#F1F5F9] p-1"
      >
        <button
          type="button"
          role="radio"
          aria-checked={fulfillmentType === 'delivery'}
          onClick={() => setFulfillmentType('delivery')}
          className={`flex min-h-[38px] items-center justify-center gap-1.5 rounded-lg text-xs font-bold transition-colors ${
            fulfillmentType === 'delivery'
              ? 'border border-[#059669]/30 bg-white text-[#047857] shadow-xs'
              : 'text-[#475569] hover:text-[#0F172A]'
          }`}
        >
          <Truck className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
          <span>Antar ke Alamat</span>
        </button>

        <button
          type="button"
          role="radio"
          aria-checked={fulfillmentType === 'pickup'}
          onClick={() => setFulfillmentType('pickup')}
          className={`flex min-h-[38px] items-center justify-center gap-1.5 rounded-lg text-xs font-bold transition-colors ${
            fulfillmentType === 'pickup'
              ? 'border border-[#059669]/30 bg-white text-[#047857] shadow-xs'
              : 'text-[#475569] hover:text-[#0F172A]'
          }`}
        >
          <Store className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
          <span>Ambil di Toko</span>
        </button>
      </div>

      {/* Row 3: Search Input + Barcode Scanner */}
      <div className="mt-2.5 flex items-center gap-2">
        <div className="relative min-w-0 flex-1">
          <label htmlFor="fresh-search-input" className="sr-only">
            Cari beras, minyak, buah segar, atau kebutuhan harian
          </label>
          <Search
            className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#475569]"
            strokeWidth={1.75}
            aria-hidden="true"
          />
          <input
            id="fresh-search-input"
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Cari beras, minyak, buah segar..."
            className="h-11 w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] pr-10 pl-9 text-xs text-[#0F172A] placeholder:text-[#475569] focus:border-[#059669] focus:bg-white sm:text-sm"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              aria-label="Hapus pencarian"
              className="absolute top-1/2 right-0 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-r-xl text-[#475569] hover:text-[#0F172A]"
            >
              <X className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={onOpenScannerModal}
          aria-label="Pindai barcode produk di rak toko"
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#E2E8F0] bg-white text-[#059669] transition-colors hover:border-[#059669] hover:bg-[#ECFDF5]"
        >
          <ScanBarcode className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
        </button>
      </div>
    </header>
  );
}
