import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig } from 'framer-motion';
import { Toaster, toast } from 'sonner';
import AppHeader from './components/AppHeader';
import AuthGuard from './components/AuthGuard';
import BottomNav from './components/BottomNav';
import FloatingActions from './components/FloatingActions';
import type { CourierStatusOverride } from './components/CourierScreen';
import type { PromoTab } from './components/PromoScreen';
import {
  applyBranchProductPricing,
  isBranchStockAvailable,
  validateCartForTargetBranch,
  type CartBranchValidation,
} from './core/branch-logic';
import type { Branch, Product, RoutineList } from './data/seed';
import { BRANCHES, LOGO_IMAGE, PRODUCTS, TEBUS_PRODUCTS } from './data/seed';
import type { ApiCatalogItem, ApiOrder, CreateOrderResult } from './lib/api';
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
  fetchPoints,
  fetchRoutineItems,
  fetchVouchers,
  redeemPoints,
  setPrimaryAddress,
  setUnauthorizedHandler,
  updateAddress,
  updateMe,
} from './lib/api';
import { branchApiId, branchFromApi, productSlug, resolveBranchById } from './lib/mapping';
import { readBranchPref, saveBranchPref } from './lib/branchPref';
import { firstOf } from './lib/collections';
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
import {
  loadOrderCancellations,
  loadOrderReviews,
  saveOrderCancellations,
  saveOrderReviews,
  type OrderCancellationRecord,
  type OrderReviewRecord,
} from './features/order-detail/schema';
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
const OnlineOrderDetailSheet = lazy(() => import('./features/order-detail/OnlineOrderDetailSheet'));
const NoticeSheet = lazy(() => import('./components/sheets/NoticeSheet'));
const UnifiedScannerModal = lazy(() => import('./features/scanner/UnifiedScannerModal'));
const UserProfileScreen = lazy(() => import('./features/user-settings/UserProfileScreen'));
const VoucherWalletScreen = lazy(() => import('./features/vouchers/VoucherWalletScreen'));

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

const DEFAULT_BRANCH = firstOf(BRANCHES);
const COURIER_STATUS_STORAGE_KEY_PREFIX = 'fresh-group.courier-status.v2:';

function loadCourierStatusOverrides(userId: string): Record<string, CourierStatusOverride> {
  try {
    const raw = window.localStorage.getItem(`${COURIER_STATUS_STORAGE_KEY_PREFIX}${userId}`);
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return {};
    const safe: Record<string, CourierStatusOverride> = {};
    for (const [key, value] of Object.entries(parsed)) {
      if (typeof value !== 'object' || value === null) continue;
      const entry = value as { status?: unknown; paymentStatus?: unknown; updatedAt?: unknown };
      if (entry.status !== 'delivering' && entry.status !== 'completed') continue;
      safe[key] = {
        status: entry.status,
        paymentStatus: typeof entry.paymentStatus === 'string' ? entry.paymentStatus : undefined,
        updatedAt: typeof entry.updatedAt === 'string' ? entry.updatedAt : new Date().toISOString(),
      };
    }
    return safe;
  } catch {
    return {};
  }
}

function saveCourierStatusOverrides(
  userId: string,
  overrides: Record<string, CourierStatusOverride>,
): void {
  try {
    window.localStorage.setItem(
      `${COURIER_STATUS_STORAGE_KEY_PREFIX}${userId}`,
      JSON.stringify(overrides),
    );
  } catch {
    // Abaikan jika penyimpanan lokal dibatasi browser.
  }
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
  const tebus = TEBUS_PRODUCTS.find(matches);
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
  const [adminBranchId, setAdminBranchId] = useState(() => {
    const assigned = session.member.assignedBranchId;
    return assigned
      ? (resolveBranchById(BRANCHES, assigned)?.id ?? DEFAULT_BRANCH.id)
      : DEFAULT_BRANCH.id;
  });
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
  const [routineLists, setRoutineLists] = useState<RoutineList[]>([]);
  const [returnTo, setReturnTo] = useState<Screen>('home');
  const [sheet, setSheet] = useState<Sheet>(null);
  const [branches, setBranches] = useState<Branch[]>(BRANCHES);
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
  const [appliedVoucherCode, setAppliedVoucherCode] = useState<string | null>(null);
  const [orderCancellations, setOrderCancellations] = useState<
    Record<string, OrderCancellationRecord>
  >(() => loadOrderCancellations(session.member.id));
  const [orderReviews, setOrderReviews] = useState<Record<string, OrderReviewRecord>>(() =>
    loadOrderReviews(session.member.id),
  );
  const [courierStatusOverrides, setCourierStatusOverrides] = useState<
    Record<string, CourierStatusOverride>
  >(() => loadCourierStatusOverrides(session.member.id));
  const [createdOrderDetail, setCreatedOrderDetail] = useState<ApiOrder | null>(null);
  const [accountSyncTick, setAccountSyncTick] = useState(0);
  const [liveCatalogState, setLiveCatalogState] = useState<{
    branchApiId: string;
    map: Record<string, ApiCatalogItem>;
  } | null>(null);
  const sessionRef = useRef(session);

  useEffect(() => {
    sessionRef.current = session;
  }, [session]);

  const fallbackBranch = firstOf(branches);
  const branch = resolveBranchById(branches, branchId) ?? fallbackBranch;
  const adminBranch = resolveBranchById(branches, adminBranchId) ?? fallbackBranch;
  const activeBranchApiId = useMemo(() => {
    try {
      return branchApiId(branch.id);
    } catch {
      return null;
    }
  }, [branch.id]);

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

  useEffect(() => {
    let active = true;
    fetchBranches(session.token)
      .then(({ branches: apiBranches }) => {
        if (!active || apiBranches.length === 0) return;
        setBranches(apiBranches.map(branchFromApi));
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [session.token]);

  // Sinkronkan seluruh data milik akun (profil, tanggal lahir, tier Silver/Gold, poin, voucher, alamat) dari PostgreSQL.
  useEffect(() => {
    let active = true;
    const handleUnauthorized = (cause: unknown) => {
      if (cause instanceof ApiError && cause.status === 401) {
        onLogout('expired');
      }
    };

    void Promise.allSettled([
      fetchMe(session.token),
      fetchAddresses(session.token),
      fetchVouchers(session.token),
      fetchPoints(session.token),
    ]).then(([meResult, addrResult, voucherResult, pointsResult]) => {
      if (!active) return;

      const rejected = [meResult, addrResult, voucherResult, pointsResult].find(
        (entry): entry is PromiseRejectedResult => entry.status === 'rejected',
      );
      if (rejected) {
        handleUnauthorized(rejected.reason);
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
    });

    return () => {
      active = false;
    };
  }, [session.token, accountSyncTick, onSession, onLogout]);

  // Sinkronkan daftar belanja rutin & favorit pelanggan dari PostgreSQL sesuai stok cabang aktif.
  useEffect(() => {
    if (role !== 'customer') return;
    let active = true;
    fetchRoutineItems(session.token, activeBranchApiId ?? undefined)
      .then(({ items }) => {
        if (!active) return;
        const favItems = items
          .filter((item) => item.is_favorite)
          .map((item) => ({ productId: item.sku, qty: item.default_qty }));
        const routineItems = items
          .filter((item) => !item.is_favorite)
          .map((item) => ({ productId: item.sku, qty: item.default_qty }));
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
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [activeBranchApiId, role, session.token, accountSyncTick]);

  // Sinkronkan harga & stok live per cabang (`branch_inventories`) di atas master produk global.
  useEffect(() => {
    if (!branchId || !activeBranchApiId) return;
    let active = true;
    fetchBranchCatalog(session.token, activeBranchApiId)
      .then(({ items }) => {
        if (!active) return;
        const nextMap: Record<string, ApiCatalogItem> = {};
        for (const item of items) {
          nextMap[item.sku] = item;
          const slug = productSlug(item.product_id);
          if (slug) nextMap[slug] = item;
        }
        setLiveCatalogState({ branchApiId: activeBranchApiId, map: nextMap });
      })
      .catch((cause: unknown) => {
        if (!active) return;
        if (cause instanceof ApiError && cause.status === 401) onLogout('expired');
      });
    return () => {
      active = false;
    };
  }, [branchId, activeBranchApiId, session.token, onLogout]);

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
    branchId: branchId ? activeBranchApiId : null,
    onServerBranch: handleServerCartBranch,
    onExpired: () => onLogout('expired'),
  });

  const liveCatalogMap = useMemo(
    () =>
      liveCatalogState && activeBranchApiId && liveCatalogState.branchApiId === activeBranchApiId
        ? liveCatalogState.map
        : null,
    [liveCatalogState, activeBranchApiId],
  );

  const cartCount = Object.values(cart).reduce((sum, qty) => sum + qty, 0);
  const branchProducts = useMemo(
    () =>
      PRODUCTS.map((product) => {
        const live = liveCatalogMap?.[product.sku] ?? liveCatalogMap?.[product.id];
        if (!live) return applyBranchProductPricing(branch, product);
        return {
          ...product,
          base: live.base_price,
          price: live.price,
          description: live.description || product.description,
          soldOut: !live.is_available || live.stock_qty <= 0,
        };
      }),
    [branch, liveCatalogMap],
  );
  const availability = useMemo(() => {
    const map: Record<string, boolean> = {};
    for (const product of PRODUCTS) {
      const manualOverride = stock[branch.id]?.[product.id];
      if (manualOverride !== undefined) {
        map[product.id] = manualOverride;
        continue;
      }
      const live = liveCatalogMap?.[product.sku] ?? liveCatalogMap?.[product.id];
      map[product.id] = live
        ? live.is_available && live.stock_qty > 0
        : isBranchStockAvailable(stock, branch, product);
    }
    return map;
  }, [stock, branch, liveCatalogMap]);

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
    () => (screen === 'product' ? findProductBySlug(routeProductSlug, branchProducts) : null),
    [screen, routeProductSlug, branchProducts],
  );

  const handleSyncCourierOrderStatus = (orderId: string, next: CourierStatusOverride) => {
    setCourierStatusOverrides((current) => {
      const updated = { ...current, [orderId]: next };
      saveCourierStatusOverrides(session.member.id, updated);
      return updated;
    });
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
    setOrderCancellations((current) => {
      const next = { ...current, [orderId]: record };
      saveOrderCancellations(session.member.id, next);
      return next;
    });
  };

  const handleSubmitOrderReview = (orderId: string, rating: number, comment: string) => {
    const record: OrderReviewRecord = {
      orderId,
      rating,
      comment,
      submittedAt: formatIndoDate(new Date()),
    };
    setOrderReviews((current) => {
      const next = { ...current, [orderId]: record };
      saveOrderReviews(session.member.id, next);
      return next;
    });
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
    setSearchQuery('');
    navigatePath(pathForView('customer', 'search'));
    window.scrollTo(0, 0);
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
    if (next.id === branch.id) {
      setPendingBranchSwitch(null);
      setSheet(null);
      return;
    }
    const validation = validateCartForTargetBranch(cart, next, branch, stock, PRODUCTS);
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

  if (!cartReady || cartLoadError) {
    const loading = !cartReady && !cartLoadError;
    return (
      <div className="app app--boot">
        <div className="boot-splash" role={loading ? 'status' : undefined} aria-live="polite">
          <img className="boot-logo" src={LOGO_IMAGE} alt="" width={48} height={48} />
          {loading ? (
            <>
              <span className="boot-skeleton boot-skeleton--title" aria-hidden="true" />
              <span className="boot-skeleton" aria-hidden="true" />
              <p>Menyiapkan keranjang akun…</p>
            </>
          ) : (
            <>
              <p className="boot-error" role="alert">
                {cartLoadError}
              </p>
              <button className="boot-retry" type="button" onClick={retryCartLoad}>
                Coba lagi
              </button>
            </>
          )}
        </div>
      </div>
    );
  }

  if (role === 'customer' && !branchId) {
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

  return (
    <div
      className={`app${screen === 'home' ? ' app--home' : ''}${screen === 'account' ? ' app--account' : ''}`}
    >
      {role === 'customer' ? (
        <>
          {screen !== 'search' && screen !== 'product' ? (
            <AppHeader
              branch={branch}
              userCoords={userCoords}
              screen={screen}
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
                member={effectiveMember}
                onAdd={add}
                onDec={dec}
                onSelectProduct={openProduct}
                onOpenMember={() => setSheet('member')}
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
                query={searchQuery}
                recent={recentSearches}
                onQueryChange={setSearchQuery}
                onCommit={commitSearch}
                onClearRecent={() => setRecentSearches([])}
                onBack={() => navigate(returnTo)}
                onOpenCart={openCheckout}
                onOpenScan={() => setSheet('scan')}
                onAdd={add}
                onDec={dec}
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
                lists={routineLists}
                query={catalogQuery}
                category={catalogCategory}
                entryCatalog={catalogOnEntry}
                signedIn
                onQueryChange={setCatalogQuery}
                onCategoryChange={setCatalogCategory}
                onAdd={add}
                onDec={dec}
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
                cart={cart}
                availability={availability}
                token={session.token}
                onAdd={add}
                onDec={dec}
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
                availability={availability}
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
                onOpenProfile={() => setSheet('profile')}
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
                onLogin={() => setSheet('login')}
                onLogout={() => onLogout('manual')}
              />
            )}
          </Suspense>

          {screen !== 'checkout' && screen !== 'account' && screen !== 'product' ? (
            <FloatingActions cartCount={cartCount} onCheckout={openCheckout} />
          ) : null}

          {screen !== 'product' ? <BottomNav screen={screen} onNavigate={navigate} /> : null}
        </>
      ) : (
        <Suspense fallback={<ScreenFallback />}>
          <>
            {role === 'courier' ? (
              <DemoHeader role={role} branch={adminBranch} onExit={() => onLogout('manual')} />
            ) : null}
            {role === 'admin' ? (
              <AdminScreen
                session={session}
                branch={adminBranch}
                onToast={showToast}
                onExit={() => onLogout('manual')}
              />
            ) : role === 'courier' ? (
              <CourierScreen
                session={{ ...session, member: effectiveMember }}
                branch={adminBranch}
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
            <UnifiedScannerModal
              key="scanner-price"
              initialTab="price"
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
          {role === 'customer' && sheet === 'favorites' ? (
            <FavoriteSheet
              key="favorites"
              products={branchProducts}
              cart={cart}
              availability={availability}
              lists={routineLists}
              onAdd={add}
              onAddMany={addMany}
              onToast={showToast}
              onOpenRoutine={() => {
                setSheet(null);
                navigate('belanja');
              }}
              onClose={() => setSheet(null)}
            />
          ) : null}
          {role === 'customer' && sheet === 'notices' ? (
            <NoticeSheet
              key="notices"
              onOpenOrders={() => {
                setSheet(null);
                navigate('orders');
              }}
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
              branch={adminBranch}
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
