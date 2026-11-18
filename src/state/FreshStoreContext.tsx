import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  BRANCHES,
  INITIAL_MEMBER,
  INITIAL_ORDERS,
  INITIAL_POINT_LEDGER,
  PRODUCTS,
  REGIONS,
  VOUCHERS,
  createInitialInventory,
} from '../data/seedData';
import type {
  AppMode,
  Branch,
  BranchAdminTab,
  BranchInventoryItem,
  CartItem,
  CatalogProduct,
  CustomerTab,
  FulfillmentType,
  MemberProfile,
  Order,
  PaymentMethod,
  PointLedgerEntry,
  RegionCode,
  ToastNotification,
  ToastTone,
  Voucher,
} from '../types/freshgroup';
import {
  buildBranchCatalog,
  buildWhatsAppStatusMessage,
  calculateCartSummary,
  getNextOrderStatus,
  getOrderStatusLabel,
  reconcileCartForBranch,
} from '../utils/commerce';

const STORAGE_KEY = 'freshgroup_client_state_v1';

interface PersistedState {
  activeBranchId: string;
  adminBranchId: string;
  inventory: BranchInventoryItem[];
  cartItems: CartItem[];
  orders: Order[];
  vouchers: Voucher[];
  member: MemberProfile;
  pointLedger: PointLedgerEntry[];
}

function loadInitialState(): PersistedState {
  const defaults: PersistedState = {
    activeBranchId: BRANCHES[0].id,
    adminBranchId: BRANCHES[0].id,
    inventory: createInitialInventory(),
    cartItems: [],
    orders: INITIAL_ORDERS,
    vouchers: VOUCHERS,
    member: INITIAL_MEMBER,
    pointLedger: INITIAL_POINT_LEDGER,
  };

  if (typeof window === 'undefined') return defaults;

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<PersistedState>;

    const branchExists = BRANCHES.some((b) => b.id === parsed.activeBranchId);
    const adminBranchExists = BRANCHES.some((b) => b.id === parsed.adminBranchId);

    return {
      activeBranchId: branchExists && parsed.activeBranchId ? parsed.activeBranchId : defaults.activeBranchId,
      adminBranchId: adminBranchExists && parsed.adminBranchId ? parsed.adminBranchId : defaults.adminBranchId,
      inventory: Array.isArray(parsed.inventory) && parsed.inventory.length > 0 ? parsed.inventory : defaults.inventory,
      cartItems: Array.isArray(parsed.cartItems) ? parsed.cartItems : defaults.cartItems,
      orders: Array.isArray(parsed.orders) && parsed.orders.length > 0 ? parsed.orders : defaults.orders,
      vouchers: Array.isArray(parsed.vouchers) && parsed.vouchers.length > 0 ? parsed.vouchers : defaults.vouchers,
      member: parsed.member && parsed.member.memberCode ? parsed.member : defaults.member,
      pointLedger: Array.isArray(parsed.pointLedger) ? parsed.pointLedger : defaults.pointLedger,
    };
  } catch {
    return defaults;
  }
}

function formatCurrentTimeWib(): string {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  return `${hh}:${mm} WIB`;
}

export interface PlaceOrderInput {
  fulfillmentType: FulfillmentType;
  deliveryAddress: string;
  deliverySlot: string;
  paymentMethod: PaymentMethod;
  voucherCode: string | null;
  usePoints: boolean;
}

interface FreshStoreContextValue {
  mode: AppMode;
  setMode: (mode: AppMode) => void;
  customerTab: CustomerTab;
  setCustomerTab: (tab: CustomerTab) => void;
  branchAdminTab: BranchAdminTab;
  setBranchAdminTab: (tab: BranchAdminTab) => void;
  fulfillmentType: FulfillmentType;
  setFulfillmentType: (type: FulfillmentType) => void;

  regions: typeof REGIONS;
  branches: typeof BRANCHES;
  products: typeof PRODUCTS;
  activeBranch: Branch;
  adminBranchId: string;
  adminBranch: Branch;
  setAdminBranchId: (branchId: string) => void;
  catalog: CatalogProduct[];

  inventory: BranchInventoryItem[];
  cartItems: CartItem[];
  cartCount: number;
  orders: Order[];
  vouchers: Voucher[];
  member: MemberProfile;
  pointLedger: PointLedgerEntry[];

  toasts: ToastNotification[];
  dismissToast: (id: string) => void;
  pushToast: (tone: ToastTone, title: string, description?: string) => void;
  liveAnnouncement: string;

  switchBranch: (branchId: string) => void;
  addToCart: (productId: string, qtyDelta?: number, notes?: string) => void;
  updateCartQty: (productId: string, newQty: number) => void;
  updateCartNotes: (productId: string, notes: string) => void;
  clearCart: () => void;
  placeOrder: (input: PlaceOrderInput) => Order | null;
  advanceOrderStatus: (orderId: string) => void;
  updateBranchStock: (branchId: string, productId: string, nextStock: number) => void;
  createVoucher: (voucher: Voucher) => boolean;
  updateMemberAddress: (regionCode: RegionCode, address: string) => void;
  resetDemoData: () => void;
}

const FreshStoreContext = createContext<FreshStoreContextValue | null>(null);

export function FreshStoreProvider({ children }: { children: React.ReactNode }) {
  const [initial] = useState<PersistedState>(() => loadInitialState());

  const [mode, setMode] = useState<AppMode>('customer');
  const [customerTab, setCustomerTab] = useState<CustomerTab>('home');
  const [branchAdminTab, setBranchAdminTab] = useState<BranchAdminTab>('cashier');
  const [fulfillmentType, setFulfillmentType] = useState<FulfillmentType>('delivery');

  const [activeBranchId, setActiveBranchId] = useState<string>(initial.activeBranchId);
  const [adminBranchId, setAdminBranchIdState] = useState<string>(initial.adminBranchId);
  const [inventory, setInventory] = useState<BranchInventoryItem[]>(initial.inventory);
  const [cartItems, setCartItems] = useState<CartItem[]>(initial.cartItems);
  const [orders, setOrders] = useState<Order[]>(initial.orders);
  const [vouchers, setVouchers] = useState<Voucher[]>(initial.vouchers);
  const [member, setMember] = useState<MemberProfile>(initial.member);
  const [pointLedger, setPointLedger] = useState<PointLedgerEntry[]>(initial.pointLedger);

  const [toasts, setToasts] = useState<ToastNotification[]>([]);
  const [liveAnnouncement, setLiveAnnouncement] = useState<string>('');

  useEffect(() => {
    try {
      const payload: PersistedState = {
        activeBranchId,
        adminBranchId,
        inventory,
        cartItems,
        orders,
        vouchers,
        member,
        pointLedger,
      };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota errors in sandboxed iframes
    }
  }, [activeBranchId, adminBranchId, inventory, cartItems, orders, vouchers, member, pointLedger]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback(
    (tone: ToastTone, title: string, description?: string) => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-2), { id, tone, title, description }]);
      setLiveAnnouncement(description ? `${title}. ${description}` : title);

      const duration = tone === 'warning' || tone === 'error' ? 6500 : 3800;
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, duration);
    },
    []
  );

  const activeBranch = useMemo(
    () => BRANCHES.find((b) => b.id === activeBranchId) ?? BRANCHES[0],
    [activeBranchId]
  );

  const adminBranch = useMemo(
    () => BRANCHES.find((b) => b.id === adminBranchId) ?? BRANCHES[0],
    [adminBranchId]
  );

  const setAdminBranchId = useCallback(
    (branchId: string) => {
      const target = BRANCHES.find((b) => b.id === branchId);
      if (!target || target.id === adminBranchId) return;
      setAdminBranchIdState(target.id);
      const regionName = REGIONS.find((r) => r.code === target.regionCode)?.name ?? target.regionCode;
      pushToast(
        'info',
        `Simulasi Login: ${target.name}`,
        `Seluruh antrean kasir & stok terisolasi khusus cabang ${target.branchCode} (${regionName}).`
      );
    },
    [adminBranchId, pushToast]
  );

  const catalog = useMemo(
    () => buildBranchCatalog(activeBranch.id, PRODUCTS, inventory),
    [activeBranch.id, inventory]
  );

  const cartCount = useMemo(
    () => cartItems.reduce((sum, item) => sum + item.qty, 0),
    [cartItems]
  );

  const switchBranch = useCallback(
    (branchId: string) => {
      const targetBranch = BRANCHES.find((b) => b.id === branchId);
      if (!targetBranch) return;
      if (targetBranch.id === activeBranchId) return;

      setActiveBranchId(targetBranch.id);

      if (cartItems.length > 0) {
        const result = reconcileCartForBranch(cartItems, targetBranch.id, PRODUCTS, inventory);
        setCartItems(result.nextCart);

        if (result.removedProducts.length > 0 || result.adjustedProducts.length > 0) {
          const parts: string[] = [];
          if (result.removedProducts.length > 0) {
            parts.push(
              `Stok kosong & dihapus dari keranjang: ${result.removedProducts.join(', ')}`
            );
          }
          if (result.adjustedProducts.length > 0) {
            parts.push(
              `Jumlah disesuaikan: ${result.adjustedProducts
                .map((a) => `${a.name} (maks. ${a.newQty})`)
                .join(', ')}`
            );
          }
          pushToast(
            'warning',
            `Pindah ke ${targetBranch.name} (${targetBranch.branchCode})`,
            parts.join('. ')
          );
          return;
        }
      }

      pushToast(
        'success',
        `Cabang aktif: ${targetBranch.name}`,
        `Menampilkan harga & stok real-time wilayah ${
          REGIONS.find((r) => r.code === targetBranch.regionCode)?.name ?? targetBranch.regionCode
        }.`
      );
    },
    [activeBranchId, cartItems, inventory, pushToast]
  );

  const addToCart = useCallback(
    (productId: string, qtyDelta = 1, notes = '') => {
      const prod = catalog.find((p) => p.id === productId);
      if (!prod) return;
      if (prod.stockQty <= 0) {
        pushToast('error', 'Stok Sedang Habis', `${prod.name} tidak tersedia di ${activeBranch.name}.`);
        return;
      }

      setCartItems((prev) => {
        const existing = prev.find((i) => i.productId === productId);
        if (!existing) {
          const safeQty = Math.min(Math.max(1, qtyDelta), prod.stockQty);
          setLiveAnnouncement(`${prod.name} ditambahkan ke keranjang (${safeQty} ${prod.unit}).`);
          return [
            ...prev,
            {
              productId,
              qty: safeQty,
              notes: notes.trim(),
              isTebusMurahItem: prod.isTebusMurah,
            },
          ];
        }

        const nextQty = existing.qty + qtyDelta;
        if (nextQty <= 0) {
          setLiveAnnouncement(`${prod.name} dihapus dari keranjang.`);
          return prev.filter((i) => i.productId !== productId);
        }

        const cappedQty = Math.min(nextQty, prod.stockQty);
        if (nextQty > prod.stockQty) {
          pushToast('warning', 'Batas Stok Cabang', `Stok ${prod.name} tersisa ${prod.stockQty} unit.`);
        } else {
          setLiveAnnouncement(`Jumlah ${prod.name} diubah menjadi ${cappedQty}.`);
        }

        return prev.map((i) =>
          i.productId === productId
            ? {
                ...i,
                qty: cappedQty,
                notes: notes.trim() ? notes.trim() : i.notes,
              }
            : i
        );
      });
    },
    [activeBranch.name, catalog, pushToast]
  );

  const updateCartQty = useCallback(
    (productId: string, newQty: number) => {
      const prod = catalog.find((p) => p.id === productId);
      if (!prod) return;

      if (newQty <= 0) {
        setCartItems((prev) => prev.filter((i) => i.productId !== productId));
        setLiveAnnouncement(`${prod.name} dihapus dari keranjang.`);
        return;
      }

      const cappedQty = Math.min(newQty, prod.stockQty);
      if (newQty > prod.stockQty) {
        pushToast('warning', 'Batas Stok Cabang', `Maksimal stok ${prod.name} adalah ${prod.stockQty}.`);
      }
      setCartItems((prev) =>
        prev.map((i) => (i.productId === productId ? { ...i, qty: cappedQty } : i))
      );
    },
    [catalog, pushToast]
  );

  const updateCartNotes = useCallback((productId: string, notes: string) => {
    setCartItems((prev) =>
      prev.map((i) => (i.productId === productId ? { ...i, notes } : i))
    );
  }, []);

  const clearCart = useCallback(() => {
    setCartItems([]);
    setLiveAnnouncement('Keranjang belanja dikosongkan.');
  }, []);

  const placeOrder = useCallback(
    (input: PlaceOrderInput): Order | null => {
      if (cartItems.length === 0) return null;

      const selectedVoucher = input.voucherCode
        ? vouchers.find((v) => v.code.toUpperCase() === input.voucherCode?.toUpperCase()) ?? null
        : null;

      const summary = calculateCartSummary({
        cartItems,
        catalog,
        branch: activeBranch,
        fulfillmentType: input.fulfillmentType,
        voucher: selectedVoucher,
        usePoints: input.usePoints,
        availablePoints: member.pointsBalance,
      });

      const catalogMap = new Map(catalog.map((p) => [p.id, p]));
      const validItems = cartItems.filter((ci) => {
        const prod = catalogMap.get(ci.productId);
        if (!prod || prod.stockQty <= 0) return false;
        if (ci.isTebusMurahItem && !summary.tebusMurahUnlocked) return false;
        return true;
      });

      if (validItems.length === 0) {
        pushToast('warning', 'Belum Ada Barang Valid', 'Tambahkan minimal 1 barang reguler sebelum checkout.');
        return null;
      }

      const now = new Date();
      const dateStr = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(
        now.getDate()
      ).padStart(2, '0')}`;
      const seq = String(orders.length + 42).padStart(4, '0');
      const orderNumber = `INV-${activeBranch.branchCode}-${dateStr}-${seq}`;
      const timeLabel = formatCurrentTimeWib();

      const newOrder: Order = {
        id: `ord-${Date.now()}`,
        orderNumber,
        branchId: activeBranch.id,
        regionCode: activeBranch.regionCode,
        customerName: member.name,
        customerPhone: member.phone,
        memberCode: member.memberCode,
        fulfillmentType: input.fulfillmentType,
        deliveryAddress:
          input.fulfillmentType === 'pickup'
            ? `Ambil di Counter Pick-up ${activeBranch.name}`
            : input.deliveryAddress.trim() || member.defaultAddresses[activeBranch.regionCode],
        deliverySlot: input.deliverySlot,
        paymentMethod: input.paymentMethod,
        voucherCode: summary.voucherValid && selectedVoucher ? selectedVoucher.code : null,
        subtotal: summary.subtotal,
        discountAmount: summary.voucherDiscount,
        pointsDiscount: summary.pointsDiscount,
        shippingFee: summary.shippingFee,
        grandTotal: summary.grandTotal,
        pointsEarned: summary.pointsEarned,
        pointsRedeemed: summary.pointsRedeemed,
        status: 'pending',
        processingMinutes: 6,
        createdAt: `Hari ini · ${timeLabel}`,
        items: validItems.map((ci) => {
          const prod = catalogMap.get(ci.productId)!;
          return {
            productId: prod.id,
            name: prod.name,
            unit: prod.unit,
            qty: Math.min(ci.qty, prod.stockQty),
            unitPrice: prod.effectivePrice,
            notes: ci.notes,
            isTebusMurahItem: ci.isTebusMurahItem,
          };
        }),
        whatsappLogs: [
          {
            id: `wa-${Date.now()}`,
            timestamp: timeLabel,
            status: 'pending',
            message: buildWhatsAppStatusMessage(
              orderNumber,
              member.name,
              activeBranch.name,
              'pending',
              input.fulfillmentType
            ),
          },
        ],
      };

      // Decrement branch stock
      setInventory((prev) =>
        prev.map((inv) => {
          if (inv.branchId !== activeBranch.id) return inv;
          const orderedItem = newOrder.items.find((oi) => oi.productId === inv.productId);
          if (!orderedItem) return inv;
          return {
            ...inv,
            stockQty: Math.max(0, inv.stockQty - orderedItem.qty),
          };
        })
      );

      // Deduct redeemed points immediately
      if (summary.pointsRedeemed > 0) {
        const nextBalance = Math.max(0, member.pointsBalance - summary.pointsRedeemed);
        setMember((prev) => ({ ...prev, pointsBalance: nextBalance }));
        setPointLedger((prev) => [
          {
            id: `pt-${Date.now()}`,
            timestamp: `Hari ini · ${timeLabel}`,
            type: 'redeem',
            description: `Tukar poin pada pesanan ${orderNumber}`,
            pointsDelta: -summary.pointsRedeemed,
            balanceAfter: nextBalance,
            branchName: activeBranch.name,
          },
          ...prev,
        ]);
      }

      setOrders((prev) => [newOrder, ...prev]);
      setCartItems([]);
      setCustomerTab('orders');
      pushToast(
        'success',
        'Pesanan Berhasil Dibuat',
        `Nomor ${orderNumber} diteruskan ke kasir ${activeBranch.name}.`
      );

      return newOrder;
    },
    [activeBranch, cartItems, catalog, member, orders.length, pushToast, vouchers]
  );

  const advanceOrderStatus = useCallback(
    (orderId: string) => {
      const target = orders.find((o) => o.id === orderId);
      if (!target) return;

      const nextStatus = getNextOrderStatus(target.status, target.fulfillmentType);
      if (!nextStatus) return;

      const branch = BRANCHES.find((b) => b.id === target.branchId) ?? activeBranch;
      const timeLabel = formatCurrentTimeWib();
      const waMsg = buildWhatsAppStatusMessage(
        target.orderNumber,
        target.customerName,
        branch.name,
        nextStatus,
        target.fulfillmentType
      );

      setOrders((prev) =>
        prev.map((o) =>
          o.id === orderId
            ? {
                ...o,
                status: nextStatus,
                processingMinutes: (o.processingMinutes ?? 12) + 5,
                whatsappLogs: [
                  ...o.whatsappLogs,
                  {
                    id: `wa-${Date.now()}`,
                    timestamp: timeLabel,
                    status: nextStatus,
                    message: waMsg,
                  },
                ],
              }
            : o
        )
      );

      // Award loyalty points upon completion if customer matches active member
      if (nextStatus === 'completed' && target.memberCode === member.memberCode && target.pointsEarned > 0) {
        const nextBalance = member.pointsBalance + target.pointsEarned;
        setMember((prev) => ({ ...prev, pointsBalance: nextBalance }));
        setPointLedger((prev) => [
          {
            id: `pt-${Date.now()}`,
            timestamp: `Hari ini · ${timeLabel}`,
            type: 'earn_online',
            description: `Poin selesai pesanan ${target.orderNumber}`,
            pointsDelta: target.pointsEarned,
            balanceAfter: nextBalance,
            branchName: branch.name,
          },
          ...prev,
        ]);
      }

      pushToast(
        'success',
        `Status Diperbarui: ${getOrderStatusLabel(nextStatus)}`,
        `${target.orderNumber} · Pesan WhatsApp siap dikirim.`
      );
    },
    [activeBranch, member.memberCode, member.pointsBalance, orders, pushToast]
  );

  const updateBranchStock = useCallback(
    (branchId: string, productId: string, nextStock: number) => {
      const safeStock = Math.max(0, Math.round(nextStock));
      setInventory((prev) =>
        prev.map((inv) =>
          inv.branchId === branchId && inv.productId === productId
            ? { ...inv, stockQty: safeStock }
            : inv
        )
      );

      if (branchId === activeBranchId && safeStock === 0) {
        setCartItems((prev) => prev.filter((c) => c.productId !== productId));
      }
    },
    [activeBranchId]
  );

  const createVoucher = useCallback(
    (voucher: Voucher): boolean => {
      const normalizedCode = voucher.code.trim().toUpperCase();
      if (!normalizedCode) return false;
      if (vouchers.some((v) => v.code.toUpperCase() === normalizedCode)) {
        pushToast('warning', 'Kode Voucher Sudah Ada', `Gunakan kode lain selain ${normalizedCode}.`);
        return false;
      }

      setVouchers((prev) => [{ ...voucher, code: normalizedCode }, ...prev]);
      pushToast('success', `Voucher ${normalizedCode} Aktif`, voucher.title);
      return true;
    },
    [pushToast, vouchers]
  );

  const updateMemberAddress = useCallback(
    (regionCode: RegionCode, address: string) => {
      const trimmed = address.trim();
      if (!trimmed) return;
      setMember((prev) => ({
        ...prev,
        defaultAddresses: {
          ...prev.defaultAddresses,
          [regionCode]: trimmed,
        },
      }));
      const regionName = REGIONS.find((r) => r.code === regionCode)?.name ?? regionCode;
      pushToast('success', `Alamat ${regionName} Disimpan`, trimmed);
    },
    [pushToast]
  );

  const resetDemoData = useCallback(() => {
    const freshInv = createInitialInventory();
    setActiveBranchId(BRANCHES[0].id);
    setAdminBranchIdState(BRANCHES[0].id);
    setInventory(freshInv);
    setCartItems([]);
    setOrders(INITIAL_ORDERS);
    setVouchers(VOUCHERS);
    setMember(INITIAL_MEMBER);
    setPointLedger(INITIAL_POINT_LEDGER);
    setCustomerTab('home');
    pushToast('info', 'Data Simulasi Direset', 'Stok, keranjang, dan antrean pesanan kembali ke kondisi awal.');
  }, [pushToast]);

  const value: FreshStoreContextValue = {
    mode,
    setMode,
    customerTab,
    setCustomerTab,
    branchAdminTab,
    setBranchAdminTab,
    fulfillmentType,
    setFulfillmentType,
    regions: REGIONS,
    branches: BRANCHES,
    products: PRODUCTS,
    activeBranch,
    adminBranchId,
    adminBranch,
    setAdminBranchId,
    catalog,
    inventory,
    cartItems,
    cartCount,
    orders,
    vouchers,
    member,
    pointLedger,
    toasts,
    dismissToast,
    pushToast,
    liveAnnouncement,
    switchBranch,
    addToCart,
    updateCartQty,
    updateCartNotes,
    clearCart,
    placeOrder,
    advanceOrderStatus,
    updateBranchStock,
    createVoucher,
    updateMemberAddress,
    resetDemoData,
  };

  return <FreshStoreContext.Provider value={value}>{children}</FreshStoreContext.Provider>;
}

export function useFreshStore(): FreshStoreContextValue {
  const ctx = useContext(FreshStoreContext);
  if (!ctx) {
    throw new Error('useFreshStore must be used inside FreshStoreProvider');
  }
  return ctx;
}
