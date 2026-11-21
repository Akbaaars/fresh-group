import { useEffect, useMemo, useState } from 'react';
import {
  BRANCHES,
  INITIAL_AUDIT_LOGS,
  INITIAL_MEMBER,
  INITIAL_ORDERS,
  INITIAL_POINT_LEDGER,
  PRODUCTS,
  PROMO_CAMPAIGN,
  REGIONS,
  VOUCHERS,
  createInitialInventory,
} from './data/seedData';
import {
  AppMode,
  AuditLogEntry,
  BranchInventoryItem,
  CartItem,
  CatalogProduct,
  CustomerTab,
  FulfillmentType,
  MemberProfile,
  Order,
  OrderItemSnapshot,
  OwnerTab,
  PaymentMethod,
  PointLedgerEntry,
  ProductCategory,
  RegionCode,
  Voucher,
} from './types/freshgroup';
import {
  buildWhatsAppStatusMessage,
  calculateCartTotals,
  formatRupiah,
  getBranchProducts,
  getNextOrderStatus,
  getOrderStatusLabel,
  isTebusMurahUnlocked,
} from './utils/commerce';
import { TopBar } from './components/TopBar';
import { CustomerHome } from './components/CustomerHome';
import { PromoPage } from './components/PromoPage';
import { CartCheckoutDrawer } from './components/CartCheckoutDrawer';
import { CustomerOrdersView } from './components/CustomerOrdersView';
import { CustomerAccountView } from './components/CustomerAccountView';
import { OwnerDashboard } from './components/OwnerDashboard';
import { BranchSelectorModal } from './components/BranchSelectorModal';
import { MemberQrModal } from './components/MemberQrModal';
import { FloatingRoleSwitcher } from './components/FloatingRoleSwitcher';
import { MobileBottomNav } from './components/MobileBottomNav';
import { MobileCartBar } from './components/MobileCartBar';
import { BarcodeScannerModal } from './components/BarcodeScannerModal';
import { OfflineIndicator } from './components/PWAInstallBanner';

const STORAGE_KEY = 'freshgroup_prototype_state_v3';

interface PersistedState {
  activeBranchId: string;
  fulfillmentType: FulfillmentType;
  member: MemberProfile;
  inventory: BranchInventoryItem[];
  orders: Order[];
  vouchers: Voucher[];
  pointLedger: PointLedgerEntry[];
  auditLogs: AuditLogEntry[];
}

function getNowWib(): string {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  return `${hh}:${mm} WIB`;
}

function getInitialPersistedState(): PersistedState {
  if (typeof window !== 'undefined') {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as PersistedState;
        if (parsed && parsed.activeBranchId && Array.isArray(parsed.orders)) {
          return {
            ...parsed,
            vouchers: Array.isArray(parsed.vouchers) ? parsed.vouchers : VOUCHERS,
          };
        }
      }
    } catch {
      // Fall back to deterministic seed state
    }
  }
  return {
    activeBranchId: BRANCHES[0].id,
    fulfillmentType: 'delivery',
    member: INITIAL_MEMBER,
    inventory: createInitialInventory(),
    orders: INITIAL_ORDERS,
    vouchers: VOUCHERS,
    pointLedger: INITIAL_POINT_LEDGER,
    auditLogs: INITIAL_AUDIT_LOGS,
  };
}

export default function App() {
  const initialPersisted = useMemo(() => getInitialPersistedState(), []);

  const [mode, setMode] = useState<AppMode>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('mode') === 'owner') return 'owner';
    }
    return 'customer';
  });

  const [customerTab, setCustomerTab] = useState<CustomerTab>('home');
  const [ownerTab, setOwnerTab] = useState<OwnerTab>('overview');

  const [activeBranchId, setActiveBranchId] = useState<string>(initialPersisted.activeBranchId);
  const [fulfillmentType, setFulfillmentType] = useState<FulfillmentType>(
    initialPersisted.fulfillmentType
  );
  const [member, setMember] = useState<MemberProfile>(initialPersisted.member);
  const [inventory, setInventory] = useState<BranchInventoryItem[]>(initialPersisted.inventory);
  const [orders, setOrders] = useState<Order[]>(initialPersisted.orders);
  const [vouchers, setVouchers] = useState<Voucher[]>(initialPersisted.vouchers);
  const [pointLedger, setPointLedger] = useState<PointLedgerEntry[]>(initialPersisted.pointLedger);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>(initialPersisted.auditLogs);

  // Shopping & Checkout ephemeral state
  const [cart, setCart] = useState<CartItem[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<ProductCategory>('Semua');
  const [searchQuery, setSearchQuery] = useState('');

  const [selectedVoucherCode, setSelectedVoucherCode] = useState<string | null>(null);
  const [usePoints, setUsePoints] = useState<boolean>(false);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('QRIS');
  const [deliverySlot, setDeliverySlot] = useState<string>('Kirim Instan (≤ 45 Menit)');
  const [deliveryAddress, setDeliveryAddress] = useState<string>(() => {
    const branch = BRANCHES.find((b) => b.id === initialPersisted.activeBranchId) ?? BRANCHES[0];
    return initialPersisted.member.defaultAddresses[branch.regionCode];
  });

  // Modals & Drawers
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isBranchModalOpen, setIsBranchModalOpen] = useState(false);
  const [isQrModalOpen, setIsQrModalOpen] = useState(false);
  const [isBarcodeScannerOpen, setIsBarcodeScannerOpen] = useState(false);

  // Toast feedback banner (non-blocking)
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Hydrate live state from Express /v1/bootstrap on mount
  useEffect(() => {
    let active = true;
    fetch('/v1/bootstrap')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data) return;
        if (data.member) setMember(data.member);
        if (Array.isArray(data.inventory)) setInventory(data.inventory);
        if (Array.isArray(data.orders)) setOrders(data.orders);
        if (Array.isArray(data.vouchers)) setVouchers(data.vouchers);
        if (Array.isArray(data.pointLedger)) setPointLedger(data.pointLedger);
        if (Array.isArray(data.auditLogs)) setAuditLogs(data.auditLogs);
      })
      .catch(() => {
        // Offline or server unavailable: keep cached localStorage state
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    try {
      const payload: PersistedState = {
        activeBranchId,
        fulfillmentType,
        member,
        inventory,
        orders,
        vouchers,
        pointLedger,
        auditLogs,
      };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota errors
    }
  }, [activeBranchId, fulfillmentType, member, inventory, orders, vouchers, pointLedger, auditLogs]);

  const activeBranch = useMemo(
    () => BRANCHES.find((b) => b.id === activeBranchId) ?? BRANCHES[0],
    [activeBranchId]
  );

  const activeRegion = useMemo(
    () => REGIONS.find((r) => r.code === activeBranch.regionCode) ?? REGIONS[0],
    [activeBranch]
  );

  const visibleCatalog = useMemo(
    () =>
      getBranchProducts(PRODUCTS, inventory, activeBranch.id, {
        category: selectedCategory,
        search: searchQuery,
        includeTebusMurah: false,
      }),
    [inventory, activeBranch.id, selectedCategory, searchQuery]
  );

  const allBranchProducts = useMemo(
    () =>
      getBranchProducts(PRODUCTS, inventory, activeBranch.id, {
        includeTebusMurah: true,
      }),
    [inventory, activeBranch.id]
  );

  const promoCatalog = useMemo(
    () => allBranchProducts.filter((product) => product.isPromoJsm || product.isTebusMurah),
    [allBranchProducts]
  );

  const catalogMap = useMemo(
    () => new Map<string, CatalogProduct>(allBranchProducts.map((p) => [p.id, p])),
    [allBranchProducts]
  );

  const tebusMurahCatalog = useMemo(
    () => allBranchProducts.filter((p) => p.isTebusMurah),
    [allBranchProducts]
  );

  const activeVoucher = useMemo(
    () => vouchers.find((v) => v.code === selectedVoucherCode) ?? null,
    [vouchers, selectedVoucherCode]
  );

  const cartTotals = useMemo(
    () =>
      calculateCartTotals({
        cart,
        catalogMap,
        branch: activeBranch,
        fulfillmentType,
        voucher: activeVoucher,
        usePoints,
        availablePoints: member.pointsBalance,
      }),
    [cart, catalogMap, activeBranch, fulfillmentType, activeVoucher, usePoints, member.pointsBalance]
  );

  const tebusStatus = useMemo(
    () => isTebusMurahUnlocked(cartTotals.regularSubtotal, activeBranch.tebusMurahThreshold),
    [cartTotals.regularSubtotal, activeBranch.tebusMurahThreshold]
  );

  const totalCartItems = useMemo(
    () => cart.reduce((sum, item) => sum + item.qty, 0),
    [cart]
  );

  const pendingOrdersCount = useMemo(
    () => orders.filter((o) => o.status !== 'completed' && o.status !== 'cancelled').length,
    [orders]
  );

  const showToast = (msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 3500);
  };

  const handleSelectBranch = (branchId: string) => {
    const nextBranch = BRANCHES.find((b) => b.id === branchId);
    if (!nextBranch) return;
    setActiveBranchId(branchId);
    setDeliveryAddress(member.defaultAddresses[nextBranch.regionCode]);
    showToast(`Lokasi cabang aktif diubah ke ${nextBranch.name}`);
  };

  const handleAddToCart = (productId: string, isTebusMurahItem: boolean) => {
    setCart((prev) => {
      const existing = prev.find((i) => i.productId === productId);
      if (existing) {
        if (isTebusMurahItem && existing.qty >= 1) return prev;
        return prev.map((i) =>
          i.productId === productId ? { ...i, qty: i.qty + 1 } : i
        );
      }
      return [...prev, { productId, qty: 1, notes: '', isTebusMurahItem }];
    });
  };

  const handleUpdateQty = (productId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) =>
          item.productId === productId ? { ...item, qty: item.qty + delta } : item
        )
        .filter((item) => item.qty > 0)
    );
  };

  const handleUpdateNote = (productId: string, notes: string) => {
    setCart((prev) =>
      prev.map((item) => (item.productId === productId ? { ...item, notes } : item))
    );
  };

  const applyLocalFallbackOrder = (validItems: CartItem[]) => {
    const nowTime = getNowWib();
    const orderNumSuffix = String(orders.length + 42).padStart(4, '0');
    const formattedBranchCode = activeBranch.branchCode.replace(/-(\d+)$/, '$1');
    const orderNumber = `INV-${formattedBranchCode}-20261117-${orderNumSuffix}`;

    const itemSnapshots: OrderItemSnapshot[] = validItems
      .filter((i) => !i.isTebusMurahItem || cartTotals.tebusMurahSubtotal > 0)
      .map((i) => {
        const prod = catalogMap.get(i.productId)!;
        return {
          productId: prod.id,
          name: prod.name,
          unit: prod.unit,
          qty: i.qty,
          unitPrice: prod.effectivePrice,
          notes: i.notes,
          isTebusMurahItem: prod.isTebusMurah,
        };
      });

    const initialWaMsg = buildWhatsAppStatusMessage(
      orderNumber,
      member.name,
      activeBranch.name,
      'pending',
      fulfillmentType
    );

    const newOrder: Order = {
      id: `ord-${Date.now()}`,
      orderNumber,
      branchId: activeBranch.id,
      regionCode: activeBranch.regionCode,
      customerName: member.name,
      customerPhone: member.phone,
      memberCode: member.memberCode,
      fulfillmentType,
      deliveryAddress:
        fulfillmentType === 'pickup'
          ? `Ambil di Counter Pick-up ${activeBranch.name}`
          : deliveryAddress,
      deliverySlot,
      paymentMethod,
      voucherCode: cartTotals.voucherValid ? selectedVoucherCode : null,
      subtotal: cartTotals.subtotal,
      discountAmount: cartTotals.voucherDiscount,
      pointsDiscount: cartTotals.pointsDiscount,
      shippingFee: cartTotals.shippingFee,
      grandTotal: cartTotals.grandTotal,
      pointsEarned: cartTotals.pointsEarned,
      pointsRedeemed: cartTotals.pointsRedeemed,
      status: 'pending',
      createdAt: `17 Nov 2026 · ${nowTime}`,
      items: itemSnapshots,
      whatsappLogs: [
        {
          id: `wa-${Date.now()}`,
          timestamp: nowTime,
          status: 'pending',
          message: initialWaMsg,
        },
      ],
    };

    setOrders((prev) => [newOrder, ...prev]);

    const netPointsDelta = cartTotals.pointsEarned - cartTotals.pointsRedeemed;
    const nextBalance = Math.max(0, member.pointsBalance + netPointsDelta);
    setMember((prev) => ({ ...prev, pointsBalance: nextBalance }));

    const newLedgerEntries: PointLedgerEntry[] = [];
    if (cartTotals.pointsRedeemed > 0) {
      newLedgerEntries.push({
        id: `pt-redeem-${Date.now()}`,
        timestamp: `17 Nov 2026 · ${nowTime}`,
        type: 'redeem',
        description: `Penukaran Poin Checkout #${orderNumber}`,
        pointsDelta: -cartTotals.pointsRedeemed,
        balanceAfter: member.pointsBalance - cartTotals.pointsRedeemed,
        branchName: `${activeBranch.name} (${activeRegion.name})`,
      });
    }
    if (cartTotals.pointsEarned > 0) {
      newLedgerEntries.push({
        id: `pt-earn-${Date.now() + 1}`,
        timestamp: `17 Nov 2026 · ${nowTime}`,
        type: 'earn_online',
        description: `Reward Belanja Online #${orderNumber}`,
        pointsDelta: cartTotals.pointsEarned,
        balanceAfter: nextBalance,
        branchName: `${activeBranch.name} (${activeRegion.name})`,
      });
    }
    if (newLedgerEntries.length > 0) {
      setPointLedger((prev) => [...newLedgerEntries, ...prev]);
    }

    setInventory((prev) =>
      prev.map((row) => {
        if (row.branchId !== activeBranch.id) return row;
        const ordered = itemSnapshots.find((s) => s.productId === row.productId);
        if (!ordered) return row;
        const remaining = Math.max(0, row.stockQty - ordered.qty);
        return {
          ...row,
          stockQty: remaining,
          isAvailable: remaining > 0 ? row.isAvailable : false,
        };
      })
    );

    setAuditLogs((prev) => [
      {
        id: `aud-${Date.now()}`,
        timestamp: `17 Nov 2026 · ${nowTime}`,
        actor: `${member.name} (${member.memberCode})`,
        action: 'ORDER_CREATED',
        branchCode: activeBranch.branchCode,
        detail: `Order ${orderNumber} senilai ${formatRupiah(
          cartTotals.grandTotal
        )} dicatat (Mode Offline).`,
      },
      ...prev,
    ]);

    return orderNumber;
  };

  const handlePlaceOrder = async () => {
    const validItems = cart.filter((i) => i.qty > 0 && catalogMap.has(i.productId));
    if (validItems.length === 0) return;

    const idempotencyKey =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `fg-idem-${Date.now()}`;

    let createdOrderNumber: string | null = null;

    try {
      const response = await fetch('/v1/orders', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Idempotency-Key': idempotencyKey,
        },
        body: JSON.stringify({
          branch_id: activeBranch.id,
          fulfillment_type: fulfillmentType,
          delivery_address: deliveryAddress,
          delivery_slot: deliverySlot,
          payment_method: paymentMethod,
          voucher_code: selectedVoucherCode,
          use_points: usePoints,
          items: validItems.map((i) => ({
            product_id: i.productId,
            qty: i.qty,
            notes: i.notes,
          })),
        }),
      });

      if (response.ok) {
        const data = await response.json();
        if (data.order) {
          setOrders((prev) => [data.order, ...prev]);
          createdOrderNumber = data.order.orderNumber;
        }
        if (data.member) setMember(data.member);
        if (Array.isArray(data.inventory)) setInventory(data.inventory);
        if (Array.isArray(data.pointLedger)) setPointLedger(data.pointLedger);
        if (Array.isArray(data.auditLogs)) setAuditLogs(data.auditLogs);
      } else {
        const err = await response.json().catch(() => null);
        showToast(err?.error || 'Gagal memproses checkout pada cabang ini.');
        return;
      }
    } catch {
      createdOrderNumber = applyLocalFallbackOrder(validItems);
    }

    setCart([]);
    setSelectedVoucherCode(null);
    setUsePoints(false);
    setIsCartOpen(false);
    setCustomerTab('orders');
    showToast(
      `Pesanan ${createdOrderNumber ?? ''} berhasil dibuat & notifikasi WA terkirim!`
    );
  };

  const handleAdvanceOrderStatus = async (orderId: string) => {
    const targetOrder = orders.find((o) => o.id === orderId);
    if (!targetOrder) return;

    try {
      const res = await fetch(`/v1/admin/orders/${orderId}/status`, {
        method: 'PATCH',
      });
      if (res.ok) {
        const data = await res.json();
        if (data.order) {
          setOrders((prev) => prev.map((o) => (o.id === orderId ? data.order : o)));
          showToast(`${data.order.orderNumber}: ${getOrderStatusLabel(data.order.status)}`);
        }
        if (Array.isArray(data.auditLogs)) setAuditLogs(data.auditLogs);
        return;
      }
    } catch {
      // Fallback to local state transition when offline
    }

    const nowTime = getNowWib();
    const nextStatus = getNextOrderStatus(targetOrder.status, targetOrder.fulfillmentType);
    if (!nextStatus) return;

    const branch = BRANCHES.find((b) => b.id === targetOrder.branchId) ?? activeBranch;
    const waMessage = buildWhatsAppStatusMessage(
      targetOrder.orderNumber,
      targetOrder.customerName,
      branch.name,
      nextStatus,
      targetOrder.fulfillmentType
    );

    setOrders((prev) =>
      prev.map((ord) => {
        if (ord.id !== orderId) return ord;
        return {
          ...ord,
          status: nextStatus,
          whatsappLogs: [
            ...ord.whatsappLogs,
            {
              id: `wa-${Date.now()}`,
              timestamp: nowTime,
              status: nextStatus,
              message: waMessage,
            },
          ],
        };
      })
    );

    setAuditLogs((prev) => [
      {
        id: `aud-${Date.now()}`,
        timestamp: `17 Nov 2026 · ${nowTime}`,
        actor: `Kasir ${branch.branchCode}`,
        action: 'FULFILLMENT_UPDATE',
        branchCode: branch.branchCode,
        detail: `${targetOrder.orderNumber} diperbarui ke ${getOrderStatusLabel(
          nextStatus
        )} (+notifikasi WA otomatis).`,
      },
      ...prev,
    ]);

    showToast(`${targetOrder.orderNumber}: ${getOrderStatusLabel(nextStatus)}`);
  };

  const handleToggleBranchStock = async (branchId: string, productId: string) => {
    const branch = BRANCHES.find((b) => b.id === branchId);
    const prod = PRODUCTS.find((p) => p.id === productId);
    const currentRow = inventory.find(
      (r) => r.branchId === branchId && r.productId === productId
    );
    const nextAvail = currentRow ? !currentRow.isAvailable : true;

    try {
      const res = await fetch(`/v1/admin/branches/${branchId}/inventory/${productId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ is_available: nextAvail }),
      });
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.inventory)) setInventory(data.inventory);
        if (Array.isArray(data.auditLogs)) setAuditLogs(data.auditLogs);
        if (branch && prod) showToast(`Stok ${prod.name} di ${branch.name} diperbarui.`);
        return;
      }
    } catch {
      // Offline fallback
    }

    setInventory((prev) =>
      prev.map((row) => {
        if (row.branchId !== branchId || row.productId !== productId) return row;
        return {
          ...row,
          isAvailable: nextAvail,
          stockQty: nextAvail && row.stockQty === 0 ? 15 : row.stockQty,
        };
      })
    );

    if (branch && prod) {
      setAuditLogs((prev) => [
        {
          id: `aud-${Date.now()}`,
          timestamp: `17 Nov 2026 · ${getNowWib()}`,
          actor: `Kepala Toko ${branch.branchCode}`,
          action: 'BRANCH_STOCK_TOGGLE',
          branchCode: branch.branchCode,
          detail: `${prod.name} diubah menjadi ${
            nextAvail ? 'Tersedia' : 'Stok Habis'
          } khusus cabang ${branch.name}.`,
        },
        ...prev,
      ]);
      showToast(`Stok ${prod.name} di ${branch.name} diperbarui.`);
    }
  };

  const handleUpdateBranchPromoPrice = async (
    branchId: string,
    productId: string,
    newPromoPrice: number | null
  ) => {
    const branch = BRANCHES.find((b) => b.id === branchId);
    const prod = PRODUCTS.find((p) => p.id === productId);

    try {
      const res = await fetch(`/v1/admin/branches/${branchId}/inventory/${productId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ promo_price: newPromoPrice }),
      });
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.inventory)) setInventory(data.inventory);
        if (Array.isArray(data.auditLogs)) setAuditLogs(data.auditLogs);
        if (branch && prod) showToast(`Harga promo ${prod.name} di ${branch.name} tersimpan.`);
        return;
      }
    } catch {
      // Offline fallback
    }

    setInventory((prev) =>
      prev.map((row) =>
        row.branchId === branchId && row.productId === productId
          ? { ...row, promoPrice: newPromoPrice }
          : row
      )
    );

    if (branch && prod) {
      setAuditLogs((prev) => [
        {
          id: `aud-${Date.now()}`,
          timestamp: `17 Nov 2026 · ${getNowWib()}`,
          actor: `Manajer Regional ${branch.regionCode}`,
          action: 'REGIONAL_PRICE_UPDATE',
          branchCode: branch.branchCode,
          detail: `Harga promo ${prod.name} di ${branch.name} diatur ke ${
            newPromoPrice ? formatRupiah(newPromoPrice) : 'Harga Normal'
          }.`,
        },
        ...prev,
      ]);
      showToast(`Harga promo ${prod.name} di ${branch.name} tersimpan.`);
    }
  };

  const handleCreateVoucher = async (payload: {
    code: string;
    title: string;
    regionCode: RegionCode | null;
    discountValue: number;
    minPurchase: number;
  }): Promise<{ ok: boolean; message: string }> => {
    try {
      const res = await fetch('/v1/admin/vouchers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code: payload.code,
          title: payload.title,
          region_code: payload.regionCode,
          discount_value: payload.discountValue,
          min_purchase: payload.minPurchase,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        return { ok: false, message: data?.error || 'Gagal menerbitkan voucher.' };
      }
      if (Array.isArray(data.vouchers)) setVouchers(data.vouchers);
      if (Array.isArray(data.auditLogs)) setAuditLogs(data.auditLogs);
      showToast(`Voucher ${payload.code} berhasil diterbitkan!`);
      return {
        ok: true,
        message: `Voucher ${payload.code} aktif di Dompet Pelanggan.`,
      };
    } catch {
      return { ok: false, message: 'Server tidak terjangkau saat menerbitkan voucher.' };
    }
  };

  const handleSimulatePosSync = async (
    branchId: string
  ): Promise<{ ok: boolean; message: string }> => {
    try {
      const res = await fetch('/v1/integration/pos-sync/simulate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ branch_id: branchId }),
      });
      const data = await res.json();
      if (!res.ok) {
        return { ok: false, message: data?.error || 'Sinkronisasi POS gagal.' };
      }
      if (Array.isArray(data.inventory)) setInventory(data.inventory);
      if (Array.isArray(data.auditLogs)) setAuditLogs(data.auditLogs);
      showToast(`POS Sync ${data.branch_code} terverifikasi HMAC-SHA256.`);
      return {
        ok: true,
        message: `Sinkronisasi ${data.branch_code} sukses (HMAC-SHA256 prefix: ${data.signature_prefix}...).`,
      };
    } catch {
      return { ok: false, message: 'Tidak dapat menghubungi endpoint POS Sync.' };
    }
  };

  const handleRequestOtp = async (
    phone: string
  ): Promise<{ ok: boolean; message: string; remainingRequests?: number }> => {
    try {
      const res = await fetch('/v1/auth/request-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone_number: phone }),
      });
      const data = await res.json();
      if (!res.ok) {
        return {
          ok: false,
          message: data?.error || 'Permintaan OTP ditolak.',
          remainingRequests: data?.remaining_requests,
        };
      }
      return {
        ok: true,
        message: `${data.message} (Simulasi WA: ${data.simulated_wa_otp})`,
        remainingRequests: data.remaining_requests,
      };
    } catch {
      return {
        ok: false,
        message: 'Mode offline: verifikasi OTP membutuhkan koneksi server.',
      };
    }
  };

  const handleVerifyOtp = async (
    phone: string,
    otp: string
  ): Promise<{ ok: boolean; message: string }> => {
    try {
      const res = await fetch('/v1/auth/verify-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone_number: phone, otp_code: otp }),
      });
      const data = await res.json();
      if (!res.ok) {
        return { ok: false, message: data?.error || 'Verifikasi OTP gagal.' };
      }
      if (data.member) setMember(data.member);
      showToast('Nomor WhatsApp berhasil diverifikasi.');
      return {
        ok: true,
        message: `Sesi terverifikasi (Bearer ${data.access_token?.slice(0, 12)}...).`,
      };
    } catch {
      return { ok: false, message: 'Koneksi ke server OTP terputus.' };
    }
  };

  const handleExportPersonalData = async () => {
    try {
      const res = await fetch('/v1/member/export');
      const payload = res.ok
        ? await res.json()
        : {
            exported_at: new Date().toISOString(),
            compliance: 'UU PDP No. 27 Tahun 2022',
            member_profile: member,
            orders: orders.filter((o) => o.memberCode === member.memberCode),
            point_ledger: pointLedger,
          };

      const blob = new Blob([JSON.stringify(payload, null, 2)], {
        type: 'application/json;charset=utf-8;',
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `freshgroup-data-pribadi-${member.memberCode}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      showToast('Arsip data pribadi UU PDP (JSON) berhasil diunduh.');
    } catch {
      showToast('Gagal mengekspor data pribadi.');
    }
  };

  const handleAnonymizeData = async () => {
    try {
      const res = await fetch('/v1/member/anonymize', { method: 'POST' });
      if (res.ok) {
        const data = await res.json();
        if (data.member) setMember(data.member);
        if (Array.isArray(data.inventory)) setInventory(data.inventory);
        if (Array.isArray(data.orders)) setOrders(data.orders);
        if (Array.isArray(data.vouchers)) setVouchers(data.vouchers);
        if (Array.isArray(data.pointLedger)) setPointLedger(data.pointLedger);
        if (Array.isArray(data.auditLogs)) setAuditLogs(data.auditLogs);
      }
    } catch {
      setMember(INITIAL_MEMBER);
      setInventory(createInitialInventory());
      setOrders(INITIAL_ORDERS);
      setVouchers(VOUCHERS);
      setPointLedger(INITIAL_POINT_LEDGER);
      setAuditLogs(INITIAL_AUDIT_LOGS);
    }
    setCart([]);
    setSelectedVoucherCode(null);
    setUsePoints(false);
    showToast('Data demo berhasil dianonimkan & dikembalikan ke kondisi awal.');
  };

  const handleExportCsv = () => {
    const headers = ['No Invoice', 'Kota', 'Cabang', 'Pelanggan', 'Metode', 'Status', 'Total'];
    const branchMap = new Map(BRANCHES.map((b) => [b.id, b.name]));
    const rows = orders.map((o) => [
      o.orderNumber,
      o.regionCode,
      branchMap.get(o.branchId) ?? o.branchId,
      o.customerName,
      o.paymentMethod,
      getOrderStatusLabel(o.status),
      String(o.grandTotal),
    ]);
    const csv = [headers, ...rows]
      .map((line) => line.map((cell) => `"${cell.replace(/"/g, '""')}"`).join(','))
      .join('\n');

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'freshgroup-laporan-transaksi.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast('Laporan transaksi CSV berhasil diunduh.');
  };

  const handleSelectCustomerTab = (tab: CustomerTab) => {
    setCustomerTab(tab);
  };

  const handleApplyVoucher = (code: string) => {
    setSelectedVoucherCode(code);
    if (cart.length > 0) {
      setIsCartOpen(true);
    }
    showToast(`Voucher ${code} dipilih untuk checkout.`);
  };

  return (
    <div className="min-h-screen bg-stone-50 text-stone-900">
      <TopBar
        mode={mode}
        activeBranch={activeBranch}
        activeRegion={activeRegion}
        onOpenBranchSelector={() => setIsBranchModalOpen(true)}
        customerTab={customerTab}
        onSelectCustomerTab={handleSelectCustomerTab}
        ownerTab={ownerTab}
        onSelectOwnerTab={setOwnerTab}
        cartItemCount={totalCartItems}
        onOpenCart={() => setIsCartOpen(true)}
        onExportCsv={handleExportCsv}
      />

      {/* Non-blocking Toast Banner */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed top-20 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-xl bg-stone-900 text-white text-xs md:text-sm font-semibold shadow-lg max-w-md text-center"
        >
          {toastMessage}
        </div>
      )}

      <main>
        {mode === 'customer' ? (
          customerTab === 'orders' ? (
            <CustomerOrdersView
              orders={orders.filter((o) => o.memberCode === member.memberCode)}
              branches={BRANCHES}
              onGoShop={() => setCustomerTab('home')}
            />
          ) : customerTab === 'account' ? (
            <CustomerAccountView
              member={member}
              onRequestOtp={handleRequestOtp}
              onVerifyOtp={handleVerifyOtp}
              onExportPersonalData={handleExportPersonalData}
              onAnonymizeData={handleAnonymizeData}
              pointLedger={pointLedger}
              vouchers={vouchers}
              onOpenQrModal={() => setIsQrModalOpen(true)}
            />
          ) : customerTab === 'promo' ? (
            <PromoPage
              key={`${activeBranch.id}-${PROMO_CAMPAIGN.id}`}
              activeRegion={activeRegion}
              activeBranch={activeBranch}
              fulfillmentType={fulfillmentType}
              onChangeFulfillmentType={setFulfillmentType}
              campaign={PROMO_CAMPAIGN}
              products={promoCatalog}
              vouchers={vouchers}
              cart={cart}
              selectedVoucherCode={selectedVoucherCode}
              onApplyVoucher={handleApplyVoucher}
              onAddToCart={handleAddToCart}
              onUpdateQty={handleUpdateQty}
              onUpdateNote={handleUpdateNote}
              onOpenBranchSelector={() => setIsBranchModalOpen(true)}
              onOpenBarcodeScanner={() => setIsBarcodeScannerOpen(true)}
              tebusUnlocked={tebusStatus.unlocked}
              tebusRemaining={tebusStatus.remaining}
              tebusThreshold={activeBranch.tebusMurahThreshold}
            />
          ) : (
            <CustomerHome
              activeRegion={activeRegion}
              activeBranch={activeBranch}
              fulfillmentType={fulfillmentType}
              onChangeFulfillmentType={setFulfillmentType}
              onOpenQrModal={() => setIsQrModalOpen(true)}
              onOpenBarcodeScanner={() => setIsBarcodeScannerOpen(true)}
              onOpenAccount={() => setCustomerTab('account')}
              onOpenPromoPage={() => setCustomerTab('promo')}
              member={member}
              voucherCount={vouchers.length}
              products={visibleCatalog}
              cart={cart}
              onAddToCart={handleAddToCart}
              onUpdateQty={handleUpdateQty}
              onUpdateNote={handleUpdateNote}
              selectedCategory={selectedCategory}
              onSelectCategory={setSelectedCategory}
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
            />
          )
        ) : (
          <OwnerDashboard
            activeTab={ownerTab}
            onSelectTab={setOwnerTab}
            regions={REGIONS}
            branches={BRANCHES}
            products={PRODUCTS}
            inventory={inventory}
            orders={orders}
            vouchers={vouchers}
            auditLogs={auditLogs}
            onAdvanceOrderStatus={handleAdvanceOrderStatus}
            onToggleBranchStock={handleToggleBranchStock}
            onUpdateBranchPromoPrice={handleUpdateBranchPromoPrice}
            onCreateVoucher={handleCreateVoucher}
            onSimulatePosSync={handleSimulatePosSync}
          />
        )}
      </main>

      {mode === 'customer' && (
        <MobileCartBar
          itemCount={totalCartItems}
          subtotal={cartTotals.subtotal}
          onOpen={() => setIsCartOpen(true)}
        />
      )}

      <MobileBottomNav
        mode={mode}
        customerTab={customerTab}
        onSelectCustomerTab={handleSelectCustomerTab}
        ownerTab={ownerTab}
        onSelectOwnerTab={setOwnerTab}
      />

      <FloatingRoleSwitcher
        mode={mode}
        onToggleMode={() => {
          setMode((prev) => (prev === 'customer' ? 'owner' : 'customer'));
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        pendingOrdersCount={pendingOrdersCount}
        hasCartBar={mode === 'customer' && totalCartItems > 0}
      />

      <OfflineIndicator />

      <BranchSelectorModal
        isOpen={isBranchModalOpen}
        onClose={() => setIsBranchModalOpen(false)}
        regions={REGIONS}
        branches={BRANCHES}
        activeBranchId={activeBranch.id}
        onSelectBranch={handleSelectBranch}
      />

      <MemberQrModal
        isOpen={isQrModalOpen}
        onClose={() => setIsQrModalOpen(false)}
        member={member}
        activeBranchName={activeBranch.name}
      />

      <BarcodeScannerModal
        isOpen={isBarcodeScannerOpen}
        onClose={() => setIsBarcodeScannerOpen(false)}
        products={allBranchProducts.filter((p) => !p.isTebusMurah)}
        branchName={activeBranch.name}
        onAddToCart={handleAddToCart}
      />

      <CartCheckoutDrawer
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        branch={activeBranch}
        fulfillmentType={fulfillmentType}
        onChangeFulfillmentType={setFulfillmentType}
        cart={cart}
        catalogMap={catalogMap}
        tebusMurahCatalog={tebusMurahCatalog}
        totals={cartTotals}
        member={member}
        vouchers={vouchers}
        selectedVoucherCode={selectedVoucherCode}
        onSelectVoucher={setSelectedVoucherCode}
        usePoints={usePoints}
        onToggleUsePoints={setUsePoints}
        onAddToCart={handleAddToCart}
        onUpdateQty={handleUpdateQty}
        onUpdateNote={handleUpdateNote}
        deliveryAddress={deliveryAddress}
        onChangeAddress={setDeliveryAddress}
        deliverySlot={deliverySlot}
        onChangeSlot={setDeliverySlot}
        paymentMethod={paymentMethod}
        onChangePaymentMethod={setPaymentMethod}
        onPlaceOrder={handlePlaceOrder}
      />
    </div>
  );
}
