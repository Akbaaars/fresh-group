import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Banknote,
  CalendarClock,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Clock3,
  Coins,
  Copy,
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
  Sparkles,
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
  simulateOrderPay,
  type ApiOrder,
  type ApiPaymentMethod,
  type CreateOrderPayload,
  type CreateOrderResult,
  type DeliveryScheduleType,
} from '../lib/api';
import { firstOf } from '../lib/collections';
import { discountPercent, money } from '../lib/format';
import { distanceKm, type Coordinates } from '../lib/geo';
import { branchApiId, productApiId } from '../lib/mapping';
import { quick, spring, tap } from '../lib/motion';
import { useDialogInteractions } from '../lib/useDialogInteractions';
import type { Session } from '../lib/session';
import { useMemberStore } from '../state/MemberStore';
import type { Fulfillment } from '../types';
import AnimatedNumber from './AnimatedNumber';
import { EmptyCartArt } from './FreshIllustrations';
import '../styles/commerce-wave3.css';

type Payment = 'qris' | 'va' | 'cod' | 'store';
type FunnelStage = 'cart' | 'offers' | 'summary' | 'payment' | 'waiting_payment';

const LAST_PAYMENT_KEY = 'fresh-group.last-payment.v1';

const PAYMENT_TO_API: Record<Payment, ApiPaymentMethod> = {
  qris: 'QRIS',
  va: 'VA',
  cod: 'COD',
  store: 'KASIR',
};

const PAYMENT_LABELS: Record<string, string> = {
  QRIS: 'QRIS (Semua E-Wallet & Mobile Banking)',
  VA: 'Virtual Account (BCA / Mandiri)',
  COD: 'Bayar di Tempat (COD)',
  KASIR: 'Bayar di Kasir Toko',
};

const PAYMENT_STEPS: Record<Payment, readonly string[]> = {
  qris: [
    'Pindai kode QRIS di atas melalui aplikasi m-banking atau e-wallet Anda.',
    'Buka aplikasi mobile banking atau e-wallet (GoPay, OVO, Dana, ShopeePay, BCA, Mandiri).',
    'Konfirmasi nominal transaksi sesuai Total Tagihan untuk menyelesaikan pembayaran.',
  ],
  va: [
    'Pilih tombol Buat pesanan sekarang untuk mendapatkan nomor Virtual Account BCA / Mandiri.',
    'Salin nomor Virtual Account dan buka menu Transfer Virtual Account di m-banking Anda.',
    'Pembayaran terverifikasi otomatis begitu transfer selesai dilakukan.',
  ],
  cod: [
    'Siapkan uang tunai sesuai Total Pembayaran saat kurir gerai tiba di alamat Anda.',
    'Periksa kelengkapan barang bersama kurir sebelum menyelesaikan pembayaran.',
  ],
  store: [
    'Datang ke meja Layanan Pickup di gerai Fresh Swalayan pilihan Anda.',
    'Tunjukkan nomor pesanan atau Kartu Member, lalu bayar langsung di kasir toko.',
  ],
};

function readLastPayment(): Payment | null {
  try {
    const raw = window.localStorage.getItem(LAST_PAYMENT_KEY);
    if (raw === 'qris' || raw === 'va' || raw === 'cod' || raw === 'store') {
      return raw;
    }
    return null;
  } catch {
    return null;
  }
}

function writeLastPayment(method: Payment): void {
  try {
    window.localStorage.setItem(LAST_PAYMENT_KEY, method);
  } catch {
    // Ignore storage error
  }
}

function isWeekendWibNow(now: Date = new Date()): boolean {
  const wibMs = now.getTime() + 7 * 60 * 60 * 1000;
  const wibDay = new Date(wibMs).getUTCDay();
  return wibDay === 0 || wibDay === 5 || wibDay === 6;
}

const PAYMENTS: Array<{ id: Payment; label: string; hint: string; Icon: typeof QrCode }> = [
  {
    id: 'qris',
    label: 'QRIS',
    hint: 'Pindai QRIS melalui m-banking atau e-wallet, lalu konfirmasi pembayaran',
    Icon: QrCode,
  },
  {
    id: 'va',
    label: 'Virtual Account',
    hint: 'Transfer ke nomor Virtual Account BCA / Mandiri sesuai total tagihan',
    Icon: CreditCard,
  },
  {
    id: 'cod',
    label: 'Bayar di Tempat (COD)',
    hint: 'Bayar tunai ke kurir toko saat pesanan tiba',
    Icon: Banknote,
  },
  {
    id: 'store',
    label: 'Bayar di Kasir Toko',
    hint: 'Bayar langsung di kasir saat mengambil pesanan',
    Icon: Store,
  },
];

const DELIVERY_SLOTS = [
  { id: 'morning', label: '09.00 – 11.00 WIB', hint: 'Slot 2 Jam Pagi', cutoffHour: 11 },
  { id: 'afternoon', label: '13.00 – 15.00 WIB', hint: 'Slot 2 Jam Siang', cutoffHour: 15 },
  { id: 'evening', label: '16.00 – 18.00 WIB', hint: 'Slot 2 Jam Sore', cutoffHour: 18 },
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

function buildQrisMatrix(seedText: string): boolean[][] {
  const size = 21;
  const grid: boolean[][] = Array.from({ length: size }, () =>
    Array.from({ length: size }, () => false),
  );
  const drawFinder = (r0: number, c0: number) => {
    for (let r = 0; r < 7; r += 1) {
      for (let c = 0; c < 7; c += 1) {
        const border = r === 0 || r === 6 || c === 0 || c === 6;
        const inner = r >= 2 && r <= 4 && c >= 2 && c <= 4;
        const row = grid[r0 + r];
        if (row) row[c0 + c] = border || inner;
      }
    }
  };
  drawFinder(0, 0);
  drawFinder(0, size - 7);
  drawFinder(size - 7, 0);

  let hash = 2166136261;
  for (let i = 0; i < seedText.length; i += 1) {
    hash ^= seedText.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  for (let r = 0; r < size; r += 1) {
    for (let c = 0; c < size; c += 1) {
      const inFinder = (r < 8 && c < 8) || (r < 8 && c >= size - 8) || (r >= size - 8 && c < 8);
      if (inFinder) continue;
      hash ^= (r * 31 + c * 17) & 0xff;
      hash = Math.imul(hash, 16777619);
      const row = grid[r];
      if (row) row[c] = Math.abs(hash) % 10 < 5;
    }
  }
  return grid;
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
  userCoords = null,
  fulfillment,
  cart,
  uncheckedIds = {},
  session,
  primaryAddress,
  onEditAddress,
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
  onBack,
  onShop,
  onOrders,
  onOpenOrderDetail,
  onOrderCreated,
}: CheckoutScreenProps) {
  const memberStore = useMemberStore();
  const pickup = fulfillment === 'pickup';
  const upcomingDates = useMemo(() => buildUpcomingDates(), []);
  const currentHour = useMemo(() => new Date().getHours(), []);

  const [stage, setStage] = useState<FunnelStage>('cart');
  const [scheduleType, setScheduleType] = useState<DeliveryScheduleType>('instant');
  const [scheduleSheetOpen, setScheduleSheetOpen] = useState(false);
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

  const [lastUsedPayment, setLastUsedPayment] = useState<Payment | null>(() => readLastPayment());
  const [payment, setPayment] = useState<Payment>(() => {
    const saved = readLastPayment();
    if (saved) {
      if (pickup && saved === 'cod') return 'store';
      if (!pickup && saved === 'store') return 'qris';
      return saved;
    }
    return 'qris';
  });

  const [voucherSheetOpen, setVoucherSheetOpen] = useState(false);
  const [rewardSheetOpen, setRewardSheetOpen] = useState(false);
  const [manualVoucherInput, setManualVoucherInput] = useState('');
  const [voucherFeedback, setVoucherFeedback] = useState<string | null>(null);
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
  const [itemsExpanded, setItemsExpanded] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [simulatingPay, setSimulatingPay] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [createdOrder, setCreatedOrder] = useState<ApiOrder | null>(null);
  const [pendingPaymentOrder, setPendingPaymentOrder] = useState<ApiOrder | null>(null);
  const [countdownSec, setCountdownSec] = useState(15 * 60);
  const [vaCopied, setVaCopied] = useState(false);
  const [howToPayOpen, setHowToPayOpen] = useState(true);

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
      const isAvailableItem = availability[product.id] ?? !product.soldOut;
      const isChecked = isAvailableItem && !uncheckedIds[product.id];
      return [{ product, qty, isAvailableItem, isChecked }];
    });
  }, [products, tebusProducts, cart, availability, uncheckedIds]);

  const items = useMemo(
    () => cartEntries.filter((entry) => entry.isChecked && entry.isAvailableItem),
    [cartEntries],
  );

  const availableEntries = useMemo(
    () => cartEntries.filter((entry) => entry.isAvailableItem),
    [cartEntries],
  );
  const allAvailableChecked =
    availableEntries.length > 0 && availableEntries.every((entry) => entry.isChecked);

  const handleToggleAllItems = () => {
    if (!onToggleItem) return;
    for (const entry of availableEntries) {
      if (allAvailableChecked && entry.isChecked) {
        onToggleItem(entry.product.id);
      } else if (!allAvailableChecked && !entry.isChecked) {
        onToggleItem(entry.product.id);
      }
    }
  };

  const totalQty = items.reduce((sum, item) => sum + item.qty, 0);
  const subtotal = items.reduce((sum, item) => sum + item.qty * item.product.price, 0);
  const baseSubtotal = items.reduce(
    (sum, item) => sum + item.qty * Math.max(item.product.base, item.product.price),
    0,
  );
  const promoCatalogSavings = Math.max(0, baseSubtotal - subtotal);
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
    voucher.kind === 'shipping'
      ? !pickup && subtotal >= voucher.minSpend
      : subtotal >= voucher.minSpend;
  const voucherDiscount =
    selectedVoucher && voucherEligible(selectedVoucher)
      ? selectedVoucher.kind === 'fixed'
        ? Math.min(subtotal, selectedVoucher.value)
        : selectedVoucher.kind === 'percentage'
          ? Math.min(subtotal, Math.round((subtotal * selectedVoucher.value) / 100))
          : 0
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
  const totalCheckoutSavings =
    promoCatalogSavings + voucherDiscount + shippingDiscount + pointsDiscount;
  const originalPayableTotal = baseSubtotal + shipping;

  const renderBarTotal = (
    label: string,
    finalAmount: number,
    strikeAmount: number,
    savingAmount: number,
  ) => (
    <div className="checkout-bar-total">
      <div className="checkout-bar-meta">
        <span>{label}</span>
        {savingAmount > 0 ? (
          <span className="checkout-bar-saving tabular-num">Hemat {money(savingAmount)}</span>
        ) : null}
      </div>
      <div className="checkout-bar-price-row">
        <strong className="tabular-num">
          <AnimatedNumber value={finalAmount} variant="currency" />
        </strong>
        {savingAmount > 0 && strikeAmount > finalAmount ? (
          <s className="checkout-bar-strike tabular-num">{money(strikeAmount)}</s>
        ) : null}
      </div>
    </div>
  );

  const basePointsEarned = Math.floor(total / 1000);
  const weekendBonusPoints = total >= 50000 && isWeekendWibNow() ? basePointsEarned : 0;
  const totalPointsEarned = basePointsEarned + weekendBonusPoints;

  const activePayment: Payment =
    pickup && payment === 'cod' ? 'store' : !pickup && payment === 'store' ? 'cod' : payment;

  // Regenerate Idempotency-Key whenever cart items, payment method, voucher, points, or fulfillment changes
  const cartFingerprint = items.map((entry) => `${entry.product.id}:${entry.qty}`).join(',');
  const idempotencyKey = useMemo(
    () => crypto.randomUUID(),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [cartFingerprint, activePayment, voucherCode, usePoints, fulfillment, branch.id, note],
  );

  useEffect(() => {
    if (stage !== 'waiting_payment') return;
    const timer = window.setInterval(() => {
      setCountdownSec((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [stage]);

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

  const branchDistanceKm = useMemo(
    () => (userCoords ? distanceKm(userCoords, branch) : null),
    [userCoords, branch],
  );
  const isAddressCityDifferent =
    !pickup &&
    Boolean(effectiveAddress) &&
    effectiveAddress!.city.trim().toLowerCase() !== branch.city.trim().toLowerCase();
  const isFarFromBranch =
    (branchDistanceKm !== null && branchDistanceKm > 10) || isAddressCityDifferent;

  const branchPromoOffers = useMemo(
    () =>
      products.filter((p) => p.price < p.base && (availability[p.id] ?? !p.soldOut)).slice(0, 6),
    [products, availability],
  );

  const bestEligibleVoucher = useMemo(() => {
    let best: { voucher: Voucher; saving: number } | null = null;
    for (const candidate of availableVouchers) {
      const eligible =
        candidate.kind === 'shipping'
          ? !pickup && subtotal >= candidate.minSpend
          : subtotal >= candidate.minSpend;
      if (!eligible) continue;
      const saving =
        candidate.kind === 'fixed'
          ? Math.min(subtotal, candidate.value)
          : candidate.kind === 'percentage'
            ? Math.min(subtotal, Math.round((subtotal * candidate.value) / 100))
            : shipping;
      if (saving > 0 && (!best || saving > best.saving)) {
        best = { voucher: candidate, saving };
      }
    }
    return best;
  }, [availableVouchers, subtotal, pickup, shipping]);

  const voucherSummary = selectedVoucher
    ? selectedVoucher.kind === 'fixed'
      ? `${selectedVoucher.code} · −${money(voucherDiscount)}`
      : `${selectedVoucher.code} · Gratis ongkir`
    : 'Pilih atau masukkan kode voucher';

  const handleApplyRecommendedVoucher = () => {
    let bestVoucher: Voucher | null = null;
    let bestSaving = -1;
    for (const candidate of availableVouchers) {
      if (!voucherEligible(candidate)) continue;
      const savingVal = candidate.kind === 'fixed' ? candidate.value : shipping;
      if (savingVal > bestSaving) {
        bestSaving = savingVal;
        bestVoucher = candidate;
      }
    }
    if (bestVoucher) {
      setVoucherCode(bestVoucher.code);
      setVoucherFeedback(
        `Rekomendasi terbaik diterapkan: ${bestVoucher.code} (hemat ${money(Math.max(0, bestSaving))}).`,
      );
      setVoucherSheetOpen(false);
    } else {
      setVoucherFeedback('Belum ada voucher yang memenuhi syarat minimal belanja saat ini.');
    }
  };

  const handleApplyManualCode = () => {
    const clean = manualVoucherInput.trim().toUpperCase();
    if (!clean) return;
    const match = availableVouchers.find((v) => v.code.toUpperCase() === clean);
    if (!match) {
      setVoucherFeedback(`Kode voucher ${clean} tidak ditemukan di gerai ini.`);
      return;
    }
    if (!voucherEligible(match)) {
      setVoucherFeedback(`Kode ${clean} membutuhkan minimal belanja ${money(match.minSpend)}.`);
      return;
    }
    setVoucherCode(match.code);
    setManualVoucherInput('');
    setVoucherFeedback(`Voucher ${match.code} berhasil dipasang.`);
    setVoucherSheetOpen(false);
  };

  const changeFulfillment = (next: Fulfillment) => {
    onFulfillment(next);
    setScheduleError(null);
    setAddressError(null);
    if (next === 'pickup') {
      setScheduleSheetOpen(false);
      if (selectedVoucher?.kind === 'shipping') setVoucherCode(null);
      if (payment === 'cod') setPayment('store');
    } else if (payment === 'store') {
      setPayment('cod');
    }
  };

  const anySheetOpen = scheduleSheetOpen || voucherSheetOpen || rewardSheetOpen;
  useDialogInteractions(anySheetOpen, () => {
    if (scheduleSheetOpen) setScheduleSheetOpen(false);
    else if (voucherSheetOpen) setVoucherSheetOpen(false);
    else if (rewardSheetOpen) setRewardSheetOpen(false);
  });

  const handleStageBack = () => {
    if (stage === 'waiting_payment') {
      onOrders();
      return;
    }
    if (stage === 'payment') {
      setStage('summary');
      window.scrollTo(0, 0);
      return;
    }
    if (stage === 'summary') {
      setStage('offers');
      window.scrollTo(0, 0);
      return;
    }
    if (stage === 'offers') {
      setStage('cart');
      window.scrollTo(0, 0);
      return;
    }
    onBack();
  };

  const proceedFromCartToOffers = () => {
    if (items.length === 0) return;
    setStage('offers');
    window.scrollTo(0, 0);
  };

  const proceedFromOffersToSummary = () => {
    if (items.length === 0) return;
    if (!session) {
      onLogin();
      return;
    }
    setStage('summary');
    window.scrollTo(0, 0);
  };

  const proceedFromSummaryToPayment = () => {
    if (items.length === 0) return;
    if (!session) {
      onLogin();
      return;
    }
    if (branch.isOnlineOpen === false) {
      setSubmitError(`${branch.name} sedang tutup sementara untuk pesanan online.`);
      return;
    }
    if (!pickup && !effectiveAddress) {
      setAddressError('Tambahkan alamat pengantaran terlebih dahulu.');
      onEditAddress?.();
      return;
    }
    if (!pickup && scheduleType === 'custom' && !customTime.trim()) {
      setScheduleSheetOpen(true);
      setScheduleError('Pilih jam pengantaran custom terlebih dahulu.');
      return;
    }
    setAddressError(null);
    setScheduleError(null);
    setSubmitError(null);
    setStage('payment');
    window.scrollTo(0, 0);
  };

  const submitOrder = async () => {
    if (!session || submitting || items.length === 0) return;
    if (branch.isOnlineOpen === false) {
      setSubmitError(`${branch.name} sedang tutup sementara untuk pesanan online.`);
      return;
    }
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

    setSubmitting(true);
    setSubmitError(null);
    try {
      const cleanOrderNote = note.trim();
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
        ...(cleanOrderNote ? { note: cleanOrderNote } : {}),
        items: items.map(({ product, qty }) => {
          const perItemNote = (itemNotes[product.id] ?? '').trim();
          return {
            product_id: productApiId(product.id),
            qty,
            notes: perItemNote || undefined,
          };
        }),
      };

      const result = await createOrder(session.token, payload, idempotencyKey);
      writeLastPayment(activePayment);
      setLastUsedPayment(activePayment);

      onOrderCreated(result, {
        usedVoucherCode: selectedVoucher?.code ?? null,
        pointsUsed: pointsDiscount,
        submittedProductIds: items.map(({ product }) => product.id),
      });

      if (activePayment === 'qris' || activePayment === 'va') {
        setPendingPaymentOrder(result.order);
        setCountdownSec(15 * 60);
        setStage('waiting_payment');
        window.scrollTo(0, 0);
      } else {
        setCreatedOrder(result.order);
        window.scrollTo(0, 0);
      }
    } catch (cause) {
      setSubmitError(apiErrorMessage(cause));
    } finally {
      setSubmitting(false);
    }
  };

  const handleSimulateSandboxPayment = async () => {
    if (!session || !pendingPaymentOrder || simulatingPay) return;
    setSimulatingPay(true);
    setSubmitError(null);
    try {
      const res = await simulateOrderPay(session.token, pendingPaymentOrder.id);
      setCreatedOrder({
        ...pendingPaymentOrder,
        payment_status: res.payment_status,
        order_status: res.order_status,
      });
      setPendingPaymentOrder(null);
      window.scrollTo(0, 0);
    } catch (cause) {
      setSubmitError(apiErrorMessage(cause));
    } finally {
      setSimulatingPay(false);
    }
  };

  const qrisGrid = useMemo(
    () => buildQrisMatrix(pendingPaymentOrder?.order_number ?? 'FRESH-QRIS'),
    [pendingPaymentOrder?.order_number],
  );

  const renderDesktopRailSummary = () => (
    <div className="fco-rail-breakdown">
      <h2 className="fco-rail-title">Ringkasan Belanja</h2>
      <p className="fco-rail-meta">
        {branch.name} · {pickup ? 'Ambil di Toko' : 'Pesan Antar'}
      </p>
      <dl className="fco-rail-rows">
        <div>
          <dt>Total Harga ({totalQty} barang)</dt>
          <dd className="tabular-num">{money(subtotal)}</dd>
        </div>
        <div>
          <dt>Ongkos Kirim</dt>
          <dd className={`tabular-num${effectiveShipping === 0 ? ' is-free' : ''}`}>
            {pickup ? 'Rp 0' : effectiveShipping === 0 ? 'Gratis' : money(effectiveShipping)}
          </dd>
        </div>
        {voucherDiscount > 0 ? (
          <div>
            <dt>Diskon Voucher</dt>
            <dd className="tabular-num is-free">−{money(voucherDiscount)}</dd>
          </div>
        ) : null}
        {pointsDiscount > 0 ? (
          <div>
            <dt>Tukar Fresh Poin</dt>
            <dd className="tabular-num is-free">−{money(pointsDiscount)}</dd>
          </div>
        ) : null}
      </dl>
    </div>
  );

  if (createdOrder) {
    return (
      <main className="app-main checkout-main">
        <div className="app-container">
          <section className="checkout-card checkout-success" aria-labelledby="success-title">
            <span className="cs-ico">
              <CheckCircle2 size={26} strokeWidth={1.75} aria-hidden="true" />
            </span>
            <span className="eyebrow">
              {createdOrder.payment_status === 'paid'
                ? 'Pembayaran diterima & pesanan diproses'
                : 'Pesanan berhasil dibuat'}
            </span>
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
                <ArrowRight size={14} strokeWidth={1.75} aria-hidden="true" />
              </button>
            </div>
          </section>
        </div>
      </main>
    );
  }

  const stageTitle =
    stage === 'cart'
      ? 'Keranjang'
      : stage === 'offers'
        ? 'Penawaran Terbatas!'
        : stage === 'summary'
          ? 'Ringkasan Pesanan'
          : stage === 'payment'
            ? 'Pembayaran'
            : 'Menunggu Pembayaran';

  const stageStepNumber =
    stage === 'cart' ? 1 : stage === 'offers' ? 2 : stage === 'summary' ? 3 : 4;

  const countdownMins = String(Math.floor(countdownSec / 60)).padStart(2, '0');
  const countdownRemSecs = String(countdownSec % 60).padStart(2, '0');
  const vaAccountNumber = '8808 0852 8368 5588';

  return (
    <main className="app-main checkout-main fco-page">
      <header className="fco-stage-header">
        <div className="app-container fco-stage-header-inner">
          <button
            type="button"
            className="fco-stage-back"
            onClick={handleStageBack}
            aria-label="Kembali"
          >
            <ArrowLeft size={20} strokeWidth={1.75} aria-hidden="true" />
          </button>
          <div className="fco-stage-title-wrap">
            <h1 className="fco-stage-title">{stageTitle}</h1>
            {cartEntries.length > 0 && stage !== 'waiting_payment' ? (
              <span className="fco-stage-step-pill tabular-num">Tahap {stageStepNumber}/4</span>
            ) : null}
          </div>
        </div>
      </header>

      {stage === 'waiting_payment' && pendingPaymentOrder ? (
        <div className="fco-sections fco-sections--waiting">
          <section className="fco-sec fco-sandbox-card" aria-labelledby="waiting-pay-heading">
            <div className="fco-sandbox-top">
              <div>
                <span className="fco-sandbox-eyebrow">Selesaikan Pembayaran</span>
                <h2 id="waiting-pay-heading" className="tabular-num">
                  {pendingPaymentOrder.order_number}
                </h2>
              </div>
              <span className="fco-sandbox-timer tabular-num" aria-label="Sisa waktu pembayaran">
                <Clock3 size={14} strokeWidth={1.75} aria-hidden="true" />
                <span>
                  {countdownMins}:{countdownRemSecs}
                </span>
              </span>
            </div>

            <div className="fco-sandbox-amount">
              <span>Total Tagihan</span>
              <strong className="tabular-num">{money(pendingPaymentOrder.grand_total)}</strong>
            </div>

            {pendingPaymentOrder.payment_method === 'QRIS' ? (
              <div className="fco-qris-box">
                <div className="fco-qris-head">
                  <strong className="fco-qris-merchant">
                    QRIS Nasional ·{' '}
                    {branch.name.startsWith('Fresh ') ? branch.name : `Fresh ${branch.name}`}
                  </strong>
                  <span className="fco-qris-nmid mono tabular-num">NMID: ID20260852836855</span>
                </div>
                <div className="fco-qris-frame" role="img" aria-label="Kode QRIS Pembayaran">
                  <svg viewBox="0 0 21 21" className="fco-qris-svg">
                    {qrisGrid.map((row, rIdx) =>
                      row.map((cell, cIdx) =>
                        cell ? (
                          <rect
                            key={`${rIdx}-${cIdx}`}
                            x={cIdx}
                            y={rIdx}
                            width={1}
                            height={1}
                            fill="currentColor"
                          />
                        ) : null,
                      ),
                    )}
                  </svg>
                </div>
                <p className="fco-qris-hint">
                  Konfirmasi pembayaran secara manual melalui tombol di bawah setelah transfer
                  selesai dilakukan.
                </p>
              </div>
            ) : (
              <div className="fco-va-box">
                <span className="fco-va-bank">Virtual Account BCA / Mandiri</span>
                <div className="fco-va-number-row">
                  <strong className="mono tabular-num">{vaAccountNumber}</strong>
                  <button
                    type="button"
                    className="fco-va-copy-btn"
                    onClick={async () => {
                      try {
                        await navigator.clipboard.writeText(vaAccountNumber.replace(/\s+/g, ''));
                      } catch {
                        // Ignore clipboard restriction
                      }
                      setVaCopied(true);
                      window.setTimeout(() => setVaCopied(false), 2000);
                    }}
                  >
                    {vaCopied ? (
                      <>
                        <Check size={14} strokeWidth={1.75} aria-hidden="true" />
                        <span>Tersalin</span>
                      </>
                    ) : (
                      <>
                        <Copy size={14} strokeWidth={1.75} aria-hidden="true" />
                        <span>Salin</span>
                      </>
                    )}
                  </button>
                </div>
                <p className="fco-qris-hint">
                  Atas nama PT Fresh Swalayan Indonesia · Cabang {branch.name}
                </p>
              </div>
            )}

            <div className="fco-howto-accordion">
              <button
                type="button"
                className="fco-howto-trigger"
                aria-expanded={howToPayOpen}
                onClick={() => setHowToPayOpen((open) => !open)}
              >
                <span>Petunjuk Cara Pembayaran</span>
                {howToPayOpen ? (
                  <ChevronUp size={16} strokeWidth={1.75} aria-hidden="true" />
                ) : (
                  <ChevronDown size={16} strokeWidth={1.75} aria-hidden="true" />
                )}
              </button>
              {howToPayOpen ? (
                <ol className="fco-howto-list">
                  {(
                    PAYMENT_STEPS[pendingPaymentOrder.payment_method === 'QRIS' ? 'qris' : 'va'] ??
                    []
                  ).map((step, idx) => (
                    <li key={step}>
                      {idx + 1}. {step}
                    </li>
                  ))}
                </ol>
              ) : null}
            </div>

            {submitError ? (
              <p className="form-error" role="alert">
                {submitError}
              </p>
            ) : null}

            <div className="fco-sandbox-actions">
              <motion.button
                type="button"
                className="btn-primary btn-block"
                disabled={simulatingPay}
                onClick={() => void handleSimulateSandboxPayment()}
                whileTap={tap}
                transition={quick}
              >
                {simulatingPay
                  ? 'Memverifikasi pembayaran…'
                  : 'Simulasi Pembayaran Berhasil (Mode Demo)'}
              </motion.button>
              <button type="button" className="feature-btn-secondary btn-block" onClick={onOrders}>
                Cek Status di Halaman Pesanan
              </button>
            </div>
          </section>
        </div>
      ) : hasRawCartItems && catalogError && cartEntries.length === 0 ? (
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
            <EmptyCartArt
              width={180}
              height={120}
              className="fbrand-empty-art"
              label="Keranjang belanja kosong"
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
      ) : stage === 'cart' ? (
        /* ==================== STAGE 1: KERANJANG ==================== */
        <div className="fco-stage-layout">
          <div className="fco-sections">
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
                    <span className="fco-branch-locked-badge">
                      <Lock size={12} strokeWidth={1.75} aria-hidden="true" />
                      <span>Terkunci</span>
                    </span>
                  </div>
                ) : (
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
                      <button type="button" className="fco-inline-link" onClick={onEditAddress}>
                        {effectiveAddress ? 'Ganti' : 'Tambah'}
                      </button>
                    ) : null}
                  </div>
                )}
              </div>
            </section>

            {tebusProducts.length > 0 ? (
              <div className="fco-tebus-banner" role="region" aria-label="Penawaran Tebus Murah">
                <div className="fco-tebus-banner-left">
                  <span className="fco-tebus-banner-ico" aria-hidden="true">
                    <Gift size={17} strokeWidth={1.75} />
                  </span>
                  <div>
                    <strong>Tebus Murah!</strong>
                    <p className="tabular-num">
                      {tebusUnlocked
                        ? 'Syarat terpenuhi · Maks. 1 barang per transaksi'
                        : `Tambah ${money(tebusRemaining)} lagi untuk buka Tebus Murah · Maks. 1 barang per transaksi`}
                    </p>
                    {!tebusUnlocked && tebusMinSpend > 0 && regularSubtotal > 0 ? (
                      <div className="fco-tebus-progress" aria-hidden="true">
                        <span
                          className="fco-tebus-progress-fill"
                          style={{
                            width: `${Math.min(100, Math.round((regularSubtotal / tebusMinSpend) * 100))}%`,
                          }}
                        />
                      </div>
                    ) : null}
                  </div>
                </div>
                <button
                  type="button"
                  className="fco-tebus-banner-cta"
                  onClick={proceedFromCartToOffers}
                >
                  Ambil
                </button>
              </div>
            ) : null}

            <section className="fco-sec" aria-labelledby="fco-items-heading">
              <div className="fco-select-all-bar">
                <label className="fco-select-all-label">
                  <input
                    type="checkbox"
                    className="sum-item-check fco-item-check"
                    checked={allAvailableChecked}
                    onChange={handleToggleAllItems}
                  />
                  <span>
                    Pilih Semua (<span className="tabular-num">{totalQty}</span> barang)
                  </span>
                </label>
                <button type="button" className="fco-inline-link" onClick={onShop}>
                  + Tambah Produk
                </button>
              </div>

              <div className="fco-item-list">
                {cartEntries.map(({ product, qty, isAvailableItem, isChecked }) => {
                  const isDiscounted = product.price < product.base;
                  const isTebusItem = tebusIds.has(product.id);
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

                        {isTebusItem ? (
                          <span className="fco-tebus-item-badge">Tebus Murah · Maks. 1</span>
                        ) : null}

                        {isDiscounted && !isTebusItem ? (
                          <div className="fco-price-changed-warn" role="status">
                            <span>Harga produk telah berubah ke harga promo gerai</span>
                          </div>
                        ) : null}

                        {!isAvailableItem ? (
                          <span className="sum-item-oos-badge">Stok Habis di Cabang Ini</span>
                        ) : null}

                        <div className="fco-item-bottom">
                          <div className="fco-item-price-col">
                            <strong className="fco-item-price tabular-num">
                              {money(product.price * qty)}
                            </strong>
                            {isDiscounted ? (
                              <s className="fco-item-base tabular-num">
                                {money(product.base * qty)}
                              </s>
                            ) : null}
                          </div>

                          {isAvailableItem && isTebusItem ? (
                            <span
                              className="fco-tebus-qty-locked tabular-num"
                              aria-label="Kuantitas Tebus Murah dikunci 1 barang"
                            >
                              1 pcs · Maks. 1
                            </span>
                          ) : isAvailableItem && onAdd && onDec ? (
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

                        {isAvailableItem && product.grosir && qty < product.grosir.qty && onAdd ? (
                          <button
                            type="button"
                            className="fco-savings-nudge-pill"
                            onClick={() => onAdd(product.id)}
                          >
                            <span className="tabular-num">
                              Tambah {product.grosir.qty - qty} lagi: harga grosir{' '}
                              {money(product.grosir.price)}/pcs
                            </span>
                            <ChevronRight size={13} strokeWidth={1.75} aria-hidden="true" />
                          </button>
                        ) : null}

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

              {!pickup && items.length > 0 && branch.freeShip > subtotal ? (
                <button type="button" className="fco-cart-freeship-nudge" onClick={onShop}>
                  <Truck size={14} strokeWidth={1.75} aria-hidden="true" />
                  <span className="tabular-num">
                    Tambah belanja {money(branch.freeShip - subtotal)} lagi untuk gratis ongkir
                  </span>
                  <ChevronRight size={14} strokeWidth={1.75} aria-hidden="true" />
                </button>
              ) : null}
            </section>
          </div>

          <div className="checkout-bar">
            {renderDesktopRailSummary()}
            <div className="checkout-bar-inner">
              {renderBarTotal(
                `Subtotal (${totalQty} barang)`,
                subtotal,
                baseSubtotal,
                promoCatalogSavings,
              )}
              <motion.button
                className="btn-primary"
                type="button"
                onClick={proceedFromCartToOffers}
                disabled={items.length === 0}
                whileTap={tap}
                transition={quick}
              >
                Selanjutnya
              </motion.button>
            </div>
          </div>
        </div>
      ) : stage === 'offers' ? (
        /* ==================== STAGE 2: PENAWARAN TERBATAS! ==================== */
        <div className="fco-stage-layout">
          <div className="fco-sections">
            <section className="fco-sec fco-offers-tebus" aria-label="Tebus Murah">
              <div className="fco-offers-tebus-head">
                <div className="fco-offers-tebus-title">
                  <Gift size={17} strokeWidth={1.75} aria-hidden="true" />
                  <div>
                    <h2>Tebus Murah Spesial</h2>
                    <p className="tabular-num">
                      {tebusUnlocked
                        ? 'Syarat belanja terpenuhi · Maks. 1 barang per transaksi'
                        : `Tambah belanja reguler ${money(tebusRemaining)} lagi untuk membuka Tebus Murah · Maks. 1 barang per transaksi`}
                    </p>
                  </div>
                </div>
                <span className="fco-tebus-pill tabular-num">
                  {tebusUnlocked ? 'Terbuka' : 'Terkunci'}
                </span>
              </div>

              <div className="fco-offers-grid3">
                {(() => {
                  const selectedTebusId =
                    tebusProducts.find((item) => (cart[item.id] ?? 0) > 0)?.id ?? null;
                  return tebusProducts.slice(0, 3).map((tebusItem) => {
                    const isSelected = selectedTebusId === tebusItem.id;
                    const hasOtherSelected = selectedTebusId !== null && !isSelected;
                    const pct = discountPercent(tebusItem);
                    return (
                      <article key={tebusItem.id} className="fco-offer-mini-card">
                        <div className="fco-offer-mini-media">
                          <img
                            src={tebusItem.img}
                            alt={tebusItem.name}
                            width={84}
                            height={84}
                            decoding="async"
                          />
                          {pct > 0 ? (
                            <span className="fco-offer-disc-pill tabular-num">-{pct}%</span>
                          ) : null}
                        </div>
                        <strong className="fco-offer-mini-name">{tebusItem.name}</strong>
                        <div className="fco-offer-mini-prices">
                          <strong className="tabular-num">{money(tebusItem.price)}</strong>
                          <s className="tabular-num">{money(tebusItem.base)}</s>
                        </div>
                        {!tebusUnlocked ? (
                          <button type="button" className="fco-offer-add-btn is-locked" disabled>
                            <Lock size={11} strokeWidth={1.75} aria-hidden="true" />
                            <span>+ Tebus</span>
                          </button>
                        ) : isSelected && onDec ? (
                          <div className="fco-tebus-selected-bar">
                            <span className="fco-tebus-selected-pill tabular-num">
                              Terpilih (1/1)
                            </span>
                            <button
                              type="button"
                              className="fco-tebus-remove-btn"
                              onClick={() =>
                                onRemoveItem ? onRemoveItem(tebusItem.id) : onDec(tebusItem.id)
                              }
                              aria-label={`Hapus ${tebusItem.name} dari Tebus Murah`}
                            >
                              Hapus
                            </button>
                          </div>
                        ) : hasOtherSelected && onAdd ? (
                          <button
                            type="button"
                            className="fco-offer-add-btn fco-offer-swap-btn"
                            onClick={() => onAdd(tebusItem.id)}
                          >
                            <span>Ganti</span>
                          </button>
                        ) : onAdd ? (
                          <button
                            type="button"
                            className="fco-offer-add-btn"
                            onClick={() => onAdd(tebusItem.id)}
                          >
                            <Plus size={12} strokeWidth={1.75} aria-hidden="true" />
                            <span>Tebus</span>
                          </button>
                        ) : null}
                      </article>
                    );
                  });
                })()}
              </div>
            </section>

            <section className="fco-sec" aria-label="Rekomendasi Promo Cabang">
              <div className="fco-sec-head">
                <h2>Lengkapi Belanja dengan Promo {branch.name}</h2>
              </div>
              <div className="fco-offers-grid3">
                {branchPromoOffers.map((promoItem) => {
                  const qty = cart[promoItem.id] ?? 0;
                  const pct = discountPercent(promoItem);
                  return (
                    <article key={promoItem.id} className="fco-offer-mini-card">
                      <div className="fco-offer-mini-media">
                        <img
                          src={promoItem.img}
                          alt={promoItem.name}
                          width={84}
                          height={84}
                          decoding="async"
                        />
                        {pct > 0 ? (
                          <span className="fco-offer-disc-pill tabular-num">-{pct}%</span>
                        ) : null}
                      </div>
                      <strong className="fco-offer-mini-name">{promoItem.name}</strong>
                      <div className="fco-offer-mini-prices">
                        <strong className="tabular-num">{money(promoItem.price)}</strong>
                        <s className="tabular-num">{money(promoItem.base)}</s>
                      </div>
                      {qty > 0 && onAdd && onDec ? (
                        <div className="fco-tebus-stepper">
                          <button
                            type="button"
                            onClick={() => onDec(promoItem.id)}
                            aria-label={`Kurangi ${promoItem.name}`}
                          >
                            <Minus size={11} strokeWidth={1.75} aria-hidden="true" />
                          </button>
                          <span className="tabular-num">{qty}</span>
                          <button
                            type="button"
                            onClick={() => onAdd(promoItem.id)}
                            aria-label={`Tambah ${promoItem.name}`}
                          >
                            <Plus size={11} strokeWidth={1.75} aria-hidden="true" />
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          className="fco-offer-add-btn"
                          onClick={() => onAdd?.(promoItem.id)}
                        >
                          <Plus size={12} strokeWidth={1.75} aria-hidden="true" />
                          <span>Keranjang</span>
                        </button>
                      )}
                    </article>
                  );
                })}
              </div>
            </section>
          </div>

          <div className="checkout-bar">
            {renderDesktopRailSummary()}
            <div className="checkout-bar-inner">
              {renderBarTotal(
                `Total Belanja (${totalQty} barang)`,
                subtotal,
                baseSubtotal,
                promoCatalogSavings,
              )}
              <motion.button
                className="btn-primary"
                type="button"
                onClick={proceedFromOffersToSummary}
                whileTap={tap}
                transition={quick}
              >
                Checkout
              </motion.button>
            </div>
          </div>
        </div>
      ) : stage === 'summary' ? (
        /* ==================== STAGE 3: RINGKASAN PESANAN ==================== */
        <div className="fco-stage-layout">
          <div className="fco-sections">
            <section className="fco-sec" aria-label="Jadwal pengiriman atau pengambilan">
              <button
                type="button"
                className="fco-ship-trigger"
                onClick={() => setScheduleSheetOpen(true)}
              >
                <span className="fco-row-ico" aria-hidden="true">
                  <CalendarClock size={16} strokeWidth={1.75} />
                </span>
                <span className="fco-ship-copy">
                  <strong>
                    {pickup ? 'Atur jam pengambilan di toko' : 'Atur jam pengiriman kurir'}
                  </strong>
                  <small className="tabular-num">
                    {pickup ? `Siap diambil hari ini · ${branch.hours}` : deliverySlotLabel}
                  </small>
                </span>
                <span className="fco-ship-toggle">
                  <span>Ubah</span>
                  <ChevronRight size={15} strokeWidth={1.75} aria-hidden="true" />
                </span>
              </button>
              {scheduleError ? (
                <p className="form-error fco-inline-error" role="alert">
                  {scheduleError}
                </p>
              ) : null}
            </section>

            <section className="fco-sec fbox-elevated" aria-label="Alamat dan catatan pesanan">
              <div className="fco-addr-header">
                <div className="fco-addr-header-left">
                  <strong>{pickup ? 'Ambil di Gerai' : 'Kirim ke Alamat'}</strong>
                  {!pickup && effectiveAddress?.isPrimary ? (
                    <span className="fco-addr-primary-badge">Utama</span>
                  ) : null}
                </div>

                {pickup ? (
                  <div className="fco-addr-header-right">
                    <span className="fco-branch-locked-badge">
                      <Lock size={12} strokeWidth={1.75} aria-hidden="true" />
                      <span>Gerai Terkunci</span>
                    </span>
                  </div>
                ) : null}
              </div>

              <div className="fco-addr-row fbox-recessed">
                <span className="fco-addr-ico" aria-hidden="true">
                  {pickup ? (
                    <Store size={16} strokeWidth={1.75} />
                  ) : (
                    <MapPin size={16} strokeWidth={1.75} />
                  )}
                </span>
                <div className="fco-addr-copy">
                  {pickup ? (
                    <>
                      <div className="fco-addr-title-line">
                        <strong>{branch.name}</strong>
                      </div>
                      <p className="fco-addr-sub">{branch.address}</p>
                    </>
                  ) : effectiveAddress ? (
                    <>
                      <div className="fco-addr-title-line">
                        <strong>
                          {effectiveAddress.label} · {effectiveAddress.recipientName}
                        </strong>
                      </div>
                      <p className="fco-addr-sub">
                        {effectiveAddress.streetDetail}, {effectiveAddress.city}
                      </p>
                    </>
                  ) : (
                    <>
                      <div className="fco-addr-title-line">
                        <strong>Belum ada alamat pengantaran</strong>
                      </div>
                      <p className="fco-addr-sub">Pilih alamat tujuan terlebih dahulu.</p>
                    </>
                  )}
                </div>
                {!pickup && onEditAddress ? (
                  <button
                    type="button"
                    className="fco-addr-detail-btn"
                    onClick={onEditAddress}
                    aria-label={effectiveAddress ? 'Ubah alamat pengantaran' : 'Tambah alamat'}
                  >
                    {effectiveAddress ? 'Ubah Alamat' : 'Tambah Alamat'}
                  </button>
                ) : null}
              </div>

              {addressError ? (
                <p className="form-error fco-inline-error" role="alert">
                  {addressError}
                </p>
              ) : null}

              <div className="fco-order-note-bar">
                {orderNoteOpen || note.trim() ? (
                  <div className="fco-order-note-input-wrap fbox-recessed">
                    <Pencil size={13} strokeWidth={1.75} aria-hidden="true" />
                    <input
                      type="text"
                      className="fco-note-input fco-note-input--order"
                      maxLength={160}
                      value={note}
                      onChange={(event) => setNote(event.target.value)}
                      placeholder="Tulis catatan pesanan untuk gerai atau kurir…"
                      aria-label="Catatan pesanan"
                    />
                    <button
                      type="button"
                      className="fco-note-clear"
                      onClick={() => {
                        if (note) {
                          setNote('');
                        }
                        setOrderNoteOpen(false);
                      }}
                      aria-label="Tutup catatan pesanan"
                    >
                      <X size={13} strokeWidth={1.75} aria-hidden="true" />
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    className="fco-order-note-trigger"
                    onClick={() => setOrderNoteOpen(true)}
                  >
                    <Pencil size={13} strokeWidth={1.75} aria-hidden="true" />
                    <span>Tambah Catatan</span>
                  </button>
                )}
              </div>

              {!pickup ? (
                <div className="fco-area-info-box" role="note">
                  <Info size={14} strokeWidth={1.75} aria-hidden="true" />
                  <span>
                    Pengiriman kurir cabang menjangkau area layanan {branch.name} ({branch.city})
                    agar kesegaran produk tetap terjaga.
                  </span>
                </div>
              ) : null}
            </section>

            <section className="fco-sec" aria-label="Daftar produk dipesan">
              <div className="fco-sec-head">
                <h2>
                  Daftar Pesanan (<span className="tabular-num">{totalQty}</span> barang)
                </h2>
              </div>
              <div className="fco-summary-items">
                {(itemsExpanded ? items : items.slice(0, 3)).map(({ product, qty }) => (
                  <div key={product.id} className="fco-summary-item-row">
                    <img
                      src={product.img}
                      alt={product.name}
                      width={44}
                      height={44}
                      className="fco-summary-item-img"
                      decoding="async"
                    />
                    <div className="fco-summary-item-copy">
                      <strong>{product.name}</strong>
                      <span className="tabular-num">
                        {qty} × {money(product.price)}
                      </span>
                    </div>
                    <strong className="tabular-num">{money(product.price * qty)}</strong>
                  </div>
                ))}
              </div>
              {items.length > 3 ? (
                <button
                  type="button"
                  className="fco-collapse-toggle"
                  onClick={() => setItemsExpanded((prev) => !prev)}
                >
                  <span>
                    {itemsExpanded
                      ? 'Sembunyikan sebagian'
                      : `Lihat Semua (${items.length} produk)`}
                  </span>
                  {itemsExpanded ? (
                    <ChevronUp size={15} strokeWidth={1.75} aria-hidden="true" />
                  ) : (
                    <ChevronDown size={15} strokeWidth={1.75} aria-hidden="true" />
                  )}
                </button>
              ) : null}
            </section>

            <section className="fco-sec fco-sec--flush" aria-label="Reward, voucher, dan poin">
              <button
                type="button"
                className="fco-action-row"
                onClick={() => setRewardSheetOpen(true)}
              >
                <span className="fco-row-ico fco-row-ico--loyalty" aria-hidden="true">
                  <Sparkles size={16} strokeWidth={1.75} />
                </span>
                <span className="fco-row-copy">
                  <strong>Reward dari transaksi ini</strong>
                  <small className="tabular-num">
                    +{totalPointsEarned.toLocaleString('id-ID')} Fresh Poin
                    {weekendBonusPoints > 0 ? ' (termasuk Bonus 2x Akhir Pekan)' : ''}
                  </small>
                </span>
                <span className="fco-row-cta">
                  <span>Rincian</span>
                  <ChevronRight size={15} strokeWidth={1.75} aria-hidden="true" />
                </span>
              </button>

              <button
                type="button"
                className={`fco-action-row fco-voucher-row${selectedVoucher ? ' is-applied' : ''}`}
                onClick={() => {
                  setVoucherFeedback(null);
                  setVoucherSheetOpen(true);
                }}
              >
                <span className="fco-row-ico" aria-hidden="true">
                  <Ticket size={16} strokeWidth={1.75} />
                </span>
                <span className="fco-row-copy">
                  <strong>{selectedVoucher ? 'Voucher Aktif' : 'Voucher'}</strong>
                  <small className={selectedVoucher ? 'is-applied' : ''}>{voucherSummary}</small>
                </span>
                <span className="fco-row-cta">
                  <span>{selectedVoucher ? 'Ubah' : 'Pilih'}</span>
                  <ChevronRight size={15} strokeWidth={1.75} aria-hidden="true" />
                </span>
              </button>
              {!selectedVoucher && bestEligibleVoucher ? (
                <div className="fco-quick-voucher-bar">
                  <button
                    type="button"
                    className="fco-quick-voucher-chip"
                    onClick={() => {
                      setVoucherCode(bestEligibleVoucher.voucher.code);
                      setVoucherFeedback(
                        `Voucher ${bestEligibleVoucher.voucher.code} diterapkan (hemat ${money(bestEligibleVoucher.saving)}).`,
                      );
                    }}
                  >
                    <Sparkles size={13} strokeWidth={1.75} aria-hidden="true" />
                    <span className="tabular-num">
                      Pakai {bestEligibleVoucher.voucher.code} (Hemat{' '}
                      {money(bestEligibleVoucher.saving)})
                    </span>
                  </button>
                </div>
              ) : null}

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
                  <strong>Tukar Fresh Poin</strong>
                  <small className="tabular-num">
                    {pointsRedeemable > 0
                      ? `Tukar ${pointsRedeemable.toLocaleString('id-ID')} poin (hemat ${money(pointsRedeemable)})`
                      : 'Saldo poin belum cukup untuk ditukar'}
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
                    {pickup
                      ? 'Rp 0'
                      : effectiveShipping === 0
                        ? 'Gratis'
                        : money(effectiveShipping)}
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
                  <span>Estimasi Total Pembayaran</span>
                  <strong className="tabular-num">
                    <AnimatedNumber value={total} variant="currency" />
                  </strong>
                </div>
              </div>
            </section>

            {isFarFromBranch ? (
              <div className="fco-far-gps-warning" role="alert">
                <AlertTriangle size={16} strokeWidth={1.75} aria-hidden="true" />
                <span>
                  {branchDistanceKm !== null && branchDistanceKm > 10 ? (
                    <>
                      Lokasi Anda berjarak{' '}
                      <strong className="tabular-num">{branchDistanceKm.toFixed(1)} km</strong> dari{' '}
                      {branch.name}. Pastikan gerai atau alamat tujuan sudah sesuai sebelum
                      melanjutkan.
                    </>
                  ) : (
                    <>
                      Kota alamat pengiriman ({effectiveAddress?.city}) berada di luar wilayah{' '}
                      {branch.name} ({branch.city}). Pastikan alamat atau pilihan gerai sudah
                      sesuai.
                    </>
                  )}
                </span>
              </div>
            ) : null}
          </div>

          <div className="checkout-bar">
            {renderDesktopRailSummary()}
            {isFarFromBranch ? (
              <div className="fco-cta-distance-warning" role="alert">
                <AlertTriangle size={14} strokeWidth={1.75} aria-hidden="true" />
                <span>
                  {branchDistanceKm !== null && branchDistanceKm > 10
                    ? `Lokasi berjarak ${branchDistanceKm.toFixed(1)} km dari ${branch.name}`
                    : `Alamat (${effectiveAddress?.city}) berada di luar kota ${branch.name}`}
                </span>
              </div>
            ) : null}
            <div className="checkout-bar-inner">
              {renderBarTotal(
                'Total Pembayaran',
                total,
                originalPayableTotal,
                totalCheckoutSavings,
              )}
              <motion.button
                className="btn-primary"
                type="button"
                onClick={proceedFromSummaryToPayment}
                whileTap={tap}
                transition={quick}
              >
                Pilih Metode Pembayaran
              </motion.button>
            </div>
          </div>
        </div>
      ) : (
        /* ==================== STAGE 4: PEMBAYARAN ==================== */
        <div className="fco-stage-layout">
          <div className="fco-sections">
            <section className="fco-sec" aria-label="Pilih metode pembayaran">
              <div className="fco-sec-head">
                <h2>Metode Pembayaran</h2>
              </div>
              <div className="pay-list" role="radiogroup" aria-label="Metode pembayaran">
                {visiblePayments.map(({ id, label, hint, Icon }) => {
                  const active = activePayment === id;
                  const isLastUsed = lastUsedPayment === id;
                  const steps = PAYMENT_STEPS[id];
                  return (
                    <div key={id} className={`fco-pay-card${active ? ' is-active' : ''}`}>
                      <button
                        type="button"
                        role="radio"
                        aria-checked={active}
                        className={`pay-row${active ? ' is-active' : ''}`}
                        onClick={() => setPayment(id)}
                      >
                        <span className="pay-ico">
                          <Icon size={16} strokeWidth={1.75} aria-hidden="true" />
                        </span>
                        <span className="pay-txt">
                          <span className="fco-pay-title-row">
                            <strong>{label}</strong>
                            {isLastUsed ? (
                              <span className="fco-last-used-badge">Terakhir Digunakan</span>
                            ) : null}
                          </span>
                          <small>{hint}</small>
                        </span>
                        <span className="pay-check" aria-hidden="true">
                          {active ? <Check size={13} strokeWidth={1.75} /> : null}
                        </span>
                      </button>

                      {active ? (
                        <div className="fco-pay-instructions">
                          <strong>Cara Pembayaran</strong>
                          <ol>
                            {steps.map((line) => (
                              <li key={line}>{line}</li>
                            ))}
                          </ol>
                        </div>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            </section>

            <section className="fco-sec" aria-label="Ringkasan akhir pembayaran">
              <h2 className="fco-breakdown-title">Ringkasan</h2>
              <div className="sum-totals">
                <div className="sum-row">
                  <span>Layanan · {branch.name}</span>
                  <span>{pickup ? 'Ambil di Toko' : 'Pesan Antar'}</span>
                </div>
                <div className="sum-row">
                  <span>Total Harga Barang ({totalQty} item)</span>
                  <span className="tabular-num">{money(subtotal)}</span>
                </div>
                <div className="sum-row">
                  <span>Ongkos Kirim</span>
                  <span className={`tabular-num${effectiveShipping === 0 ? ' is-free' : ''}`}>
                    {pickup
                      ? 'Rp 0'
                      : effectiveShipping === 0
                        ? 'Gratis'
                        : money(effectiveShipping)}
                  </span>
                </div>
                {voucherDiscount > 0 || shippingDiscount > 0 ? (
                  <div className="sum-row">
                    <span>Voucher ({selectedVoucher?.code})</span>
                    <span className="tabular-num is-free">
                      {voucherDiscount > 0 ? `−${money(voucherDiscount)}` : 'Gratis ongkir'}
                    </span>
                  </div>
                ) : null}
                {pointsDiscount > 0 ? (
                  <div className="sum-row">
                    <span>Tukar Fresh Poin</span>
                    <span className="tabular-num is-free">−{money(pointsDiscount)}</span>
                  </div>
                ) : null}
                <div className="sum-row is-total">
                  <span>Total Tagihan</span>
                  <strong className="tabular-num">
                    <AnimatedNumber value={total} variant="currency" />
                  </strong>
                </div>
              </div>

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

              <p className="trust-line">
                <ShieldCheck size={13} strokeWidth={1.75} aria-hidden="true" />
                Transaksi dilindungi sistem kasir terpadu Fresh Swalayan.
              </p>
            </section>
          </div>

          <div className="checkout-bar">
            {renderDesktopRailSummary()}
            <div className="checkout-bar-inner">
              {renderBarTotal('Total Bayar', total, originalPayableTotal, totalCheckoutSavings)}
              <motion.button
                className="btn-primary"
                type="button"
                onClick={() => void submitOrder()}
                disabled={submitting || tebusBlocked}
                whileTap={tap}
                transition={quick}
              >
                {submitting ? 'Memproses…' : 'Buat pesanan sekarang'}
              </motion.button>
            </div>
          </div>
        </div>
      )}

      {/* MODALS / SHEETS FOR SCHEDULE, REWARD BREAKDOWN, AND VOUCHER PICKER */}
      <AnimatePresence>
        {scheduleSheetOpen ? (
          <div className="sheet-layer" key="schedule-picker-sheet">
            <motion.button
              className="sheet-scrim"
              type="button"
              onClick={() => setScheduleSheetOpen(false)}
              aria-label="Tutup"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            />
            <motion.div
              className="sheet-panel fco-picker-sheet"
              role="dialog"
              aria-modal="true"
              aria-labelledby="schedule-sheet-title"
              initial={{ y: 36, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 28, opacity: 0 }}
              transition={spring}
            >
              <div className="sheet-grab" aria-hidden="true" />
              <div className="sheet-head">
                <div>
                  <h2 id="schedule-sheet-title">
                    {pickup ? 'Waktu Pengambilan' : 'Atur Jam Pengiriman'}
                  </h2>
                  <p>Pilih waktu yang paling nyaman untuk Anda di {branch.name}.</p>
                </div>
                <button
                  className="icon-btn"
                  type="button"
                  onClick={() => setScheduleSheetOpen(false)}
                  aria-label="Tutup"
                >
                  <X size={18} strokeWidth={1.75} aria-hidden="true" />
                </button>
              </div>

              <div className="sheet-body">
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
                        <Zap size={13} strokeWidth={1.75} aria-hidden="true" /> Secepatnya (30–60
                        Menit)
                      </strong>
                      <small>Pesanan langsung disiapkan dan dikirim oleh kurir gerai</small>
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
                        <Clock3 size={13} strokeWidth={1.75} aria-hidden="true" /> Slot 2 Jam (4
                        Hari ke Depan)
                      </strong>
                      <small>Pilih tanggal dan rentang jam pengantaran terjadwal</small>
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
                                const currentSlotObj = DELIVERY_SLOTS.find((s) => s.id === slotId);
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
                              <strong className="fco-date-num tabular-num">{option.dateNum}</strong>
                              <span className="fco-date-month">{option.monthShort}</span>
                            </button>
                          );
                        })}
                      </div>
                      <div className="co-slot-grid" role="radiogroup" aria-label="Rentang waktu">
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
                      <small>Atur hari, jam spesifik, dan catatan waktu pengantaran</small>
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
                    </div>
                  ) : null}
                </div>

                <button
                  type="button"
                  className="btn-primary btn-block"
                  onClick={() => setScheduleSheetOpen(false)}
                >
                  Simpan Jadwal
                </button>
              </div>
            </motion.div>
          </div>
        ) : null}

        {rewardSheetOpen ? (
          <div className="sheet-layer" key="reward-breakdown-sheet">
            <motion.button
              className="sheet-scrim"
              type="button"
              onClick={() => setRewardSheetOpen(false)}
              aria-label="Tutup"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            />
            <motion.div
              className="sheet-panel fco-picker-sheet"
              role="dialog"
              aria-modal="true"
              aria-labelledby="reward-sheet-title"
              initial={{ y: 36, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 28, opacity: 0 }}
              transition={spring}
            >
              <div className="sheet-grab" aria-hidden="true" />
              <div className="sheet-head">
                <div>
                  <h2 id="reward-sheet-title">Rincian Perolehan Fresh Poin</h2>
                  <p>Poin otomatis ditambahkan setelah pesanan Anda selesai.</p>
                </div>
                <button
                  className="icon-btn"
                  type="button"
                  onClick={() => setRewardSheetOpen(false)}
                  aria-label="Tutup"
                >
                  <X size={18} strokeWidth={1.75} aria-hidden="true" />
                </button>
              </div>
              <div className="sheet-body">
                <dl className="review-list">
                  <div>
                    <dt>Poin Dasar Belanja (1 poin / Rp 100)</dt>
                    <dd className="tabular-num">
                      +{basePointsEarned.toLocaleString('id-ID')} Fresh Poin
                    </dd>
                  </div>
                  <div>
                    <dt>Bonus 2x Akhir Pekan (Jum–Min, min. Rp 50.000)</dt>
                    <dd className="tabular-num">
                      {weekendBonusPoints > 0
                        ? `+${weekendBonusPoints.toLocaleString('id-ID')} Fresh Poin`
                        : 'Rp 0 (belum aktif)'}
                    </dd>
                  </div>
                  <div className="is-total">
                    <dt>Total Estimasi Reward</dt>
                    <dd className="tabular-num">
                      +{totalPointsEarned.toLocaleString('id-ID')} Fresh Poin
                    </dd>
                  </div>
                </dl>
                <button
                  type="button"
                  className="btn-primary btn-block"
                  onClick={() => setRewardSheetOpen(false)}
                >
                  Mengerti
                </button>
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
                  <h2 id="voucher-sheet-title">Pilih Voucher Hemat</h2>
                  <p>Masukkan kode atau gunakan rekomendasi otomatis paling hemat.</p>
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
                <div className="fco-voucher-input-row">
                  <input
                    type="text"
                    className="fco-voucher-code-input mono"
                    value={manualVoucherInput}
                    onChange={(event) => setManualVoucherInput(event.target.value.toUpperCase())}
                    placeholder="Masukkan kode (misal: FRESHHEMAT10)"
                    aria-label="Kode voucher"
                  />
                  <button type="button" className="btn-secondary" onClick={handleApplyManualCode}>
                    Pakai
                  </button>
                </div>

                <button
                  type="button"
                  className="fco-voucher-recommend-btn"
                  onClick={handleApplyRecommendedVoucher}
                >
                  <Sparkles size={15} strokeWidth={1.75} aria-hidden="true" />
                  <span>Gunakan rekomendasi voucher (Coba)</span>
                </button>

                {voucherFeedback ? (
                  <p className="fco-voucher-feedback" role="status">
                    {voucherFeedback}
                  </p>
                ) : null}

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
                      <small>Gunakan harga reguler atau promo produk</small>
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
                                : `Min. belanja ${money(voucher.minSpend)}`}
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
      </AnimatePresence>
    </main>
  );
}
