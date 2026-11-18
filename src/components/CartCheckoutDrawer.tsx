import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  Check,
  CheckCircle2,
  CreditCard,
  Minus,
  Plus,
  ShoppingBag,
  Sparkles,
  Store,
  Ticket,
  Trash2,
  Truck,
  X,
} from 'lucide-react';
import { useFreshStore } from '../state/FreshStoreContext';
import type { FulfillmentType, PaymentMethod } from '../types/freshgroup';
import { calculateCartSummary, formatRupiah } from '../utils/commerce';
import { ProductImage } from './ProductImage';

interface CartCheckoutDrawerProps {
  isOpen: boolean;
  initialVoucherCode?: string | null;
  onClose: () => void;
}

const DELIVERY_SLOTS = [
  'Kirim Instan (≤ 45 Menit)',
  'Slot Siang (13:00 – 15:00 WIB)',
  'Slot Sore (16:00 – 18:00 WIB)',
];

const PICKUP_SLOTS = [
  'Siap Diambil (15 Menit)',
  'Ambil Hari Ini (14:00 – 17:00 WIB)',
  'Ambil Malam (18:00 – 20:30 WIB)',
];

const PAYMENT_OPTIONS: Array<{ id: PaymentMethod; label: string; desc: string }> = [
  { id: 'QRIS', label: 'QRIS', desc: 'Scan instan semua e-wallet & bank' },
  { id: 'VA', label: 'Transfer VA', desc: 'Mandiri, BCA, BRI, BNI' },
  { id: 'COD', label: 'COD Kurir', desc: 'Bayar tunai saat barang tiba' },
  { id: 'KASIR', label: 'Bayar di Kasir', desc: 'Khusus Ambil di Toko' },
];

export function CartCheckoutDrawer({
  isOpen,
  initialVoucherCode = null,
  onClose,
}: CartCheckoutDrawerProps) {
  const {
    activeBranch,
    catalog,
    cartItems,
    vouchers,
    member,
    fulfillmentType,
    setFulfillmentType,
    addToCart,
    updateCartQty,
    clearCart,
    placeOrder,
    pushToast,
  } = useFreshStore();

  const [checkoutStep, setCheckoutStep] = useState<1 | 2 | 3>(1);
  const [address, setAddress] = useState(member.defaultAddresses[activeBranch.regionCode]);
  const [slot, setSlot] = useState(DELIVERY_SLOTS[0]);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('QRIS');
  const [voucherInput, setVoucherInput] = useState('');
  const [appliedVoucherCode, setAppliedVoucherCode] = useState<string | null>(null);
  const [usePoints, setUsePoints] = useState(false);

  useEffect(() => {
    setAddress(member.defaultAddresses[activeBranch.regionCode]);
  }, [activeBranch.regionCode, member.defaultAddresses]);

  useEffect(() => {
    if (isOpen) {
      setCheckoutStep(initialVoucherCode ? 3 : 1);
    }
  }, [isOpen, initialVoucherCode]);

  useEffect(() => {
    if (initialVoucherCode) {
      setVoucherInput(initialVoucherCode);
      setAppliedVoucherCode(initialVoucherCode);
    }
  }, [initialVoucherCode]);

  useEffect(() => {
    setSlot(fulfillmentType === 'pickup' ? PICKUP_SLOTS[0] : DELIVERY_SLOTS[0]);
    if (fulfillmentType === 'delivery' && paymentMethod === 'KASIR') {
      setPaymentMethod('QRIS');
    }
  }, [fulfillmentType, paymentMethod]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  const appliedVoucher = useMemo(
    () =>
      appliedVoucherCode
        ? vouchers.find((v) => v.code.toUpperCase() === appliedVoucherCode.toUpperCase()) ?? null
        : null,
    [appliedVoucherCode, vouchers]
  );

  const summary = useMemo(
    () =>
      calculateCartSummary({
        cartItems,
        catalog,
        branch: activeBranch,
        fulfillmentType,
        voucher: appliedVoucher,
        usePoints,
        availablePoints: member.pointsBalance,
      }),
    [activeBranch, appliedVoucher, cartItems, catalog, fulfillmentType, member.pointsBalance, usePoints]
  );

  const tebusMurahCatalog = useMemo(
    () => catalog.filter((p) => p.isTebusMurah && p.stockQty > 0),
    [catalog]
  );

  if (!isOpen) return null;

  const catalogMap = new Map(catalog.map((p) => [p.id, p]));

  const handleApplyVoucher = () => {
    const code = voucherInput.trim().toUpperCase();
    if (!code) {
      setAppliedVoucherCode(null);
      return;
    }
    const found = vouchers.find((v) => v.code.toUpperCase() === code);
    if (!found) {
      pushToast('warning', 'Kode Voucher Tidak Valid', `Kode ${code} tidak ditemukan.`);
      return;
    }
    setAppliedVoucherCode(found.code);
    pushToast('success', `Voucher ${found.code} Dipasang`, found.title);
  };

  const handleGoToStep = (target: 1 | 2 | 3) => {
    if (target === 3 && fulfillmentType === 'delivery' && !address.trim()) {
      setCheckoutStep(2);
      pushToast('warning', 'Alamat Belum Diisi', 'Lengkapi alamat pengantaran sebelum ke pembayaran.');
      return;
    }
    setCheckoutStep(target);
  };

  const handleSubmitOrder = () => {
    if (fulfillmentType === 'delivery' && !address.trim()) {
      setCheckoutStep(2);
      pushToast('warning', 'Alamat Belum Diisi', 'Masukkan alamat pengantaran terlebih dahulu.');
      return;
    }

    const order = placeOrder({
      fulfillmentType,
      deliveryAddress: address,
      deliverySlot: slot,
      paymentMethod,
      voucherCode: appliedVoucherCode,
      usePoints,
    });

    if (order) {
      onClose();
    }
  };

  const CHECKOUT_STEPS: Array<{ id: 1 | 2 | 3; label: string }> = [
    { id: 1, label: 'Keranjang' },
    { id: 2, label: 'Pengiriman' },
    { id: 3, label: 'Pembayaran' },
  ];

  const progressPct = checkoutStep === 1 ? 33.3 : checkoutStep === 2 ? 66.7 : 100;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="cart-drawer-title"
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#0F172A]/60 sm:items-center"
      onClick={onClose}
    >
      <div
        className="flex max-h-[92vh] w-full max-w-[412px] flex-col overflow-hidden rounded-t-2xl border border-[#E2E8F0] bg-[#F1F5F9] sm:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#E2E8F0] bg-white px-4 py-3">
          <div>
            <h2 id="cart-drawer-title" className="font-display text-base font-bold text-[#0F172A]">
              Keranjang & Checkout
            </h2>
            <p className="text-xs text-[#475569]">{activeBranch.name}</p>
          </div>
          <div className="flex items-center gap-1">
            {cartItems.length > 0 && (
              <button
                type="button"
                onClick={clearCart}
                aria-label="Kosongkan seluruh keranjang"
                className="flex h-11 w-11 items-center justify-center rounded-lg text-[#DC2626] hover:bg-[#FEF2F2]"
              >
                <Trash2 className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup keranjang"
              className="-mr-2 flex h-11 w-11 items-center justify-center rounded-lg text-[#475569] hover:bg-[#F1F5F9]"
            >
              <X className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Body */}
        {cartItems.length === 0 ? (
          <div className="flex flex-col items-center justify-center bg-white px-6 py-14 text-center">
            <ShoppingBag className="h-10 w-10 text-[#475569]" strokeWidth={1.5} aria-hidden="true" />
            <p className="mt-3 text-sm font-bold text-[#0F172A]">Keranjang Masih Kosong</p>
            <p className="mt-1 text-xs text-[#475569]">
              Pilih bahan dapur dan produk segar di {activeBranch.name} untuk memulai.
            </p>
            <button
              type="button"
              onClick={onClose}
              className="mt-4 min-h-[44px] rounded-xl bg-[#059669] px-5 text-xs font-bold text-white hover:bg-[#047857]"
            >
              Kembali ke Katalog
            </button>
          </div>
        ) : (
          <>
            {/* Visual Checkout Stepper & Progress Bar */}
            <nav
              aria-label="Tahapan Checkout"
              className="border-b border-[#E2E8F0] bg-white px-4 pt-2.5 pb-3"
            >
              <div className="grid grid-cols-3 gap-1.5">
                {CHECKOUT_STEPS.map((step) => {
                  const isCurrent = checkoutStep === step.id;
                  const isCompleted = checkoutStep > step.id;
                  return (
                    <button
                      key={step.id}
                      type="button"
                      onClick={() => handleGoToStep(step.id)}
                      aria-current={isCurrent ? 'step' : undefined}
                      className={`flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg border px-2 py-1 text-xs font-bold transition-colors ${
                        isCurrent
                          ? 'border-[#059669] bg-[#ECFDF5] text-[#065F46]'
                          : isCompleted
                          ? 'border-[#059669]/30 bg-white text-[#059669] hover:bg-[#ECFDF5]/60'
                          : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#475569] hover:text-[#0F172A]'
                      }`}
                    >
                      <span
                        className={`tabular-nums flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${
                          isCurrent || isCompleted
                            ? 'bg-[#059669] text-white'
                            : 'bg-[#E2E8F0] text-[#475569]'
                        }`}
                      >
                        {isCompleted ? (
                          <Check className="h-3 w-3" strokeWidth={2.5} aria-hidden="true" />
                        ) : (
                          step.id
                        )}
                      </span>
                      <span className="truncate">{step.label}</span>
                    </button>
                  );
                })}
              </div>

              <div
                role="progressbar"
                aria-label="Progres tahapan checkout"
                aria-valuenow={Math.round(progressPct)}
                aria-valuemin={0}
                aria-valuemax={100}
                className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#E2E8F0]"
              >
                <div
                  className="h-full w-full origin-left rounded-full bg-[#059669] transition-transform duration-200"
                  style={{ transform: `scaleX(${progressPct / 100})` }}
                />
              </div>
            </nav>

            <div className="flex-1 space-y-3 overflow-y-auto p-3">
              {checkoutStep === 1 && (
                <>
              {/* Progress Gratis Ongkir */}
              <div className="rounded-xl border border-[#E2E8F0] bg-white p-3">
                <div className="flex items-center justify-between text-xs font-semibold text-[#0F172A]">
                  <span className="flex items-center gap-1.5">
                    <Truck className="h-4 w-4 text-[#059669]" strokeWidth={1.75} aria-hidden="true" />
                    {summary.freeShippingUnlocked
                      ? 'Gratis Ongkir Cabang Terpenuhi'
                      : `Tambah ${formatRupiah(summary.freeShippingRemaining)} untuk Gratis Ongkir`}
                  </span>
                  <span className="tabular-nums text-[#059669]">
                    {summary.freeShippingProgressPct}%
                  </span>
                </div>
                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#E2E8F0]">
                  <div
                    className="h-full bg-[#059669] transition-transform duration-200"
                    style={{ width: `${summary.freeShippingProgressPct}%` }}
                  />
                </div>
              </div>

              {/* Cart Items */}
              <div className="divide-y divide-[#E2E8F0] rounded-xl border border-[#E2E8F0] bg-white px-3">
                {cartItems.map((item) => {
                  const prod = catalogMap.get(item.productId);
                  if (!prod) return null;
                  const lockedTebus = item.isTebusMurahItem && !summary.tebusMurahUnlocked;

                  return (
                    <div key={item.productId} className="flex items-start gap-2.5 py-3">
                      <ProductImage
                        src={prod.imageUrl}
                        alt={prod.name}
                        className="h-14 w-16 shrink-0 rounded-lg bg-[#F1F5F9] object-cover"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-bold text-[#0F172A]">{prod.name}</p>
                        <p className="text-[11px] text-[#475569]">
                          {prod.unit} ·{' '}
                          <span className="tabular-nums font-semibold text-[#0F172A]">
                            {formatRupiah(prod.effectivePrice)}
                          </span>
                        </p>
                        {item.notes && (
                          <p className="mt-0.5 truncate text-[11px] text-[#047857]">
                            Catatan: {item.notes}
                          </p>
                        )}
                        {lockedTebus && (
                          <p className="mt-0.5 text-[11px] font-semibold text-[#B45309]">
                            Tebus Murah belum aktif (min. belanja reguler{' '}
                            {formatRupiah(activeBranch.tebusMurahThreshold)})
                          </p>
                        )}
                      </div>

                      <div className="flex shrink-0 items-center gap-1 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-0.5">
                        <button
                          type="button"
                          onClick={() => updateCartQty(item.productId, item.qty - 1)}
                          aria-label={`Kurangi ${prod.name}`}
                          className="flex h-9 w-9 items-center justify-center rounded-md bg-white text-[#0F172A] hover:bg-[#F1F5F9]"
                        >
                          <Minus className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
                        </button>
                        <span className="tabular-nums w-6 text-center text-xs font-bold text-[#0F172A]">
                          {item.qty}
                        </span>
                        <button
                          type="button"
                          onClick={() => addToCart(item.productId, 1)}
                          aria-label={`Tambah ${prod.name}`}
                          className="flex h-9 w-9 items-center justify-center rounded-md bg-[#059669] text-white hover:bg-[#047857]"
                        >
                          <Plus className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Tebus Murah Quick Strip */}
              <div className="rounded-xl border border-[#F59E0B]/40 bg-[#FFFBEB] p-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="flex items-center gap-1.5 text-xs font-bold text-[#78350F]">
                    <Sparkles className="h-4 w-4 text-[#B45309]" strokeWidth={1.75} aria-hidden="true" />
                    <span>Tebus Murah Cabang</span>
                  </p>
                  <span className="tabular-nums text-[11px] font-bold text-[#78350F]">
                    {summary.tebusMurahUnlocked
                      ? 'Terbuka'
                      : `Kurang ${formatRupiah(summary.tebusMurahRemaining)}`}
                  </span>
                </div>

                {summary.tebusMurahUnlocked && tebusMurahCatalog.length > 0 && (
                  <div className="mt-2 space-y-1.5">
                    {tebusMurahCatalog.map((tm) => {
                      const inCart = cartItems.some((c) => c.productId === tm.id);
                      return (
                        <div
                          key={tm.id}
                          className="flex items-center justify-between gap-2 rounded-lg border border-[#F59E0B]/30 bg-white px-2.5 py-2"
                        >
                          <div className="min-w-0">
                            <p className="truncate text-xs font-bold text-[#0F172A]">{tm.name}</p>
                            <p className="tabular-nums text-[11px] text-[#475569]">
                              <span className="font-bold text-[#C2410C]">
                                {formatRupiah(tm.effectivePrice)}
                              </span>{' '}
                              <span className="line-through">{formatRupiah(tm.basePrice)}</span>
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => addToCart(tm.id, 1)}
                            className="min-h-[36px] shrink-0 rounded-lg bg-[#059669] px-2.5 text-[11px] font-bold text-white hover:bg-[#047857]"
                          >
                            {inCart ? '+1 Lagi' : 'Tebus'}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
                </>
              )}

              {checkoutStep === 2 && (
                <>
              {/* Fulfillment Selector */}
              <div className="rounded-xl border border-[#E2E8F0] bg-white p-3 space-y-2.5">
                <p className="text-xs font-bold text-[#0F172A]">Metode Penerimaan</p>
                <div role="radiogroup" aria-label="Pilih metode penerimaan" className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    role="radio"
                    aria-checked={fulfillmentType === 'delivery'}
                    onClick={() => setFulfillmentType('delivery')}
                    className={`flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg border text-xs font-bold ${
                      fulfillmentType === 'delivery'
                        ? 'border-[#059669] bg-[#ECFDF5] text-[#065F46]'
                        : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#475569]'
                    }`}
                  >
                    <Truck className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                    <span>Antar Kurir</span>
                  </button>
                  <button
                    type="button"
                    role="radio"
                    aria-checked={fulfillmentType === 'pickup'}
                    onClick={() => setFulfillmentType('pickup')}
                    className={`flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg border text-xs font-bold ${
                      fulfillmentType === 'pickup'
                        ? 'border-[#059669] bg-[#ECFDF5] text-[#065F46]'
                        : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#475569]'
                    }`}
                  >
                    <Store className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                    <span>Ambil di Toko</span>
                  </button>
                </div>

                {fulfillmentType === 'delivery' ? (
                  <div>
                    <label htmlFor="checkout-address" className="block text-[11px] font-bold text-[#475569]">
                      Alamat Pengantaran
                    </label>
                    <textarea
                      id="checkout-address"
                      rows={2}
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-2.5 text-xs text-[#0F172A] focus:border-[#059669] focus:bg-white"
                    />
                  </div>
                ) : (
                  <p className="rounded-lg bg-[#ECFDF5] px-2.5 py-2 text-xs text-[#065F46]">
                    Ambil langsung tanpa antre di Counter Pick-up {activeBranch.name}. Bebas ongkos kirim.
                  </p>
                )}

                <div>
                  <label htmlFor="checkout-slot" className="block text-[11px] font-bold text-[#475569]">
                    Jadwal {fulfillmentType === 'pickup' ? 'Pengambilan' : 'Pengantaran'}
                  </label>
                  <select
                    id="checkout-slot"
                    value={slot}
                    onChange={(e) => setSlot(e.target.value)}
                    className="mt-1 h-11 w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 text-xs font-semibold text-[#0F172A] focus:border-[#059669] focus:bg-white"
                  >
                    {(fulfillmentType === 'pickup' ? PICKUP_SLOTS : DELIVERY_SLOTS).map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
                </>
              )}

              {checkoutStep === 3 && (
                <>
              {/* Voucher & Fresh Poin */}
              <div className="rounded-xl border border-[#E2E8F0] bg-white p-3 space-y-3">
                <div>
                  <label htmlFor="checkout-voucher" className="flex items-center gap-1.5 text-xs font-bold text-[#0F172A]">
                    <Ticket className="h-4 w-4 text-[#059669]" strokeWidth={1.75} aria-hidden="true" />
                    <span>Kode Voucher Promo</span>
                  </label>
                  <div className="mt-1.5 flex gap-1.5">
                    <input
                      id="checkout-voucher"
                      type="text"
                      value={voucherInput}
                      onChange={(e) => setVoucherInput(e.target.value)}
                      placeholder="Masukkan kode (mis. FRESHHEMAT10)"
                      className="font-mono-code h-11 min-w-0 flex-1 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 text-xs uppercase text-[#0F172A] focus:border-[#059669] focus:bg-white"
                    />
                    <button
                      type="button"
                      onClick={handleApplyVoucher}
                      className="min-h-[44px] shrink-0 rounded-lg bg-[#0F172A] px-3.5 text-xs font-bold text-white hover:bg-[#1E293B]"
                    >
                      Pakai
                    </button>
                  </div>
                  {summary.voucherReason && (
                    <p className="mt-1 text-[11px] font-medium text-[#C2410C]">{summary.voucherReason}</p>
                  )}
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {vouchers
                      .filter((v) => v.regionCode === null || v.regionCode === activeBranch.regionCode)
                      .map((v) => (
                        <button
                          key={v.code}
                          type="button"
                          onClick={() => {
                            setVoucherInput(v.code);
                            setAppliedVoucherCode(v.code);
                          }}
                          className={`font-mono-code min-h-[34px] rounded-md border px-2 text-[11px] font-semibold ${
                            appliedVoucherCode === v.code
                              ? 'border-[#059669] bg-[#ECFDF5] text-[#065F46]'
                              : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#475569] hover:text-[#0F172A]'
                          }`}
                        >
                          {v.code}
                        </button>
                      ))}
                  </div>
                </div>

                <div className="flex items-center justify-between border-t border-[#E2E8F0] pt-2.5">
                  <div className="min-w-0">
                    <p className="flex items-center gap-1.5 text-xs font-bold text-[#0F172A]">
                      <Award className="h-4 w-4 text-[#B45309]" strokeWidth={1.75} aria-hidden="true" />
                      <span>Tukar Fresh Poin</span>
                    </p>
                    <p className="tabular-nums text-[11px] text-[#475569]">
                      Tersedia {member.pointsBalance.toLocaleString('id-ID')} poin (senilai{' '}
                      {formatRupiah(member.pointsBalance)})
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={usePoints}
                    aria-label="Gunakan saldo Fresh Poin untuk potongan belanja"
                    onClick={() => setUsePoints((v) => !v)}
                    className={`relative flex h-7 w-12 shrink-0 items-center rounded-full p-0.5 transition-colors ${
                      usePoints ? 'bg-[#059669]' : 'bg-[#CBD5E1]'
                    }`}
                  >
                    <span
                      className={`h-6 w-6 rounded-full bg-white shadow transition-transform ${
                        usePoints ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>
              </div>

              {/* Payment Method */}
              <div className="rounded-xl border border-[#E2E8F0] bg-white p-3">
                <p className="flex items-center gap-1.5 text-xs font-bold text-[#0F172A]">
                  <CreditCard className="h-4 w-4 text-[#059669]" strokeWidth={1.75} aria-hidden="true" />
                  <span>Metode Pembayaran</span>
                </p>
                <div className="mt-2 grid grid-cols-2 gap-2">
                  {PAYMENT_OPTIONS.filter(
                    (opt) => opt.id !== 'KASIR' || fulfillmentType === 'pickup'
                  ).map((opt) => {
                    const active = paymentMethod === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setPaymentMethod(opt.id)}
                        className={`min-h-[52px] rounded-lg border p-2 text-left transition-colors ${
                          active
                            ? 'border-[#059669] bg-[#ECFDF5]'
                            : 'border-[#E2E8F0] bg-[#F8FAFC] hover:bg-[#F1F5F9]'
                        }`}
                      >
                        <p className="text-xs font-bold text-[#0F172A]">{opt.label}</p>
                        <p className="mt-0.5 text-[10px] leading-tight text-[#475569]">{opt.desc}</p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Ringkasan Biaya */}
              <div className="rounded-xl border border-[#E2E8F0] bg-white p-3 text-xs tabular-nums space-y-1.5">
                <div className="flex justify-between">
                  <span className="text-[#475569]">Subtotal Belanja</span>
                  <span className="font-semibold text-[#0F172A]">{formatRupiah(summary.subtotal)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#475569]">Ongkos Kirim</span>
                  <span className="font-semibold text-[#0F172A]">
                    {summary.shippingFee === 0 ? 'Gratis' : formatRupiah(summary.shippingFee)}
                  </span>
                </div>
                {summary.voucherDiscount > 0 && (
                  <div className="flex justify-between text-[#059669]">
                    <span>Potongan Voucher</span>
                    <span className="font-bold">-{formatRupiah(summary.voucherDiscount)}</span>
                  </div>
                )}
                {summary.pointsDiscount > 0 && (
                  <div className="flex justify-between text-[#B45309]">
                    <span>Potongan Fresh Poin</span>
                    <span className="font-bold">-{formatRupiah(summary.pointsDiscount)}</span>
                  </div>
                )}
                <div className="flex justify-between border-t border-[#E2E8F0] pt-2 text-sm font-bold text-[#0F172A]">
                  <span>Total Bayar</span>
                  <span>{formatRupiah(summary.grandTotal)}</span>
                </div>
                <p className="text-[11px] font-semibold text-[#059669]">
                  Anda berhemat {formatRupiah(summary.totalSavings)} & mendapat +{summary.pointsEarned} Fresh Poin
                </p>
              </div>
                </>
              )}
            </div>

            {/* Sticky Step-Aware Checkout CTA */}
            <div className="border-t border-[#E2E8F0] bg-white p-3">
              {checkoutStep === 1 && (
                <button
                  type="button"
                  onClick={() => handleGoToStep(2)}
                  className="flex min-h-[48px] w-full items-center justify-between rounded-xl bg-[#059669] px-4 text-sm font-bold text-white hover:bg-[#047857]"
                >
                  <span className="tabular-nums text-xs font-semibold text-[#ECFDF5]">
                    Subtotal · {formatRupiah(summary.subtotal)}
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span>Lanjut Pengiriman</span>
                    <ArrowRight className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                  </span>
                </button>
              )}

              {checkoutStep === 2 && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setCheckoutStep(1)}
                    className="flex min-h-[48px] items-center justify-center gap-1 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 text-xs font-bold text-[#0F172A] hover:bg-[#F1F5F9]"
                  >
                    <ArrowLeft className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                    <span>Kembali</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleGoToStep(3)}
                    className="flex min-h-[48px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#059669] px-4 text-sm font-bold text-white hover:bg-[#047857]"
                  >
                    <span>Lanjut Pembayaran</span>
                    <ArrowRight className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                  </button>
                </div>
              )}

              {checkoutStep === 3 && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setCheckoutStep(2)}
                    className="flex min-h-[48px] items-center justify-center gap-1 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 text-xs font-bold text-[#0F172A] hover:bg-[#F1F5F9]"
                  >
                    <ArrowLeft className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                    <span>Kembali</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleSubmitOrder}
                    className="flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-xl bg-[#059669] px-4 text-sm font-bold text-white hover:bg-[#047857]"
                  >
                    <CheckCircle2 className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                    <span className="tabular-nums">
                      Buat Pesanan · {formatRupiah(summary.grandTotal)}
                    </span>
                  </button>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
