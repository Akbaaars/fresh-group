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
      className="fixed inset-0 z-50 flex justify-end bg-slate-950/55 backdrop-blur-sm"
    >
      <div className="w-full max-w-lg bg-white h-full flex flex-col border-l border-slate-200">
        {/* Drawer Header */}
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <div>
            <h2 id="drawer-cart-title" className="text-lg font-bold text-slate-900">
              {step === 'cart' ? 'Keranjang & Tebus Murah' : 'Checkout Ringkas'}
            </h2>
            <p className="text-xs text-slate-500">
              {branch.name} · {fulfillmentType === 'delivery' ? 'Antar ke Alamat' : 'Ambil di Toko'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup Keranjang"
            className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Step Indicator Tabs */}
        <div className="px-5 pt-3 pb-2 border-b border-slate-100 flex items-center gap-4 text-sm">
          <button
            type="button"
            onClick={() => setStep('cart')}
            className={`pb-2 border-b-2 font-semibold cursor-pointer ${
              step === 'cart'
                ? 'border-emerald-600 text-emerald-700'
                : 'border-transparent text-slate-500'
            }`}
          >
            1. Keranjang ({activeCartItems.reduce((a, b) => a + b.qty, 0)})
          </button>
          <button
            type="button"
            disabled={activeCartItems.length === 0}
            onClick={() => setStep('checkout')}
            className={`pb-2 border-b-2 font-semibold cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
              step === 'checkout'
                ? 'border-emerald-600 text-emerald-700'
                : 'border-transparent text-slate-500'
            }`}
          >
            2. Pengiriman &amp; Pembayaran
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-6">
          {activeCartItems.length === 0 ? (
            <div className="py-16 text-center">
              <p className="text-base font-bold text-slate-900">Keranjang belanja masih kosong</p>
              <p className="text-sm text-slate-500 mt-1">
                Tambahkan kebutuhan harian dari katalog untuk membuka promo Tebus Murah.
              </p>
              <button
                type="button"
                onClick={onClose}
                className="mt-5 px-5 py-2.5 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 cursor-pointer"
              >
                Mulai Belanja
              </button>
            </div>
          ) : step === 'cart' ? (
            <>
              {/* Free Shipping Progress */}
              <div className="p-4 rounded-xl bg-emerald-50/70 border border-emerald-200">
                <div className="flex items-center justify-between text-xs font-semibold text-emerald-900">
                  <span>
                    {fulfillmentType === 'pickup'
                      ? 'Ambil di Toko (Pick-up) selalu Gratis Ongkir'
                      : totals.freeShippingUnlocked
                      ? 'Selamat! Gratis Ongkir Kurir Toko Terbuka'
                      : `Tambah ${formatRupiah(totals.freeShippingRemaining)} lagi untuk Gratis Ongkir`}
                  </span>
                  <span className="tabular-nums">{totals.freeShippingProgressPct}%</span>
                </div>
                <div className="mt-2 h-2 bg-emerald-200/70 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-emerald-600 transition-all duration-300"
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
                      className="p-3.5 rounded-xl border border-slate-200 bg-white space-y-2.5"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-xs text-slate-500">
                            {prod.isTebusMurah ? 'Promo Tebus Murah' : prod.category} · {prod.unit}
                          </p>
                          <h3 className="text-sm font-bold text-slate-900 mt-0.5">{prod.name}</h3>
                          <p className="text-sm font-extrabold text-emerald-700 tabular-nums mt-1">
                            {formatRupiah(prod.effectivePrice)}
                          </p>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => onUpdateQty(item.productId, -1)}
                            aria-label={`Kurangi ${prod.name}`}
                            className="w-10 h-10 rounded-lg border border-slate-200 flex items-center justify-center text-slate-700 hover:bg-slate-50 cursor-pointer"
                          >
                            {item.qty === 1 ? (
                              <Trash2 className="w-4 h-4 text-rose-600" />
                            ) : (
                              <Minus className="w-4 h-4" />
                            )}
                          </button>
                          <span className="w-6 text-center text-sm font-bold tabular-nums">
                            {item.qty}
                          </span>
                          <button
                            type="button"
                            disabled={prod.isTebusMurah && item.qty >= 1}
                            onClick={() => onUpdateQty(item.productId, 1)}
                            aria-label={`Tambah ${prod.name}`}
                            className="w-10 h-10 rounded-lg border border-slate-200 flex items-center justify-center text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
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
                          className="w-full px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-emerald-600 focus:bg-white"
                        />
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Automatic Tebus Murah Shelf */}
              <div className="pt-4 border-t border-slate-200">
                <div className="flex items-center justify-between gap-2 mb-3">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">
                      Rak Tebus Murah Otomatis
                    </h3>
                    <p className="text-xs text-slate-500">
                      {tebusStatus.unlocked
                        ? 'Terbuka! Pilih produk tebus murah (maks. 1 per SKU).'
                        : `Belanja reguler ${formatRupiah(tebusStatus.remaining)} lagi untuk membuka harga subsidi.`}
                    </p>
                  </div>
                  {tebusStatus.unlocked ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" aria-hidden="true" />
                  ) : (
                    <Lock className="w-5 h-5 text-slate-400 shrink-0" aria-hidden="true" />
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
                            ? 'bg-orange-50/50 border-orange-200'
                            : 'bg-slate-50 border-slate-200 opacity-70'
                        }`}
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-slate-900 truncate">{tm.name}</p>
                          <div className="flex items-center gap-2 mt-0.5 tabular-nums">
                            <span className="text-xs text-slate-400 line-through">
                              {formatRupiah(tm.basePrice)}
                            </span>
                            <span className="text-sm font-extrabold text-orange-700">
                              {formatRupiah(tm.effectivePrice)}
                            </span>
                            <span className="text-xs text-slate-500">· {tm.unit}</span>
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={!tebusStatus.unlocked || alreadyAdded || !tm.isAvailable}
                          onClick={() => onAddToCart(tm.id, true)}
                          className="px-3 py-2 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-not-allowed bg-orange-600 hover:bg-orange-700 disabled:bg-slate-200 disabled:text-slate-500 text-white"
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
                <p className="text-xs font-semibold text-slate-500 mb-2">Metode Pengambilan</p>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onChangeFulfillmentType('delivery');
                      onChangeSlot(DELIVERY_SLOTS[0]);
                    }}
                    className={`p-3 rounded-xl border text-left text-xs font-semibold cursor-pointer flex items-center gap-2 ${
                      fulfillmentType === 'delivery'
                        ? 'border-emerald-600 bg-emerald-50 text-emerald-900'
                        : 'border-slate-200 text-slate-700'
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
                    className={`p-3 rounded-xl border text-left text-xs font-semibold cursor-pointer flex items-center gap-2 ${
                      fulfillmentType === 'pickup'
                        ? 'border-emerald-600 bg-emerald-50 text-emerald-900'
                        : 'border-slate-200 text-slate-700'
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
                    className="block text-xs font-semibold text-slate-700 mb-1.5"
                  >
                    Alamat Pengiriman ({branch.regionCode})
                  </label>
                  <textarea
                    id="checkout-address"
                    rows={2}
                    value={deliveryAddress}
                    onChange={(e) => onChangeAddress(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl focus:outline-none focus:border-emerald-600"
                  />
                </div>
              ) : (
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700">
                  <p className="font-bold text-slate-900">Counter Pick-up {branch.name}</p>
                  <p className="mt-0.5">{branch.address}</p>
                </div>
              )}

              {/* Time Slot */}
              <div>
                <p className="text-xs font-semibold text-slate-700 mb-1.5">
                  Pilih Slot {fulfillmentType === 'delivery' ? 'Pengiriman' : 'Pengambilan'}
                </p>
                <div className="space-y-1.5">
                  {slots.map((slot) => (
                    <button
                      key={slot}
                      type="button"
                      onClick={() => onChangeSlot(slot)}
                      className={`w-full text-left px-3.5 py-2.5 rounded-xl border text-xs font-semibold cursor-pointer ${
                        deliverySlot === slot
                          ? 'border-emerald-600 bg-emerald-50 text-emerald-900'
                          : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {slot}
                    </button>
                  ))}
                </div>
              </div>

              {/* Voucher Selector */}
              <div>
                <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 mb-1.5">
                  <Ticket className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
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
                            ? 'border-emerald-600 bg-emerald-50'
                            : 'border-slate-200 bg-white hover:border-slate-300'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono-code text-xs font-bold text-emerald-700">
                            {v.code}
                          </span>
                          <span className="text-xs font-semibold text-slate-600">
                            {selected ? 'Dipakai' : eligible ? 'Pakai' : 'Belum Memenuhi Syarat'}
                          </span>
                        </div>
                        <p className="text-xs font-semibold text-slate-900 mt-1">{v.title}</p>
                        <p className="text-xs text-slate-500 mt-0.5">{v.subtitle}</p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 1-Click Points Toggle */}
              <div className="p-3.5 rounded-xl border border-amber-200 bg-amber-50/60 flex items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
                    <Coins className="w-4 h-4 text-amber-600" aria-hidden="true" />
                    <span>Gunakan Semua Fresh Poin</span>
                  </div>
                  <p className="text-xs text-slate-600 tabular-nums mt-0.5">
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
                  className={`px-3.5 py-2 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                    usePoints
                      ? 'bg-amber-600 text-white'
                      : 'bg-white border border-slate-300 text-slate-700'
                  }`}
                >
                  {usePoints ? 'Aktif' : 'Gunakan'}
                </button>
              </div>

              {/* Payment Method */}
              <div>
                <p className="text-xs font-semibold text-slate-700 mb-1.5">Metode Pembayaran</p>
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
                      className={`py-2.5 px-3 rounded-xl border text-xs font-semibold cursor-pointer ${
                        paymentMethod === pm.id
                          ? 'border-emerald-600 bg-emerald-50 text-emerald-900'
                          : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {pm.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Summary Breakdown */}
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2 text-xs tabular-nums">
                <div className="flex justify-between text-slate-600">
                  <span>Subtotal Belanja</span>
                  <span>{formatRupiah(totals.subtotal)}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Ongkos Kirim</span>
                  <span>
                    {totals.shippingFee === 0 ? 'Gratis' : formatRupiah(totals.shippingFee)}
                  </span>
                </div>
                {totals.voucherDiscount > 0 && (
                  <div className="flex justify-between text-emerald-700 font-semibold">
                    <span>Potongan Voucher ({selectedVoucherCode})</span>
                    <span>-{formatRupiah(totals.voucherDiscount)}</span>
                  </div>
                )}
                {totals.pointsDiscount > 0 && (
                  <div className="flex justify-between text-amber-700 font-semibold">
                    <span>Tukar {totals.pointsRedeemed.toLocaleString('id-ID')} Fresh Poin</span>
                    <span>-{formatRupiah(totals.pointsDiscount)}</span>
                  </div>
                )}
                <div className="pt-2 border-t border-slate-200 flex justify-between text-sm font-extrabold text-slate-900">
                  <span>Total Pembayaran</span>
                  <span>{formatRupiah(totals.grandTotal)}</span>
                </div>
                <p className="text-emerald-700 font-medium pt-1">
                  Anda akan mendapat +{totals.pointsEarned} Fresh Poin dari transaksi ini.
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Sticky Drawer Footer */}
        {activeCartItems.length > 0 && (
          <div className="p-4 border-t border-slate-200 bg-white">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-xs text-slate-500">Total Tagihan</p>
                <p className="text-lg font-extrabold text-slate-900 tabular-nums">
                  {formatRupiah(totals.grandTotal)}
                </p>
              </div>
              {step === 'cart' ? (
                <button
                  type="button"
                  onClick={() => setStep('checkout')}
                  className="px-6 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold transition-colors cursor-pointer whitespace-nowrap"
                >
                  Lanjut Checkout
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onPlaceOrder}
                  className="px-6 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold transition-colors cursor-pointer whitespace-nowrap"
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
