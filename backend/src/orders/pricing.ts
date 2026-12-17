export type OrderRuleCode = 'TEBUS_MURAH_MIN_SPEND' | 'TEBUS_MURAH_MAX_LIMIT' | 'VOUCHER_MIN_SPEND';

export class OrderRuleError extends Error {
  constructor(
    readonly code: OrderRuleCode,
    message: string,
  ) {
    super(message);
    this.name = 'OrderRuleError';
  }
}

export function formatRupiah(amount: number): string {
  return `Rp ${Math.round(amount).toLocaleString('id-ID')}`;
}

export type PricingFulfillmentType = 'delivery' | 'pickup';

export interface PricingItem {
  productId: string;
  qty: number;
  unitPrice: number;
  basePrice: number;
  isTebusMurah: boolean;
  tebusMurahMinSpend: number | null;
}

export interface PricingBranch {
  freeShippingMin: number;
  deliveryFee: number;
}

export interface PricingVoucher {
  code: string;
  discountType: 'fixed' | 'percentage' | 'free_shipping';
  discountValue: number;
  minPurchase: number;
}

export interface PricingInput {
  items: PricingItem[];
  branch: PricingBranch;
  fulfillmentType: PricingFulfillmentType;
  voucher: PricingVoucher | null;
  usePoints: boolean;
  availablePoints: number;
  isWeekend?: boolean;
}

export interface OrderTotals {
  regularSubtotal: number;
  tebusMurahSubtotal: number;
  subtotal: number;
  shippingFee: number;
  voucherAmount: number;
  shippingDiscount: number;
  discountAmount: number;
  pointsRedeemed: number;
  grandTotal: number;
  basePointsEarned: number;
  weekendBonusPoints: number;
  pointsEarned: number;
}

export const WEEKEND_BONUS_MIN_SPEND = 50000;

export function isWeekendWib(now: Date = new Date()): boolean {
  const weekday = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Jakarta',
    weekday: 'short',
  }).format(now);
  return weekday === 'Fri' || weekday === 'Sat' || weekday === 'Sun';
}

export function calculateOrderTotals(input: PricingInput): OrderTotals {
  const { items, branch, fulfillmentType, voucher, usePoints, availablePoints } = input;

  let regularSubtotal = 0;
  let tebusMurahSubtotal = 0;
  let tebusThreshold = 0;
  let tebusProductCount = 0;
  let tebusTotalQty = 0;

  for (const item of items) {
    if (item.qty <= 0) {
      throw new Error('Jumlah item harus lebih besar dari nol.');
    }

    const lineTotal = item.unitPrice * item.qty;
    if (item.isTebusMurah) {
      tebusProductCount += 1;
      tebusTotalQty += item.qty;
      tebusMurahSubtotal += lineTotal;
      tebusThreshold = Math.max(tebusThreshold, item.tebusMurahMinSpend ?? 0);
    } else {
      regularSubtotal += lineTotal;
    }
  }

  if (tebusProductCount > 1 || tebusTotalQty > 1) {
    throw new OrderRuleError(
      'TEBUS_MURAH_MAX_LIMIT',
      'Promo Tebus Murah hanya berlaku maksimal 1 barang per transaksi',
    );
  }

  if (tebusMurahSubtotal > 0 && regularSubtotal < tebusThreshold) {
    throw new OrderRuleError(
      'TEBUS_MURAH_MIN_SPEND',
      `Tebus Murah butuh belanja non-Tebus minimal ${formatRupiah(tebusThreshold)}.`,
    );
  }

  const subtotal = regularSubtotal + tebusMurahSubtotal;
  const freeShipping =
    fulfillmentType === 'pickup' || subtotal === 0 || subtotal >= branch.freeShippingMin;
  const baseShippingFee = freeShipping ? 0 : branch.deliveryFee;

  let voucherAmount = 0;
  let shippingDiscount = 0;

  if (voucher) {
    if (subtotal < voucher.minPurchase) {
      throw new OrderRuleError(
        'VOUCHER_MIN_SPEND',
        `Belanja minimal ${formatRupiah(voucher.minPurchase)} untuk memakai ${voucher.code}.`,
      );
    }

    if (voucher.discountType === 'fixed') {
      voucherAmount = Math.min(subtotal, voucher.discountValue);
    } else if (voucher.discountType === 'percentage') {
      const raw = Math.round((subtotal * voucher.discountValue) / 100);
      voucherAmount = Math.min(subtotal, raw);
    } else {
      shippingDiscount = Math.min(baseShippingFee, voucher.discountValue);
    }
  }

  const shippingFee = Math.max(0, baseShippingFee - shippingDiscount);
  const afterVoucher = Math.max(0, subtotal - voucherAmount + shippingFee);
  const pointsRedeemed = usePoints ? Math.min(Math.max(0, availablePoints), afterVoucher) : 0;
  const grandTotal = Math.max(0, afterVoucher - pointsRedeemed);
  const basePointsEarned = Math.floor(grandTotal / 1000);
  const weekendBonusPoints =
    Boolean(input.isWeekend) && grandTotal >= WEEKEND_BONUS_MIN_SPEND ? basePointsEarned : 0;
  const pointsEarned = basePointsEarned + weekendBonusPoints;

  return {
    regularSubtotal,
    tebusMurahSubtotal,
    subtotal,
    shippingFee,
    voucherAmount,
    shippingDiscount,
    discountAmount: voucherAmount + shippingDiscount,
    pointsRedeemed,
    grandTotal,
    basePointsEarned,
    weekendBonusPoints,
    pointsEarned,
  };
}
