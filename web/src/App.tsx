import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig } from 'framer-motion';
import { AlertCircle, Check } from 'lucide-react';
import { Toaster } from 'sonner';
import AppHeader from './components/AppHeader';
import AuthGuard from './components/AuthGuard';
import BottomNav from './components/BottomNav';
import FloatingActions from './components/FloatingActions';
import type { CourierStatusOverride } from './components/CourierScreen';
import type { PromoTab } from './components/PromoScreen';
import { MemberStoreProvider, type ClaimMissionResult } from './state/MemberStore';
import {
  getCoordinatesForCity,
  sortBranchesByDistance,
  validateCartForTargetBranch,
  type CartBranchValidation,
} from './core/branch-logic';
import type { Branch, Product, RoutineList } from './data/seed';
import { LOGO_IMAGE } from './data/seed';
import { showErrorToast, showSuccessToast, showToast } from './lib/toast';
import type {
  ApiAvailableVoucher,
  ApiOrder,
  ApiPromotion,
  ApiTebusMurahItem,
  CreateOrderResult,
} from './lib/api';
import {
  ApiError,
  apiErrorMessage,
  cancelOrder,
  changePassword,
  claimMission,
  claimVoucher,
  createAddress,
  createRoutineItem,
  deleteAddress,
  deleteRoutineItem,
  fetchAddresses,
  fetchAvailableVouchers,
  fetchBranchCatalog,
  fetchBranches,
  fetchCustomerChats,
  fetchMe,
  fetchOrders,
  fetchPoints,
  fetchPromotions,
  fetchReceipts,
  fetchRoutineItems,
  fetchVouchers,
  openCustomerChat,
  redeemPoints,
  reviewOrder,
  setPrimaryAddress,
  setUnauthorizedHandler,
  updateAddress,
  updateMe,
  updateRoutineItem,
} from './lib/api';
import { branchApiId, branchFromApi, productFromApi, resolveBranchById } from './lib/mapping';
import { clearBranchPref, readBranchPref, saveBranchPref } from './lib/branchPref';
import { FlyToCartProvider, useFlyToCart } from './lib/flyToCart';
import type { Coordinates } from './lib/geo';
import {
  CMS_LOGIN_PATH,
  HOME_PATH,
  LOGIN_PATH,
  getCurrentPathname,
  isCmsPath,
  isKnownCustomerPath,
  isPublicPath,
  navigatePath,
  parseAppRoute,
  pathForAccountSheet,
  pathForChatThread,
  pathForUtilitySheet,
  pathForView,
  productPathFor,
  productSlugOf,
  sanitizeInternalPath,
  usePathname,
  type AccountSubSheet,
  type UtilitySubSheet,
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
import { hasSeenWelcomeGuide, type TourStepId } from './features/onboarding/welcomeSeen';
import type { Fulfillment, Role, Screen, Sheet } from './types';

const AccountScreen = lazy(() => import('./components/AccountScreen'));
const AdminScreen = lazy(() => import('./components/AdminScreen'));
const BelanjaScreen = lazy(() => import('./components/BelanjaScreen'));
const CheckoutScreen = lazy(() => import('./components/CheckoutScreen'));
const ChatScreen = lazy(() => import('./components/ChatScreen'));
const CourierScreen = lazy(() => import('./components/CourierScreen'));
const DemoHeader = lazy(() => import('./components/DemoHeader'));
const HomeScreen = lazy(() => import('./components/HomeScreen'));
const CmsLoginScreen = lazy(() => import('./components/cms/CmsLoginScreen'));
const LoginGate = lazy(() => import('./components/LoginGate'));
const LoginSheet = lazy(() => import('./components/LoginSheet'));
const OrdersScreen = lazy(() => import('./components/OrdersScreen'));
const HqScreen = lazy(() => import('./components/HqScreen'));
const ProductDetailScreen = lazy(() => import('./components/ProductDetailScreen'));
const PromoScreen = lazy(() => import('./components/PromoScreen'));
const SearchScreen = lazy(() => import('./components/SearchScreen'));
const AccountSettingsScreen = lazy(() => import('./features/user-settings/AccountSettingsScreen'));
const AddressFormScreen = lazy(() => import('./features/user-settings/AddressFormScreen'));
const DaftarAlamatScreen = lazy(() => import('./features/user-settings/DaftarAlamatScreen'));
const CaraBelanjaScreen = lazy(() => import('./features/branch-selector/CaraBelanjaScreen'));
const NearbyStoresScreen = lazy(() => import('./features/branch-selector/NearbyStoresScreen'));
const BranchSwitchConflictDialog = lazy(
  () => import('./features/branch-selector/BranchSwitchConflictDialog'),
);
const BranchSheet = lazy(() => import('./components/sheets/BranchSheet'));
const FavoriteSheet = lazy(() => import('./components/sheets/FavoriteSheet'));
const GuestStorefrontShell = lazy(() => import('./features/auth/GuestStorefrontShell'));
const LoyaltyPointsScreen = lazy(() => import('./features/loyalty-points/LoyaltyPointsScreen'));
const MembershipPage = lazy(() => import('./features/loyalty-points/MembershipPage'));
const MissionPage = lazy(() => import('./features/loyalty-points/MissionPage'));
const OnlineOrderDetailSheet = lazy(() => import('./features/order-detail/OnlineOrderDetailSheet'));
const NoticeSheet = lazy(() => import('./components/sheets/NoticeSheet'));
const ProductScannerSheet = lazy(() => import('./features/scanner/ProductScannerSheet'));
const MemberCardScreen = lazy(() => import('./features/scanner/MemberCardScreen'));
const CustomerServiceScreen = lazy(() => import('./features/help/CustomerServiceScreen'));
const UserProfileScreen = lazy(() => import('./features/user-settings/UserProfileScreen'));
const VoucherWalletScreen = lazy(() => import('./features/vouchers/VoucherWalletScreen'));
const WelcomeGuideSheet = lazy(() => import('./features/onboarding/WelcomeGuideSheet'));

const SHOPPING_METHOD_SESSION_KEY = 'fresh-group.shopping-method-confirmed.v1';

function readShoppingMethodConfirmed(): boolean {
  try {
    return window.sessionStorage.getItem(SHOPPING_METHOD_SESSION_KEY) === '1';
  } catch {
    return false;
  }
}

function saveShoppingMethodConfirmed(): void {
  try {
    window.sessionStorage.setItem(SHOPPING_METHOD_SESSION_KEY, '1');
  } catch {
    // Ignore restricted storage mode
  }
}

const FOCUS_SHEETS: ReadonlySet<Sheet> = new Set<Sheet>([
  'branch',
  'stores',
  'scan',
  'notices',
  'favorites',
  'membership',
  'points',
  'vouchers',
  'missions',
  'profile',
  'address',
  'settings',
  'member',
  'orderDetail',
  'help',
]);

function ScreenFallback() {
  return (
    <main
      className="app-main screen-loading fboot-shell"
      role="status"
      aria-label="Memuat Fresh Group"
    >
      <div className="fboot-top">
        <div className="app-container fboot-top-inner">
          <div className="fboot-brand-row">
            <img
              src="/images/logo-fresh.jpg"
              alt=""
              width={28}
              height={28}
              className="fboot-mark"
              aria-hidden="true"
            />
            <span className="fboot-brand-name">Fresh Group</span>
          </div>
          <span className="fboot-sk fboot-sk--search" aria-hidden="true" />
        </div>
      </div>
      <div className="app-container fboot-body" aria-hidden="true">
        <span className="fboot-sk fboot-sk--banner" />
        <div className="fboot-cats">
          {[0, 1, 2, 3, 4].map((idx) => (
            <span key={idx} className="fboot-sk fboot-sk--cat" />
          ))}
        </div>
        <span className="fboot-sk fboot-sk--heading" />
        <div className="fboot-grid">
          {[0, 1, 2, 3].map((idx) => (
            <div key={idx} className="fboot-card">
              <span className="fboot-sk fboot-sk--media" />
              <span className="fboot-sk fboot-sk--line" />
              <span className="fboot-sk fboot-sk--line-short" />
              <span className="fboot-sk fboot-sk--btn" />
            </div>
          ))}
        </div>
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
        <span className="fboot-sk fboot-sk--heading" />
        <span className="fboot-sk fboot-sk--line" />
        <span className="fboot-sk fboot-sk--line-short" />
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
  showWelcomeGuide?: boolean;
  onDismissWelcomeGuide?: () => void;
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

function CustomerApp({
  session,
  pathname,
  showWelcomeGuide = false,
  onDismissWelcomeGuide,
  onSession,
  onLogout,
}: CustomerAppProps) {
  const [tourHighlight, setTourHighlight] = useState<TourStepId | null>(null);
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
  const routeAccountSheet = parsedRoute.kind === 'protected' ? parsedRoute.accountSheet : undefined;
  const routeChatThreadId = parsedRoute.kind === 'protected' ? parsedRoute.chatThreadId : undefined;
  const routeUtilitySheet = parsedRoute.kind === 'protected' ? parsedRoute.utilitySheet : undefined;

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
  const activeSheet: Sheet = sheet ?? routeUtilitySheet ?? routeAccountSheet ?? null;
  const [branchesState, setBranchesState] = useState<{
    key: string;
    branches: Branch[];
    error: string | null;
  } | null>(null);
  const [branchesAttempt, setBranchesAttempt] = useState(0);
  const { launchFly } = useFlyToCart();
  const [shoppingMethodConfirmed, setShoppingMethodConfirmed] = useState<boolean>(() =>
    readShoppingMethodConfirmed(),
  );
  const [storefrontRefreshing, setStorefrontRefreshing] = useState(false);
  const [pendingCartLabel, setPendingCartLabel] = useState<string | null>(null);
  const [returnToSettingsAfterAddress, setReturnToSettingsAfterAddress] = useState(false);
  const [addressFormState, setAddressFormState] = useState<{
    mode: 'create' | 'edit';
    address: SavedAddress | null;
  } | null>(null);
  const pendingCartItemsRef = useRef<Array<{ id: string; qty: number; img?: string }> | null>(null);
  const cartCountRef = useRef(0);
  const refreshTimerRef = useRef<number | null>(null);
  const [userCoords, setUserCoords] = useState<Coordinates | null>(null);
  const [uncheckedIds, setUncheckedIds] = useState<Record<string, boolean>>({});
  const [pendingBranchSwitch, setPendingBranchSwitch] = useState<{
    targetBranch: Branch;
    fulfillment: Fulfillment;
    validation: CartBranchValidation;
    toastMsg?: string;
  } | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfileData>(() =>
    profileFromSessionMember(session.member),
  );
  const [addresses, setAddresses] = useState<SavedAddress[]>([]);
  const [walletVouchers, setWalletVouchers] = useState<VoucherWalletItem[]>([]);
  const [availablePromoVouchers, setAvailablePromoVouchers] = useState<ApiAvailableVoucher[]>([]);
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
    promotions: ApiPromotion[];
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
          if (current) {
            const matched = resolveBranchById(mapped, current);
            if (matched) return matched.id;
            clearBranchPref();
          }
          const fallbackBranch = mapped[0];
          return fallbackBranch?.id ?? null;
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
    if (role !== 'customer') {
      return;
    }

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
      role === 'customer'
        ? fetchAvailableVouchers(session.token).catch(() => ({ vouchers: [] }))
        : Promise.resolve({ vouchers: [] }),
    ] as const;

    void Promise.allSettled(requests).then(
      ([
        meResult,
        addrResult,
        voucherResult,
        pointsResult,
        ordersResult,
        receiptsResult,
        availVoucherResult,
      ]) => {
        if (!active) return;

        const results = [
          meResult,
          addrResult,
          voucherResult,
          pointsResult,
          ordersResult,
          receiptsResult,
          availVoucherResult,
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
          setUserProfile((prev) => ({
            ...profileFromSessionMember(mergedMember),
            gender: prev.gender ?? '',
          }));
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

        if (availVoucherResult.status === 'fulfilled') {
          setAvailablePromoVouchers(availVoucherResult.value.vouchers);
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
          .map((item) => ({ id: item.id, productId: item.product_id, qty: item.default_qty }));
        const routineItems = items
          .filter((item) => !item.is_favorite)
          .map((item) => ({ id: item.id, productId: item.product_id, qty: item.default_qty }));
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
    onSaveFailed: showErrorToast,
    onExpired: () => onLogout('expired'),
  });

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
          promotions: [],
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

      const activePromotions: ApiPromotion[] =
        promoResult.status === 'fulfilled' ? promoResult.value.promotions : [];

      setCatalogState({
        key: catalogKey,
        products: regularList,
        tebusProducts: tebusList,
        promotions: activePromotions,
        availability: nextAvailability,
        error: null,
      });

      const queued = pendingCartItemsRef.current;
      if (queued && queued.length > 0) {
        pendingCartItemsRef.current = null;
        setPendingCartLabel(null);

        const availableQueued = queued.filter((entry) => nextAvailability[entry.id] === true);
        if (availableQueued.length > 0) {
          const wasEmpty = cartCountRef.current === 0;
          setUncheckedIds((current) => {
            const next = { ...current };
            let changed = false;
            for (const entry of availableQueued) {
              if (next[entry.id]) {
                delete next[entry.id];
                changed = true;
              }
            }
            return changed ? next : current;
          });
          setCart((current) => {
            const next = { ...current };
            for (const entry of availableQueued) {
              next[entry.id] = Math.min(99, (next[entry.id] ?? 0) + entry.qty);
            }
            return next;
          });
          if (wasEmpty) {
            const first = availableQueued[0];
            if (first) {
              launchFly(first.id, first.img, true);
            }
          }
          if (availableQueued.length < queued.length) {
            showErrorToast('Sebagian produk ditambahkan. Beberapa stok habis di gerai terpilih.');
          }
        } else {
          showErrorToast('Stok produk tersebut sedang habis di gerai yang dipilih.');
        }
      }
    });

    return () => {
      active = false;
    };
  }, [catalogKey, activeBranchApiId, session.token, onLogout, setCart, launchFly]);

  const activeCatalog = catalogKey && catalogState?.key === catalogKey ? catalogState : null;
  const branchProducts = useMemo(() => activeCatalog?.products ?? [], [activeCatalog]);
  const branchTebusProducts = useMemo(() => activeCatalog?.tebusProducts ?? [], [activeCatalog]);
  const availability = useMemo(() => activeCatalog?.availability ?? {}, [activeCatalog]);
  const catalogLoading = Boolean(catalogKey) && activeCatalog === null;
  const catalogError = activeCatalog?.error ?? null;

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
      setSavedProductIds((current) => {
        const exists = current.includes(product.id);
        const next = exists ? current.filter((id) => id !== product.id) : [product.id, ...current];
        saveSavedProductIds(accountStorageKey, next);
        return next;
      });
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
  }, [accountStorageKey, liveNotifications]);

  const cartCount = Object.values(cart).reduce((sum, qty) => sum + qty, 0);

  useEffect(() => {
    cartCountRef.current = cartCount;
  }, [cartCount]);

  const promoTickerTebusPrice = useMemo(() => {
    const prices = branchTebusProducts.map((item) => item.price).filter((price) => price > 0);
    if (prices.length > 0) return Math.min(...prices);
    return selectedBranch?.tebusMin ?? branches[0]?.tebusMin ?? 50000;
  }, [branchTebusProducts, selectedBranch, branches]);

  const tebusProductMap = useMemo(
    () => new Map(branchTebusProducts.map((item) => [item.id, item])),
    [branchTebusProducts],
  );

  const computeRegularSubtotal = (cartMap: Record<string, number>) =>
    branchProducts.reduce((sum, item) => sum + (cartMap[item.id] ?? 0) * item.price, 0);

  const pruneInvalidTebus = (
    cartMap: Record<string, number>,
  ): { nextCart: Record<string, number>; removedAny: boolean } => {
    if (tebusProductMap.size === 0 || branchProducts.length === 0) {
      return { nextCart: cartMap, removedAny: false };
    }
    const tebusIdsInCart = Object.keys(cartMap).filter(
      (itemId) => (cartMap[itemId] ?? 0) > 0 && tebusProductMap.has(itemId),
    );
    if (tebusIdsInCart.length === 0) {
      return { nextCart: cartMap, removedAny: false };
    }
    const regSubtotal = computeRegularSubtotal(cartMap);
    const defaultMin = selectedBranch?.tebusMin ?? 50000;
    const nextCart = { ...cartMap };
    let removedAny = false;
    for (const tebusId of tebusIdsInCart) {
      const tebusItem = tebusProductMap.get(tebusId);
      const minSpend = tebusItem?.tebusMinSpend ?? defaultMin;
      if (regSubtotal < minSpend) {
        delete nextCart[tebusId];
        removedAny = true;
      }
    }
    return { nextCart, removedAny };
  };

  const add = (id: string) => {
    const matched = allBranchProducts.find((item) => item.id === id);
    if (!shoppingMethodConfirmed && screen !== 'checkout') {
      pendingCartItemsRef.current = [{ id, qty: 1, img: matched?.img }];
      setPendingCartLabel(matched?.name ?? 'produk pilihan');
      setSheet('branch');
      return;
    }

    const tebusProduct = tebusProductMap.get(id);
    if (tebusProduct) {
      const requiredMin = tebusProduct.tebusMinSpend ?? selectedBranch?.tebusMin ?? 50000;
      const regSubtotal = computeRegularSubtotal(cart);
      if (regSubtotal < requiredMin) {
        const lack = Math.max(0, requiredMin - regSubtotal);
        showToast(
          `Tambah belanja reguler Rp ${lack.toLocaleString('id-ID')} lagi untuk membuka Tebus Murah`,
        );
        return;
      }
      if ((cart[id] ?? 0) >= 1) {
        showToast('Promo Tebus Murah hanya berlaku maksimal 1 barang per transaksi');
        return;
      }
      setUncheckedIds((current) => {
        if (!current[id]) return current;
        const next = { ...current };
        delete next[id];
        return next;
      });
      setCart((current) => {
        const next = { ...current };
        for (const existingTebusId of tebusProductMap.keys()) {
          if (existingTebusId !== id) {
            delete next[existingTebusId];
          }
        }
        next[id] = 1;
        return next;
      });
      if (screen !== 'checkout') {
        launchFly(id, matched?.img);
      }
      return;
    }

    const isFirstOfProduct = (cart[id] ?? 0) === 0;
    if (isFirstOfProduct && screen !== 'checkout') {
      launchFly(id, matched?.img);
    }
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

  const dec = (id: string) => {
    const next = { ...cart };
    const qty = (next[id] ?? 0) - 1;
    if (qty <= 0) {
      delete next[id];
    } else {
      next[id] = qty;
    }
    const pruned = pruneInvalidTebus(next);
    setCart(pruned.nextCart);
    if (pruned.removedAny) {
      showToast('Produk Tebus Murah dilepas karena total belanja di bawah syarat minimal');
    }
  };

  const addMany = (items: Array<{ id: string; qty: number }>) => {
    const validItems = items.filter((item) => item.qty > 0);
    if (validItems.length === 0) return;
    if (!shoppingMethodConfirmed && screen !== 'checkout') {
      const mappedQueue = validItems.map((item) => ({
        id: item.id,
        qty: item.qty,
        img: allBranchProducts.find((prod) => prod.id === item.id)?.img,
      }));
      const firstName = allBranchProducts.find((prod) => prod.id === validItems[0]?.id)?.name;
      pendingCartItemsRef.current = mappedQueue;
      setPendingCartLabel(
        validItems.length === 1 ? (firstName ?? 'produk pilihan') : `${validItems.length} produk`,
      );
      setSheet('branch');
      return;
    }
    const first = validItems[0];
    const isFirstOfProduct = first ? (cart[first.id] ?? 0) === 0 : false;
    setUncheckedIds((current) => {
      const next = { ...current };
      let changed = false;
      for (const item of validItems) {
        if (next[item.id]) {
          delete next[item.id];
          changed = true;
        }
      }
      return changed ? next : current;
    });
    setCart((current) => {
      const next = { ...current };
      for (const item of validItems) {
        next[item.id] = Math.min(99, (next[item.id] ?? 0) + item.qty);
      }
      return next;
    });
    if (isFirstOfProduct && first && screen !== 'checkout') {
      const matched = allBranchProducts.find((item) => item.id === first.id);
      launchFly(first.id, matched?.img);
    }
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
    const next = { ...cart };
    delete next[id];
    const pruned = pruneInvalidTebus(next);
    setCart(pruned.nextCart);
    setUncheckedIds((current) => {
      if (!current[id]) return current;
      const updated = { ...current };
      delete updated[id];
      return updated;
    });
    if (pruned.removedAny) {
      showToast('Produk Tebus Murah dilepas karena total belanja di bawah syarat minimal');
    }
  };

  const addRoutineList = (list: RoutineList) => {
    setRoutineLists((current) => [list, ...current]);
    for (const entry of list.items) {
      void createRoutineItem(session.token, {
        product_id: entry.productId,
        default_qty: entry.qty,
        notes: `${list.name} (${list.cadence})`,
        is_favorite: false,
      }).catch(() => undefined);
    }
  };

  const navigate = (next: Screen) => {
    setSheet(null);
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

  const openBranchPicker = () => {
    pendingCartItemsRef.current = null;
    setPendingCartLabel(null);
    setSheet('branch');
  };

  const openProduct = (product: Product) => {
    if (screen !== 'product') setReturnTo(screen);
    navigatePath(productPathFor(product));
    window.scrollTo(0, 0);
  };

  const addQtyToCart = (id: string, qty: number) => {
    if (qty <= 0) return;
    const matched = allBranchProducts.find((item) => item.id === id);
    if (!shoppingMethodConfirmed && screen !== 'checkout') {
      pendingCartItemsRef.current = [{ id, qty, img: matched?.img }];
      setPendingCartLabel(matched?.name ?? 'produk pilihan');
      setSheet('branch');
      return;
    }
    const isFirstOfProduct = (cart[id] ?? 0) === 0;
    if (isFirstOfProduct && screen !== 'checkout') {
      launchFly(id, matched?.img);
    }
    setUncheckedIds((current) => {
      if (!current[id]) return current;
      const next = { ...current };
      delete next[id];
      return next;
    });
    setCart((current) => ({
      ...current,
      [id]: Math.min(99, (current[id] ?? 0) + qty),
    }));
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
    setUserProfile({
      ...profileFromSessionMember(mergedMember),
      gender: next.gender ?? '',
    });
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

  const handleSetPrimaryAddress = async (id: string, silent = false) => {
    const { addresses: updated } = await setPrimaryAddress(session.token, id);
    setAddresses(updated.map(addressFromApi));
    if (!silent) showToast('Alamat utama pengiriman diperbarui.');
  };

  const handleSaveAddressForm = async (
    input: AddressInput,
    makePrimary: boolean,
    editId?: string,
  ) => {
    if (editId) {
      await handleUpdateAddress(editId, input);
      const existing = addresses.find((item) => item.id === editId);
      if (makePrimary && existing && !existing.isPrimary) {
        await handleSetPrimaryAddress(editId, true);
      }
    } else {
      await handleAddAddress(input, makePrimary);
    }
    setAddressFormState(null);
  };

  const handleCancelOrder = async (
    orderId: string,
    reason: string,
    note: string,
  ): Promise<{ ok: true } | { ok: false; error: string }> => {
    try {
      const res = await cancelOrder(session.token, orderId, { reason, note });
      const record: OrderCancellationRecord = {
        orderId,
        reason,
        note,
        cancelledAt: formatIndoDate(new Date()),
      };
      setOrderCancellations((current) => ({ ...current, [orderId]: record }));
      if (typeof res.member_points_balance === 'number') {
        onSession({
          ...sessionRef.current,
          member: {
            ...sessionRef.current.member,
            points: res.member_points_balance,
          },
        });
      }
      setAccountSyncTick((tick) => tick + 1);
      return { ok: true };
    } catch (error) {
      return { ok: false, error: apiErrorMessage(error) };
    }
  };

  const handleSubmitOrderReview = (orderId: string, rating: number, comment: string) => {
    const record: OrderReviewRecord = {
      orderId,
      rating,
      comment,
      submittedAt: formatIndoDate(new Date()),
    };
    setOrderReviews((current) => ({ ...current, [orderId]: record }));
    void reviewOrder(session.token, orderId, { rating, comment })
      .then(() => {
        setAccountSyncTick((tick) => tick + 1);
      })
      .catch(() => undefined);
  };

  const [unreadChatCount, setUnreadChatCount] = useState(0);

  useEffect(() => {
    if (role !== 'customer') return;
    let active = true;
    const syncUnread = () => {
      void fetchCustomerChats(session.token)
        .then((res) => {
          if (active) setUnreadChatCount(res.totalUnread);
        })
        .catch(() => undefined);
    };
    syncUnread();
    const timer = window.setInterval(syncUnread, 15000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [role, session.token]);

  const handleOpenStoreChat = useCallback(
    async (targetBranchId: string, orderId?: string) => {
      try {
        const res = await openCustomerChat(session.token, {
          branchId: targetBranchId,
          orderId: orderId ?? null,
        });
        setSheet(null);
        navigatePath(pathForChatThread(res.thread.id));
      } catch (error) {
        showErrorToast(apiErrorMessage(error));
      }
    },
    [session.token],
  );

  const handleClaimMissionApi = useCallback(async (): Promise<ClaimMissionResult> => {
    try {
      const res = await claimMission(session.token, { mission_id: 'stamp-4-bonus-500' });
      const createdMutation = pointMutationFromApi(res.mutation);
      setPointMutations((current) => [createdMutation, ...current]);
      onSession({
        ...sessionRef.current,
        member: {
          ...sessionRef.current.member,
          points: res.points_balance,
        },
      });
      return { ok: true, pointsBonus: 500 };
    } catch (error) {
      if (error instanceof ApiError && error.status === 409) {
        return {
          ok: false,
          alreadyClaimed: true,
          error: 'Hadiah misi bulan ini sudah pernah diklaim sebelumnya.',
        };
      }
      return {
        ok: false,
        error: apiErrorMessage(error),
      };
    }
  }, [session.token, onSession]);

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

  useEffect(() => {
    return () => {
      if (refreshTimerRef.current !== null) {
        window.clearTimeout(refreshTimerRef.current);
      }
    };
  }, []);

  const triggerStorefrontRefresh = () => {
    setStorefrontRefreshing(true);
    setCatalogAttempt((attempt) => attempt + 1);
    if (refreshTimerRef.current !== null) {
      window.clearTimeout(refreshTimerRef.current);
    }
    refreshTimerRef.current = window.setTimeout(() => {
      setStorefrontRefreshing(false);
      refreshTimerRef.current = null;
    }, 380);
  };

  const finalizeShoppingMethod = (
    next: Branch,
    nextFulfillment: Fulfillment,
    toastMsg?: string,
  ) => {
    saveShoppingMethodConfirmed();
    setShoppingMethodConfirmed(true);
    setFulfillment(nextFulfillment);
    setBranchId(next.id);
    saveBranchPref({ branchId: next.id, fulfillment: nextFulfillment });
    setPendingBranchSwitch(null);
    setSheet(null);
    triggerStorefrontRefresh();
    if (toastMsg) showToast(toastMsg);
  };

  const confirmCaraBelanja = (next: Branch, nextFulfillment: Fulfillment, toastMsg?: string) => {
    if (selectedBranch && next.id !== selectedBranch.id && cartCount > 0) {
      const validation = validateCartForTargetBranch(
        cart,
        next,
        selectedBranch,
        stock,
        allBranchProducts,
      );
      setPendingBranchSwitch({
        targetBranch: next,
        fulfillment: nextFulfillment,
        validation,
        toastMsg,
      });
      return;
    }
    finalizeShoppingMethod(next, nextFulfillment, toastMsg);
  };

  const handleSelectDeliveryAddress = (address: SavedAddress) => {
    const cityNeedle = address.city.trim().toLowerCase();
    const cityMatch = branches.find((item) => item.city.trim().toLowerCase() === cityNeedle);
    const referenceCoords = userCoords ?? getCoordinatesForCity(address.city);
    const nearest = sortBranchesByDistance(branches, referenceCoords)[0]?.branch;
    const targetBranch = cityMatch ?? nearest ?? selectedBranch ?? branches[0];
    if (!targetBranch) return;

    if (!address.isPrimary) {
      void handleSetPrimaryAddress(address.id, true);
    }
    confirmCaraBelanja(targetBranch, 'delivery');
  };

  const confirmPendingBranchSwitch = () => {
    if (!pendingBranchSwitch) return;
    const { targetBranch, fulfillment: nextFulfillment, validation } = pendingBranchSwitch;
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
    finalizeShoppingMethod(
      targetBranch,
      nextFulfillment,
      `Belanja dari ${targetBranch.name} · ${nextFulfillment === 'delivery' ? 'Pesan Antar' : 'Ambil di Toko'}. Isi keranjang telah disesuaikan.`,
    );
  };

  const cancelPendingBranchSwitch = () => {
    setPendingBranchSwitch(null);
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

  const closeSheet = () => {
    setSheet(null);
    if (routeAccountSheet) {
      navigatePath('/akun', { replace: true });
    } else if (routeUtilitySheet) {
      navigatePath(pathForView(role, returnTo), { replace: true });
    }
  };

  const openAccountSheet = (target: AccountSubSheet) => {
    setSheet(null);
    navigatePath(pathForAccountSheet(target));
  };

  const openUtilitySheet = (target: UtilitySubSheet) => {
    setSheet(null);
    if (screen !== 'product') setReturnTo(screen);
    navigatePath(pathForUtilitySheet(target));
  };

  const handleUpdateRoutineItem = (itemId: string, qty: number) => {
    setRoutineLists((prev) =>
      prev.map((list) => ({
        ...list,
        items: list.items.map((item) => (item.id === itemId ? { ...item, qty } : item)),
      })),
    );
    void updateRoutineItem(session.token, itemId, { default_qty: qty }).catch((err) => {
      showToast(apiErrorMessage(err));
    });
  };

  const handleDeleteRoutineItem = (itemId: string) => {
    setRoutineLists((prev) =>
      prev
        .map((list) => ({
          ...list,
          items: list.items.filter((item) => item.id !== itemId),
        }))
        .filter((list) => list.items.length > 0),
    );
    void deleteRoutineItem(session.token, itemId)
      .then(() => {
        showToast('Item dihapus dari daftar rutin.');
      })
      .catch((err) => {
        showToast(apiErrorMessage(err));
      });
  };

  useDialogInteractions(
    Boolean(activeSheet) || Boolean(pendingBranchSwitch) || Boolean(addressFormState),
    () => {
      if (addressFormState) {
        setAddressFormState(null);
        return;
      }
      if (pendingBranchSwitch) {
        setPendingBranchSwitch(null);
        return;
      }
      if (activeSheet === 'branch') {
        pendingCartItemsRef.current = null;
        setPendingCartLabel(null);
      }
      if (activeSheet === 'address' && returnToSettingsAfterAddress) {
        setReturnToSettingsAfterAddress(false);
        openAccountSheet('settings');
        return;
      }
      closeSheet();
    },
    addressFormState ? 'address-form' : activeSheet,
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

  const branch = selectedBranch ?? branches[0];
  const activeAdminBranch = adminBranch ?? branches[0];
  if (!branch || !activeAdminBranch) {
    return null;
  }

  const missionRewardClaimed = pointMutations.some(
    (m) =>
      m.type === 'earn' &&
      (m.title.toLowerCase().includes('misi') ||
        m.title.toLowerCase().includes('stempel') ||
        m.description.toLowerCase().includes('misi') ||
        m.amount === 500),
  );

  return (
    <MemberStoreProvider
      member={effectiveMember}
      ordersCount={ordersCount}
      storeReceiptsCount={receiptsCount}
      loading={accountLoading}
      error={accountError}
      onRetry={retryAccountSync}
      missionRewardClaimed={missionRewardClaimed}
      onClaimMissionApi={handleClaimMissionApi}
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
            screen !== 'product' &&
            screen !== 'checkout' ? (
              <AppHeader
                branch={branch}
                userCoords={userCoords}
                cartCount={cartCount}
                screen={screen}
                onOpenSearch={openSearch}
                onOpenBranch={openBranchPicker}
                onOpenNotices={() => openUtilitySheet('notices')}
                onOpenScan={() => openUtilitySheet('scan')}
                onOpenFavorites={() => openUtilitySheet('favorites')}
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

            {storefrontRefreshing ? (
              <div
                className="storefront-refresh-bar"
                role="status"
                aria-label="Menyegarkan katalog gerai"
              >
                <span className="storefront-refresh-indicator" />
              </div>
            ) : null}

            <Suspense fallback={<ScreenFallback />}>
              {screen === 'home' ? (
                <HomeScreen
                  branch={branch}
                  products={branchProducts}
                  fulfillment={fulfillment}
                  shoppingMethodConfirmed={shoppingMethodConfirmed}
                  primaryAddress={primaryAddress ?? null}
                  cart={cart}
                  cartCount={cartCount}
                  availability={availability}
                  savedIds={savedIdSet}
                  savedCount={savedCount}
                  unreadNoticeCount={unreadNoticeCount}
                  unreadChatCount={unreadChatCount}
                  onOpenChat={() => navigatePath(pathForChatThread())}
                  searchQuery={searchQuery}
                  member={effectiveMember}
                  loading={catalogLoading || storefrontRefreshing}
                  error={catalogError}
                  onRetry={retryCatalog}
                  onAdd={add}
                  onDec={dec}
                  onToggleSave={toggleSavedProduct}
                  onSelectProduct={openProduct}
                  onOpenBranch={openBranchPicker}
                  onOpenSearch={openSearch}
                  onOpenScan={() => openUtilitySheet('scan')}
                  onOpenFavorites={() => openUtilitySheet('favorites')}
                  onOpenNotices={() => openUtilitySheet('notices')}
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
                  tourHighlight={tourHighlight}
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
                  relatedProducts={
                    activeProductMatch
                      ? branchProducts
                          .filter(
                            (candidate) =>
                              candidate.cat === activeProductMatch.product.cat &&
                              candidate.id !== activeProductMatch.product.id,
                          )
                          .slice(0, 4)
                      : []
                  }
                  onSelectProduct={openProduct}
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
                  loading={catalogLoading || storefrontRefreshing}
                  error={catalogError}
                  onRetry={retryCatalog}
                  onQueryChange={setSearchQuery}
                  onCommit={commitSearch}
                  onClearRecent={() => setRecentSearches([])}
                  onBack={() => navigate(returnTo)}
                  onOpenCart={openCheckout}
                  onOpenScan={() => openUtilitySheet('scan')}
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
                  loading={catalogLoading || storefrontRefreshing}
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
                  onUpdateRoutineItem={handleUpdateRoutineItem}
                  onDeleteRoutineItem={handleDeleteRoutineItem}
                  onOpenCart={openCheckout}
                  onLogin={() => setSheet('login')}
                  onToast={showToast}
                />
              ) : screen === 'promo' ? (
                <PromoScreen
                  key={promoEntryTab}
                  branch={branch}
                  products={branchProducts}
                  tebusProducts={branchTebusProducts}
                  promotions={catalogState?.promotions ?? []}
                  claimableVouchers={availablePromoVouchers}
                  onClaimVoucher={async (code) => {
                    try {
                      const res = await claimVoucher(session.token, code);
                      const mapped = voucherFromApi(res.voucher);
                      setWalletVouchers((prev) => [
                        mapped,
                        ...prev.filter((v) => v.code !== mapped.code),
                      ]);
                      setAvailablePromoVouchers((prev) =>
                        prev.map((v) => (v.code === code ? { ...v, claimed: true } : v)),
                      );
                      showSuccessToast(`Voucher ${code} berhasil diklaim ke dompet Anda.`);
                    } catch (err) {
                      showErrorToast(apiErrorMessage(err));
                    }
                  }}
                  cart={cart}
                  availability={availability}
                  savedIds={savedIdSet}
                  token={session.token}
                  loading={catalogLoading || storefrontRefreshing}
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
                  onOpenStoreChat={(branchId, orderId) => {
                    void handleOpenStoreChat(branchId, orderId);
                  }}
                  onToast={showToast}
                  onLogin={() => setSheet('login')}
                  onShop={() => navigate('belanja')}
                  onOpenMember={() => setSheet('member')}
                  initialTab={ordersEntryTab}
                />
              ) : screen === 'chat' ? (
                <ChatScreen
                  token={session.token}
                  activeBranch={branch}
                  threadId={routeChatThreadId}
                  onSelectThread={(nextThreadId) => navigatePath(pathForChatThread(nextThreadId))}
                  onBackToList={() => navigatePath(pathForChatThread())}
                  onBackToHome={() => navigate('home')}
                  onUnreadChange={setUnreadChatCount}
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
                  onOpenBranch={openBranchPicker}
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
                  onOpenAddress={() => {
                    setReturnToSettingsAfterAddress(false);
                    openAccountSheet('address');
                  }}
                  onOpenSettings={() => openAccountSheet('settings')}
                  onOpenBranch={openBranchPicker}
                  onOpenNearbyStores={() => openAccountSheet('stores')}
                  onOpenProfile={() => openAccountSheet('profile')}
                  onOpenMembership={() => openAccountSheet('membership')}
                  onOpenMissions={(tab = 'claim') => {
                    setMissionEntryTab(tab);
                    openAccountSheet('missions');
                  }}
                  onOpenMember={() => openAccountSheet('member')}
                  onOpenPoints={() => openAccountSheet('points')}
                  onOpenVouchers={() => openAccountSheet('vouchers')}
                  onOpenPromo={openVouchers}
                  onOpenShop={() => navigate('belanja')}
                  onOpenOrders={() => {
                    setOrdersEntryTab('app');
                    navigate('orders');
                  }}
                  onOpenStoreReceipts={openStoreReceipts}
                  onOpenHelp={() => openAccountSheet('help')}
                  onNavigate={navigate}
                  onLogin={() => setSheet('login')}
                  onLogout={() => onLogout('manual')}
                />
              )}
            </Suspense>

            {screen !== 'checkout' &&
            screen !== 'product' &&
            screen !== 'search' &&
            screen !== 'chat' &&
            !FOCUS_SHEETS.has(activeSheet)
              ? (() => {
                  const runningOrder = recentOrders.find((order) => {
                    const st = order.order_status.toLowerCase();
                    return (
                      st !== 'completed' &&
                      st !== 'delivered' &&
                      st !== 'cancelled' &&
                      st !== 'canceled'
                    );
                  });
                  const activeOrderBar = runningOrder
                    ? {
                        orderNumber: runningOrder.order_number,
                        statusLabel:
                          runningOrder.order_status === 'delivering' ||
                          runningOrder.order_status === 'out_for_delivery'
                            ? 'Sedang diantar kurir'
                            : runningOrder.order_status === 'ready_pickup' ||
                                runningOrder.order_status === 'ready_for_pickup'
                              ? 'Siap diambil di gerai'
                              : runningOrder.order_status === 'packing' ||
                                  runningOrder.order_status === 'preparing'
                                ? 'Pesanan sedang disiapkan'
                                : 'Pesanan aktif diproses',
                        etaLabel:
                          runningOrder.fulfillment_type === 'pickup'
                            ? `Ambil di ${runningOrder.branch_name ?? branch.name}`
                            : `Pengantaran ${runningOrder.delivery_slot}`,
                      }
                    : null;

                  const showCartFab =
                    screen === 'home' || screen === 'belanja' || screen === 'promo';

                  return showCartFab ? (
                    <FloatingActions
                      cartCount={cartCount}
                      freeShip={branch.freeShip}
                      tebusMin={promoTickerTebusPrice}
                      showCartFab={showCartFab}
                      showPromoTicker={screen === 'home'}
                      activeOrder={activeOrderBar}
                      onCheckout={openCheckout}
                      onOpenPromo={() => openPromoTab('special')}
                      onOpenOrders={() => {
                        setOrdersEntryTab('app');
                        navigate('orders');
                      }}
                    />
                  ) : null;
                })()
              : null}

            {screen !== 'product' &&
            screen !== 'search' &&
            screen !== 'checkout' &&
            screen !== 'chat' &&
            !FOCUS_SHEETS.has(activeSheet) ? (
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
            {role === 'customer' && activeSheet === 'branch' ? (
              <CaraBelanjaScreen
                key="branch"
                branches={branches}
                activeBranch={branch}
                fulfillment={fulfillment}
                userCoords={userCoords}
                addresses={addresses}
                selectedAddressId={primaryAddress?.id ?? null}
                cartCount={cartCount}
                pendingItemName={pendingCartLabel}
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
                onCreateAddress={() => setAddressFormState({ mode: 'create', address: null })}
                onEditAddress={(address) => setAddressFormState({ mode: 'edit', address })}
                onSelectDeliveryAddress={handleSelectDeliveryAddress}
                onConfirmPickupBranch={(nextBranch) => confirmCaraBelanja(nextBranch, 'pickup')}
                onClose={() => {
                  pendingCartItemsRef.current = null;
                  setPendingCartLabel(null);
                  setPendingBranchSwitch(null);
                  setSheet(null);
                }}
              />
            ) : null}
            {role === 'customer' && activeSheet === 'stores' ? (
              <NearbyStoresScreen
                key="nearby-stores"
                branches={branches}
                activeBranchId={branch.id}
                userCoords={userCoords}
                onUserCoordsChange={setUserCoords}
                onSelectBranch={(picked) => {
                  closeSheet();
                  confirmCaraBelanja(picked, fulfillment);
                }}
                onClose={closeSheet}
              />
            ) : null}
            {role === 'customer' && activeSheet !== 'branch' && pendingBranchSwitch ? (
              <BranchSwitchConflictDialog
                key={`conflict-${pendingBranchSwitch.targetBranch.id}`}
                currentBranch={branch}
                targetBranch={pendingBranchSwitch.targetBranch}
                validation={pendingBranchSwitch.validation}
                onConfirm={confirmPendingBranchSwitch}
                onCancel={cancelPendingBranchSwitch}
              />
            ) : null}
            {role === 'customer' && activeSheet === 'scan' ? (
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
                onClose={closeSheet}
              />
            ) : null}
            {role === 'customer' && activeSheet === 'favorites' ? (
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
                  closeSheet();
                  navigate('belanja');
                }}
                onClose={closeSheet}
              />
            ) : null}
            {role === 'customer' && activeSheet === 'notices' ? (
              <NoticeSheet
                key="notices"
                notifications={liveNotifications}
                readIds={readNoticeSet}
                unreadCount={unreadNoticeCount}
                onMarkRead={markNoticeRead}
                onMarkAllRead={markAllNoticesRead}
                onNavigateTarget={handleNotificationTarget}
                onClose={closeSheet}
              />
            ) : null}
            {role === 'customer' && activeSheet === 'member' ? (
              <MemberCardScreen
                key="member-card"
                member={effectiveMember}
                onToast={showToast}
                onClose={closeSheet}
              />
            ) : null}
            {role === 'customer' && activeSheet === 'help' ? (
              <CustomerServiceScreen key="help" branchName={branch.name} onClose={closeSheet} />
            ) : null}
            {role === 'customer' && activeSheet === 'profile' ? (
              <UserProfileScreen
                key="profile"
                profile={userProfile}
                memberCode={effectiveMember.memberCode}
                tierLabel={memberTierLabel(effectiveMember.tier)}
                onSave={handleSaveProfile}
                onClose={closeSheet}
              />
            ) : null}
            {role === 'customer' && activeSheet === 'settings' ? (
              <AccountSettingsScreen
                key="settings"
                addressCount={addresses.length}
                onOpenAddressList={() => {
                  setReturnToSettingsAfterAddress(true);
                  openAccountSheet('address');
                }}
                onChangePassword={handleChangePassword}
                onLogout={() => {
                  closeSheet();
                  onLogout('manual');
                }}
                onClose={closeSheet}
              />
            ) : null}
            {role === 'customer' && activeSheet === 'address' ? (
              <DaftarAlamatScreen
                key="address"
                addresses={addresses}
                onCreateAddress={() => setAddressFormState({ mode: 'create', address: null })}
                onEditAddress={(address) => setAddressFormState({ mode: 'edit', address })}
                onRemove={handleRemoveAddress}
                onSetPrimary={handleSetPrimaryAddress}
                onClose={() => {
                  if (returnToSettingsAfterAddress) {
                    setReturnToSettingsAfterAddress(false);
                    openAccountSheet('settings');
                    return;
                  }
                  closeSheet();
                }}
              />
            ) : null}
            {role === 'customer' && addressFormState ? (
              <AddressFormScreen
                key={`address-form-${addressFormState.mode}-${addressFormState.address?.id ?? 'new'}`}
                mode={addressFormState.mode}
                initialAddress={addressFormState.address}
                branches={branches}
                defaultCity={branch.city}
                defaultRecipient={userProfile.fullName}
                defaultWhatsapp={userProfile.whatsapp}
                isFirstAddress={addresses.length === 0}
                onSave={handleSaveAddressForm}
                onClose={() => setAddressFormState(null)}
              />
            ) : null}
            {role === 'customer' && activeSheet === 'vouchers' ? (
              <VoucherWalletScreen
                key="vouchers"
                branch={branch}
                vouchers={walletVouchers}
                appliedVoucherCode={appliedVoucherCode}
                onApplyVoucher={handleApplyVoucher}
                onOpenPointsExchange={() => {
                  if (routeAccountSheet) {
                    openAccountSheet('points');
                    return;
                  }
                  setSheet('points');
                }}
                onClose={closeSheet}
              />
            ) : null}
            {role === 'customer' && activeSheet === 'points' ? (
              <LoyaltyPointsScreen
                key="points"
                pointsBalance={effectiveMember.points}
                mutations={pointMutations}
                onRedeem={handleRedeemPoints}
                onOpenVouchers={() => {
                  if (routeAccountSheet) {
                    openAccountSheet('vouchers');
                    return;
                  }
                  setSheet('vouchers');
                }}
                onClose={closeSheet}
              />
            ) : null}
            {role === 'customer' && activeSheet === 'membership' ? (
              <MembershipPage
                key="membership"
                onOpenMemberQr={() => {
                  if (routeAccountSheet) {
                    openAccountSheet('member');
                    return;
                  }
                  setSheet('member');
                }}
                onOpenPoints={() => {
                  if (routeAccountSheet) {
                    openAccountSheet('points');
                    return;
                  }
                  setSheet('points');
                }}
                onClose={closeSheet}
              />
            ) : null}
            {role === 'customer' && activeSheet === 'missions' ? (
              <MissionPage
                key={`missions-${missionEntryTab}`}
                initialTab={missionEntryTab}
                onStartShopping={() => {
                  closeSheet();
                  navigate('belanja');
                }}
                onToast={showToast}
                onClose={closeSheet}
              />
            ) : null}
            {role === 'customer' && activeSheet === 'orderDetail' && createdOrderDetail ? (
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
                onOpenStoreChat={(branchId, orderId) => {
                  void handleOpenStoreChat(branchId, orderId);
                }}
                onToast={showToast}
                onClose={() => setSheet(null)}
              />
            ) : null}
            {role === 'customer' && activeSheet === 'login' ? (
              <LoginSheet key="login" onClose={closeSheet} onSuccess={completeLogin} />
            ) : null}
            {(role === 'admin' || role === 'courier') && activeSheet === 'adminBranch' ? (
              <BranchSheet
                key="admin-branch"
                branches={branches}
                branch={activeAdminBranch}
                fulfillment={fulfillment}
                variant="admin"
                onFulfillment={setFulfillment}
                onSelect={selectAdminBranch}
                onClose={closeSheet}
              />
            ) : null}
            {role === 'customer' &&
            screen === 'home' &&
            showWelcomeGuide &&
            !activeSheet &&
            !storefrontRefreshing ? (
              <WelcomeGuideSheet
                key="welcome-guide"
                memberName={displayMemberName(effectiveMember.name)}
                onHighlightSection={setTourHighlight}
                onClose={() => onDismissWelcomeGuide?.()}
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
  const [guestMode, setGuestMode] = useState(false);
  const [showWelcomeGuide, setShowWelcomeGuide] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [redirectAfterLogin, setRedirectAfterLogin] = useState<string>(() => {
    const initialPath = getCurrentPathname();
    return isPublicPath(initialPath) ? HOME_PATH : sanitizeInternalPath(initialPath);
  });

  useEffect(() => {
    clearLegacyAccountCaches();
  }, []);

  const applySession = useCallback(
    (next: Session, isFirstAuth = false) => {
      clearLegacyAccountCaches();
      saveSession(next);
      setSession(next);
      setGuestMode(false);
      setNotice(null);
      if (isFirstAuth && next.member.role === 'customer' && !hasSeenWelcomeGuide()) {
        setShowWelcomeGuide(true);
      }
      if (isPublicPath(getCurrentPathname())) {
        const safeTarget = sanitizeInternalPath(redirectAfterLogin);
        const customerTarget = isKnownCustomerPath(safeTarget) ? safeTarget : HOME_PATH;
        const destination =
          next.member.role === 'branch_admin'
            ? '/admin'
            : next.member.role === 'hq_admin'
              ? '/hq'
              : next.member.role === 'courier'
                ? '/kurir'
                : customerTarget;
        navigatePath(destination, { replace: true });
      }
    },
    [redirectAfterLogin],
  );

  const endSession = useCallback((reason: LogoutReason) => {
    const returnToCms = isCmsPath(getCurrentPathname());
    clearSession();
    setSession(null);
    setGuestMode(false);
    setShowWelcomeGuide(false);
    if (reason === 'manual') {
      setRedirectAfterLogin(HOME_PATH);
      setNotice(null);
      showSuccessToast('Keluar dari akun.');
    } else {
      setNotice('Sesi Anda berakhir. Masuk kembali untuk melanjutkan.');
    }
    navigatePath(returnToCms ? CMS_LOGIN_PATH : LOGIN_PATH, { replace: true });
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
      {!session && guestMode && !isCmsPath(pathname) ? (
        <Suspense fallback={<ScreenFallback />}>
          <GuestStorefrontShell onRequestAuth={() => setGuestMode(false)} />
        </Suspense>
      ) : (
        <AuthGuard
          session={session}
          pathname={pathname}
          redirectAfterLogin={redirectAfterLogin}
          onCaptureRedirect={captureRedirect}
          onInvalidSession={handleInvalidSession}
          loginView={
            <Suspense fallback={<ScreenFallback />}>
              <LoginGate
                notice={notice}
                onSuccess={applySession}
                onSkipGuest={() => setGuestMode(true)}
              />
            </Suspense>
          }
          cmsLoginView={
            <Suspense fallback={<ScreenFallback />}>
              <CmsLoginScreen notice={notice} onSuccess={applySession} />
            </Suspense>
          }
        >
          {(validSession) => (
            <FlyToCartProvider>
              <CustomerApp
                key={validSession.member.id}
                session={validSession}
                pathname={pathname}
                showWelcomeGuide={showWelcomeGuide}
                onDismissWelcomeGuide={() => setShowWelcomeGuide(false)}
                onSession={applySession}
                onLogout={endSession}
              />
            </FlyToCartProvider>
          )}
        </AuthGuard>
      )}
      <Toaster
        position="top-center"
        visibleToasts={1}
        gap={0}
        offset={16}
        mobileOffset={64}
        className="fresh-toaster"
        icons={{
          success: (
            <Check
              size={15}
              strokeWidth={2.2}
              className="fresh-toast-ico is-success"
              aria-hidden="true"
            />
          ),
          error: (
            <AlertCircle
              size={15}
              strokeWidth={2}
              className="fresh-toast-ico is-error"
              aria-hidden="true"
            />
          ),
          warning: (
            <AlertCircle
              size={15}
              strokeWidth={2}
              className="fresh-toast-ico is-error"
              aria-hidden="true"
            />
          ),
        }}
        toastOptions={{
          unstyled: true,
          classNames: {
            toast: 'fresh-toast',
            success: 'fresh-toast-success',
            error: 'fresh-toast-error',
            warning: 'fresh-toast-error',
            title: 'fresh-toast-title',
            icon: 'fresh-toast-icon',
          },
        }}
      />
    </MotionConfig>
  );
}
