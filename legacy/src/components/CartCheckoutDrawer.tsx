import React, { useEffect, useState } from 'react';
import {
  X,
  Plus,
  Minus,
  Trash2,
  Lock,
  CheckCircle2,
  Truck,
  Store,
  Coins,
  Ticket,
} from 'lucide-react';
import {
  Branch,
  CartItem,
  CatalogProduct,
  FulfillmentType,
  MemberProfile,
  PaymentMethod,
  Voucher,
} from '../types/freshgroup';
import {
  CartCalculationResult,
  formatRupiah,
  isTebusMurahUnlocked,
} from '../utils/commerce';

interface CartCheckoutDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  branch: Branch;
  fulfillmentType: FulfillmentType;
  onChangeFulfillmentType: (type: FulfillmentType) => void;
  cart: CartItem[];
  catalogMap: Map<string, CatalogProduct>;
  tebusMurahCatalog: CatalogProduct[];
  totals: CartCalculationResult;
  member: MemberProfile;
  vouchers: Voucher[];
  selectedVoucherCode: string | null;
  onSelectVoucher: (code: string | null) => void;
  usePoints: boolean;
  onToggleUsePoints: (val: boolean) => void;
  onAddToCart: (productId: string, isTebusMurahItem: boolean) => void;
  onUpdateQty: (productId: string, delta: number) => void;
  onUpdateNote: (productId: string, notes: string) => void;
  deliveryAddress: string;
  onChangeAddress: (addr: string) => void;
  deliverySlot: string;
  onChangeSlot: (slot: string) => void;
  paymentMethod: PaymentMethod;
  onChangePaymentMethod: (pm: PaymentMethod) => void;
  onPlaceOrder: () => void;
}

const DELIVERY_SLOTS = [
  'Kirim Instan (≤ 45 Menit)',
  'Slot Siang (14:00 – 16:00 WIB)',
  'Slot Sore (17:00 – 19:00 WIB)',
];

const PICKUP_SLOTS = [
  'Siap Diambil (15 Menit)',
  'Ambil Hari Ini (16:00 – 18:00 WIB)',
];

export const CartCheckoutDrawer: React.FC<CartCheckoutDrawerProps> = ({
  isOpen,
  onClose,
  branch,
  fulfillmentType,
  onChangeFulfillmentType,
  cart,
  catalogMap,
  tebusMurahCatalog,
  totals,
  member,
  vouchers,
  selectedVoucherCode,
  onSelectVoucher,
  usePoints,
  onToggleUsePoints,
  onAddToCart,
  onUpdateQty,
  onUpdateNote,
  deliveryAddress,
  onChangeAddress,
  deliverySlot,
  onChangeSlot,
  paymentMethod,
  onChangePaymentMethod,
  onPlaceOrder,
}) => {
  const [step, setStep] = useState<'cart' | 'checkout'>('cart');

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const tebusStatus = isTebusMurahUnlocked(
    totals.regularSubtotal,
    branch.tebusMurahThreshold
  );
  const cartProductIds = new Set(cart.map((c) => c.productId));
  const activeCartItems = cart.filter((c) => c.qty > 0 && catalogMap.has(c.productId));

  const slots = fulfillmentType === 'delivery' ? DELIVERY_SLOTS : PICKUP_SLOTS;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="drawer-cart-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex justify-end bg-stone-950/55 backdrop-blur-sm"
    >
      <div className="w-full max-w-lg bg-white h-full flex flex-col border-l border-stone-200">
        {/* Drawer Header */}
        <div className="px-5 py-4 border-b border-stone-200 flex items-center justify-between gap-4">
          <div>
            <h2 id="drawer-cart-title" className="text-xl font-semibold text-stone-900">
              {step === 'cart' ? 'Keranjang & Tebus Murah' : 'Checkout Ringkas'}
            </h2>
            <p className="text-sm text-stone-500 mt-0.5">
              {branch.name} · {fulfillmentType === 'delivery' ? 'Antar ke Alamat' : 'Ambil di Toko'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup Keranjang"
            className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg border border-stone-200 text-stone-600 hover:bg-stone-50 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Step Indicator Tabs */}
        <div className="px-5 pt-3 pb-2 border-b border-stone-100 flex items-center gap-4 text-sm overflow-x-auto no-scrollbar">
          <button
            type="button"
            onClick={() => setStep('cart')}
            className={`pb-2 border-b-2 font-semibold cursor-pointer whitespace-nowrap ${
              step === 'cart'
                ? 'border-fresh-600 text-fresh-700'
                : 'border-transparent text-stone-500'
            }`}
          >
            1. Keranjang ({activeCartItems.reduce((a, b) => a + b.qty, 0)})
          </button>
          <button
            type="button"
            disabled={activeCartItems.length === 0}
            onClick={() => setStep('checkout')}
            className={`pb-2 border-b-2 font-semibold cursor-pointer whitespace-nowrap disabled:opacity-40 disabled:cursor-not-allowed ${
              step === 'checkout'
                ? 'border-fresh-600 text-fresh-700'
                : 'border-transparent text-stone-500'
            }`}
          >
            2. Checkout
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-6">
          {activeCartItems.length === 0 ? (
            <div className="py-16 text-center">
              <p className="text-base font-semibold text-stone-900">Keranjang belanja masih kosong</p>
              <p className="text-sm text-stone-500 mt-1">
                Tambahkan kebutuhan harian dari katalog untuk membuka promo Tebus Murah.
              </p>
              <button
                type="button"
                onClick={onClose}
                className="mt-5 px-5 py-2.5 rounded-xl bg-fresh-600 text-white text-sm font-semibold hover:bg-fresh-700 cursor-pointer"
              >
                Mulai Belanja
              </button>
            </div>
          ) : step === 'cart' ? (
            <>
              {/* Free Shipping Progress */}
              <div className="p-4 rounded-xl bg-fresh-50/70 border border-fresh-200">
                <div className="flex items-center justify-between gap-3 text-sm font-semibold text-fresh-900">
                  <span>
                    {fulfillmentType === 'pickup'
                      ? 'Ambil di Toko (Pick-up) selalu Gratis Ongkir'
                      : totals.freeShippingUnlocked
                      ? 'Selamat! Gratis Ongkir Kurir Toko Terbuka'
                      : `Tambah ${formatRupiah(totals.freeShippingRemaining)} lagi untuk Gratis Ongkir`}
                  </span>
                  <span className="tabular-nums shrink-0">{totals.freeShippingProgressPct}%</span>
                </div>
                <div className="mt-2 h-2 bg-fresh-200/70 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-fresh-600 transition-all duration-300"
                    style={{ width: `${totals.freeShippingProgressPct}%` }}
                  />
                </div>
              </div>

              {/* Cart Items */}
              <div className="space-y-3">
                {activeCartItems.map((item) => {
                  const prod = catalogMap.get(item.productId)!;
                  return (
                    <div
                      key={item.productId}
                      className="p-3.5 rounded-xl border border-stone-200 bg-white space-y-2.5"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-xs font-medium tracking-wide text-stone-500">
                            {prod.isTebusMurah ? 'Promo Tebus Murah' : prod.category} · {prod.unit}
                          </p>
                          <h3 className="text-base font-semibold leading-snug text-stone-900 mt-0.5">{prod.name}</h3>
                          <p className="text-base font-semibold text-fresh-700 tabular-nums mt-1">
                            {formatRupiah(prod.effectivePrice)}
                          </p>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => onUpdateQty(item.productId, -1)}
                            aria-label={`Kurangi ${prod.name}`}
                            className="w-10 h-10 rounded-lg border border-stone-200 flex items-center justify-center text-stone-700 hover:bg-stone-50 cursor-pointer"
                          >
                            {item.qty === 1 ? (
                              <Trash2 className="w-4 h-4 text-promo-600" />
                            ) : (
                              <Minus className="w-4 h-4" />
                            )}
                          </button>
                          <span className="w-7 text-center text-base font-semibold tabular-nums">
                            {item.qty}
                          </span>
                          <button
                            type="button"
                            disabled={prod.isTebusMurah && item.qty >= 1}
                            onClick={() => onUpdateQty(item.productId, 1)}
                            aria-label={`Tambah ${prod.name}`}
                            className="w-10 h-10 rounded-lg border border-stone-200 flex items-center justify-center text-stone-700 hover:bg-stone-50 disabled:opacity-40 cursor-pointer"
                          >
                            <Plus className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      {!prod.isTebusMurah && (
                        <input
                          type="text"
                          value={item.notes}
                          onChange={(e) => onUpdateNote(item.productId, e.target.value)}
                          placeholder="Catatan kasir/picker (opsional, misal: pilih yang matang)"
                          aria-label={`Catatan untuk ${prod.name}`}
                          className="w-full px-3 py-2 text-sm bg-stone-50 border border-stone-200 rounded-lg text-stone-800 placeholder:text-stone-400 focus:outline-none focus:border-fresh-600 focus:bg-white"
                        />
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Automatic Tebus Murah Shelf */}
              <div className="pt-4 border-t border-stone-200">
                <div className="flex items-center justify-between gap-2 mb-3">
                  <div>
                    <h3 className="text-base font-semibold text-stone-900">
                      Rak Tebus Murah Otomatis
                    </h3>
                    <p className="text-sm text-stone-500 mt-0.5">
                      {tebusStatus.unlocked
                        ? 'Terbuka! Pilih produk tebus murah (maks. 1 per SKU).'
                        : `Belanja reguler ${formatRupiah(tebusStatus.remaining)} lagi untuk membuka harga subsidi.`}
                    </p>
                  </div>
                  {tebusStatus.unlocked ? (
                    <CheckCircle2 className="w-5 h-5 text-fresh-600 shrink-0" aria-hidden="true" />
                  ) : (
                    <Lock className="w-5 h-5 text-stone-400 shrink-0" aria-hidden="true" />
                  )}
                </div>

                <div className="space-y-2.5">
                  {tebusMurahCatalog.map((tm) => {
                    const alreadyAdded = cartProductIds.has(tm.id);
                    return (
                      <div
                        key={tm.id}
                        className={`p-3 rounded-xl border flex items-center justify-between gap-3 ${
                          tebusStatus.unlocked
                            ? 'bg-brand-50/50 border-brand-200'
                            : 'bg-stone-50 border-stone-200 opacity-70'
                        }`}
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-stone-900 truncate">{tm.name}</p>
                          <div className="flex items-center gap-2 mt-0.5 tabular-nums">
                            <span className="text-xs text-stone-400 line-through">
                              {formatRupiah(tm.basePrice)}
                            </span>
                            <span className="text-base font-semibold text-brand-700">
                              {formatRupiah(tm.effectivePrice)}
                            </span>
                            <span className="text-xs text-stone-500">· {tm.unit}</span>
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={!tebusStatus.unlocked || alreadyAdded || !tm.isAvailable}
                          onClick={() => onAddToCart(tm.id, true)}
                          className="px-3.5 py-2.5 rounded-lg text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-not-allowed bg-brand-700 hover:bg-brand-800 disabled:bg-stone-200 disabled:text-stone-500 text-white"
                        >
                          {alreadyAdded ? 'Di Keranjang' : tebusStatus.unlocked ? '+ Tebus' : 'Terkunci'}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            </>
          ) : (
            /* Single-Screen Checkout Step */
            <div className="space-y-5">
              {/* Fulfillment Switch */}
              <div>
                <p className="text-sm font-semibold text-stone-500 mb-2">Metode Pengambilan</p>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onChangeFulfillmentType('delivery');
                      onChangeSlot(DELIVERY_SLOTS[0]);
                    }}
                    className={`p-3 rounded-xl border text-left text-sm font-semibold cursor-pointer flex items-center gap-2 ${
                      fulfillmentType === 'delivery'
                        ? 'border-fresh-600 bg-fresh-50 text-fresh-900'
                        : 'border-stone-200 text-stone-700'
                    }`}
                  >
                    <Truck className="w-4 h-4 shrink-0" />
                    <span>Antar Kurir Toko</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onChangeFulfillmentType('pickup');
                      onChangeSlot(PICKUP_SLOTS[0]);
                    }}
                    className={`p-3 rounded-xl border text-left text-sm font-semibold cursor-pointer flex items-center gap-2 ${
                      fulfillmentType === 'pickup'
                        ? 'border-fresh-600 bg-fresh-50 text-fresh-900'
                        : 'border-stone-200 text-stone-700'
                    }`}
                  >
                    <Store className="w-4 h-4 shrink-0" />
                    <span>Ambil di Toko (Gratis)</span>
                  </button>
                </div>
              </div>

              {/* Address or Pick-up Note */}
              {fulfillmentType === 'delivery' ? (
                <div>
                  <label
                    htmlFor="checkout-address"
                    className="block text-sm font-semibold text-stone-700 mb-1.5"
                  >
                    Alamat Pengiriman ({branch.regionCode})
                  </label>
                  <textarea
                    id="checkout-address"
                    rows={2}
                    value={deliveryAddress}
                    onChange={(e) => onChangeAddress(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-stone-300 rounded-xl focus:outline-none focus:border-fresh-600"
                  />
                </div>
              ) : (
                <div className="p-3.5 rounded-xl bg-stone-50 border border-stone-200 text-sm text-stone-700">
                  <p className="font-semibold text-stone-900">Counter Pick-up {branch.name}</p>
                  <p className="mt-0.5 leading-relaxed">{branch.address}</p>
                </div>
              )}

              {/* Time Slot */}
              <div>
                <p className="text-sm font-semibold text-stone-700 mb-1.5">
                  Pilih Slot {fulfillmentType === 'delivery' ? 'Pengiriman' : 'Pengambilan'}
                </p>
                <div className="space-y-1.5">
                  {slots.map((slot) => (
                    <button
                      key={slot}
                      type="button"
                      onClick={() => onChangeSlot(slot)}
                      className={`w-full text-left px-3.5 py-2.5 rounded-xl border text-sm font-semibold cursor-pointer ${
                        deliverySlot === slot
                          ? 'border-fresh-600 bg-fresh-50 text-fresh-900'
                          : 'border-stone-200 text-stone-700 hover:bg-stone-50'
                      }`}
                    >
                      {slot}
                    </button>
                  ))}
                </div>
              </div>

              {/* Voucher Selector */}
              <div>
                <div className="flex items-center gap-1.5 text-sm font-semibold text-stone-700 mb-1.5">
                  <Ticket className="w-4 h-4 text-fresh-600" aria-hidden="true" />
                  <span>Pilih Voucher Promo</span>
                </div>
                <div className="space-y-2">
                  {vouchers.map((v) => {
                    const selected = selectedVoucherCode === v.code;
                    const regionOk = !v.regionCode || v.regionCode === branch.regionCode;
                    const minOk = totals.subtotal >= v.minPurchase;
                    const eligible = regionOk && minOk;

                    return (
                      <button
                        key={v.code}
                        type="button"
                        disabled={!eligible}
                        onClick={() => onSelectVoucher(selected ? null : v.code)}
                        className={`w-full text-left p-3 rounded-xl border transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                          selected
                            ? 'border-fresh-600 bg-fresh-50'
                            : 'border-stone-200 bg-white hover:border-stone-300'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono-code text-sm font-semibold text-fresh-700">
                            {v.code}
                          </span>
                          <span className="text-xs font-semibold text-stone-600">
                            {selected ? 'Dipakai' : eligible ? 'Pakai' : 'Belum Memenuhi Syarat'}
                          </span>
                        </div>
                        <p className="text-sm font-semibold text-stone-900 mt-1">{v.title}</p>
                        <p className="text-sm text-stone-500 mt-0.5 leading-snug">{v.subtitle}</p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 1-Click Points Toggle */}
              <div className="p-3.5 rounded-xl border border-brand-200 bg-brand-50/60 flex items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-1.5 text-sm font-semibold text-stone-900">
                    <Coins className="w-4 h-4 text-brand-600" aria-hidden="true" />
                    <span>Gunakan Semua Fresh Poin</span>
                  </div>
                  <p className="text-sm text-stone-600 tabular-nums mt-0.5">
                    Saldo: {member.pointsBalance.toLocaleString('id-ID')} Poin (hemat s.d.{' '}
                    {formatRupiah(member.pointsBalance)})
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={usePoints}
                  aria-label="Gunakan Semua Fresh Poin"
                  onClick={() => onToggleUsePoints(!usePoints)}
                  className={`px-3.5 py-2 rounded-lg text-sm font-semibold cursor-pointer transition-colors ${
                    usePoints
                      ? 'bg-brand-700 text-white'
                      : 'bg-white border border-stone-300 text-stone-700'
                  }`}
                >
                  {usePoints ? 'Aktif' : 'Gunakan'}
                </button>
              </div>

              {/* Payment Method */}
              <div>
                <p className="text-sm font-semibold text-stone-700 mb-1.5">Metode Pembayaran</p>
                <div className="grid grid-cols-2 gap-2">
                  {(
                    [
                      { id: 'QRIS', label: 'QRIS Instan' },
                      { id: 'VA', label: 'Virtual Account' },
                      { id: 'COD', label: 'COD (Kurir Toko)' },
                      { id: 'KASIR', label: 'Bayar di Kasir' },
                    ] as const
                  ).map((pm) => (
                    <button
                      key={pm.id}
                      type="button"
                      onClick={() => onChangePaymentMethod(pm.id)}
                      className={`py-2.5 px-3 rounded-xl border text-sm font-semibold cursor-pointer ${
                        paymentMethod === pm.id
                          ? 'border-fresh-600 bg-fresh-50 text-fresh-900'
                          : 'border-stone-200 text-stone-700 hover:bg-stone-50'
                      }`}
                    >
                      {pm.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Summary Breakdown */}
              <div className="p-4 rounded-xl bg-stone-50 border border-stone-200 space-y-2 text-sm tabular-nums">
                <div className="flex justify-between text-stone-600">
                  <span>Subtotal Belanja</span>
                  <span>{formatRupiah(totals.subtotal)}</span>
                </div>
                <div className="flex justify-between text-stone-600">
                  <span>Ongkos Kirim</span>
                  <span>
                    {totals.shippingFee === 0 ? 'Gratis' : formatRupiah(totals.shippingFee)}
                  </span>
                </div>
                {totals.voucherDiscount > 0 && (
                  <div className="flex justify-between text-fresh-700 font-semibold">
                    <span>Potongan Voucher ({selectedVoucherCode})</span>
                    <span>-{formatRupiah(totals.voucherDiscount)}</span>
                  </div>
                )}
                {totals.pointsDiscount > 0 && (
                  <div className="flex justify-between text-brand-700 font-semibold">
                    <span>Tukar {totals.pointsRedeemed.toLocaleString('id-ID')} Fresh Poin</span>
                    <span>-{formatRupiah(totals.pointsDiscount)}</span>
                  </div>
                )}
                <div className="pt-2 border-t border-stone-200 flex items-baseline justify-between gap-3">
                  <span className="text-base font-semibold text-stone-900">Total</span>
                  <span className="text-lg font-bold text-stone-900 whitespace-nowrap">
                    {formatRupiah(totals.grandTotal)}
                  </span>
                </div>
                <p className="text-sm text-fresh-700 font-medium pt-1 leading-snug">
                  Anda akan mendapat +{totals.pointsEarned} Fresh Poin dari transaksi ini.
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Sticky Drawer Footer */}
        {activeCartItems.length > 0 && (
          <div className="px-4 pt-4 pb-[calc(1rem+env(safe-area-inset-bottom))] border-t border-stone-200 bg-white">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-baseline justify-between gap-3 sm:block">
                <p className="text-sm text-stone-500">Total Tagihan</p>
                <p className="text-xl font-bold text-stone-900 tabular-nums whitespace-nowrap">
                  {formatRupiah(totals.grandTotal)}
                </p>
              </div>
              {step === 'cart' ? (
                <button
                  type="button"
                  onClick={() => setStep('checkout')}
                  className="w-full sm:w-auto min-h-[48px] px-6 py-3 rounded-xl bg-fresh-600 hover:bg-fresh-700 text-white text-base font-semibold transition-colors cursor-pointer whitespace-nowrap"
                >
                  Lanjut Checkout
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onPlaceOrder}
                  className="w-full sm:w-auto min-h-[48px] px-6 py-3 rounded-xl bg-fresh-600 hover:bg-fresh-700 text-white text-base font-semibold transition-colors cursor-pointer whitespace-nowrap"
                >
                  Buat Pesanan
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
