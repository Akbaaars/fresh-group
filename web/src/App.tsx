import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig } from 'framer-motion';
import { Toaster, toast } from 'sonner';
import AppHeader from './components/AppHeader';
import AuthGuard from './components/AuthGuard';
import BottomNav from './components/BottomNav';
import FloatingActions from './components/FloatingActions';
import type { CourierStatusOverride } from './components/CourierScreen';
import type { PromoTab } from './components/PromoScreen';
import { MemberStoreProvider } from './state/MemberStore';
import { validateCartForTargetBranch, type CartBranchValidation } from './core/branch-logic';
import type { Branch, Product, RoutineList } from './data/seed';
import { LOGO_IMAGE } from './data/seed';
import type { ApiOrder, ApiTebusMurahItem, CreateOrderResult } from './lib/api';
import {
  ApiError,
  apiErrorMessage,
  changePassword,
  createAddress,
  deleteAddress,
  fetchAddresses,
  fetchBranchCatalog,
  fetchBranches,
  fetchMe,
  fetchOrders,
  fetchPoints,
  fetchPromotions,
  fetchReceipts,
  fetchRoutineItems,
  fetchVouchers,
  redeemPoints,
  setPrimaryAddress,
  setUnauthorizedHandler,
  updateAddress,
  updateMe,
} from './lib/api';
import { branchApiId, branchFromApi, productFromApi, resolveBranchById } from './lib/mapping';
import { clearBranchPref, readBranchPref, saveBranchPref } from './lib/branchPref';
import { triggerCelebration } from './lib/confetti';
import type { Coordinates } from './lib/geo';
import {
  HOME_PATH,
  LOGIN_PATH,
  getCurrentPathname,
  isPublicPath,
  navigatePath,
  parseAppRoute,
  pathForView,
  productPathFor,
  productSlugOf,
  sanitizeInternalPath,
  usePathname,
} from './lib/router';
import {
  clearLegacyAccountCaches,
  clearSession,
  displayMemberName,
  loadSession,
  memberFromProfile,
  memberTierLabel,
  saveSession,
  type Session,
} from './lib/session';
import {
  pointMutationFromApi,
  redeemRewardSchema,
  type PointMutation,
  type RewardCatalogItem,
} from './features/loyalty-points/schema';
import {
  addressFromApi,
  primaryAddressOf,
  profileFromSessionMember,
  type AddressInput,
  type SavedAddress,
  type UserProfileData,
} from './features/user-settings/schema';
import { voucherFromApi, type VoucherWalletItem } from './features/vouchers/schema';
import type { OrderCancellationRecord, OrderReviewRecord } from './features/order-detail/schema';
import {
  buildLiveNotifications,
  loadReadNotificationIds,
  saveReadNotificationIds,
  type NotificationTarget,
} from './lib/notifications';
import { loadSavedProductIds, saveSavedProductIds } from './lib/savedProducts';
import type { StockState } from './lib/stock';
import { useDialogInteractions } from './lib/useDialogInteractions';
import { useAccountCart } from './lib/useAccountCart';
import type { Fulfillment, Role, Screen, Sheet } from './types';

const AccountScreen = lazy(() => import('./components/AccountScreen'));
const AdminScreen = lazy(() => import('./components/AdminScreen'));
const BelanjaScreen = lazy(() => import('./components/BelanjaScreen'));
const CheckoutScreen = lazy(() => import('./components/CheckoutScreen'));
const CourierScreen = lazy(() => import('./components/CourierScreen'));
const DemoHeader = lazy(() => import('./components/DemoHeader'));
const HomeScreen = lazy(() => import('./components/HomeScreen'));
const LocationGate = lazy(() => import('./components/LocationGate'));
const LoginGate = lazy(() => import('./components/LoginGate'));
const LoginSheet = lazy(() => import('./components/LoginSheet'));
const OrdersScreen = lazy(() => import('./components/OrdersScreen'));
const HqScreen = lazy(() => import('./components/HqScreen'));
const ProductDetailScreen = lazy(() => import('./components/ProductDetailScreen'));
const PromoScreen = lazy(() => import('./components/PromoScreen'));
const SearchScreen = lazy(() => import('./components/SearchScreen'));
const AddressBookSheet = lazy(() => import('./features/user-settings/AddressBookSheet'));
const BranchSelectorSheet = lazy(() => import('./features/branch-selector/BranchSelectorSheet'));
const BranchSwitchConflictDialog = lazy(
  () => import('./features/branch-selector/BranchSwitchConflictDialog'),
);
const BranchSheet = lazy(() => import('./components/sheets/BranchSheet'));
const FavoriteSheet = lazy(() => import('./components/sheets/FavoriteSheet'));
const LoyaltyPointsScreen = lazy(() => import('./features/loyalty-points/LoyaltyPointsScreen'));
const MembershipPage = lazy(() => import('./features/loyalty-points/MembershipPage'));
const MissionPage = lazy(() => import('./features/loyalty-points/MissionPage'));
const OnlineOrderDetailSheet = lazy(() => import('./features/order-detail/OnlineOrderDetailSheet'));
const NoticeSheet = lazy(() => import('./components/sheets/NoticeSheet'));
const ProductScannerSheet = lazy(() => import('./features/scanner/ProductScannerSheet'));
const UnifiedScannerModal = lazy(() => import('./features/scanner/UnifiedScannerModal'));
const UserProfileScreen = lazy(() => import('./features/user-settings/UserProfileScreen'));
const VoucherWalletScreen = lazy(() => import('./features/vouchers/VoucherWalletScreen'));

const FOCUS_SHEETS: ReadonlySet<Sheet> = new Set<Sheet>([
  'scan',
  'notices',
  'favorites',
  'membership',
  'points',
  'vouchers',
  'missions',
  'profile',
  'address',
  'member',
  'orderDetail',
]);

function ScreenFallback() {
  return (
    <main className="app-main screen-loading" role="status" aria-label="Menyiapkan tampilan">
      <div className="app-container" aria-hidden="true">
        <span className="boot-skeleton boot-skeleton--title" />
        <span className="boot-skeleton" />
      </div>
    </main>
  );
}

function SheetFallback() {
  return (
    <div className="sheet-layer" role="status" aria-label="Menyiapkan tampilan">
      <div className="sheet-scrim" aria-hidden="true" />
      <div className="sheet-panel sheet-panel-loading" aria-hidden="true">
        <span className="sheet-grab" />
        <span className="boot-skeleton boot-skeleton--title" />
        <span className="boot-skeleton" />
      </div>
    </div>
  );
}

function formatIndoDate(date: Date): string {
  return date.toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });
}

type LogoutReason = 'manual' | 'expired';

interface CustomerAppProps {
  session: Session;
  pathname: string;
  onSession: (session: Session) => void;
  onLogout: (reason: LogoutReason) => void;
}

function findProductBySlug(
  slug: string | undefined,
  catalog: readonly Product[],
  tebusCatalog: readonly Product[],
): { product: Product; isTebus: boolean } | null {
  if (!slug) return null;
  const needle = slug.trim().toLowerCase();
  if (!needle) return null;
  const normalizedNeedle = productSlugOf({ name: needle });
  const matches = (product: Product) =>
    product.id.toLowerCase() === needle ||
    product.sku.toLowerCase() === needle ||
    product.slug === needle ||
    (normalizedNeedle.length > 0 && product.slug === normalizedNeedle);

  const regular = catalog.find(matches);
  if (regular) return { product: regular, isTebus: false };
  const tebus = tebusCatalog.find(matches);
  if (tebus) return { product: tebus, isTebus: true };
  return null;
}

function CustomerApp({ session, pathname, onSession, onLogout }: CustomerAppProps) {
  const parsedRoute = useMemo(() => parseAppRoute(pathname), [pathname]);
  const expectedRole: Role =
    session.member.role === 'branch_admin'
      ? 'admin'
      : session.member.role === 'hq_admin'
        ? 'hq'
        : session.member.role === 'courier'
          ? 'courier'
          : 'customer';
  const role: Role = expectedRole;
  const screen: Screen = parsedRoute.kind === 'protected' ? parsedRoute.screen : 'home';
  const routeProductSlug = parsedRoute.kind === 'protected' ? parsedRoute.productSlug : undefined;

  useEffect(() => {
    if (parsedRoute.kind === 'protected' && parsedRoute.role !== expectedRole) {
      navigatePath(pathForView(expectedRole, 'home'), { replace: true });
    }
  }, [expectedRole, parsedRoute]);

  const [branchId, setBranchId] = useState<string | null>(() => readBranchPref()?.branchId ?? null);
  const [adminBranchId, setAdminBranchId] = useState<string | null>(
    () => session.member.assignedBranchId ?? null,
  );
  const [stock] = useState<StockState>({});
  const [fulfillment, setFulfillment] = useState<Fulfillment>(
    () => readBranchPref()?.fulfillment ?? 'delivery',
  );
  const [catalogQuery, setCatalogQuery] = useState('');
  const [catalogCategory, setCatalogCategory] = useState('Semua');
  const [catalogOnEntry, setCatalogOnEntry] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const [promoEntryTab, setPromoEntryTab] = useState<PromoTab>('special');
  const [ordersEntryTab, setOrdersEntryTab] = useState<'app' | 'store'>('app');
  const [missionEntryTab, setMissionEntryTab] = useState<'active' | 'claim' | 'history'>('claim');
  const [routineLists, setRoutineLists] = useState<RoutineList[]>([]);
  const [returnTo, setReturnTo] = useState<Screen>('home');
  const [sheet, setSheet] = useState<Sheet>(null);
  const [branchesState, setBranchesState] = useState<{
    key: string;
    branches: Branch[];
    error: string | null;
  } | null>(null);
  const [branchesAttempt, setBranchesAttempt] = useState(0);
  const [userCoords, setUserCoords] = useState<Coordinates | null>(null);
  const [uncheckedIds, setUncheckedIds] = useState<Record<string, boolean>>({});
  const [pendingBranchSwitch, setPendingBranchSwitch] = useState<{
    targetBranch: Branch;
    validation: CartBranchValidation;
  } | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfileData>(() =>
    profileFromSessionMember(session.member),
  );
  const [addresses, setAddresses] = useState<SavedAddress[]>([]);
  const [walletVouchers, setWalletVouchers] = useState<VoucherWalletItem[]>([]);
  const [walletVouchersLoaded, setWalletVouchersLoaded] = useState(false);
  const [pointMutations, setPointMutations] = useState<PointMutation[]>([]);
  const [ordersCount, setOrdersCount] = useState(0);
  const [recentOrders, setRecentOrders] = useState<ApiOrder[]>([]);
  const [receiptsCount, setReceiptsCount] = useState(0);
  const accountStorageKey = session.member.id || session.member.memberCode || 'customer';
  const [savedProductIds, setSavedProductIds] = useState<string[]>(() =>
    loadSavedProductIds(accountStorageKey),
  );
  const [readNoticeIds, setReadNoticeIds] = useState<string[]>(() =>
    loadReadNotificationIds(accountStorageKey),
  );
  const [accountSyncState, setAccountSyncState] = useState<{
    key: string;
    error: string | null;
  } | null>(null);
  const [appliedVoucherCode, setAppliedVoucherCode] = useState<string | null>(null);
  const [orderCancellations, setOrderCancellations] = useState<
    Record<string, OrderCancellationRecord>
  >({});
  const [orderReviews, setOrderReviews] = useState<Record<string, OrderReviewRecord>>({});
  const [courierStatusOverrides, setCourierStatusOverrides] = useState<
    Record<string, CourierStatusOverride>
  >({});
  const [createdOrderDetail, setCreatedOrderDetail] = useState<ApiOrder | null>(null);
  const [accountSyncTick, setAccountSyncTick] = useState(0);
  const [catalogState, setCatalogState] = useState<{
    key: string;
    products: Product[];
    tebusProducts: Product[];
    availability: Record<string, boolean>;
    error: string | null;
  } | null>(null);
  const [catalogAttempt, setCatalogAttempt] = useState(0);
  const sessionRef = useRef(session);

  useEffect(() => {
    sessionRef.current = session;
  }, [session]);

  const branchesKey = `${session.token}:${branchesAttempt}`;
  const branches = useMemo(() => branchesState?.branches ?? [], [branchesState]);
  const branchesLoading = branchesState?.key !== branchesKey;
  const branchesError = branchesState?.key === branchesKey ? branchesState.error : null;

  const accountKey = `${session.token}:${role}:${accountSyncTick}`;
  const accountLoading = accountSyncState?.key !== accountKey;
  const accountError = accountSyncState?.key === accountKey ? accountSyncState.error : null;

  const selectedBranch = useMemo(
    () => (branchId ? resolveBranchById(branches, branchId) : undefined),
    [branches, branchId],
  );
  const adminBranch = useMemo(
    () => (adminBranchId ? resolveBranchById(branches, adminBranchId) : undefined) ?? branches[0],
    [branches, adminBranchId],
  );
  const activeBranchApiId = useMemo(() => {
    if (!selectedBranch) return null;
    try {
      return branchApiId(selectedBranch.id);
    } catch {
      return null;
    }
  }, [selectedBranch]);

  const showToast = (text: string) => {
    toast(text, { duration: 2800 });
  };
  const primaryAddress = useMemo(() => primaryAddressOf(addresses), [addresses]);
  const activeVoucherCount = useMemo(
    () => walletVouchers.filter((voucher) => voucher.status === 'active').length,
    [walletVouchers],
  );
  const effectiveMember = useMemo(
    () => ({
      ...session.member,
      name: userProfile.fullName,
      points: session.member.points,
      voucherCount: walletVouchersLoaded ? activeVoucherCount : (session.member.voucherCount ?? 0),
    }),
    [session.member, userProfile.fullName, walletVouchersLoaded, activeVoucherCount],
  );

  const retryBranches = useCallback(() => {
    setBranchesAttempt((attempt) => attempt + 1);
  }, []);

  const retryCatalog = useCallback(() => {
    setCatalogAttempt((attempt) => attempt + 1);
  }, []);

  const retryAccountSync = useCallback(() => {
    setAccountSyncTick((tick) => tick + 1);
  }, []);

  // Muat daftar cabang resmi langsung dari PostgreSQL dan validasi ulang preferensi cabang tersimpan.
  useEffect(() => {
    let active = true;
    fetchBranches(session.token)
      .then(({ branches: apiBranches }) => {
        if (!active) return;
        const mapped = apiBranches.map(branchFromApi);
        if (mapped.length === 0) {
          setBranchesState({
            key: branchesKey,
            branches: [],
            error: 'Daftar cabang belum tersedia di server.',
          });
          return;
        }
        setBranchesState({ key: branchesKey, branches: mapped, error: null });
        setBranchId((current) => {
          if (!current) return null;
          const matched = resolveBranchById(mapped, current);
          if (!matched) {
            clearBranchPref();
            return null;
          }
          return matched.id;
        });
        setAdminBranchId((current) => {
          if (current) {
            const matched = resolveBranchById(mapped, current);
            if (matched) return matched.id;
          }
          const assigned = sessionRef.current.member.assignedBranchId;
          if (assigned) {
            const matched = resolveBranchById(mapped, assigned);
            if (matched) return matched.id;
          }
          return mapped[0]?.id ?? null;
        });
      })
      .catch((cause: unknown) => {
        if (!active) return;
        if (cause instanceof ApiError && cause.status === 401) {
          onLogout('expired');
          return;
        }
        setBranchesState({
          key: branchesKey,
          branches: [],
          error: apiErrorMessage(cause),
        });
      });
    return () => {
      active = false;
    };
  }, [session.token, branchesKey, onLogout]);

  // Sinkronkan seluruh data milik akun (profil, tier, poin, voucher, alamat, pesanan, struk) dari PostgreSQL.
  useEffect(() => {
    let active = true;

    const handleUnauthorized = (cause: unknown) => {
      if (cause instanceof ApiError && cause.status === 401) {
        onLogout('expired');
        return true;
      }
      return false;
    };

    const requests = [
      fetchMe(session.token),
      fetchAddresses(session.token),
      fetchVouchers(session.token),
      fetchPoints(session.token),
      role === 'customer' ? fetchOrders(session.token) : Promise.resolve({ orders: [] }),
      role === 'customer' ? fetchReceipts(session.token) : Promise.resolve({ receipts: [] }),
    ] as const;

    void Promise.allSettled(requests).then(
      ([meResult, addrResult, voucherResult, pointsResult, ordersResult, receiptsResult]) => {
        if (!active) return;

        const results = [
          meResult,
          addrResult,
          voucherResult,
          pointsResult,
          ordersResult,
          receiptsResult,
        ];
        for (const entry of results) {
          if (entry.status === 'rejected' && handleUnauthorized(entry.reason)) {
            return;
          }
        }

        if (meResult.status === 'fulfilled') {
          const current = sessionRef.current;
          const refreshed = memberFromProfile(meResult.value.member);
          const mergedMember = {
            ...refreshed,
            role: refreshed.role ?? current.member.role,
          };
          setUserProfile(profileFromSessionMember(mergedMember));
          onSession({
            ...current,
            member: mergedMember,
          });
        }

        if (addrResult.status === 'fulfilled') {
          setAddresses(addrResult.value.addresses.map(addressFromApi));
        }

        if (voucherResult.status === 'fulfilled') {
          setWalletVouchers(voucherResult.value.vouchers.map(voucherFromApi));
          setWalletVouchersLoaded(true);
        }

        if (pointsResult.status === 'fulfilled') {
          setPointMutations(pointsResult.value.mutations.map(pointMutationFromApi));
        }

        if (ordersResult.status === 'fulfilled') {
          setOrdersCount(ordersResult.value.orders.length);
          setRecentOrders(ordersResult.value.orders);
        }

        if (receiptsResult.status === 'fulfilled') {
          setReceiptsCount(receiptsResult.value.receipts.length);
        }

        let syncError: string | null = null;
        if (meResult.status === 'rejected') {
          syncError = apiErrorMessage(meResult.reason);
        }

        setAccountSyncState({ key: accountKey, error: syncError });
      },
    );

    return () => {
      active = false;
    };
  }, [session.token, role, accountKey, onSession, onLogout]);

  // Sinkronkan daftar belanja rutin & favorit pelanggan dari PostgreSQL sesuai cabang aktif.
  useEffect(() => {
    if (role !== 'customer' || !activeBranchApiId) return;
    let active = true;
    fetchRoutineItems(session.token, activeBranchApiId)
      .then(({ items }) => {
        if (!active) return;
        const favItems = items
          .filter((item) => item.is_favorite)
          .map((item) => ({ productId: item.product_id, qty: item.default_qty }));
        const routineItems = items
          .filter((item) => !item.is_favorite)
          .map((item) => ({ productId: item.product_id, qty: item.default_qty }));
        const lists: RoutineList[] = [];
        if (favItems.length > 0) {
          lists.push({
            id: 'db-favorites',
            name: 'Belanja Favorit',
            cadence: 'weekly',
            nextDate: 'Siap ditambah kapan saja',
            items: favItems,
          });
        }
        if (routineItems.length > 0) {
          lists.push({
            id: 'db-routine',
            name: 'Belanja Rutin',
            cadence: 'monthly',
            nextDate: 'Terjadwal bulanan',
            items: routineItems,
          });
        }
        setRoutineLists(lists);
      })
      .catch(() => {
        if (active) setRoutineLists([]);
      });
    return () => {
      active = false;
    };
  }, [activeBranchApiId, role, session.token, accountSyncTick]);

  const catalogKey =
    role === 'customer' && selectedBranch && activeBranchApiId
      ? `${session.token}:${activeBranchApiId}:${catalogAttempt}`
      : null;

  // Sinkronkan katalog & promosi live per cabang (`GET /v1/branches/:branchId/products` + `GET /v1/promotions`).
  useEffect(() => {
    if (!catalogKey || !activeBranchApiId) return;
    let active = true;

    void Promise.allSettled([
      fetchBranchCatalog(session.token, activeBranchApiId),
      fetchPromotions(session.token, activeBranchApiId),
    ]).then(([catalogResult, promoResult]) => {
      if (!active) return;

      if (catalogResult.status === 'rejected') {
        if (catalogResult.reason instanceof ApiError && catalogResult.reason.status === 401) {
          onLogout('expired');
          return;
        }
        setCatalogState({
          key: catalogKey,
          products: [],
          tebusProducts: [],
          availability: {},
          error: apiErrorMessage(catalogResult.reason),
        });
        return;
      }

      const tebusOverrideByProductId = new Map<string, ApiTebusMurahItem>();
      if (promoResult.status === 'fulfilled') {
        for (const tebusItem of promoResult.value.tebus_murah) {
          tebusOverrideByProductId.set(tebusItem.product_id, tebusItem);
        }
      }

      const regularList: Product[] = [];
      const tebusList: Product[] = [];
      const nextAvailability: Record<string, boolean> = {};

      for (const item of catalogResult.value.items) {
        const tebusOverride = tebusOverrideByProductId.get(item.product_id);
        const mapped = productFromApi(item, tebusOverride);
        const isAvailable = item.is_available && item.stock_qty > 0;
        nextAvailability[mapped.id] = isAvailable;
        if (item.is_tebus_murah || Boolean(tebusOverride)) {
          tebusList.push(mapped);
        } else {
          regularList.push(mapped);
        }
      }

      setCatalogState({
        key: catalogKey,
        products: regularList,
        tebusProducts: tebusList,
        availability: nextAvailability,
        error: null,
      });
    });

    return () => {
      active = false;
    };
  }, [catalogKey, activeBranchApiId, session.token, onLogout]);

  const activeCatalog = catalogKey && catalogState?.key === catalogKey ? catalogState : null;
  const branchProducts = useMemo(() => activeCatalog?.products ?? [], [activeCatalog]);
  const branchTebusProducts = useMemo(() => activeCatalog?.tebusProducts ?? [], [activeCatalog]);
  const availability = useMemo(() => activeCatalog?.availability ?? {}, [activeCatalog]);
  const catalogLoading = Boolean(catalogKey) && activeCatalog === null;
  const catalogError = activeCatalog?.error ?? null;

  const handleServerCartBranch = useCallback(
    (serverBranchUuid: string) => {
      setBranchId((current) => {
        if (current) return current;
        saveBranchPref({ branchId: serverBranchUuid, fulfillment });
        return serverBranchUuid;
      });
    },
    [fulfillment],
  );

  const {
    cart,
    setCart,
    ready: cartReady,
    loadError: cartLoadError,
    retryLoad: retryCartLoad,
    saveError: cartSaveError,
    retrySave: retryCartSave,
  } = useAccountCart({
    token: session.token,
    enabled: role === 'customer',
    branchId: selectedBranch ? activeBranchApiId : null,
    onServerBranch: handleServerCartBranch,
    onExpired: () => onLogout('expired'),
  });

  const allBranchProducts = useMemo(
    () => [...branchProducts, ...branchTebusProducts],
    [branchProducts, branchTebusProducts],
  );

  const savedIdSet = useMemo(() => new Set(savedProductIds), [savedProductIds]);
  const savedCount = useMemo(() => {
    if (allBranchProducts.length === 0) return savedProductIds.length;
    return allBranchProducts.filter((product) => savedIdSet.has(product.id)).length;
  }, [allBranchProducts, savedIdSet, savedProductIds.length]);

  const toggleSavedProduct = useCallback(
    (product: Product) => {
      let added = false;
      setSavedProductIds((current) => {
        const exists = current.includes(product.id);
        added = !exists;
        const next = exists ? current.filter((id) => id !== product.id) : [product.id, ...current];
        saveSavedProductIds(accountStorageKey, next);
        return next;
      });
      toast(
        added
          ? `${product.name} disimpan ke Produk Favorit.`
          : `${product.name} dihapus dari Produk Favorit.`,
        { duration: 2200 },
      );
    },
    [accountStorageKey],
  );

  const liveNotifications = useMemo(() => {
    const activeBranch = selectedBranch ?? branches[0];
    if (!activeBranch) return [];
    return buildLiveNotifications({
      branch: activeBranch,
      member: effectiveMember,
      orders: recentOrders,
      products: branchProducts,
      vouchers: walletVouchers,
    });
  }, [selectedBranch, branches, effectiveMember, recentOrders, branchProducts, walletVouchers]);

  const readNoticeSet = useMemo(() => new Set(readNoticeIds), [readNoticeIds]);
  const unreadNoticeCount = useMemo(
    () => liveNotifications.filter((notice) => !readNoticeSet.has(notice.id)).length,
    [liveNotifications, readNoticeSet],
  );

  const markNoticeRead = useCallback(
    (id: string) => {
      setReadNoticeIds((current) => {
        if (current.includes(id)) return current;
        const next = [...current, id];
        saveReadNotificationIds(accountStorageKey, next);
        return next;
      });
    },
    [accountStorageKey],
  );

  const markAllNoticesRead = useCallback(() => {
    const allIds = liveNotifications.map((item) => item.id);
    setReadNoticeIds((current) => {
      const merged = Array.from(new Set([...current, ...allIds]));
      saveReadNotificationIds(accountStorageKey, merged);
      return merged;
    });
    toast('Semua notifikasi ditandai sudah dibaca.', { duration: 2200 });
  }, [accountStorageKey, liveNotifications]);

  const cartCount = Object.values(cart).reduce((sum, qty) => sum + qty, 0);
  const cartSubtotal = useMemo(
    () => allBranchProducts.reduce((sum, item) => sum + (cart[item.id] ?? 0) * item.price, 0),
    [allBranchProducts, cart],
  );

  const add = (id: string) => {
    if (!cart[id]) showToast('Produk ditambahkan ke keranjang.');
    setUncheckedIds((current) => {
      if (!current[id]) return current;
      const next = { ...current };
      delete next[id];
      return next;
    });
    setCart((current) => ({
      ...current,
      [id]: Math.min(99, (current[id] ?? 0) + 1),
    }));
  };

  const dec = (id: string) =>
    setCart((current) => {
      const next = { ...current };
      const qty = (next[id] ?? 0) - 1;
      if (qty <= 0) {
        delete next[id];
      } else {
        next[id] = qty;
      }
      return next;
    });

  const addMany = (items: Array<{ id: string; qty: number }>) => {
    setUncheckedIds((current) => {
      const next = { ...current };
      let changed = false;
      for (const item of items) {
        if (next[item.id]) {
          delete next[item.id];
          changed = true;
        }
      }
      return changed ? next : current;
    });
    setCart((current) => {
      const next = { ...current };
      for (const item of items) {
        if (item.qty > 0) next[item.id] = Math.min(99, (next[item.id] ?? 0) + item.qty);
      }
      return next;
    });
  };

  const toggleCartItem = (id: string) =>
    setUncheckedIds((current) => {
      const next = { ...current };
      if (next[id]) {
        delete next[id];
      } else {
        next[id] = true;
      }
      return next;
    });

  const removeCartItem = (id: string) => {
    setCart((current) => {
      const next = { ...current };
      delete next[id];
      return next;
    });
    setUncheckedIds((current) => {
      if (!current[id]) return current;
      const next = { ...current };
      delete next[id];
      return next;
    });
    showToast('Produk dihapus dari keranjang.');
  };

  const addRoutineList = (list: RoutineList) => setRoutineLists((current) => [list, ...current]);

  const navigate = (next: Screen) => {
    if (next === 'belanja') {
      setCatalogQuery('');
      setCatalogCategory('Semua');
      setCatalogOnEntry(false);
    }
    if (next === 'promo') setPromoEntryTab('special');
    if (next !== 'checkout') setReturnTo(next);
    navigatePath(pathForView('customer', next));
    window.scrollTo(0, 0);
  };

  const openCheckout = () => {
    if (screen !== 'checkout' && screen !== 'product') setReturnTo(screen);
    navigatePath(pathForView('customer', 'checkout'));
    window.scrollTo(0, 0);
  };

  const openProduct = (product: Product) => {
    if (screen !== 'product') setReturnTo(screen);
    navigatePath(productPathFor(product));
    window.scrollTo(0, 0);
  };

  const addQtyToCart = (id: string, qty: number) => {
    if (qty <= 0) return;
    addMany([{ id, qty }]);
    showToast(`${qty} item ditambahkan ke keranjang.`);
  };

  const activeProductMatch = useMemo(
    () =>
      screen === 'product'
        ? findProductBySlug(routeProductSlug, branchProducts, branchTebusProducts)
        : null,
    [screen, routeProductSlug, branchProducts, branchTebusProducts],
  );

  const handleSyncCourierOrderStatus = (orderId: string, next: CourierStatusOverride) => {
    setCourierStatusOverrides((current) => ({ ...current, [orderId]: next }));
  };

  const completeLogin = (next: Session) => {
    onSession(next);
    setSheet(null);
    showToast(`Selamat datang, ${displayMemberName(next.member.name)}.`);
  };

  const handleSaveProfile = async (next: UserProfileData) => {
    const { member } = await updateMe(session.token, {
      full_name: next.fullName,
      phone_number: next.whatsapp,
      email: next.email,
      birth_date: next.birthDate,
    });
    const refreshed = memberFromProfile(member);
    const mergedMember = { ...refreshed, role: refreshed.role ?? session.member.role };
    onSession({ ...session, member: mergedMember });
    setUserProfile(profileFromSessionMember(mergedMember));
    showToast('Profil pengguna berhasil diperbarui.');
  };

  const handleChangePassword = async (currentPassword: string, newPassword: string) => {
    await changePassword(session.token, currentPassword, newPassword);
    showToast('Kata sandi berhasil diperbarui.');
  };

  const handleAddAddress = async (input: AddressInput, makePrimary: boolean) => {
    const { addresses: updated } = await createAddress(session.token, {
      label: input.label,
      recipient_name: input.recipientName,
      whatsapp: input.whatsapp,
      city: input.city,
      street_detail: input.streetDetail,
      is_primary: makePrimary,
    });
    setAddresses(updated.map(addressFromApi));
    showToast(`Alamat "${input.label}" berhasil ditambahkan.`);
  };

  const handleUpdateAddress = async (id: string, input: AddressInput) => {
    const { addresses: updated } = await updateAddress(session.token, id, {
      label: input.label,
      recipient_name: input.recipientName,
      whatsapp: input.whatsapp,
      city: input.city,
      street_detail: input.streetDetail,
    });
    setAddresses(updated.map(addressFromApi));
    showToast(`Alamat "${input.label}" berhasil diperbarui.`);
  };

  const handleRemoveAddress = async (id: string) => {
    const { addresses: updated } = await deleteAddress(session.token, id);
    setAddresses(updated.map(addressFromApi));
    showToast('Alamat berhasil dihapus.');
  };

  const handleSetPrimaryAddress = async (id: string) => {
    const { addresses: updated } = await setPrimaryAddress(session.token, id);
    setAddresses(updated.map(addressFromApi));
    showToast('Alamat utama pengiriman diperbarui.');
  };

  const handleCancelOrder = (orderId: string, reason: string, note: string) => {
    const record: OrderCancellationRecord = {
      orderId,
      reason,
      note,
      cancelledAt: formatIndoDate(new Date()),
    };
    setOrderCancellations((current) => ({ ...current, [orderId]: record }));
  };

  const handleSubmitOrderReview = (orderId: string, rating: number, comment: string) => {
    const record: OrderReviewRecord = {
      orderId,
      rating,
      comment,
      submittedAt: formatIndoDate(new Date()),
    };
    setOrderReviews((current) => ({ ...current, [orderId]: record }));
  };

  const handleApplyVoucher = (voucher: VoucherWalletItem) => {
    setAppliedVoucherCode(voucher.code);
    showToast(`Voucher ${voucher.code} dipasang untuk checkout.`);
  };

  const handleRedeemPoints = async (
    reward: RewardCatalogItem,
  ): Promise<{ ok: true; voucherCode: string } | { ok: false; error: string }> => {
    const validation = redeemRewardSchema.safeParse({
      rewardId: reward.id,
      pointsCost: reward.pointsCost,
      currentPoints: effectiveMember.points,
    });
    if (!validation.success) {
      return {
        ok: false,
        error: validation.error.issues[0]?.message ?? 'Saldo Fresh Poin Anda belum mencukupi.',
      };
    }

    try {
      const result = await redeemPoints(session.token, reward.id);
      const createdVoucher = voucherFromApi(result.voucher);
      const createdMutation = pointMutationFromApi(result.mutation);
      const nextActiveCount =
        walletVouchers.filter((voucher) => voucher.status === 'active').length + 1;

      setWalletVouchers((current) => [createdVoucher, ...current]);
      setWalletVouchersLoaded(true);
      setPointMutations((current) => [createdMutation, ...current]);
      onSession({
        ...sessionRef.current,
        member: {
          ...sessionRef.current.member,
          points: result.points_balance,
          voucherCount: nextActiveCount,
        },
      });

      triggerCelebration('points');
      showToast(`Voucher ${createdVoucher.code} berhasil ditukar dan siap dipakai.`);
      return { ok: true, voucherCode: createdVoucher.code };
    } catch (cause) {
      return { ok: false, error: apiErrorMessage(cause) };
    }
  };

  const handleOrderCreated = (
    result: CreateOrderResult,
    context?: {
      usedVoucherCode: string | null;
      pointsUsed: number;
      submittedProductIds?: string[];
    },
  ) => {
    const submittedIds = context?.submittedProductIds;
    if (submittedIds && submittedIds.length > 0) {
      const submittedSet = new Set(submittedIds);
      setCart((current) => {
        const next: Record<string, number> = {};
        for (const [id, qty] of Object.entries(current)) {
          if (!submittedSet.has(id) && qty > 0) {
            next[id] = qty;
          }
        }
        return next;
      });
      setUncheckedIds((current) => {
        const next = { ...current };
        for (const id of submittedIds) {
          delete next[id];
        }
        return next;
      });
    } else {
      setCart({});
      setUncheckedIds({});
    }
    onSession({
      ...sessionRef.current,
      member: { ...sessionRef.current.member, points: result.member.points_balance },
    });

    if (context?.usedVoucherCode) {
      const usedCode = context.usedVoucherCode;
      const usedDate = formatIndoDate(new Date());
      setWalletVouchers((current) =>
        current.map((voucher) =>
          voucher.code === usedCode
            ? { ...voucher, status: 'used' as const, usedAt: usedDate }
            : voucher,
        ),
      );
      if (appliedVoucherCode === usedCode) setAppliedVoucherCode(null);
    }

    setAccountSyncTick((tick) => tick + 1);
    showToast(`Pesanan ${result.order.order_number} berhasil dibuat.`);
  };

  const openPromoTab = (tab: PromoTab) => {
    setPromoEntryTab(tab);
    navigatePath(pathForView('customer', 'promo'));
    window.scrollTo(0, 0);
  };

  const openVouchers = () => {
    openPromoTab('voucher');
  };

  const openStoreReceipts = () => {
    setOrdersEntryTab('store');
    navigatePath(pathForView('customer', 'orders'));
    window.scrollTo(0, 0);
  };

  const openSearch = () => {
    navigatePath(pathForView('customer', 'search'));
    window.scrollTo(0, 0);
  };

  const handleNotificationTarget = (target: NotificationTarget) => {
    if (target === 'orders') {
      setOrdersEntryTab('app');
      navigate('orders');
      return;
    }
    if (target === 'promo') {
      openPromoTab('special');
      return;
    }
    if (target === 'vouchers') {
      setSheet('vouchers');
      return;
    }
    if (target === 'points') {
      setSheet('points');
      return;
    }
    setMissionEntryTab('claim');
    setSheet('missions');
  };

  const commitSearch = (term: string) => {
    setSearchQuery(term);
    setRecentSearches((current) => [term, ...current.filter((item) => item !== term)].slice(0, 5));
  };

  const openCategory = (category: string) => {
    setCatalogQuery('');
    setCatalogCategory(category);
    setCatalogOnEntry(true);
    navigatePath(pathForView('customer', 'belanja'));
    window.scrollTo(0, 0);
  };

  const changeFulfillment = (next: Fulfillment) => {
    setFulfillment(next);
    if (branchId) saveBranchPref({ branchId, fulfillment: next });
  };

  const selectBranch = (next: Branch) => {
    if (selectedBranch && next.id === selectedBranch.id) {
      setPendingBranchSwitch(null);
      setSheet(null);
      return;
    }
    const validation = validateCartForTargetBranch(
      cart,
      next,
      selectedBranch ?? null,
      stock,
      allBranchProducts,
    );
    if (cartCount > 0 && validation.hasConflicts) {
      setPendingBranchSwitch({ targetBranch: next, validation });
      return;
    }
    setBranchId(next.id);
    saveBranchPref({ branchId: next.id, fulfillment });
    setPendingBranchSwitch(null);
    setSheet(null);
    showToast(`Cabang aktif: ${next.name}, ${next.city}.`);
  };

  const confirmPendingBranchSwitch = () => {
    if (!pendingBranchSwitch) return;
    const { targetBranch, validation } = pendingBranchSwitch;
    setCart(validation.validCart);
    setUncheckedIds((current) => {
      const next: Record<string, boolean> = {};
      for (const [id, flagged] of Object.entries(current)) {
        if (flagged && validation.validCart[id]) {
          next[id] = true;
        }
      }
      return next;
    });
    setBranchId(targetBranch.id);
    saveBranchPref({ branchId: targetBranch.id, fulfillment });
    setPendingBranchSwitch(null);
    setSheet(null);
    showToast('Cabang diubah. Beberapa produk telah disesuaikan dengan ketersediaan di gerai ini');
  };

  const cancelPendingBranchSwitch = () => {
    setPendingBranchSwitch(null);
  };

  const clearCartForBranchChange = () => {
    setCart({});
    setUncheckedIds({});
    showToast('Keranjang dikosongkan.');
  };

  const selectAdminBranch = (next: Branch) => {
    setAdminBranchId(next.id);
    setSheet(null);
    showToast(
      role === 'courier'
        ? `Cabang kurir: ${next.name}, ${next.city}.`
        : `Admin bertugas: ${next.name}, ${next.city}.`,
    );
  };

  useDialogInteractions(
    Boolean(sheet) || Boolean(pendingBranchSwitch),
    () => {
      if (pendingBranchSwitch) {
        setPendingBranchSwitch(null);
        return;
      }
      setSheet(null);
    },
    sheet,
  );

  const bootError = branchesError ?? cartLoadError;
  const bootLoading = (branchesLoading || !cartReady) && !bootError;

  if (bootLoading || bootError || branches.length === 0) {
    return (
      <div className="app app--boot">
        <div className="boot-splash" role={bootLoading ? 'status' : undefined} aria-live="polite">
          <img className="boot-logo" src={LOGO_IMAGE} alt="" width={48} height={48} />
          {bootLoading ? (
            <>
              <span className="boot-skeleton boot-skeleton--title" aria-hidden="true" />
              <span className="boot-skeleton" aria-hidden="true" />
              <p>Menyiapkan cabang dan keranjang akun…</p>
            </>
          ) : (
            <>
              <p className="boot-error" role="alert">
                {bootError ?? 'Daftar cabang belum tersedia di server.'}
              </p>
              <button
                className="boot-retry"
                type="button"
                onClick={() => {
                  if (branchesError || branches.length === 0) retryBranches();
                  if (cartLoadError) retryCartLoad();
                }}
              >
                Muat ulang
              </button>
            </>
          )}
        </div>
      </div>
    );
  }

  if (role === 'customer' && !selectedBranch) {
    return (
      <div className="app">
        <Suspense fallback={<ScreenFallback />}>
          <LocationGate
            branches={branches}
            fulfillment={fulfillment}
            cartCount={cartCount}
            onConfirm={(next, method) => {
              setBranchId(next.id);
              setFulfillment(method);
              saveBranchPref({ branchId: next.id, fulfillment: method });
              showToast(`Lokasi belanja: ${next.name}, ${next.city}.`);
            }}
            onClearCart={clearCartForBranchChange}
          />
        </Suspense>
      </div>
    );
  }

  const branch = selectedBranch ?? branches[0];
  const activeAdminBranch = adminBranch ?? branches[0];
  if (!branch || !activeAdminBranch) {
    return null;
  }

  return (
    <MemberStoreProvider
      member={effectiveMember}
      ordersCount={ordersCount}
      storeReceiptsCount={receiptsCount}
      loading={accountLoading}
      error={accountError}
      onRetry={retryAccountSync}
      vouchers={walletVouchers
        .filter((voucher) => voucher.status === 'active')
        .map((voucher) => ({
          code: voucher.code,
          title: voucher.title,
          description: voucher.description,
          minSpend: voucher.minSpend,
          validUntil: voucher.validUntil,
          kind: voucher.kind,
          value: voucher.value,
        }))}
    >
      <div
        className={`app${screen === 'home' ? ' app--home' : ''}${screen === 'account' ? ' app--account' : ''}`}
      >
        {role === 'customer' ? (
          <>
            {screen !== 'home' &&
            screen !== 'account' &&
            screen !== 'search' &&
            screen !== 'product' ? (
              <AppHeader
                branch={branch}
                userCoords={userCoords}
                screen={screen}
                onBack={screen === 'checkout' ? () => navigate(returnTo) : undefined}
                onOpenSearch={openSearch}
                onOpenBranch={() => setSheet('branch')}
                onOpenNotices={() => setSheet('notices')}
                onOpenScan={() => setSheet('scan')}
                onOpenFavorites={() => setSheet('favorites')}
                onNavigate={navigate}
              />
            ) : null}

            {cartSaveError ? (
              <div className="cart-sync-notice" role="alert">
                <span>{cartSaveError}</span>
                <button type="button" onClick={retryCartSave}>
                  Coba lagi
                </button>
              </div>
            ) : null}

            <Suspense fallback={<ScreenFallback />}>
              {screen === 'home' ? (
                <HomeScreen
                  branch={branch}
                  products={branchProducts}
                  fulfillment={fulfillment}
                  cart={cart}
                  availability={availability}
                  savedIds={savedIdSet}
                  savedCount={savedCount}
                  unreadNoticeCount={unreadNoticeCount}
                  searchQuery={searchQuery}
                  member={effectiveMember}
                  loading={catalogLoading}
                  error={catalogError}
                  onRetry={retryCatalog}
                  onAdd={add}
                  onDec={dec}
                  onToggleSave={toggleSavedProduct}
                  onSelectProduct={openProduct}
                  onOpenBranch={() => setSheet('branch')}
                  onOpenSearch={openSearch}
                  onOpenScan={() => setSheet('scan')}
                  onOpenFavorites={() => setSheet('favorites')}
                  onOpenNotices={() => setSheet('notices')}
                  onOpenMember={() => setSheet('member')}
                  onOpenMembership={() => setSheet('membership')}
                  onOpenMissions={() => {
                    setMissionEntryTab('claim');
                    setSheet('missions');
                  }}
                  onOpenPoints={() => setSheet('points')}
                  onOpenVouchers={() => setSheet('vouchers')}
                  onLogin={() => setSheet('login')}
                  onNavigate={navigate}
                  onOpenPromoTab={openPromoTab}
                  onCategory={openCategory}
                />
              ) : screen === 'product' ? (
                <ProductDetailScreen
                  key={`${branch.id}:${routeProductSlug ?? ''}`}
                  product={activeProductMatch?.product ?? null}
                  slug={routeProductSlug ?? ''}
                  branch={branch}
                  token={session.token}
                  cartCount={cartCount}
                  cartQty={activeProductMatch ? (cart[activeProductMatch.product.id] ?? 0) : 0}
                  soldOut={
                    activeProductMatch
                      ? !activeProductMatch.isTebus &&
                        availability[activeProductMatch.product.id] === false
                      : false
                  }
                  isTebusOnly={activeProductMatch?.isTebus ?? false}
                  isSaved={
                    activeProductMatch ? savedIdSet.has(activeProductMatch.product.id) : false
                  }
                  onToggleSave={toggleSavedProduct}
                  onAddQty={addQtyToCart}
                  onBack={() => navigate(returnTo === 'product' ? 'belanja' : returnTo)}
                  onOpenCart={openCheckout}
                  onBrowseCatalog={() => navigate('belanja')}
                />
              ) : screen === 'search' ? (
                <SearchScreen
                  branch={branch}
                  products={branchProducts}
                  cart={cart}
                  availability={availability}
                  savedIds={savedIdSet}
                  query={searchQuery}
                  recent={recentSearches}
                  loading={catalogLoading}
                  error={catalogError}
                  onRetry={retryCatalog}
                  onQueryChange={setSearchQuery}
                  onCommit={commitSearch}
                  onClearRecent={() => setRecentSearches([])}
                  onBack={() => navigate(returnTo)}
                  onOpenCart={openCheckout}
                  onOpenScan={() => setSheet('scan')}
                  onAdd={add}
                  onDec={dec}
                  onToggleSave={toggleSavedProduct}
                  onSelectProduct={openProduct}
                  onCategory={openCategory}
                  onToast={showToast}
                />
              ) : screen === 'belanja' ? (
                <BelanjaScreen
                  branch={branch}
                  products={branchProducts}
                  cart={cart}
                  availability={availability}
                  savedIds={savedIdSet}
                  lists={routineLists}
                  query={catalogQuery}
                  category={catalogCategory}
                  entryCatalog={catalogOnEntry}
                  signedIn
                  loading={catalogLoading}
                  error={catalogError}
                  onRetry={retryCatalog}
                  onQueryChange={setCatalogQuery}
                  onCategoryChange={setCatalogCategory}
                  onAdd={add}
                  onDec={dec}
                  onToggleSave={toggleSavedProduct}
                  onSelectProduct={openProduct}
                  onAddMany={addMany}
                  onCreateList={addRoutineList}
                  onLogin={() => setSheet('login')}
                  onToast={showToast}
                />
              ) : screen === 'promo' ? (
                <PromoScreen
                  key={promoEntryTab}
                  branch={branch}
                  products={branchProducts}
                  tebusProducts={branchTebusProducts}
                  cart={cart}
                  availability={availability}
                  savedIds={savedIdSet}
                  token={session.token}
                  loading={catalogLoading}
                  error={catalogError}
                  onRetry={retryCatalog}
                  onAdd={add}
                  onDec={dec}
                  onToggleSave={toggleSavedProduct}
                  onSelectProduct={openProduct}
                  initialTab={promoEntryTab}
                  onShop={() => navigate('belanja')}
                  onOpenWallet={() => setSheet('vouchers')}
                  onToast={showToast}
                />
              ) : screen === 'orders' ? (
                <OrdersScreen
                  key={ordersEntryTab}
                  session={{ ...session, member: effectiveMember }}
                  branches={branches}
                  activeBranch={branch}
                  products={allBranchProducts}
                  availability={availability}
                  customerWhatsapp={userProfile.whatsapp}
                  cancellations={orderCancellations}
                  reviews={orderReviews}
                  statusOverrides={courierStatusOverrides}
                  onCancelOrder={handleCancelOrder}
                  onSubmitReview={handleSubmitOrderReview}
                  onReorderItems={addMany}
                  onToast={showToast}
                  onLogin={() => setSheet('login')}
                  onShop={() => navigate('belanja')}
                  onOpenMember={() => setSheet('member')}
                  initialTab={ordersEntryTab}
                />
              ) : screen === 'checkout' ? (
                <CheckoutScreen
                  branch={branch}
                  products={branchProducts}
                  tebusProducts={branchTebusProducts}
                  availability={availability}
                  catalogLoading={catalogLoading}
                  catalogError={catalogError}
                  onRetryCatalog={retryCatalog}
                  userCoords={userCoords}
                  fulfillment={fulfillment}
                  cart={cart}
                  uncheckedIds={uncheckedIds}
                  session={{ ...session, member: effectiveMember }}
                  primaryAddress={primaryAddress}
                  onEditAddress={() => setSheet('address')}
                  onOpenBranch={() => setSheet('branch')}
                  onToggleItem={toggleCartItem}
                  onAdd={add}
                  onDec={dec}
                  onRemoveItem={removeCartItem}
                  walletVouchers={walletVouchers}
                  appliedVoucherCode={appliedVoucherCode}
                  onAppliedVoucherChange={setAppliedVoucherCode}
                  onOpenVoucherWallet={() => setSheet('vouchers')}
                  onFulfillment={changeFulfillment}
                  onLogin={() => setSheet('login')}
                  onBack={() => navigate(returnTo)}
                  onShop={() => navigate('belanja')}
                  onOrders={() => navigate('orders')}
                  onOpenOrderDetail={(order) => {
                    setCreatedOrderDetail(order);
                    setSheet('orderDetail');
                  }}
                  onOrderCreated={handleOrderCreated}
                />
              ) : (
                <AccountScreen
                  routineCount={routineLists.length}
                  member={effectiveMember}
                  activeBranchName={branch.name}
                  primaryAddress={
                    primaryAddress
                      ? `${primaryAddress.label} · ${primaryAddress.streetDetail}`
                      : undefined
                  }
                  onOpenAddress={() => setSheet('address')}
                  onOpenBranch={() => setSheet('branch')}
                  onOpenProfile={() => setSheet('profile')}
                  onOpenMembership={() => setSheet('membership')}
                  onOpenMissions={(tab = 'claim') => {
                    setMissionEntryTab(tab);
                    setSheet('missions');
                  }}
                  onOpenMember={() => setSheet('member')}
                  onOpenPoints={() => setSheet('points')}
                  onOpenVouchers={() => setSheet('vouchers')}
                  onOpenPromo={openVouchers}
                  onOpenShop={() => navigate('belanja')}
                  onOpenOrders={() => {
                    setOrdersEntryTab('app');
                    navigate('orders');
                  }}
                  onOpenStoreReceipts={openStoreReceipts}
                  onNavigate={navigate}
                  onLogin={() => setSheet('login')}
                  onLogout={() => onLogout('manual')}
                />
              )}
            </Suspense>

            {screen !== 'checkout' &&
            screen !== 'account' &&
            screen !== 'product' &&
            screen !== 'search' &&
            !FOCUS_SHEETS.has(sheet) ? (
              <FloatingActions
                cartCount={cartCount}
                cartSubtotal={cartSubtotal}
                freeShip={branch.freeShip}
                tebusMin={branch.tebusMin}
                showPromoTicker={screen === 'home'}
                onCheckout={openCheckout}
                onOpenPromo={() => openPromoTab('special')}
              />
            ) : null}

            {screen !== 'product' &&
            screen !== 'search' &&
            screen !== 'checkout' &&
            !FOCUS_SHEETS.has(sheet) ? (
              <BottomNav screen={screen} onNavigate={navigate} />
            ) : null}
          </>
        ) : (
          <Suspense fallback={<ScreenFallback />}>
            <>
              {role === 'courier' ? (
                <DemoHeader
                  role={role}
                  branch={activeAdminBranch}
                  onExit={() => onLogout('manual')}
                />
              ) : null}
              {role === 'admin' ? (
                <AdminScreen
                  session={session}
                  branch={activeAdminBranch}
                  onToast={showToast}
                  onExit={() => onLogout('manual')}
                />
              ) : role === 'courier' ? (
                <CourierScreen
                  session={{ ...session, member: effectiveMember }}
                  branch={activeAdminBranch}
                  customerName={userProfile.fullName}
                  customerWhatsapp={userProfile.whatsapp}
                  statusOverrides={courierStatusOverrides}
                  onSyncOrderStatus={handleSyncCourierOrderStatus}
                  onChangeBranch={() => setSheet('adminBranch')}
                  onToast={showToast}
                />
              ) : (
                <HqScreen session={session} onToast={showToast} onExit={() => onLogout('manual')} />
              )}
            </>
          </Suspense>
        )}

        <AnimatePresence>
          <Suspense fallback={<SheetFallback />}>
            {role === 'customer' && sheet === 'branch' ? (
              <BranchSelectorSheet
                key="branch"
                branches={branches}
                activeBranch={branch}
                userCoords={userCoords}
                primaryAddressCity={primaryAddress?.city}
                cartCount={cartCount}
                conflictOverlay={
                  pendingBranchSwitch ? (
                    <BranchSwitchConflictDialog
                      key={`conflict-${pendingBranchSwitch.targetBranch.id}`}
                      currentBranch={branch}
                      targetBranch={pendingBranchSwitch.targetBranch}
                      validation={pendingBranchSwitch.validation}
                      onConfirm={confirmPendingBranchSwitch}
                      onCancel={cancelPendingBranchSwitch}
                    />
                  ) : null
                }
                onUserCoordsChange={setUserCoords}
                onSelectBranch={selectBranch}
                onClearCart={clearCartForBranchChange}
                onClose={() => {
                  setPendingBranchSwitch(null);
                  setSheet(null);
                }}
              />
            ) : null}
            {role === 'customer' && sheet !== 'branch' && pendingBranchSwitch ? (
              <BranchSwitchConflictDialog
                key={`conflict-${pendingBranchSwitch.targetBranch.id}`}
                currentBranch={branch}
                targetBranch={pendingBranchSwitch.targetBranch}
                validation={pendingBranchSwitch.validation}
                onConfirm={confirmPendingBranchSwitch}
                onCancel={cancelPendingBranchSwitch}
              />
            ) : null}
            {role === 'customer' && sheet === 'scan' ? (
              <ProductScannerSheet
                key="scanner-product"
                branch={branch}
                products={allBranchProducts}
                cart={cart}
                availability={availability}
                onAdd={add}
                onDec={dec}
                onSelectProduct={openProduct}
                onToast={showToast}
                onClose={() => setSheet(null)}
              />
            ) : null}
            {role === 'customer' && sheet === 'favorites' ? (
              <FavoriteSheet
                key="favorites"
                branch={branch}
                products={allBranchProducts}
                savedIds={savedIdSet}
                cart={cart}
                availability={availability}
                onAdd={add}
                onDec={dec}
                onAddMany={addMany}
                onSelectProduct={openProduct}
                onToggleSave={toggleSavedProduct}
                onToast={showToast}
                onBrowseCatalog={() => {
                  setSheet(null);
                  navigate('belanja');
                }}
                onClose={() => setSheet(null)}
              />
            ) : null}
            {role === 'customer' && sheet === 'notices' ? (
              <NoticeSheet
                key="notices"
                notifications={liveNotifications}
                readIds={readNoticeSet}
                unreadCount={unreadNoticeCount}
                onMarkRead={markNoticeRead}
                onMarkAllRead={markAllNoticesRead}
                onNavigateTarget={handleNotificationTarget}
                onClose={() => setSheet(null)}
              />
            ) : null}
            {role === 'customer' && sheet === 'member' ? (
              <UnifiedScannerModal
                key="scanner-member"
                initialTab="member"
                branch={branch}
                products={branchProducts}
                availability={availability}
                member={effectiveMember}
                onAdd={add}
                onLogin={() => setSheet('login')}
                onToast={showToast}
                onClose={() => setSheet(null)}
              />
            ) : null}
            {role === 'customer' && sheet === 'profile' ? (
              <UserProfileScreen
                key="profile"
                profile={userProfile}
                memberCode={effectiveMember.memberCode}
                tierLabel={memberTierLabel(effectiveMember.tier)}
                onSave={handleSaveProfile}
                onChangePassword={handleChangePassword}
                onClose={() => setSheet(null)}
              />
            ) : null}
            {role === 'customer' && sheet === 'address' ? (
              <AddressBookSheet
                key="address"
                addresses={addresses}
                defaultRecipient={userProfile.fullName}
                defaultWhatsapp={userProfile.whatsapp}
                onAdd={handleAddAddress}
                onUpdate={handleUpdateAddress}
                onRemove={handleRemoveAddress}
                onSetPrimary={handleSetPrimaryAddress}
                onClose={() => setSheet(null)}
              />
            ) : null}
            {role === 'customer' && sheet === 'vouchers' ? (
              <VoucherWalletScreen
                key="vouchers"
                branch={branch}
                vouchers={walletVouchers}
                appliedVoucherCode={appliedVoucherCode}
                onApplyVoucher={handleApplyVoucher}
                onOpenPointsExchange={() => setSheet('points')}
                onClose={() => setSheet(null)}
              />
            ) : null}
            {role === 'customer' && sheet === 'points' ? (
              <LoyaltyPointsScreen
                key="points"
                pointsBalance={effectiveMember.points}
                mutations={pointMutations}
                onRedeem={handleRedeemPoints}
                onOpenVouchers={() => setSheet('vouchers')}
                onClose={() => setSheet(null)}
              />
            ) : null}
            {role === 'customer' && sheet === 'membership' ? (
              <MembershipPage
                key="membership"
                onOpenMemberQr={() => setSheet('member')}
                onOpenPoints={() => setSheet('points')}
                onClose={() => setSheet(null)}
              />
            ) : null}
            {role === 'customer' && sheet === 'missions' ? (
              <MissionPage
                key={`missions-${missionEntryTab}`}
                initialTab={missionEntryTab}
                onStartShopping={() => {
                  setSheet(null);
                  navigate('belanja');
                }}
                onToast={showToast}
                onClose={() => setSheet(null)}
              />
            ) : null}
            {role === 'customer' && sheet === 'orderDetail' && createdOrderDetail ? (
              <OnlineOrderDetailSheet
                key={`created-${createdOrderDetail.id}`}
                order={(() => {
                  const override = courierStatusOverrides[createdOrderDetail.id];
                  if (!override) return createdOrderDetail;
                  return {
                    ...createdOrderDetail,
                    order_status: override.status,
                    payment_status: override.paymentStatus ?? createdOrderDetail.payment_status,
                  };
                })()}
                branches={branches}
                activeBranch={branch}
                products={allBranchProducts}
                availability={availability}
                customerWhatsapp={userProfile.whatsapp}
                cancellation={orderCancellations[createdOrderDetail.id]}
                review={orderReviews[createdOrderDetail.id]}
                onCancelOrder={handleCancelOrder}
                onSubmitReview={handleSubmitOrderReview}
                onReorderItems={addMany}
                onToast={showToast}
                onClose={() => setSheet(null)}
              />
            ) : null}
            {role === 'customer' && sheet === 'login' ? (
              <LoginSheet key="login" onClose={() => setSheet(null)} onSuccess={completeLogin} />
            ) : null}
            {(role === 'admin' || role === 'courier') && sheet === 'adminBranch' ? (
              <BranchSheet
                key="admin-branch"
                branches={branches}
                branch={activeAdminBranch}
                fulfillment={fulfillment}
                variant="admin"
                onFulfillment={setFulfillment}
                onSelect={selectAdminBranch}
                onClose={() => setSheet(null)}
              />
            ) : null}
          </Suspense>
        </AnimatePresence>
      </div>
    </MemberStoreProvider>
  );
}

export default function App() {
  const pathname = usePathname();
  const [session, setSession] = useState<Session | null>(() => loadSession());
  const [notice, setNotice] = useState<string | null>(null);
  const [redirectAfterLogin, setRedirectAfterLogin] = useState<string>(() => {
    const initialPath = getCurrentPathname();
    return isPublicPath(initialPath) ? HOME_PATH : sanitizeInternalPath(initialPath);
  });

  useEffect(() => {
    clearLegacyAccountCaches();
  }, []);

  const applySession = useCallback(
    (next: Session) => {
      clearLegacyAccountCaches();
      saveSession(next);
      setSession(next);
      setNotice(null);
      if (isPublicPath(getCurrentPathname())) {
        const safeTarget = sanitizeInternalPath(redirectAfterLogin);
        const destination =
          next.member.role === 'branch_admin'
            ? '/admin'
            : next.member.role === 'hq_admin'
              ? '/hq'
              : next.member.role === 'courier'
                ? '/kurir'
                : safeTarget;
        navigatePath(destination, { replace: true });
      }
    },
    [redirectAfterLogin],
  );

  const endSession = useCallback((reason: LogoutReason) => {
    clearSession();
    setSession(null);
    if (reason === 'manual') {
      setRedirectAfterLogin(HOME_PATH);
      setNotice(null);
    } else {
      setNotice('Sesi Anda berakhir. Masuk kembali untuk melanjutkan.');
    }
    navigatePath(LOGIN_PATH, { replace: true });
  }, []);

  const captureRedirect = useCallback((targetPath: string) => {
    setRedirectAfterLogin(sanitizeInternalPath(targetPath));
  }, []);

  const handleInvalidSession = useCallback(() => {
    endSession('expired');
  }, [endSession]);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      endSession('expired');
    });
    return () => {
      setUnauthorizedHandler(null);
    };
  }, [endSession]);

  return (
    <MotionConfig reducedMotion="user">
      <AuthGuard
        session={session}
        pathname={pathname}
        redirectAfterLogin={redirectAfterLogin}
        onCaptureRedirect={captureRedirect}
        onInvalidSession={handleInvalidSession}
        loginView={
          <Suspense fallback={<ScreenFallback />}>
            <LoginGate notice={notice} onSuccess={applySession} />
          </Suspense>
        }
      >
        {(validSession) => (
          <CustomerApp
            key={validSession.member.id}
            session={validSession}
            pathname={pathname}
            onSession={applySession}
            onLogout={endSession}
          />
        )}
      </AuthGuard>
      <Toaster
        position="bottom-center"
        className="fresh-toaster"
        toastOptions={{ className: 'fresh-toast' }}
      />
    </MotionConfig>
  );
}
