export type RegionCode = 'JBI' | 'PLM' | 'TGR';

export type FulfillmentType = 'delivery' | 'pickup';

export type PaymentMethod = 'QRIS' | 'VA' | 'COD' | 'KASIR';

export type OrderStatus =
  | 'pending'
  | 'confirmed'
  | 'preparing'
  | 'delivering'
  | 'ready_pickup'
  | 'completed'
  | 'cancelled';

export type AppMode = 'customer' | 'branch_admin' | 'owner';

export type CustomerTab = 'home' | 'promo' | 'orders' | 'account';

export type BranchAdminTab = 'cashier' | 'inventory';

export type ProductCategory =
  | 'Semua'
  | 'Sayur & Buah'
  | 'Sembako'
  | 'Daging & Ikan'
  | 'Susu & Sarapan'
  | 'Kebutuhan Harian';

export interface Region {
  id: string;
  code: RegionCode;
  name: string;
  province: string;
  isHq?: boolean;
}

export interface Branch {
  id: string;
  regionCode: RegionCode;
  branchCode: string;
  name: string;
  address: string;
  distanceKm: number;
  hours: string;
  isOpen: boolean;
  freeShippingThreshold: number;
  deliveryFee: number;
  tebusMurahThreshold: number;
}

export interface Product {
  id: string;
  sku: string;
  barcode: string;
  name: string;
  category: Exclude<ProductCategory, 'Semua'>;
  unit: string;
  imageUrl: string;
  isTebusMurah: boolean;
  isPromoJsm: boolean;
  description: string;
  freshnessNote: string;
}

export interface BranchInventoryItem {
  branchId: string;
  productId: string;
  basePrice: number;
  promoPrice: number | null;
  stockQty: number;
}

export interface CatalogProduct extends Product {
  branchId: string;
  basePrice: number;
  promoPrice: number | null;
  effectivePrice: number;
  discountPercent: number;
  stockQty: number;
  isAvailable: boolean;
  pointsReward: number;
}

export interface Voucher {
  code: string;
  regionCode: RegionCode | null;
  title: string;
  subtitle: string;
  discountType: 'fixed' | 'percentage' | 'shipping';
  discountValue: number;
  maxDiscount: number | null;
  minPurchase: number;
}

export interface CartItem {
  productId: string;
  qty: number;
  notes: string;
  isTebusMurahItem: boolean;
}

export interface WhatsAppLog {
  id: string;
  timestamp: string;
  status: OrderStatus;
  message: string;
}

export interface OrderItemSnapshot {
  productId: string;
  name: string;
  unit: string;
  qty: number;
  unitPrice: number;
  notes: string;
  isTebusMurahItem: boolean;
}

export interface Order {
  id: string;
  orderNumber: string;
  branchId: string;
  regionCode: RegionCode;
  customerName: string;
  customerPhone: string;
  memberCode: string;
  fulfillmentType: FulfillmentType;
  deliveryAddress: string;
  deliverySlot: string;
  paymentMethod: PaymentMethod;
  voucherCode: string | null;
  subtotal: number;
  discountAmount: number;
  pointsDiscount: number;
  shippingFee: number;
  grandTotal: number;
  pointsEarned: number;
  pointsRedeemed: number;
  status: OrderStatus;
  processingMinutes?: number;
  createdAt: string;
  items: OrderItemSnapshot[];
  whatsappLogs: WhatsAppLog[];
}

export interface PointLedgerEntry {
  id: string;
  timestamp: string;
  type: 'earn_online' | 'earn_pos' | 'redeem';
  description: string;
  pointsDelta: number;
  balanceAfter: number;
  branchName: string;
}

export interface MemberProfile {
  name: string;
  phone: string;
  memberCode: string;
  tier: 'Fresh Gold' | 'Fresh Member';
  pointsBalance: number;
  isPhoneVerified: boolean;
  defaultAddresses: Record<RegionCode, string>;
}

export type ToastTone = 'info' | 'success' | 'warning' | 'error';

export interface ToastNotification {
  id: string;
  tone: ToastTone;
  title: string;
  description?: string;
}
