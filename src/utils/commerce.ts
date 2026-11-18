import type {
  Branch,
  BranchInventoryItem,
  CartItem,
  CatalogProduct,
  FulfillmentType,
  Order,
  OrderStatus,
  Product,
  Region,
  RegionCode,
  Voucher,
} from '../types/freshgroup';

export function formatRupiah(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  return `Rp ${safe.toLocaleString('id-ID')}`;
}

export function formatPoints(points: number): string {
  const safe = Number.isFinite(points) ? Math.round(points) : 0;
  return `${safe.toLocaleString('id-ID')} Poin`;
}

export function buildBranchCatalog(
  branchId: string,
  products: Product[],
  inventory: BranchInventoryItem[]
): CatalogProduct[] {
  const invMap = new Map<string, BranchInventoryItem>();
  for (const item of inventory) {
    if (item.branchId === branchId) {
      invMap.set(item.productId, item);
    }
  }

  return products.map((product) => {
    const inv = invMap.get(product.id);
    const basePrice = inv?.basePrice ?? 25000;
    const promoPrice = inv?.promoPrice ?? null;
    const effectivePrice = promoPrice !== null ? promoPrice : basePrice;
    const discountPercent =
      promoPrice !== null && promoPrice < basePrice
        ? Math.round(((basePrice - promoPrice) / basePrice) * 100)
        : 0;
    const stockQty = inv?.stockQty ?? 0;

    return {
      ...product,
      branchId,
      basePrice,
      promoPrice,
      effectivePrice,
      discountPercent,
      stockQty,
      isAvailable: stockQty > 0,
      pointsReward: Math.max(1, Math.floor(effectivePrice / 1000)),
    };
  });
}

export interface CartReconciliationResult {
  nextCart: CartItem[];
  removedProducts: string[];
  adjustedProducts: Array<{ name: string; newQty: number }>;
}

export function reconcileCartForBranch(
  cartItems: CartItem[],
  targetBranchId: string,
  products: Product[],
  inventory: BranchInventoryItem[]
): CartReconciliationResult {
  const catalog = buildBranchCatalog(targetBranchId, products, inventory);
  const catalogMap = new Map(catalog.map((p) => [p.id, p]));

  const nextCart: CartItem[] = [];
  const removedProducts: string[] = [];
  const adjustedProducts: Array<{ name: string; newQty: number }> = [];

  for (const item of cartItems) {
    const prod = catalogMap.get(item.productId);
    if (!prod || prod.stockQty <= 0) {
      if (prod) {
        removedProducts.push(prod.name);
      }
      continue;
    }

    if (item.qty > prod.stockQty) {
      adjustedProducts.push({ name: prod.name, newQty: prod.stockQty });
      nextCart.push({ ...item, qty: prod.stockQty });
    } else {
      nextCart.push(item);
    }
  }

  return { nextCart, removedProducts, adjustedProducts };
}

export interface CartSummary {
  regularSubtotal: number;
  tebusMurahSubtotal: number;
  subtotal: number;
  tebusMurahUnlocked: boolean;
  tebusMurahRemaining: number;
  tebusMurahProgressPct: number;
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

export function calculateCartSummary(params: {
  cartItems: CartItem[];
  catalog: CatalogProduct[];
  branch: Branch;
  fulfillmentType: FulfillmentType;
  voucher: Voucher | null;
  usePoints: boolean;
  availablePoints: number;
}): CartSummary {
  const {
    cartItems,
    catalog,
    branch,
    fulfillmentType,
    voucher,
    usePoints,
    availablePoints,
  } = params;

  const catalogMap = new Map(catalog.map((p) => [p.id, p]));

  let regularSubtotal = 0;
  let tebusMurahSubtotal = 0;
  let promoSavings = 0;

  for (const item of cartItems) {
    const product = catalogMap.get(item.productId);
    if (!product || product.stockQty <= 0) continue;
    const safeQty = Math.min(item.qty, product.stockQty);
    if (safeQty <= 0) continue;

    if (item.isTebusMurahItem) {
      tebusMurahSubtotal += product.effectivePrice * safeQty;
    } else {
      regularSubtotal += product.effectivePrice * safeQty;
    }

    if (product.promoPrice !== null && product.basePrice > product.promoPrice) {
      promoSavings += (product.basePrice - product.promoPrice) * safeQty;
    }
  }

  const tebusMurahThreshold = branch.tebusMurahThreshold;
  const tebusMurahUnlocked = regularSubtotal >= tebusMurahThreshold;
  const tebusMurahRemaining = Math.max(0, tebusMurahThreshold - regularSubtotal);
  const tebusMurahProgressPct = Math.min(
    100,
    Math.round((regularSubtotal / Math.max(1, tebusMurahThreshold)) * 100)
  );

  const validTebusSubtotal = tebusMurahUnlocked ? tebusMurahSubtotal : 0;
  const subtotal = regularSubtotal + validTebusSubtotal;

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
        voucherDiscount = voucher.maxDiscount
          ? Math.min(rawPct, voucher.maxDiscount)
          : rawPct;
      } else if (voucher.discountType === 'shipping') {
        shippingDiscount = Math.min(baseShippingFee, voucher.discountValue);
      }
    }
  }

  const shippingFee = Math.max(0, baseShippingFee - shippingDiscount);
  const afterVoucher = Math.max(0, subtotal - voucherDiscount + shippingFee);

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
    tebusMurahUnlocked,
    tebusMurahRemaining,
    tebusMurahProgressPct,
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
      return `Pesanan Pick-up ${orderNumber} sudah siap diambil di Counter Pick-up ${branchName} tanpa antre.`;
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
  avgSlaMinutes: number;
}

export interface BranchPerformanceMetric {
  branchId: string;
  branchCode: string;
  branchName: string;
  regionCode: RegionCode;
  regionName: string;
  revenue: number;
  revenueSharePct: number;
  orderCount: number;
  activeCount: number;
  completedCount: number;
  aov: number;
  avgSlaMinutes: number;
  slaStatus: 'optimal' | 'attention';
}

export interface ExecutiveAnalytics {
  totalRevenue: number;
  totalOrders: number;
  activeOrders: number;
  completedOrders: number;
  averageOrderValue: number;
  avgSlaMinutes: number;
  slaTargetMinutes: number;
  citySummaries: CitySummary[];
  branchMetrics: BranchPerformanceMetric[];
}

export const SLA_TARGET_MINUTES = 30;

export function computeExecutiveAnalytics(
  orders: Order[],
  branches: Branch[],
  regions: Region[],
  selectedRegion: RegionCode | 'ALL'
): ExecutiveAnalytics {
  const validOrders = orders.filter((ord) => ord.status !== 'cancelled');
  const filteredOrders = validOrders.filter(
    (ord) => selectedRegion === 'ALL' || ord.regionCode === selectedRegion
  );

  const totalRevenue = filteredOrders.reduce((acc, o) => acc + o.grandTotal, 0);
  const totalOrders = filteredOrders.length;
  const activeOrders = filteredOrders.filter((o) => o.status !== 'completed').length;
  const completedOrders = filteredOrders.filter((o) => o.status === 'completed').length;
  const averageOrderValue = totalOrders > 0 ? Math.round(totalRevenue / totalOrders) : 0;

  const avgSlaMinutes =
    totalOrders > 0
      ? Math.round(
          filteredOrders.reduce((acc, o) => acc + (o.processingMinutes ?? 22), 0) / totalOrders
        )
      : 0;

  const regionNameMap = new Map(regions.map((r) => [r.code, r.name]));

  const citySummaries: CitySummary[] = regions.map((reg) => {
    const regOrders = validOrders.filter((o) => o.regionCode === reg.code);
    const rev = regOrders.reduce((acc, o) => acc + o.grandTotal, 0);
    const count = regOrders.length;
    const regAvgSla =
      count > 0
        ? Math.round(
            regOrders.reduce((acc, o) => acc + (o.processingMinutes ?? 22), 0) / count
          )
        : 0;
    return {
      regionCode: reg.code,
      regionName: reg.name,
      revenue: rev,
      orderCount: count,
      aov: count > 0 ? Math.round(rev / count) : 0,
      branchCount: branches.filter((b) => b.regionCode === reg.code).length,
      avgSlaMinutes: regAvgSla,
    };
  });

  const visibleBranches = branches.filter(
    (b) => selectedRegion === 'ALL' || b.regionCode === selectedRegion
  );

  const branchMetrics: BranchPerformanceMetric[] = visibleBranches.map((branch) => {
    const brOrders = validOrders.filter((o) => o.branchId === branch.id);
    const rev = brOrders.reduce((acc, o) => acc + o.grandTotal, 0);
    const count = brOrders.length;
    const active = brOrders.filter((o) => o.status !== 'completed').length;
    const completed = brOrders.filter((o) => o.status === 'completed').length;
    const brSla =
      count > 0
        ? Math.round(
            brOrders.reduce((acc, o) => acc + (o.processingMinutes ?? 22), 0) / count
          )
        : 0;

    return {
      branchId: branch.id,
      branchCode: branch.branchCode,
      branchName: branch.name,
      regionCode: branch.regionCode,
      regionName: regionNameMap.get(branch.regionCode) ?? branch.regionCode,
      revenue: rev,
      revenueSharePct: totalRevenue > 0 ? Math.round((rev / totalRevenue) * 100) : 0,
      orderCount: count,
      activeCount: active,
      completedCount: completed,
      aov: count > 0 ? Math.round(rev / count) : 0,
      avgSlaMinutes: brSla,
      slaStatus: brSla > SLA_TARGET_MINUTES ? 'attention' : 'optimal',
    };
  });

  return {
    totalRevenue,
    totalOrders,
    activeOrders,
    completedOrders,
    averageOrderValue,
    avgSlaMinutes,
    slaTargetMinutes: SLA_TARGET_MINUTES,
    citySummaries,
    branchMetrics,
  };
}
