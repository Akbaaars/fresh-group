import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  Banknote,
  CalendarClock,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock3,
  Coins,
  CreditCard,
  Gift,
  Info,
  Lock,
  MapPin,
  Minus,
  Pencil,
  Plus,
  QrCode,
  ShieldCheck,
  Store,
  Ticket,
  Trash2,
  Truck,
  X,
  Zap,
} from 'lucide-react';
import type { Branch, Product, Voucher } from '../data/seed';
import type { SavedAddress } from '../features/user-settings/schema';
import type { VoucherWalletItem } from '../features/vouchers/schema';
import {
  apiErrorMessage,
  createOrder,
  type ApiOrder,
  type ApiPaymentMethod,
  type CreateOrderPayload,
  type CreateOrderResult,
  type DeliveryScheduleType,
} from '../lib/api';
import { firstOf } from '../lib/collections';
import { triggerCelebration } from '../lib/confetti';
import { money } from '../lib/format';
import type { Coordinates } from '../lib/geo';
import { branchApiId, productApiId } from '../lib/mapping';
import { quick, smooth, spring, tap } from '../lib/motion';
import { useDialogInteractions } from '../lib/useDialogInteractions';
import type { Session } from '../lib/session';
import { useMemberStore } from '../state/MemberStore';
import type { Fulfillment } from '../types';
import AnimatedNumber from './AnimatedNumber';

type Payment = 'qris' | 'va' | 'cod' | 'store';

const PAYMENT_TO_API: Record<Payment, ApiPaymentMethod> = {
  qris: 'QRIS',
  va: 'VA',
  cod: 'COD',
  store: 'KASIR',
};
const PAYMENT_LABELS: Record<string, string> = {
  QRIS: 'QRIS (Semua E-Wallet & Mobile Banking)',
  VA: 'Transfer Virtual Account',
  COD: 'Bayar di Tempat (COD)',
  KASIR: 'Bayar di Kasir Toko',
};

function paymentCopy(method: string): string {
  if (method === 'QRIS' || method === 'VA') {
    return 'Pembayaran ini belum tersedia. Pesanan Anda menunggu konfirmasi pembayaran.';
  }
  if (method === 'COD') return 'Siapkan pembayaran tunai saat pesanan tiba.';
  return 'Lakukan pembayaran di kasir saat mengambil pesanan.';
}

const PAYMENTS: Array<{ id: Payment; label: string; hint: string; Icon: typeof QrCode }> = [
  {
    id: 'qris',
    label: 'QRIS (Semua E-Wallet & Mobile Banking)',
    hint: 'Belum tersedia untuk pembayaran saat ini',
    Icon: QrCode,
  },
  {
    id: 'va',
    label: 'Transfer Virtual Account',
    hint: 'Belum tersedia untuk pembayaran saat ini',
    Icon: CreditCard,
  },
  {
    id: 'cod',
    label: 'Bayar di Tempat (COD)',
    hint: 'Bayar tunai saat pesanan tiba',
    Icon: Banknote,
  },
  { id: 'store', label: 'Bayar di Kasir Toko', hint: 'Bayar saat mengambil pesanan', Icon: Store },
];

const DELIVERY_SLOTS = [
  { id: 'morning', label: '09.00 – 11.00 WIB', hint: 'Pagi', cutoffHour: 11 },
  { id: 'afternoon', label: '13.00 – 15.00 WIB', hint: 'Siang', cutoffHour: 15 },
  { id: 'evening', label: '16.00 – 18.00 WIB', hint: 'Sore', cutoffHour: 18 },
] as const;

type ScheduleDay = 'Hari Ini' | 'Besok';

interface DateStripOption {
  index: number;
  dayLabel: string;
  dateNum: string;
  monthShort: string;
  fullLabel: string;
}

const SHORT_DAYS_ID = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'] as const;
const SHORT_MONTHS_ID = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agu',
  'Sep',
  'Okt',
  'Nov',
  'Des',
] as const;

function buildUpcomingDates(now: Date = new Date()): DateStripOption[] {
  return [0, 1, 2, 3].map((offset) => {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset);
    const dayName = SHORT_DAYS_ID[d.getDay()] ?? 'Hari';
    const monthShort = SHORT_MONTHS_ID[d.getMonth()] ?? '';
    const dateNum = String(d.getDate()).padStart(2, '0');
    const dayLabel = offset === 0 ? 'Hari Ini' : offset === 1 ? 'Besok' : dayName;
    const fullLabel =
      offset === 0
        ? 'Hari Ini'
        : offset === 1
          ? 'Besok'
          : `${dayName}, ${d.getDate()} ${monthShort}`;
    return { index: offset, dayLabel, dateNum, monthShort, fullLabel };
  });
}

function defaultCustomTime(): string {
  const now = new Date();
  const nextHour = Math.min(20, Math.max(9, now.getHours() + 2));
  return `${String(nextHour).padStart(2, '0')}:00`;
}

interface CheckoutScreenProps {
  branch: Branch;
  products?: readonly Product[];
  tebusProducts?: readonly Product[];
  catalogLoading?: boolean;
  catalogError?: string | null;
  onRetryCatalog?: () => void;
  availability?: Record<string, boolean>;
  userCoords?: Coordinates | null;
  fulfillment: Fulfillment;
  cart: Record<string, number>;
  uncheckedIds?: Record<string, boolean>;
  session: Session | null;
  primaryAddress?: SavedAddress;
  onEditAddress?: () => void;
  onOpenBranch?: () => void;
  onToggleItem?: (id: string) => void;
  onAdd?: (id: string) => void;
  onDec?: (id: string) => void;
  onRemoveItem?: (id: string) => void;
  walletVouchers?: readonly VoucherWalletItem[];
  appliedVoucherCode?: string | null;
  onAppliedVoucherChange?: (code: string | null) => void;
  onOpenVoucherWallet?: () => void;
  onFulfillment: (fulfillment: Fulfillment) => void;
  onLogin: () => void;
  onBack: () => void;
  onShop: () => void;
  onOrders: () => void;
  onOpenOrderDetail?: (order: ApiOrder) => void;
  onOrderCreated: (
    result: CreateOrderResult,
    context?: {
      usedVoucherCode: string | null;
      pointsUsed: number;
      submittedProductIds?: string[];
    },
  ) => void;
}

export default function CheckoutScreen({
  branch,
  products = [],
  tebusProducts = [],
  catalogLoading = false,
  catalogError = null,
  onRetryCatalog,
  availability = {},
  fulfillment,
  cart,
  uncheckedIds = {},
  session,
  primaryAddress,
  onEditAddress,
  onOpenBranch,
  onToggleItem,
  onAdd,
  onDec,
  onRemoveItem,
  walletVouchers,
  appliedVoucherCode,
  onAppliedVoucherChange,
  onOpenVoucherWallet,
  onFulfillment,
  onLogin,
  onShop,
  onOrders,
  onOpenOrderDetail,
  onOrderCreated,
}: CheckoutScreenProps) {
  const memberStore = useMemberStore();
  const pickup = fulfillment === 'pickup';
  const upcomingDates = useMemo(() => buildUpcomingDates(), []);
  const currentHour = useMemo(() => new Date().getHours(), []);
  const [scheduleType, setScheduleType] = useState<DeliveryScheduleType>('instant');
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [slotDateIndex, setSlotDateIndex] = useState<number>(() => (currentHour >= 18 ? 1 : 0));
  const [slotId, setSlotId] = useState<string>(() => {
    if (currentHour >= 18) return firstOf(DELIVERY_SLOTS).id;
    const openToday = DELIVERY_SLOTS.find((slot) => currentHour < slot.cutoffHour);
    return openToday ? openToday.id : firstOf(DELIVERY_SLOTS).id;
  });
  const [customDay, setCustomDay] = useState<ScheduleDay>('Hari Ini');
  const [customTime, setCustomTime] = useState<string>(defaultCustomTime);
  const [customTimeNote, setCustomTimeNote] = useState('');
  const [scheduleError, setScheduleError] = useState<string | null>(null);
  const [addressError, setAddressError] = useState<string | null>(null);
  const [payment, setPayment] = useState<Payment>(() => (pickup ? 'store' : 'cod'));
  const [paymentSheetOpen, setPaymentSheetOpen] = useState(false);
  const [voucherSheetOpen, setVoucherSheetOpen] = useState(false);
  const [localVoucherCode, setLocalVoucherCode] = useState<string | null>(null);
  const voucherCode = appliedVoucherCode !== undefined ? appliedVoucherCode : localVoucherCode;
  const setVoucherCode = (next: string | null) => {
    if (onAppliedVoucherChange) {
      onAppliedVoucherChange(next);
    } else {
      setLocalVoucherCode(next);
    }
  };
  const [usePoints, setUsePoints] = useState(false);
  const [note, setNote] = useState('');
  const [orderNoteOpen, setOrderNoteOpen] = useState(false);
  const [itemNotes, setItemNotes] = useState<Record<string, string>>({});
  const [openNoteIds, setOpenNoteIds] = useState<Record<string, boolean>>({});
  const [tebusLockNotice, setTebusLockNotice] = useState<string | null>(null);
  const [review, setReview] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [createdOrder, setCreatedOrder] = useState<ApiOrder | null>(null);
  const idempotencyKey = useMemo(() => crypto.randomUUID(), []);

  const tebusMinSpend = branch.tebusMin || 50000;
  const tebusIds = useMemo(
    () => new Set(tebusProducts.map((product) => product.id)),
    [tebusProducts],
  );
  const hasRawCartItems = useMemo(() => Object.values(cart).some((qty) => qty > 0), [cart]);

  const cartEntries = useMemo(() => {
    const catalog = [...products, ...tebusProducts];
    return catalog.flatMap((product) => {
      const qty = cart[product.id] ?? 0;
      if (qty <= 0) return [];
      const isAvailableItem = tebusIds.has(product.id)
        ? true
        : (availability[product.id] ?? !product.soldOut);
      const isChecked = isAvailableItem && !uncheckedIds[product.id];
      return [{ product, qty, isAvailableItem, isChecked }];
    });
  }, [products, tebusProducts, tebusIds, cart, availability, uncheckedIds]);

  const items = useMemo(
    () => cartEntries.filter((entry) => entry.isChecked && entry.isAvailableItem),
    [cartEntries],
  );

  const totalQty = items.reduce((sum, item) => sum + item.qty, 0);
  const subtotal = items.reduce((sum, item) => sum + item.qty * item.product.price, 0);
  const regularSubtotal = items.reduce(
    (sum, item) => (tebusIds.has(item.product.id) ? sum : sum + item.qty * item.product.price),
    0,
  );
  const hasTebus = items.some((item) => tebusIds.has(item.product.id));
  const tebusBlocked = hasTebus && regularSubtotal < tebusMinSpend;
  const tebusUnlocked = regularSubtotal >= tebusMinSpend;
  const tebusRemaining = Math.max(0, tebusMinSpend - regularSubtotal);
  const shipping =
    pickup || items.length === 0 ? 0 : subtotal >= branch.freeShip ? 0 : branch.deliveryFee;

  const availableVouchers = useMemo<Array<Voucher & { source: 'bawaan' | 'tukar_poin' }>>(() => {
    const activeFromWallet = walletVouchers?.filter((voucher) => voucher.status === 'active') ?? [];
    if (activeFromWallet.length > 0) {
      return activeFromWallet.map((voucher) => ({
        code: voucher.code,
        title: voucher.title,
        description: voucher.description,
        minSpend: voucher.minSpend,
        validUntil: voucher.validUntil,
        kind: voucher.kind,
        value: voucher.value,
        source: voucher.source,
      }));
    }
    return memberStore.vouchers.map((voucher) => ({ ...voucher, source: 'bawaan' as const }));
  }, [walletVouchers, memberStore.vouchers]);
  const selectedVoucher = availableVouchers.find((voucher) => voucher.code === voucherCode) ?? null;
  const voucherEligible = (voucher: Voucher) =>
    voucher.kind === 'fixed' ? subtotal >= voucher.minSpend : !pickup;
  const voucherDiscount =
    selectedVoucher && voucherEligible(selectedVoucher) && selectedVoucher.kind === 'fixed'
      ? selectedVoucher.value
      : 0;
  const shippingDiscount =
    selectedVoucher && voucherEligible(selectedVoucher) && selectedVoucher.kind === 'shipping'
      ? shipping
      : 0;
  const effectiveShipping = pickup ? 0 : Math.max(0, shipping - shippingDiscount);
  const pointsBalance = session ? session.member.points : 0;
  const pointsRedeemable = Math.min(
    pointsBalance,
    Math.max(0, subtotal - voucherDiscount + effectiveShipping),
  );
  const pointsDiscount = usePoints ? pointsRedeemable : 0;
  const total = Math.max(0, subtotal - voucherDiscount - pointsDiscount + effectiveShipping);
  const estimatedPointsEarned = items.reduce(
    (sum, item) => sum + item.qty * item.product.points,
    0,
  );
  const shippingFree = effectiveShipping === 0;
  const thresholdFreeShip = !pickup && items.length > 0 && subtotal >= branch.freeShip;
  const freeShipTrackRef = useRef<{ contextKey: string; reached: boolean }>({
    contextKey: `${branch.id}:${fulfillment}`,
    reached: thresholdFreeShip,
  });

  useEffect(() => {
    const contextKey = `${branch.id}:${fulfillment}`;
    const prev = freeShipTrackRef.current;
    if (prev.contextKey !== contextKey) {
      freeShipTrackRef.current = { contextKey, reached: thresholdFreeShip };
      return;
    }
    if (!prev.reached && thresholdFreeShip) {
      triggerCelebration('freeship');
    }
    freeShipTrackRef.current = { contextKey, reached: thresholdFreeShip };
  }, [branch.id, fulfillment, thresholdFreeShip]);

  const shipPct = shippingFree
    ? 100
    : Math.min(100, Math.round((subtotal / branch.freeShip) * 100));
  const effectiveAddress = primaryAddress ?? null;

  const activeDateOption = upcomingDates[slotDateIndex] ?? firstOf(upcomingDates);
  const isSlotFull = (dateIndex: number, cutoffHour: number) =>
    dateIndex === 0 && currentHour >= cutoffHour;
  const activeSlot = DELIVERY_SLOTS.find((slot) => slot.id === slotId) ?? firstOf(DELIVERY_SLOTS);
  const trimmedCustomNote = customTimeNote.trim();
  const formattedCustomTime = customTime.trim()
    ? `${customDay}, ${customTime.trim().replace(':', '.')} WIB${trimmedCustomNote ? ` · ${trimmedCustomNote}` : ''}`
    : '';
  const deliverySlotLabel =
    scheduleType === 'instant'
      ? 'Secepatnya (30–60 Menit)'
      : scheduleType === 'slot'
        ? `${activeDateOption.fullLabel}, ${activeSlot.label}`
        : formattedCustomTime || 'Waktu Custom';

  const visiblePayments = useMemo(
    () => PAYMENTS.filter((method) => (pickup ? method.id !== 'cod' : method.id !== 'store')),
    [pickup],
  );
  const activePayment: Payment =
    pickup && payment === 'cod' ? 'store' : !pickup && payment === 'store' ? 'cod' : payment;
  const activePaymentObj =
    PAYMENTS.find((method) => method.id === activePayment) ?? firstOf(PAYMENTS);
  const ActivePaymentIcon = activePaymentObj.Icon;
  const paymentLabel = activePaymentObj.label;

  const voucherSummary = selectedVoucher
    ? selectedVoucher.kind === 'fixed'
      ? `${selectedVoucher.code} · −${money(voucherDiscount)}`
      : `${selectedVoucher.code} · Gratis ongkir`
    : 'Tanpa voucher';

  const changeFulfillment = (next: Fulfillment) => {
    onFulfillment(next);
    setScheduleError(null);
    setAddressError(null);
    if (next === 'pickup') {
      setScheduleOpen(false);
      if (selectedVoucher?.kind === 'shipping') setVoucherCode(null);
      if (payment === 'cod') setPayment('store');
    } else if (payment === 'store') {
      setPayment('cod');
    }
  };

  const anySheetOpen = review || paymentSheetOpen || voucherSheetOpen;
  useDialogInteractions(anySheetOpen, () => {
    if (review) setReview(false);
    else if (paymentSheetOpen) setPaymentSheetOpen(false);
    else if (voucherSheetOpen) setVoucherSheetOpen(false);
  });

  const requestReview = () => {
    if (items.length === 0) return;
    if (!session) {
      onLogin();
      return;
    }
    if (!pickup && !effectiveAddress) {
      setAddressError('Tambahkan alamat pengantaran terlebih dahulu.');
      onEditAddress?.();
      return;
    }
    if (!pickup && scheduleType === 'custom' && !customTime.trim()) {
      setScheduleOpen(true);
      setScheduleError('Pilih jam pengantaran custom terlebih dahulu.');
      return;
    }
    setAddressError(null);
    setScheduleError(null);
    setSubmitError(null);
    setReview(true);
  };

  const submitOrder = async () => {
    if (!session || submitting || items.length === 0) return;
    if (tebusBlocked) {
      setSubmitError(
        `Tambahkan produk belanja biasa senilai minimal ${money(tebusMinSpend)} untuk menggunakan Tebus Murah.`,
      );
      return;
    }
    if (!pickup && !effectiveAddress) {
      setSubmitError('Tambahkan alamat pengantaran terlebih dahulu.');
      return;
    }
    if (!pickup && scheduleType === 'custom' && !formattedCustomTime) {
      setSubmitError('Pilih jam pengantaran custom terlebih dahulu.');
      return;
    }

    setSubmitting(true);
    setSubmitError(null);
    try {
      const payload: CreateOrderPayload = {
        branch_id: branchApiId(branch.id),
        fulfillment_type: fulfillment,
        ...(pickup || !effectiveAddress
          ? {}
          : {
              delivery_address: effectiveAddress.streetDetail,
              delivery_schedule_type: scheduleType,
              delivery_slot: deliverySlotLabel,
              ...(scheduleType === 'custom' ? { delivery_custom_time: formattedCustomTime } : {}),
            }),
        payment_method: PAYMENT_TO_API[activePayment],
        voucher_code: selectedVoucher ? selectedVoucher.code : undefined,
        use_points: usePoints && pointsBalance > 0,
        items: items.map(({ product, qty }, index) => {
          const perItemNote = (itemNotes[product.id] ?? '').trim();
          const combinedNote =
            perItemNote || (index === 0 && note.trim() ? note.trim() : undefined);
          return {
            product_id: productApiId(product.id),
            qty,
            notes: combinedNote,
          };
        }),
      };
      const result = await createOrder(session.token, payload, idempotencyKey);
      setCreatedOrder(result.order);
      triggerCelebration('checkout');
      onOrderCreated(result, {
        usedVoucherCode: selectedVoucher?.code ?? null,
        pointsUsed: pointsDiscount,
        submittedProductIds: items.map(({ product }) => product.id),
      });
      setReview(false);
      window.scrollTo(0, 0);
    } catch (cause) {
      setSubmitError(apiErrorMessage(cause));
    } finally {
      setSubmitting(false);
    }
  };

  if (createdOrder) {
    return (
      <main className="app-main checkout-main">
        <div className="app-container">
          <section className="checkout-card checkout-success" aria-labelledby="success-title">
            <span className="cs-ico">
              <CheckCircle2 size={26} aria-hidden="true" />
            </span>
            <span className="eyebrow">Pesanan berhasil dibuat</span>
            <h1 className="tabular-num" id="success-title">
              {createdOrder.order_number}
            </h1>
            <p className="cs-meta">
              {createdOrder.fulfillment_type === 'pickup' ? 'Ambil di Toko' : 'Pesan Antar'}
              {createdOrder.fulfillment_type === 'delivery'
                ? ` · ${
                    createdOrder.delivery_schedule_type === 'custom' &&
                    createdOrder.delivery_custom_time
                      ? `${createdOrder.delivery_custom_time} (Waktu Custom)`
                      : createdOrder.delivery_slot
                  }`
                : ''}{' '}
              · {PAYMENT_LABELS[createdOrder.payment_method] ?? 'Metode pembayaran'}
            </p>
            <dl className="review-list">
              <div>
                <dt>Total Harga Barang</dt>
                <dd className="tabular">{money(createdOrder.subtotal)}</dd>
              </div>
              <div>
                <dt>Ongkos Kirim</dt>
                <dd className="tabular">
                  {createdOrder.fulfillment_type === 'pickup'
                    ? 'Rp 0'
                    : createdOrder.shipping_fee === 0
                      ? 'Gratis'
                      : money(createdOrder.shipping_fee)}
                </dd>
              </div>
              <div>
                <dt>Diskon</dt>
                <dd className="tabular">
                  {createdOrder.discount_amount > 0
                    ? `−${money(createdOrder.discount_amount)}`
                    : '-'}
                </dd>
              </div>
              <div>
                <dt>Fresh Poin digunakan</dt>
                <dd className="tabular">
                  {createdOrder.points_redeemed > 0
                    ? `−${money(createdOrder.points_redeemed)}`
                    : '-'}
                </dd>
              </div>
              {createdOrder.points_earned > 0 ? (
                <div>
                  <dt>Fresh Poin diperoleh</dt>
                  <dd className="tabular">
                    +{createdOrder.points_earned.toLocaleString('id-ID')} Fresh Poin
                  </dd>
                </div>
              ) : null}
              <div className="is-total">
                <dt>Total</dt>
                <dd className="tabular">{money(createdOrder.grand_total)}</dd>
              </div>
            </dl>
            <p className="review-note">
              <Info size={14} aria-hidden="true" />
              <span>
                {paymentCopy(createdOrder.payment_method)} Pesanan ini juga tampil di halaman
                Pesanan.
              </span>
            </p>
            <div className="checkout-success-actions">
              <button className="btn-primary" type="button" onClick={onOrders}>
                Lihat pesanan
              </button>
              {onOpenOrderDetail ? (
                <button
                  className="feature-btn-secondary"
                  type="button"
                  onClick={() => onOpenOrderDetail(createdOrder)}
                >
                  Detail &amp; lacak pesanan
                </button>
              ) : null}
              <button className="text-link" type="button" onClick={onShop}>
                Belanja lagi
                <ArrowRight size={14} aria-hidden="true" />
              </button>
            </div>
          </section>
        </div>
      </main>
    );
  }

  return (
    <main className="app-main checkout-main fco-page">
      {hasRawCartItems && catalogError && cartEntries.length === 0 ? (
        <div className="app-container">
          <section className="fapi-error-card" role="alert">
            <h3>Data produk cabang {branch.name} belum dapat dimuat</h3>
            <p>{catalogError}</p>
            {onRetryCatalog ? (
              <button className="btn-primary" type="button" onClick={onRetryCatalog}>
                Muat ulang
              </button>
            ) : null}
          </section>
        </div>
      ) : hasRawCartItems && catalogLoading && cartEntries.length === 0 ? (
        <div className="app-container">
          <section
            className="checkout-card"
            role="status"
            aria-label="Menyiapkan ringkasan keranjang"
          >
            <span className="sk sk-line sk-w-40" />
            <span className="sk sk-line sk-w-90" />
            <span className="sk sk-line sk-w-70" />
          </section>
        </div>
      ) : cartEntries.length === 0 ? (
        <div className="app-container">
          <section className="fbrand-empty checkout-empty">
            <img
              src="/assets/empty/staff-fresh-empty.webp"
              alt="Keranjang belanja kosong"
              className="fbrand-empty-img"
              width={148}
              height={148}
              decoding="async"
            />
            <h3>Keranjang belanja masih kosong</h3>
            <p>
              Tambahkan kebutuhan harian dari Beranda, Belanja, atau Promo untuk mulai checkout.
            </p>
            <button className="btn-primary" type="button" onClick={onShop}>
              Mulai belanja
            </button>
          </section>
        </div>
      ) : (
        <div className="fco-sections">
          {/* SEKSI 1 — Layanan & Tujuan */}
          <section className="fco-sec" aria-label="Layanan dan tujuan pengantaran">
            <div className="fco-seg" role="radiogroup" aria-label="Metode layanan pesanan">
              <button
                type="button"
                role="radio"
                aria-checked={!pickup}
                className={`fco-seg-btn${!pickup ? ' is-active' : ''}`}
                onClick={() => changeFulfillment('delivery')}
              >
                <Truck size={14} strokeWidth={1.75} aria-hidden="true" />
                <span>Pesan Antar</span>
              </button>
              <button
                type="button"
                role="radio"
                aria-checked={pickup}
                className={`fco-seg-btn${pickup ? ' is-active' : ''}`}
                onClick={() => changeFulfillment('pickup')}
              >
                <Store size={14} strokeWidth={1.75} aria-hidden="true" />
                <span>Ambil di Toko</span>
              </button>
            </div>

            <div className="fco-divider">
              {pickup ? (
                <div className="fco-addr-row">
                  <span className="fco-addr-ico" aria-hidden="true">
                    <Store size={16} strokeWidth={1.75} />
                  </span>
                  <div className="fco-addr-copy">
                    <div className="fco-addr-title-line">
                      <strong>{branch.name}</strong>
                      <span className="fco-free-badge">Gratis Ongkir</span>
                    </div>
                    <p className="fco-addr-sub">{branch.address}</p>
                  </div>
                  {onOpenBranch ? (
                    <button type="button" className="fco-inline-link" onClick={onOpenBranch}>
                      Ganti
                    </button>
                  ) : null}
                </div>
              ) : (
                <>
                  <div className="fco-addr-row">
                    <span className="fco-addr-ico" aria-hidden="true">
                      <MapPin size={16} strokeWidth={1.75} />
                    </span>
                    <div className="fco-addr-copy">
                      {effectiveAddress ? (
                        <>
                          <div className="fco-addr-title-line">
                            <strong>
                              {effectiveAddress.label} · {effectiveAddress.recipientName}
                            </strong>
                          </div>
                          <p className="fco-addr-sub">{effectiveAddress.streetDetail}</p>
                        </>
                      ) : (
                        <>
                          <div className="fco-addr-title-line">
                            <strong>Belum ada alamat pengantaran</strong>
                          </div>
                          <p className="fco-addr-sub">
                            Tambahkan alamat tujuan agar kurir toko dapat mengantar pesanan Anda.
                          </p>
                        </>
                      )}
                    </div>
                    {onEditAddress ? (
                      <button
                        type="button"
                        className="fco-inline-link"
                        onClick={() => {
                          setAddressError(null);
                          onEditAddress();
                        }}
                      >
                        {effectiveAddress ? 'Ubah' : 'Tambah'}
                      </button>
                    ) : null}
                  </div>
                  {addressError && !effectiveAddress ? (
                    <p className="form-error fco-inline-error" role="alert">
                      {addressError}
                    </p>
                  ) : null}
                </>
              )}
            </div>
          </section>

          {/* SEKSI 2 — Daftar Barang Belanjaan (Diperbesar & Di Atas) */}
          <section className="fco-sec" aria-labelledby="fco-items-heading">
            <div className="fco-sec-head">
              <h2 id="fco-items-heading">
                Pesanan · {branch.name} (<span className="tabular-num">{totalQty}</span> barang)
              </h2>
              <button type="button" className="fco-inline-link" onClick={onShop}>
                + Tambah
              </button>
            </div>

            <div className="fco-item-list">
              {cartEntries.map(({ product, qty, isAvailableItem, isChecked }) => {
                const noteValue = itemNotes[product.id] ?? '';
                const showItemNoteInput = Boolean(openNoteIds[product.id] || noteValue);
                return (
                  <div
                    className={`fco-item-row${!isAvailableItem ? ' is-unavailable' : !isChecked ? ' is-unchecked' : ''}`}
                    key={product.id}
                  >
                    <input
                      type="checkbox"
                      className="sum-item-check fco-item-check"
                      checked={isChecked}
                      disabled={!isAvailableItem}
                      onChange={() => onToggleItem?.(product.id)}
                      aria-label={
                        isAvailableItem
                          ? `Pilih ${product.name} untuk checkout`
                          : `${product.name} stok habis di cabang ini`
                      }
                    />
                    <img
                      src={product.img}
                      alt={product.name}
                      className="fco-item-img"
                      width={64}
                      height={64}
                      decoding="async"
                    />
                    <div className="fco-item-body">
                      <div className="fco-item-top">
                        <strong className="fco-item-name">{product.name}</strong>
                        {onRemoveItem ? (
                          <button
                            type="button"
                            className="fco-item-trash"
                            onClick={() => onRemoveItem(product.id)}
                            aria-label={`Hapus ${product.name} dari keranjang`}
                            title="Hapus"
                          >
                            <Trash2 size={15} strokeWidth={1.75} aria-hidden="true" />
                          </button>
                        ) : null}
                      </div>

                      {!isAvailableItem ? (
                        <span className="sum-item-oos-badge">Stok Habis di Cabang Ini</span>
                      ) : null}

                      <div className="fco-item-bottom">
                        <div className="fco-item-price-col">
                          <strong className="fco-item-price tabular-num">
                            {money(product.price * qty)}
                          </strong>
                          {qty > 1 ? (
                            <span className="fco-item-unit tabular-num">
                              {money(product.price)} / item
                            </span>
                          ) : null}
                        </div>

                        {isAvailableItem && onAdd && onDec ? (
                          <div
                            className="fco-stepper"
                            role="group"
                            aria-label={`Jumlah ${product.name}`}
                          >
                            <button
                              type="button"
                              onClick={() => onDec(product.id)}
                              aria-label={`Kurangi ${product.name}`}
                            >
                              <Minus size={13} strokeWidth={1.75} aria-hidden="true" />
                            </button>
                            <span className="tabular-num">{qty}</span>
                            <button
                              type="button"
                              onClick={() => onAdd(product.id)}
                              aria-label={`Tambah ${product.name}`}
                            >
                              <Plus size={13} strokeWidth={1.75} aria-hidden="true" />
                            </button>
                          </div>
                        ) : (
                          <span className="fco-item-qty-static tabular-num">{qty}×</span>
                        )}
                      </div>

                      {isAvailableItem ? (
                        <div className="fco-item-note-wrap">
                          {showItemNoteInput ? (
                            <input
                              type="text"
                              className="fco-note-input"
                              maxLength={80}
                              value={noteValue}
                              onChange={(event) =>
                                setItemNotes((prev) => ({
                                  ...prev,
                                  [product.id]: event.target.value,
                                }))
                              }
                              placeholder="Catatan untuk petugas toko (misal: pilih yang matang)"
                              aria-label={`Catatan untuk ${product.name}`}
                            />
                          ) : (
                            <button
                              type="button"
                              className="fco-note-trigger"
                              onClick={() =>
                                setOpenNoteIds((prev) => ({ ...prev, [product.id]: true }))
                              }
                            >
                              <Pencil size={11} strokeWidth={1.75} aria-hidden="true" />
                              <span>+ Catatan</span>
                            </button>
                          )}
                        </div>
                      ) : null}
                    </div>
                  </div>
                );
              })}
            </div>

            {items.length === 0 ? (
              <p className="feature-co-selection-alert" role="status">
                Pilih minimal satu produk yang tersedia di cabang ini untuk melanjutkan.
              </p>
            ) : null}

            {/* Catatan Pesanan Ringkas 1 Baris */}
            <div className="fco-order-note-bar">
              {orderNoteOpen || note.trim() ? (
                <div className="fco-order-note-input-wrap">
                  <Pencil size={13} strokeWidth={1.75} aria-hidden="true" />
                  <input
                    type="text"
                    className="fco-note-input fco-note-input--order"
                    maxLength={160}
                    value={note}
                    onChange={(event) => setNote(event.target.value)}
                    placeholder="Tulis catatan pesanan untuk gerai atau kurir…"
                    aria-label="Catatan pesanan"
                    autoFocus={orderNoteOpen && !note}
                  />
                  {note ? (
                    <button
                      type="button"
                      className="fco-note-clear"
                      onClick={() => {
                        setNote('');
                        setOrderNoteOpen(false);
                      }}
                      aria-label="Hapus catatan pesanan"
                    >
                      <X size={13} strokeWidth={1.75} aria-hidden="true" />
                    </button>
                  ) : null}
                </div>
              ) : (
                <button
                  type="button"
                  className="fco-order-note-trigger"
                  onClick={() => setOrderNoteOpen(true)}
                >
                  <Pencil size={13} strokeWidth={1.75} aria-hidden="true" />
                  <span>+ Tambah catatan pesanan</span>
                </button>
              )}
            </div>

            {/* Strip Progres Gratis Ongkir Ringkas (Khusus Pesan Antar) */}
            {!pickup ? (
              <div className="fco-freeship-strip" role="status">
                <div className="fco-freeship-left">
                  <Truck size={14} strokeWidth={1.75} aria-hidden="true" />
                  <span>
                    {selectedVoucher?.kind === 'shipping' && shippingFree ? (
                      <>
                        Ongkir gratis aktif via{' '}
                        <strong className="mono">{selectedVoucher.code}</strong>
                      </>
                    ) : shippingFree ? (
                      <strong>Selamat, Anda mendapat gratis ongkir</strong>
                    ) : (
                      <>
                        Tambah{' '}
                        <strong className="tabular-num">{money(branch.freeShip - subtotal)}</strong>{' '}
                        lagi untuk gratis ongkir
                      </>
                    )}
                  </span>
                </div>
                <span className="fco-freeship-pill tabular-num">
                  {shippingFree ? 'Gratis' : `${shipPct}%`}
                </span>
              </div>
            ) : null}

            {/* Strip Horizontal Tebus Murah */}
            {tebusProducts.length > 0 && onAdd && onDec ? (
              <div className="fco-tebus-box">
                <div className="fco-tebus-head">
                  <span className="fco-tebus-title">
                    <Gift size={14} strokeWidth={1.75} aria-hidden="true" />
                    <span>Tebus murah</span>
                  </span>
                  <span className="fco-tebus-pill tabular-num">
                    {tebusUnlocked ? 'Terbuka' : `Kurang ${money(tebusRemaining)}`}
                  </span>
                </div>

                {!tebusUnlocked && tebusLockNotice ? (
                  <p className="fco-tebus-notice" role="status">
                    {tebusLockNotice}
                  </p>
                ) : null}

                <div
                  className="fco-tebus-rail no-scrollbar"
                  role="list"
                  aria-label="Produk Tebus Murah"
                >
                  {tebusProducts.map((tebusItem) => {
                    const tebusQty = cart[tebusItem.id] ?? 0;
                    return (
                      <div className="fco-tebus-card" key={tebusItem.id} role="listitem">
                        <img
                          className="fco-tebus-img"
                          src={tebusItem.img}
                          alt={tebusItem.name}
                          width={48}
                          height={48}
                          decoding="async"
                        />
                        <div className="fco-tebus-info">
                          <span className="fco-tebus-name">{tebusItem.name}</span>
                          <div className="fco-tebus-prices">
                            <s className="tabular-num">{money(tebusItem.base)}</s>
                            <strong className="tabular-num">{money(tebusItem.price)}</strong>
                          </div>
                        </div>
                        {tebusQty > 0 ? (
                          <div
                            className="fco-tebus-stepper"
                            role="group"
                            aria-label={`Jumlah tebus ${tebusItem.name}`}
                          >
                            <button
                              type="button"
                              onClick={() => onDec(tebusItem.id)}
                              aria-label={`Kurangi ${tebusItem.name}`}
                            >
                              <Minus size={11} strokeWidth={1.75} aria-hidden="true" />
                            </button>
                            <span className="tabular-num">{tebusQty}</span>
                            <button
                              type="button"
                              onClick={() => onAdd(tebusItem.id)}
                              aria-label={`Tambah ${tebusItem.name}`}
                            >
                              <Plus size={11} strokeWidth={1.75} aria-hidden="true" />
                            </button>
                          </div>
                        ) : tebusUnlocked ? (
                          <button
                            type="button"
                            className="fco-tebus-cta"
                            onClick={() => onAdd(tebusItem.id)}
                          >
                            + Tebus
                          </button>
                        ) : (
                          <button
                            type="button"
                            className="fco-tebus-cta is-locked"
                            onClick={() =>
                              setTebusLockNotice(
                                `Tambah belanja reguler ${money(tebusRemaining)} lagi untuk membuka Tebus Murah.`,
                              )
                            }
                            aria-label={`${tebusItem.name} terkunci`}
                          >
                            <Lock size={11} strokeWidth={1.75} aria-hidden="true" />
                            <span>Terkunci</span>
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : null}
          </section>

          {/* SEKSI 3 — Pengiriman & Jadwal (Khusus Pesan Antar · 1 Baris Ringkas Expandable) */}
          {!pickup ? (
            <section className="fco-sec" aria-label="Pengiriman dan jadwal pengantaran">
              <button
                type="button"
                className="fco-ship-trigger"
                aria-expanded={scheduleOpen}
                onClick={() => setScheduleOpen((prev) => !prev)}
              >
                <span className="fco-row-ico" aria-hidden="true">
                  <Truck size={16} strokeWidth={1.75} />
                </span>
                <span className="fco-ship-copy">
                  <strong className="tabular-num">
                    Kurir Toko · {shippingFree ? 'Gratis' : money(effectiveShipping)}
                  </strong>
                  <small className="tabular-num">{deliverySlotLabel}</small>
                </span>
                <span className="fco-ship-toggle">
                  <span>Ubah</span>
                  <ChevronDown
                    size={15}
                    strokeWidth={1.75}
                    className={scheduleOpen ? 'is-rotated' : ''}
                    aria-hidden="true"
                  />
                </span>
              </button>

              <AnimatePresence initial={false}>
                {scheduleOpen ? (
                  <motion.div
                    key="schedule-accordion"
                    className="fco-ship-accordion"
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={smooth}
                  >
                    <div
                      className="co-schedule-list"
                      role="radiogroup"
                      aria-label="Opsi waktu pengantaran"
                    >
                      <button
                        type="button"
                        role="radio"
                        aria-checked={scheduleType === 'instant'}
                        className={`slot${scheduleType === 'instant' ? ' is-active' : ''}`}
                        onClick={() => {
                          setScheduleType('instant');
                          setScheduleError(null);
                        }}
                      >
                        <span className="slot-dot" aria-hidden="true" />
                        <span className="slot-txt">
                          <strong>
                            <Zap size={13} strokeWidth={1.75} aria-hidden="true" /> Secepatnya
                            (30–60 Menit)
                          </strong>
                          <small>Kurir toko mengantar segera setelah pesanan dikemas</small>
                        </span>
                        <span className="slot-note">Utama</span>
                      </button>

                      <button
                        type="button"
                        role="radio"
                        aria-checked={scheduleType === 'slot'}
                        className={`slot${scheduleType === 'slot' ? ' is-active' : ''}`}
                        onClick={() => {
                          setScheduleType('slot');
                          setScheduleError(null);
                        }}
                      >
                        <span className="slot-dot" aria-hidden="true" />
                        <span className="slot-txt">
                          <strong>
                            <Clock3 size={13} strokeWidth={1.75} aria-hidden="true" /> Pilih Slot
                            Jadwal
                          </strong>
                          <small>Tentukan rentang jam pengantaran yang nyaman</small>
                        </span>
                      </button>

                      {scheduleType === 'slot' ? (
                        <div className="co-schedule-panel">
                          <div
                            className="fco-date-strip"
                            role="radiogroup"
                            aria-label="Pilih tanggal pengantaran"
                          >
                            {upcomingDates.map((option) => {
                              const isSelectedDate = slotDateIndex === option.index;
                              return (
                                <button
                                  key={option.index}
                                  type="button"
                                  role="radio"
                                  aria-checked={isSelectedDate}
                                  className={`fco-date-card${isSelectedDate ? ' is-active' : ''}`}
                                  onClick={() => {
                                    setSlotDateIndex(option.index);
                                    const currentSlotObj = DELIVERY_SLOTS.find(
                                      (s) => s.id === slotId,
                                    );
                                    if (
                                      currentSlotObj &&
                                      isSlotFull(option.index, currentSlotObj.cutoffHour)
                                    ) {
                                      const nextOpen = DELIVERY_SLOTS.find(
                                        (s) => !isSlotFull(option.index, s.cutoffHour),
                                      );
                                      if (nextOpen) setSlotId(nextOpen.id);
                                    }
                                  }}
                                >
                                  <span className="fco-date-day">{option.dayLabel}</span>
                                  <strong className="fco-date-num tabular-num">
                                    {option.dateNum}
                                  </strong>
                                  <span className="fco-date-month">{option.monthShort}</span>
                                </button>
                              );
                            })}
                          </div>
                          <div
                            className="co-slot-grid"
                            role="radiogroup"
                            aria-label="Rentang waktu"
                          >
                            {DELIVERY_SLOTS.map((slot) => {
                              const full = isSlotFull(slotDateIndex, slot.cutoffHour);
                              const active = !full && slot.id === activeSlot.id;
                              return (
                                <button
                                  key={slot.id}
                                  type="button"
                                  role="radio"
                                  aria-checked={active}
                                  disabled={full}
                                  className={`co-slot-btn${active ? ' is-active' : ''}${full ? ' is-full' : ''}`}
                                  onClick={() => {
                                    if (!full) setSlotId(slot.id);
                                  }}
                                >
                                  <strong className="tabular-num">{slot.label}</strong>
                                  {full ? (
                                    <span className="fco-slot-full-tag">Jadwal Penuh</span>
                                  ) : (
                                    <small>{slot.hint}</small>
                                  )}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      ) : null}

                      <button
                        type="button"
                        role="radio"
                        aria-checked={scheduleType === 'custom'}
                        className={`slot${scheduleType === 'custom' ? ' is-active' : ''}`}
                        onClick={() => {
                          setScheduleType('custom');
                          setScheduleError(null);
                        }}
                      >
                        <span className="slot-dot" aria-hidden="true" />
                        <span className="slot-txt">
                          <strong>
                            <CalendarClock size={13} strokeWidth={1.75} aria-hidden="true" /> Waktu
                            Custom
                          </strong>
                          <small>Atur hari, jam, dan catatan waktu pengantaran khusus</small>
                        </span>
                      </button>

                      {scheduleType === 'custom' ? (
                        <div className="co-schedule-panel co-custom-panel">
                          <div className="co-day-chips" role="group" aria-label="Pilih hari custom">
                            {(['Hari Ini', 'Besok'] as const).map((day) => (
                              <button
                                key={day}
                                type="button"
                                className={`co-day-chip${customDay === day ? ' is-active' : ''}`}
                                aria-pressed={customDay === day}
                                onClick={() => setCustomDay(day)}
                              >
                                {day}
                              </button>
                            ))}
                          </div>
                          <div className="co-custom-fields">
                            <label className="co-custom-field" htmlFor="co-custom-time-input">
                              <span>Jam Pengantaran (WIB)</span>
                              <input
                                id="co-custom-time-input"
                                type="time"
                                className="co-time-input tabular"
                                value={customTime}
                                onChange={(event) => {
                                  setCustomTime(event.target.value);
                                  setScheduleError(null);
                                }}
                                required
                              />
                            </label>
                            <label className="co-custom-field" htmlFor="co-custom-note-input">
                              <span>Catatan waktu singkat (opsional)</span>
                              <input
                                id="co-custom-note-input"
                                type="text"
                                className="co-text-input"
                                maxLength={60}
                                value={customTimeNote}
                                onChange={(event) => setCustomTimeNote(event.target.value)}
                                placeholder="Misal: hubungi sebelum tiba"
                              />
                            </label>
                          </div>
                          {formattedCustomTime ? (
                            <p className="co-custom-preview tabular">
                              Jadwal dipilih: <strong>{formattedCustomTime}</strong>
                            </p>
                          ) : null}
                        </div>
                      ) : null}
                    </div>
                  </motion.div>
                ) : null}
              </AnimatePresence>

              {scheduleError ? (
                <p className="form-error fco-inline-error" role="alert">
                  {scheduleError}
                </p>
              ) : null}
            </section>
          ) : null}

          {/* SEKSI 4 — Pembayaran, Voucher & Fresh Poin (3 Baris Dalam 1 Seksi) */}
          <section className="fco-sec fco-sec--flush" aria-label="Pembayaran, voucher, dan poin">
            <button
              type="button"
              className="fco-action-row"
              onClick={() => setPaymentSheetOpen(true)}
            >
              <span className="fco-row-ico" aria-hidden="true">
                <ActivePaymentIcon size={16} strokeWidth={1.75} />
              </span>
              <span className="fco-row-copy">
                <strong>Pembayaran</strong>
                <small>{paymentLabel}</small>
              </span>
              <span className="fco-row-cta">
                <span>Ganti</span>
                <ChevronRight size={15} strokeWidth={1.75} aria-hidden="true" />
              </span>
            </button>

            <button
              type="button"
              className="fco-action-row"
              onClick={() => setVoucherSheetOpen(true)}
            >
              <span className="fco-row-ico" aria-hidden="true">
                <Ticket size={16} strokeWidth={1.75} />
              </span>
              <span className="fco-row-copy">
                <strong>Voucher</strong>
                <small className={selectedVoucher ? 'is-applied' : ''}>{voucherSummary}</small>
              </span>
              <span className="fco-row-cta">
                <span>{selectedVoucher ? 'Ubah' : 'Pilih'}</span>
                <ChevronRight size={15} strokeWidth={1.75} aria-hidden="true" />
              </span>
            </button>

            <button
              type="button"
              className={`fco-action-row fco-points-row${usePoints ? ' is-on' : ''}`}
              aria-pressed={usePoints}
              disabled={pointsRedeemable === 0}
              onClick={() => setUsePoints((current) => !current)}
            >
              <span className="fco-row-ico fco-row-ico--loyalty" aria-hidden="true">
                <Coins size={16} strokeWidth={1.75} />
              </span>
              <span className="fco-row-copy">
                <strong>Fresh Poin</strong>
                <small className="tabular-num">
                  {pointsRedeemable > 0
                    ? `Tukar ${pointsRedeemable.toLocaleString('id-ID')} poin (hemat ${money(pointsRedeemable)})`
                    : session
                      ? 'Saldo poin belum cukup untuk ditukar'
                      : 'Masuk untuk menggunakan Fresh Poin'}
                </small>
              </span>
              <span className="fco-points-right">
                {pointsDiscount > 0 ? (
                  <span className="fco-points-deduct tabular-num">−{money(pointsDiscount)}</span>
                ) : null}
                <span className={`switch${usePoints ? ' is-on' : ''}`} aria-hidden="true" />
              </span>
            </button>
          </section>

          {/* SEKSI 5 — Rincian Pembayaran */}
          <section className="fco-sec" aria-labelledby="fco-breakdown-heading">
            <h2 id="fco-breakdown-heading" className="fco-breakdown-title">
              Rincian Pembayaran
            </h2>
            <div className="sum-totals">
              <div className="sum-row">
                <span>Total Harga Barang</span>
                <span className="tabular-num">{money(subtotal)}</span>
              </div>
              <div className="sum-row">
                <span>Ongkos Kirim</span>
                <span className={`tabular-num${effectiveShipping === 0 ? ' is-free' : ''}`}>
                  {pickup ? 'Rp 0' : effectiveShipping === 0 ? 'Gratis' : money(effectiveShipping)}
                </span>
              </div>
              <div className="sum-row">
                <span>Diskon Voucher</span>
                <span className={`tabular-num${voucherDiscount > 0 ? ' is-free' : ''}`}>
                  {voucherDiscount > 0
                    ? `−${money(voucherDiscount)}`
                    : selectedVoucher?.kind === 'shipping' && shippingDiscount > 0
                      ? 'Gratis ongkir'
                      : '-'}
                </span>
              </div>
              <div className="sum-row">
                <span>Potongan Fresh Poin</span>
                <span className={`tabular-num${pointsDiscount > 0 ? ' is-free' : ''}`}>
                  {pointsDiscount > 0 ? `−${money(pointsDiscount)}` : 'Tidak dipakai'}
                </span>
              </div>
              <div className="sum-row is-total">
                <span>Total Pembayaran</span>
                <strong className="tabular-num">
                  <AnimatedNumber value={total} variant="currency" />
                </strong>
              </div>
              {estimatedPointsEarned > 0 ? (
                <div className="fco-points-earn-row">
                  <span>
                    <Coins size={13} strokeWidth={1.75} aria-hidden="true" />
                    <span>Estimasi Fresh Poin diperoleh</span>
                  </span>
                  <strong className="tabular-num">
                    +{estimatedPointsEarned.toLocaleString('id-ID')} Poin
                  </strong>
                </div>
              ) : null}
            </div>
            <p className="trust-line">
              <ShieldCheck size={12} strokeWidth={1.75} aria-hidden="true" />
              Total akhir diverifikasi ulang saat pesanan diproses oleh gerai aktif.
            </p>
          </section>
        </div>
      )}

      {/* STICKY FOOTER TUNGGAL MENEMPEL RATA BAWAH */}
      {cartEntries.length > 0 ? (
        <div className="checkout-bar">
          <div className="checkout-bar-inner">
            <div className="checkout-bar-total">
              <span>Total Pembayaran</span>
              <strong className="tabular-num">
                <AnimatedNumber value={total} variant="currency" />
              </strong>
            </div>
            <motion.button
              className="btn-primary"
              type="button"
              onClick={requestReview}
              disabled={items.length === 0}
              whileTap={tap}
              transition={quick}
            >
              Buat Pesanan Sekarang
            </motion.button>
          </div>
        </div>
      ) : null}

      {/* BOTTOM SHEETS: Pembayaran, Voucher, & Konfirmasi Pesanan */}
      <AnimatePresence>
        {paymentSheetOpen ? (
          <div className="sheet-layer" key="payment-picker-sheet">
            <motion.button
              className="sheet-scrim"
              type="button"
              onClick={() => setPaymentSheetOpen(false)}
              aria-label="Tutup"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
            />
            <motion.div
              className="sheet-panel fco-picker-sheet"
              role="dialog"
              aria-modal="true"
              aria-labelledby="payment-sheet-title"
              initial={{ y: 36, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 28, opacity: 0 }}
              transition={spring}
            >
              <div className="sheet-grab" aria-hidden="true" />
              <div className="sheet-head">
                <div>
                  <h2 id="payment-sheet-title">Pilih Metode Pembayaran</h2>
                  <p>Pilih cara pembayaran untuk pesanan Anda di {branch.name}.</p>
                </div>
                <button
                  className="icon-btn"
                  type="button"
                  onClick={() => setPaymentSheetOpen(false)}
                  aria-label="Tutup"
                >
                  <X size={18} strokeWidth={1.75} aria-hidden="true" />
                </button>
              </div>
              <div className="sheet-body">
                <div className="pay-list" role="radiogroup" aria-label="Metode pembayaran">
                  {visiblePayments.map(({ id, label, hint, Icon }) => {
                    const active = activePayment === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        className={`pay-row${active ? ' is-active' : ''}`}
                        onClick={() => {
                          setPayment(id);
                          setPaymentSheetOpen(false);
                        }}
                      >
                        <span className="pay-ico">
                          <Icon size={15} strokeWidth={1.75} aria-hidden="true" />
                        </span>
                        <span className="pay-txt">
                          <strong>{label}</strong>
                          <small>{hint}</small>
                        </span>
                        <span className="pay-check" aria-hidden="true">
                          {active ? <Check size={13} strokeWidth={1.75} /> : null}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </motion.div>
          </div>
        ) : null}

        {voucherSheetOpen ? (
          <div className="sheet-layer" key="voucher-picker-sheet">
            <motion.button
              className="sheet-scrim"
              type="button"
              onClick={() => setVoucherSheetOpen(false)}
              aria-label="Tutup"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
            />
            <motion.div
              className="sheet-panel fco-picker-sheet"
              role="dialog"
              aria-modal="true"
              aria-labelledby="voucher-sheet-title"
              initial={{ y: 36, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 28, opacity: 0 }}
              transition={spring}
            >
              <div className="sheet-grab" aria-hidden="true" />
              <div className="sheet-head">
                <div>
                  <h2 id="voucher-sheet-title">Pilih Voucher</h2>
                  <p>Gunakan voucher aktif untuk menghemat belanja Anda.</p>
                </div>
                <button
                  className="icon-btn"
                  type="button"
                  onClick={() => setVoucherSheetOpen(false)}
                  aria-label="Tutup"
                >
                  <X size={18} strokeWidth={1.75} aria-hidden="true" />
                </button>
              </div>
              <div className="sheet-body">
                <div className="vpick-list" role="radiogroup" aria-label="Daftar voucher">
                  <button
                    type="button"
                    role="radio"
                    aria-checked={voucherCode === null}
                    className={`vpick${voucherCode === null ? ' is-active' : ''}`}
                    onClick={() => {
                      setVoucherCode(null);
                      setVoucherSheetOpen(false);
                    }}
                  >
                    <span className="vpick-main">
                      <strong>Tanpa voucher</strong>
                      <small>Harga normal</small>
                    </span>
                  </button>
                  {availableVouchers.map((voucher) => {
                    const eligible = voucherEligible(voucher);
                    const active = voucherCode === voucher.code;
                    return (
                      <button
                        key={voucher.code}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        disabled={!eligible}
                        className={`vpick${active ? ' is-active' : ''}`}
                        onClick={() => {
                          setVoucherCode(voucher.code);
                          setVoucherSheetOpen(false);
                        }}
                      >
                        <span className="vpick-main">
                          <strong>
                            <span className="mono">{voucher.code}</span>
                            <span className="vpick-val">
                              {voucher.kind === 'fixed'
                                ? `−${money(voucher.value)}`
                                : 'Gratis ongkir'}
                            </span>
                          </strong>
                          <small>
                            {voucher.kind === 'fixed'
                              ? voucher.minSpend > 0
                                ? `Min. belanja ${money(voucher.minSpend)}`
                                : 'Tanpa min. belanja'
                              : pickup
                                ? 'Khusus pesanan antar'
                                : 'Subsidi ongkir kurir'}
                          </small>
                        </span>
                      </button>
                    );
                  })}
                </div>
                {onOpenVoucherWallet ? (
                  <button
                    type="button"
                    className="fco-voucher-wallet-btn"
                    onClick={() => {
                      setVoucherSheetOpen(false);
                      onOpenVoucherWallet();
                    }}
                  >
                    <span>Buka Dompet Voucher</span>
                    <ArrowRight size={14} strokeWidth={1.75} aria-hidden="true" />
                  </button>
                ) : null}
              </div>
            </motion.div>
          </div>
        ) : null}

        {review ? (
          <div className="sheet-layer" key="order-review-sheet">
            <motion.button
              className="sheet-scrim"
              type="button"
              onClick={() => setReview(false)}
              aria-label="Tutup"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
            />
            <motion.div
              className="sheet-panel"
              role="dialog"
              aria-modal="true"
              aria-labelledby="review-title"
              initial={{ y: 36, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 28, opacity: 0 }}
              transition={spring}
            >
              <div className="sheet-grab" aria-hidden="true" />
              <div className="sheet-head">
                <div>
                  <h2 id="review-title">Periksa pesanan</h2>
                  <p>Pastikan metode, jadwal, dan pembayaran sudah benar.</p>
                </div>
                <button
                  className="icon-btn"
                  type="button"
                  onClick={() => setReview(false)}
                  aria-label="Tutup"
                >
                  <X size={18} strokeWidth={1.75} aria-hidden="true" />
                </button>
              </div>
              <div className="sheet-body">
                <dl className="review-list">
                  <div>
                    <dt>Layanan</dt>
                    <dd>
                      {pickup ? 'Ambil di Toko' : 'Pesan Antar'} · {branch.name}
                    </dd>
                  </div>
                  <div>
                    <dt>{pickup ? 'Lokasi Gerai' : 'Alamat'}</dt>
                    <dd>
                      {pickup
                        ? `${branch.address} (${branch.hours})`
                        : effectiveAddress
                          ? `${effectiveAddress.recipientName} · ${effectiveAddress.streetDetail}`
                          : 'Belum ada alamat'}
                    </dd>
                  </div>
                  {pickup ? null : (
                    <div>
                      <dt>Waktu Pengantaran</dt>
                      <dd className="tabular">
                        {deliverySlotLabel}
                        {scheduleType === 'custom' ? (
                          <span className="courier-custom-badge order-custom-inline">
                            Waktu Custom
                          </span>
                        ) : null}
                      </dd>
                    </div>
                  )}
                  <div>
                    <dt>Pembayaran</dt>
                    <dd>{paymentLabel}</dd>
                  </div>
                  <div>
                    <dt>Voucher</dt>
                    <dd>{voucherSummary}</dd>
                  </div>
                  <div>
                    <dt>Fresh Poin</dt>
                    <dd>
                      {pointsDiscount > 0
                        ? `Tukar ${pointsRedeemable.toLocaleString('id-ID')} Fresh Poin · −${money(pointsDiscount)}`
                        : 'Tidak dipakai'}
                    </dd>
                  </div>
                  {note.trim() ? (
                    <div>
                      <dt>Catatan</dt>
                      <dd>{note.trim()}</dd>
                    </div>
                  ) : null}
                  <div className="is-total">
                    <dt>Total</dt>
                    <dd className="tabular">
                      <AnimatedNumber value={total} variant="currency" />
                    </dd>
                  </div>
                </dl>
                {tebusBlocked ? (
                  <p className="form-error" role="alert">
                    Tambahkan produk belanja biasa senilai minimal {money(tebusMinSpend)} untuk
                    menggunakan Tebus Murah.
                  </p>
                ) : null}
                {submitError ? (
                  <p className="form-error" role="alert">
                    {submitError}
                  </p>
                ) : null}
                <p className="review-note">
                  <Info size={14} aria-hidden="true" />
                  <span>Total akhir akan dihitung kembali sebelum pesanan Anda dibuat.</span>
                </p>
                <motion.button
                  className="btn-primary btn-block"
                  type="button"
                  onClick={() => void submitOrder()}
                  disabled={submitting || tebusBlocked}
                  whileTap={tap}
                  transition={quick}
                >
                  {submitting ? 'Membuat pesanan…' : 'Buat Pesanan Sekarang'}
                </motion.button>
                <button
                  className="text-link review-cancel"
                  type="button"
                  onClick={() => setReview(false)}
                  disabled={submitting}
                >
                  Kembali ubah pesanan
                </button>
              </div>
            </motion.div>
          </div>
        ) : null}
      </AnimatePresence>
    </main>
  );
}
