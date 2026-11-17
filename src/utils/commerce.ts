import type {
  Branch,
  BranchInventoryItem,
  CartItem,
  CatalogProduct,
  FulfillmentType,
  Order,
  OrderStatus,
  Product,
  ProductCategory,
  Region,
  RegionCode,
  Voucher,
} from '../types/freshgroup';

export function formatRupiah(amount: number): string {
  const safe = Math.round(amount);
  return `Rp ${safe.toLocaleString('id-ID')}`;
}

export function getBranchProducts(
  products: Product[],
  inventory: BranchInventoryItem[],
  branchId: string,
  options?: {
    category?: ProductCategory;
    search?: string;
    onlyPromoJsm?: boolean;
    includeTebusMurah?: boolean;
  }
): CatalogProduct[] {
  const invMap = new Map<string, BranchInventoryItem>();
  for (const row of inventory) {
    if (row.branchId === branchId) {
      invMap.set(row.productId, row);
    }
  }

  const searchLower = options?.search?.trim().toLowerCase() ?? '';
  const includeTebusMurah = options?.includeTebusMurah ?? false;

  const result: CatalogProduct[] = [];
  for (const product of products) {
    if (!includeTebusMurah && product.isTebusMurah) continue;

    if (options?.category && options.category !== 'Semua' && product.category !== options.category) {
      continue;
    }

    if (options?.onlyPromoJsm && !product.isPromoJsm) {
      continue;
    }

    if (
      searchLower &&
      !product.name.toLowerCase().includes(searchLower) &&
      !product.category.toLowerCase().includes(searchLower)
    ) {
      continue;
    }

    const inv = invMap.get(product.id);
    if (!inv) continue;

    const effectivePrice = inv.promoPrice !== null ? inv.promoPrice : inv.basePrice;
    const discountPercent =
      inv.promoPrice !== null && inv.basePrice > inv.promoPrice
        ? Math.round(((inv.basePrice - inv.promoPrice) / inv.basePrice) * 100)
        : 0;

    result.push({
      ...product,
      branchId,
      basePrice: inv.basePrice,
      promoPrice: inv.promoPrice,
      effectivePrice,
      discountPercent,
      stockQty: inv.stockQty,
      isAvailable: inv.isAvailable && inv.stockQty > 0,
      pointsReward: Math.max(1, Math.floor(effectivePrice / 1000)),
    });
  }

  return result;
}

export function isTebusMurahUnlocked(
  regularSubtotal: number,
  threshold: number
): { unlocked: boolean; remaining: number; progressPct: number } {
  const safeThreshold = Math.max(1, threshold);
  const unlocked = regularSubtotal >= safeThreshold;
  const remaining = Math.max(0, safeThreshold - regularSubtotal);
  const progressPct = Math.min(100, Math.round((regularSubtotal / safeThreshold) * 100));
  return { unlocked, remaining, progressPct };
}

export interface CartCalculationResult {
  regularSubtotal: number;
  tebusMurahSubtotal: number;
  subtotal: number;
  baseShippingFee: number;
  shippingFee: number;
  freeShippingUnlocked: boolean;
  freeShippingRemaining: number;
  freeShippingProgressPct: number;
  voucherDiscount: number;
  voucherValid: boolean;
  voucherReason: string | null;
  pointsRedeemed: number;
  pointsDiscount: number;
  grandTotal: number;
  pointsEarned: number;
  totalSavings: number;
}

export function calculateCartTotals(params: {
  cart: CartItem[];
  catalogMap: Map<string, CatalogProduct>;
  branch: Branch;
  fulfillmentType: FulfillmentType;
  voucher: Voucher | null;
  usePoints: boolean;
  availablePoints: number;
}): CartCalculationResult {
  const { cart, catalogMap, branch, fulfillmentType, voucher, usePoints, availablePoints } = params;

  let regularSubtotal = 0;
  let tebusMurahSubtotal = 0;
  let promoSavings = 0;

  for (const item of cart) {
    const prod = catalogMap.get(item.productId);
    if (!prod || item.qty <= 0) continue;

    const lineTotal = prod.effectivePrice * item.qty;
    if (prod.isTebusMurah || item.isTebusMurahItem) {
      tebusMurahSubtotal += lineTotal;
    } else {
      regularSubtotal += lineTotal;
    }

    if (prod.basePrice > prod.effectivePrice) {
      promoSavings += (prod.basePrice - prod.effectivePrice) * item.qty;
    }
  }

  const tebusState = isTebusMurahUnlocked(regularSubtotal, branch.tebusMurahThreshold);
  // Enforce Tebus Murah eligibility server-side
  const validTebusSubtotal = tebusState.unlocked ? tebusMurahSubtotal : 0;
  const subtotal = regularSubtotal + validTebusSubtotal;

  // Shipping fee
  const freeShippingThreshold = branch.freeShippingThreshold;
  const freeShippingUnlocked =
    fulfillmentType === 'pickup' || subtotal >= freeShippingThreshold;
  const freeShippingRemaining =
    fulfillmentType === 'pickup' ? 0 : Math.max(0, freeShippingThreshold - subtotal);
  const freeShippingProgressPct =
    fulfillmentType === 'pickup'
      ? 100
      : Math.min(100, Math.round((subtotal / Math.max(1, freeShippingThreshold)) * 100));

  const baseShippingFee =
    fulfillmentType === 'pickup' || subtotal === 0 || subtotal >= freeShippingThreshold
      ? 0
      : branch.deliveryFee;

  // Voucher evaluation
  let voucherDiscount = 0;
  let shippingDiscount = 0;
  let voucherValid = false;
  let voucherReason: string | null = null;

  if (voucher) {
    if (voucher.regionCode && voucher.regionCode !== branch.regionCode) {
      voucherReason = `Voucher ${voucher.code} hanya berlaku di wilayah ${voucher.regionCode}`;
    } else if (subtotal < voucher.minPurchase) {
      voucherReason = `Belanja min. ${formatRupiah(voucher.minPurchase)} untuk pakai ${voucher.code}`;
    } else {
      voucherValid = true;
      if (voucher.discountType === 'fixed') {
        voucherDiscount = Math.min(subtotal, voucher.discountValue);
      } else if (voucher.discountType === 'percentage') {
        const rawPct = Math.round((subtotal * voucher.discountValue) / 100);
        voucherDiscount = voucher.maxDiscount ? Math.min(rawPct, voucher.maxDiscount) : rawPct;
      } else if (voucher.discountType === 'shipping') {
        shippingDiscount = Math.min(baseShippingFee, voucher.discountValue);
      }
    }
  }

  const shippingFee = Math.max(0, baseShippingFee - shippingDiscount);
  const afterVoucher = Math.max(0, subtotal - voucherDiscount + shippingFee);

  // Points redemption (1 poin = Rp 1, capped at payable total)
  const pointsRedeemed = usePoints
    ? Math.min(Math.max(0, availablePoints), afterVoucher)
    : 0;
  const pointsDiscount = pointsRedeemed;

  const grandTotal = Math.max(0, afterVoucher - pointsDiscount);
  const pointsEarned = Math.floor(grandTotal / 1000);
  const totalSavings = promoSavings + voucherDiscount + shippingDiscount + pointsDiscount;

  return {
    regularSubtotal,
    tebusMurahSubtotal: validTebusSubtotal,
    subtotal,
    baseShippingFee,
    shippingFee,
    freeShippingUnlocked,
    freeShippingRemaining,
    freeShippingProgressPct,
    voucherDiscount: voucherDiscount + shippingDiscount,
    voucherValid,
    voucherReason,
    pointsRedeemed,
    pointsDiscount,
    grandTotal,
    pointsEarned,
    totalSavings,
  };
}

export function getNextOrderStatus(
  current: OrderStatus,
  fulfillmentType: FulfillmentType
): OrderStatus | null {
  switch (current) {
    case 'pending':
      return 'confirmed';
    case 'confirmed':
      return 'preparing';
    case 'preparing':
      return fulfillmentType === 'pickup' ? 'ready_pickup' : 'delivering';
    case 'delivering':
    case 'ready_pickup':
      return 'completed';
    default:
      return null;
  }
}

export function getOrderStatusLabel(status: OrderStatus): string {
  switch (status) {
    case 'pending':
      return 'Pesanan Diterima';
    case 'confirmed':
      return 'Dikonfirmasi Kasir';
    case 'preparing':
      return 'Sedang Dikemas';
    case 'delivering':
      return 'Dalam Pengiriman';
    case 'ready_pickup':
      return 'Siap Diambil di Toko';
    case 'completed':
      return 'Selesai';
    case 'cancelled':
      return 'Dibatalkan';
  }
}

export function getNextActionLabel(
  current: OrderStatus,
  fulfillmentType: FulfillmentType
): string | null {
  switch (current) {
    case 'pending':
      return 'Terima Order';
    case 'confirmed':
      return 'Siapkan Barang';
    case 'preparing':
      return fulfillmentType === 'pickup' ? 'Siap Diambil' : 'Kirim Kurir';
    case 'delivering':
    case 'ready_pickup':
      return 'Selesaikan Order';
    default:
      return null;
  }
}

export function buildWhatsAppStatusMessage(
  orderNumber: string,
  customerName: string,
  branchName: string,
  status: OrderStatus,
  fulfillmentType: FulfillmentType
): string {
  switch (status) {
    case 'pending':
      return `Halo ${customerName}, pesanan ${orderNumber} di ${branchName} telah kami terima dan diteruskan ke kasir cabang.`;
    case 'confirmed':
      return `Pesanan ${orderNumber} sudah dikonfirmasi oleh tim kasir ${branchName}.`;
    case 'preparing':
      return `Picker ${branchName} sedang menyiapkan dan memeriksa kesegaran barang pesanan ${orderNumber} Anda.`;
    case 'delivering':
      return `Kurir ${branchName} sedang mengantar pesanan ${orderNumber} menuju alamat Anda.`;
    case 'ready_pickup':
      return `Pesanan Pick-up ${orderNumber} sudah siap diambil di Counter Pick-up ${branchName} tanpa antre!`;
    case 'completed':
      return fulfillmentType === 'pickup'
        ? `Pesanan ${orderNumber} telah diambil di ${branchName}. Terima kasih telah berbelanja di Fresh Group!`
        : `Pesanan ${orderNumber} telah sampai di tujuan. Terima kasih telah berbelanja di Fresh Group!`;
    case 'cancelled':
      return `Pesanan ${orderNumber} telah dibatalkan.`;
  }
}

export interface CitySummary {
  regionCode: RegionCode;
  regionName: string;
  revenue: number;
  orderCount: number;
  aov: number;
  branchCount: number;
}

export interface AnalyticsSummary {
  totalRevenue: number;
  totalOrders: number;
  activeMembers: number;
  averageOrderValue: number;
  pendingFulfillmentCount: number;
  citySummaries: CitySummary[];
}

export function computeCityAnalytics(
  orders: Order[],
  branches: Branch[],
  regions: Region[],
  selectedRegion: RegionCode | 'ALL',
  selectedBranchId: string | 'ALL'
): AnalyticsSummary {
  const filteredOrders = orders.filter((ord) => {
    if (ord.status === 'cancelled') return false;
    if (selectedRegion !== 'ALL' && ord.regionCode !== selectedRegion) return false;
    if (selectedBranchId !== 'ALL' && ord.branchId !== selectedBranchId) return false;
    return true;
  });

  const totalRevenue = filteredOrders.reduce((acc, o) => acc + o.grandTotal, 0);
  const totalOrders = filteredOrders.length;
  const averageOrderValue = totalOrders > 0 ? Math.round(totalRevenue / totalOrders) : 0;

  const uniqueMembers = new Set(filteredOrders.map((o) => o.memberCode));
  // Baseline active loyalty members per city scaled with live orders
  const baseActivePool =
    selectedBranchId !== 'ALL'
      ? 142
      : selectedRegion === 'ALL'
      ? 1280
      : selectedRegion === 'JBI'
      ? 640
      : selectedRegion === 'PLM'
      ? 390
      : 250;
  const activeMembers = baseActivePool + uniqueMembers.size;

  const pendingFulfillmentCount = filteredOrders.filter(
    (o) => o.status !== 'completed' && o.status !== 'cancelled'
  ).length;

  const citySummaries: CitySummary[] = regions.map((reg) => {
    const regOrders = orders.filter(
      (o) => o.regionCode === reg.code && o.status !== 'cancelled'
    );
    const rev = regOrders.reduce((acc, o) => acc + o.grandTotal, 0);
    const count = regOrders.length;
    return {
      regionCode: reg.code,
      regionName: reg.name,
      revenue: rev,
      orderCount: count,
      aov: count > 0 ? Math.round(rev / count) : 0,
      branchCount: branches.filter((b) => b.regionCode === reg.code).length,
    };
  });

  return {
    totalRevenue,
    totalOrders,
    activeMembers,
    averageOrderValue,
    pendingFulfillmentCount,
    citySummaries,
  };
}
