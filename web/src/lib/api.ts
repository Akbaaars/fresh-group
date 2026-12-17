import { clearSession, getStoredAuthToken } from './session';

const DEFAULT_API_ORIGIN =
  'https://freshgroup-gkh0dmbxh3ewehhh.indonesiacentral-01.azurewebsites.net';

type UnauthorizedHandler = () => void;
let unauthorizedHandler: UnauthorizedHandler | null = null;

/**
 * Mendaftarkan interceptor global untuk setiap respons 401 Unauthorized dari API.
 */
export function setUnauthorizedHandler(handler: UnauthorizedHandler | null): void {
  unauthorizedHandler = handler;
}

function resolveApiBase(): string {
  const configured = import.meta.env.VITE_API_URL?.trim();
  if (configured) {
    return `${configured.replace(/\/+$/, '').replace(/\/v1$/i, '')}/v1`;
  }
  if (import.meta.env.DEV) {
    return '/v1';
  }
  if (typeof window !== 'undefined') {
    const { hostname } = window.location;
    if (
      hostname === 'localhost' ||
      hostname === '127.0.0.1' ||
      hostname === '0.0.0.0' ||
      hostname.endsWith('.run.app')
    ) {
      return '/v1';
    }
  }
  return `${DEFAULT_API_ORIGIN}/v1`;
}

const API_BASE = resolveApiBase();
const REQUEST_TIMEOUT_MS = 12_000;

const SERVER_MESSAGE_CODES = new Set([
  'INVALID_CREDENTIALS',
  'PHONE_ALREADY_REGISTERED',
  'INVALID_CURRENT_PASSWORD',
  'AUTH_RATE_LIMITED',
  'VALIDATION_ERROR',
]);

export function apiErrorMessage(error: unknown): string {
  if (!(error instanceof ApiError)) {
    return 'Permintaan belum dapat diproses. Periksa koneksi internet Anda lalu coba kembali.';
  }

  if (error.status === 0) {
    return 'Koneksi belum tersedia. Periksa jaringan internet Anda lalu coba kembali.';
  }
  if (SERVER_MESSAGE_CODES.has(error.code) && error.message.trim().length > 0) {
    return error.message;
  }
  if (error.status === 401) {
    return 'Sesi Anda telah berakhir. Silakan masuk kembali.';
  }
  if (error.status === 404) return 'Informasi yang Anda cari belum tersedia.';
  if (error.status === 409) {
    return error.message.trim().length > 0
      ? error.message
      : 'Pesanan belum dapat diproses karena informasi keranjang berubah. Periksa kembali pesanan Anda.';
  }
  if (error.status === 400 || error.status === 422) {
    return error.message.trim().length > 0
      ? error.message
      : 'Periksa kembali informasi yang Anda masukkan.';
  }
  if (error.status === 429) {
    return 'Terlalu banyak percobaan. Silakan coba kembali beberapa saat lagi.';
  }
  if (error.status >= 500) {
    return 'Layanan sedang mengalami gangguan. Periksa koneksi internet Anda lalu coba kembali.';
  }
  return 'Permintaan Anda belum dapat diproses. Silakan coba kembali.';
}

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export interface ApiMemberProfile {
  id: string;
  full_name: string;
  member_code: string;
  phone_number?: string;
  phone_masked: string;
  email?: string;
  birth_date?: string;
  points_balance: number;
  role?: string;
  assigned_branch_id?: string | null;
  tier: string;
  fresh_star: number;
  stamp: number;
  member_since: string;
  voucher_count: number;
}

export interface AuthSessionResult {
  access_token: string;
  token_type: 'Bearer';
  expires_in: number;
  member: ApiMemberProfile & { role: string };
}

export interface MemberProfileResult {
  member: ApiMemberProfile;
}

export type ApiVoucherDiscountType = 'percentage' | 'fixed' | 'free_shipping';

export interface ApiVoucher {
  id: string;
  code: string;
  title: string;
  description: string;
  discount_type: ApiVoucherDiscountType;
  discount_value: number;
  min_purchase: number;
  valid_until: string;
  status: string;
  source?: 'bawaan' | 'tukar_poin';
  used_at?: string | null;
}

export interface MemberVouchersResult {
  vouchers: ApiVoucher[];
}

export interface ApiMemberAddress {
  id: string;
  label: string;
  recipient_name: string;
  whatsapp: string;
  city: string;
  street_detail: string;
  is_primary: boolean;
}

export interface UpsertAddressPayload {
  label: string;
  recipient_name: string;
  whatsapp: string;
  city: string;
  street_detail: string;
  is_primary?: boolean;
}

export interface MemberAddressesResult {
  addresses: ApiMemberAddress[];
}

export interface MemberAddressMutationResult {
  address: ApiMemberAddress;
  addresses: ApiMemberAddress[];
}

export interface ApiPointMutation {
  id: string;
  type: 'earn' | 'redeem';
  amount: number;
  title: string;
  description: string;
  created_at: string;
}

export interface MemberPointsResult {
  points_balance: number;
  mutations: ApiPointMutation[];
}

export interface RedeemPointsResult {
  points_balance: number;
  voucher: ApiVoucher;
  mutation: ApiPointMutation;
}

export interface UpdateProfilePayload {
  full_name: string;
  phone_number: string;
  email: string;
  birth_date: string;
}

export interface ApiReceiptItem {
  product_id: string;
  name: string;
  qty: number;
  unit_price: number;
}

export interface ApiReceipt {
  id: string;
  receipt_number: string;
  branch_name: string;
  total_amount: number;
  points_earned: number;
  purchased_at: string;
  items: ApiReceiptItem[];
}

export interface ReceiptsResult {
  receipts: ApiReceipt[];
}

export interface ApiBranch {
  id: string;
  code: string;
  name: string;
  city: string;
  province: string;
  address: string;
  latitude: number;
  longitude: number;
  free_shipping_min: number;
  delivery_fee: number;
  operational_hours: Record<string, string>;
  whatsapp: string | null;
  is_online_open?: boolean;
}

export interface BranchesResult {
  branches: ApiBranch[];
}

export type DeliveryScheduleType = 'instant' | 'slot' | 'custom';

export interface ApiCatalogItem {
  product_id: string;
  sku: string;
  slug: string;
  barcode: string | null;
  name: string;
  category: string;
  unit: string;
  description: string;
  image_url: string;
  is_tebus_murah: boolean;
  tebus_murah_min_spend: number | null;
  base_price: number;
  promo_price: number | null;
  price: number;
  stock_qty: number;
  is_available: boolean;
}

export interface ApiBranchCatalogResult {
  branch: ApiBranch;
  items: ApiCatalogItem[];
}

export interface ApiProductDetailResult {
  branch: ApiBranch;
  product: ApiCatalogItem;
}

export interface ApiPromotion {
  id: string;
  branch_id: string | null;
  code: string;
  title: string;
  description: string;
  discount_type: string;
  discount_value: number;
  min_purchase: number;
  starts_at: string;
  ends_at: string;
}

export interface ApiTebusMurahItem {
  product_id: string;
  sku: string;
  name: string;
  branch_id: string | null;
  required_min_spend: number;
  special_price: number;
}

export interface ApiPromotionsResult {
  promotions: ApiPromotion[];
  tebus_murah: ApiTebusMurahItem[];
}

export interface ApiOrderItem {
  product_id: string;
  name: string;
  qty: number;
  unit_price: number;
  notes: string | null;
}

export interface ApiOrderReview {
  rating: number;
  comment: string;
  created_at: string;
}

export interface ApiOrder {
  id: string;
  order_number: string;
  branch_id: string;
  branch_name?: string;
  courier_id?: string | null;
  fulfillment_type: 'delivery' | 'pickup';
  delivery_address: string | null;
  delivery_slot: string;
  delivery_schedule_type?: DeliveryScheduleType;
  delivery_custom_time?: string | null;
  note?: string | null;
  subtotal: number;
  discount_amount: number;
  points_redeemed: number;
  shipping_fee: number;
  grand_total: number;
  points_earned: number;
  payment_method: string;
  payment_status: string;
  order_status: string;
  pos_sync_status: string;
  cancellation_reason?: string | null;
  cancellation_note?: string | null;
  cancelled_at?: string | null;
  delivery_proof_url?: string | null;
  review?: ApiOrderReview | null;
  created_at: string;
  items: ApiOrderItem[];
}

export interface ApiCourierOrder {
  id: string;
  order_number: string;
  branch_id: string;
  branch_name: string;
  courier_id: string | null;
  customer_name: string;
  customer_phone: string;
  delivery_address: string;
  delivery_slot: string;
  delivery_schedule_type: DeliveryScheduleType;
  delivery_custom_time: string | null;
  shipping_fee: number;
  grand_total: number;
  points_earned: number;
  payment_method: string;
  payment_status: string;
  order_status: string;
  delivery_proof_url?: string | null;
  created_at: string;
  items: ApiOrderItem[];
}

export interface CourierOrdersResult {
  orders: ApiCourierOrder[];
}

export interface CourierStatusUpdateResult {
  order: ApiCourierOrder;
  points_credited: number;
}

export interface CreateOrderResult {
  order: ApiOrder;
  member: { points_balance: number };
  idempotent_replay?: true;
}

export interface OrderHistoryResult {
  orders: ApiOrder[];
  member: { points_balance: number };
}

export interface CartItemPayload {
  product_id: string;
  qty: number;
}

export interface CartResult {
  items: CartItemPayload[];
  updated_at: string | null;
  branch_id?: string;
}

export type ApiPaymentMethod = 'QRIS' | 'VA' | 'COD' | 'KASIR';

export interface CreateOrderPayload {
  branch_id: string;
  fulfillment_type: 'delivery' | 'pickup';
  delivery_address?: string;
  delivery_slot?: string;
  delivery_schedule_type?: DeliveryScheduleType;
  delivery_custom_time?: string;
  note?: string;
  payment_method: ApiPaymentMethod;
  voucher_code?: string;
  use_points: boolean;
  items: Array<{ product_id: string; qty: number; notes?: string }>;
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  token?: string;
  idempotencyKey?: string;
  suppressUnauthorized?: boolean;
}

function errorMessageOf(body: unknown): string {
  if (typeof body !== 'object' || body === null) return 'Permintaan belum dapat diproses.';
  const message = (body as { message?: unknown }).message;
  if (typeof message === 'string') return message;
  return 'Permintaan belum dapat diproses.';
}

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const headers: Record<string, string> = {
    Accept: 'application/json',
    'Content-Type': 'application/json',
  };
  const authToken = options.token ?? (!path.startsWith('/auth/') ? getStoredAuthToken() : null);
  if (authToken) headers.Authorization = `Bearer ${authToken}`;
  if (options.idempotencyKey) headers['Idempotency-Key'] = options.idempotencyKey;

  let response: Response;
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    response = await fetch(`${API_BASE}${path}`, {
      method: options.method ?? 'GET',
      headers,
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
      signal: controller.signal,
    });
  } catch (cause) {
    const timedOut = cause instanceof DOMException && cause.name === 'AbortError';
    throw new ApiError(
      0,
      timedOut ? 'TIMEOUT' : 'NETWORK_ERROR',
      timedOut
        ? 'Layanan belum merespons. Periksa koneksi internet Anda lalu coba kembali.'
        : 'Koneksi belum tersedia. Periksa koneksi internet Anda lalu coba kembali.',
    );
  } finally {
    window.clearTimeout(timer);
  }

  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (!response.ok) {
    if (response.status === 401 && !path.startsWith('/auth/') && !options.suppressUnauthorized) {
      clearSession();
      unauthorizedHandler?.();
    }
    const code =
      typeof payload === 'object' &&
      payload !== null &&
      typeof (payload as { error?: unknown }).error === 'string'
        ? (payload as { error: string }).error
        : `HTTP_${response.status}`;
    throw new ApiError(response.status, code, errorMessageOf(payload));
  }

  return payload as T;
}

export function loginWithPassword(
  identifier: string,
  password: string,
): Promise<AuthSessionResult> {
  const trimmed = identifier.trim();
  const isMemberCode = /^FG/i.test(trimmed);
  return request<AuthSessionResult>('/auth/login', {
    method: 'POST',
    body: isMemberCode
      ? { identifier: trimmed, password }
      : { identifier: trimmed, phoneNumber: trimmed, password },
  });
}

export function registerMember(
  fullName: string,
  phoneNumber: string,
  password: string,
): Promise<AuthSessionResult> {
  return request<AuthSessionResult>('/auth/register', {
    method: 'POST',
    body: { fullName, phoneNumber, password },
  });
}

export interface CheckAccountApiPayload {
  exists: boolean;
  channel: 'phone' | 'member_code';
  normalizedIdentifier: string;
  maskedIdentifier: string;
}

export type CheckAccountResult =
  | {
      status: 'registered';
      channel: 'phone' | 'member_code';
      normalizedIdentifier: string;
      maskedIdentifier: string;
    }
  | {
      status: 'unregistered';
      channel: 'phone' | 'member_code';
      normalizedIdentifier: string;
      maskedIdentifier: string;
    }
  | {
      status: 'unavailable';
      message?: string;
    };

/**
 * Mengecek apakah nomor WhatsApp atau kode member sudah terdaftar melalui
 * endpoint publik POST /v1/auth/check-account.
 * Mengembalikan 'unavailable' bila endpoint belum aktif atau terkena batas permintaan,
 * sehingga UI tidak pernah menganggap nomor baru sebagai akun terdaftar secara diam-diam.
 */
export async function checkAuthAccount(identifier: string): Promise<CheckAccountResult> {
  try {
    const result = await request<CheckAccountApiPayload>('/auth/check-account', {
      method: 'POST',
      body: { identifier },
      suppressUnauthorized: true,
    });
    if (typeof result.exists === 'boolean') {
      return {
        status: result.exists ? 'registered' : 'unregistered',
        channel: result.channel === 'member_code' ? 'member_code' : 'phone',
        normalizedIdentifier: result.normalizedIdentifier || identifier.trim(),
        maskedIdentifier: result.maskedIdentifier || identifier.trim(),
      };
    }
    return { status: 'unavailable' };
  } catch (cause) {
    if (cause instanceof ApiError) {
      if (
        cause.status === 404 &&
        (cause.code === 'USER_NOT_FOUND' || cause.code === 'MEMBER_NOT_FOUND')
      ) {
        return {
          status: 'unregistered',
          channel: /^FG/i.test(identifier.trim()) ? 'member_code' : 'phone',
          normalizedIdentifier: identifier.trim(),
          maskedIdentifier: identifier.trim(),
        };
      }
      if (cause.status === 429) {
        return { status: 'unavailable', message: cause.message };
      }
    }
    return { status: 'unavailable' };
  }
}

export function changePassword(
  token: string,
  currentPassword: string,
  newPassword: string,
): Promise<{ message: string }> {
  return request<{ message: string }>('/me/password', {
    method: 'PATCH',
    token,
    body: { currentPassword, newPassword },
  });
}

export function fetchOrders(token: string, limit = 20): Promise<OrderHistoryResult> {
  return request<OrderHistoryResult>(`/orders?limit=${limit}`, { token });
}

export function fetchMe(token: string): Promise<MemberProfileResult> {
  return request<MemberProfileResult>('/me', { token });
}

export function updateMe(
  token: string,
  payload: UpdateProfilePayload,
): Promise<MemberProfileResult> {
  return request<MemberProfileResult>('/me', { method: 'PATCH', token, body: payload });
}

export function fetchAddresses(token: string): Promise<MemberAddressesResult> {
  return request<MemberAddressesResult>('/me/addresses', { token });
}

export function createAddress(
  token: string,
  payload: UpsertAddressPayload,
): Promise<MemberAddressMutationResult> {
  return request<MemberAddressMutationResult>('/me/addresses', {
    method: 'POST',
    token,
    body: payload,
  });
}

export function updateAddress(
  token: string,
  addressId: string,
  payload: UpsertAddressPayload,
): Promise<MemberAddressMutationResult> {
  return request<MemberAddressMutationResult>(`/me/addresses/${encodeURIComponent(addressId)}`, {
    method: 'PATCH',
    token,
    body: payload,
  });
}

export function setPrimaryAddress(
  token: string,
  addressId: string,
): Promise<MemberAddressesResult> {
  return request<MemberAddressesResult>(`/me/addresses/${encodeURIComponent(addressId)}/primary`, {
    method: 'PATCH',
    token,
  });
}

export function deleteAddress(token: string, addressId: string): Promise<MemberAddressesResult> {
  return request<MemberAddressesResult>(`/me/addresses/${encodeURIComponent(addressId)}`, {
    method: 'DELETE',
    token,
  });
}

export function fetchVouchers(token: string): Promise<MemberVouchersResult> {
  return request<MemberVouchersResult>('/me/vouchers', { token });
}

export function fetchPoints(token: string): Promise<MemberPointsResult> {
  return request<MemberPointsResult>('/me/points', { token });
}

export function redeemPoints(token: string, rewardId: string): Promise<RedeemPointsResult> {
  return request<RedeemPointsResult>('/me/points/redeem', {
    method: 'POST',
    token,
    body: { reward_id: rewardId },
  });
}

export function fetchReceipts(token: string): Promise<ReceiptsResult> {
  return request<ReceiptsResult>('/receipts', { token });
}

export function fetchBranches(token: string): Promise<BranchesResult> {
  return request<BranchesResult>('/branches', { token });
}

export function fetchPublicBranches(): Promise<BranchesResult> {
  return request<BranchesResult>('/branches', { suppressUnauthorized: true });
}

export function fetchBranchCatalog(
  token: string,
  branchId: string,
): Promise<ApiBranchCatalogResult> {
  return request<ApiBranchCatalogResult>(`/branches/${encodeURIComponent(branchId)}/products`, {
    token,
  });
}

export function fetchPublicBranchCatalog(branchId: string): Promise<ApiBranchCatalogResult> {
  return request<ApiBranchCatalogResult>(`/branches/${encodeURIComponent(branchId)}/products`, {
    suppressUnauthorized: true,
  });
}

export function fetchPromotions(token: string, branchId: string): Promise<ApiPromotionsResult> {
  return request<ApiPromotionsResult>(`/promotions?branch_id=${encodeURIComponent(branchId)}`, {
    token,
  });
}

export async function fetchPublicPromotions(branchId: string): Promise<ApiPromotionsResult> {
  try {
    return await request<ApiPromotionsResult>(
      `/branches/${encodeURIComponent(branchId)}/promotions`,
      { suppressUnauthorized: true },
    );
  } catch (cause) {
    if (cause instanceof ApiError && cause.status === 404) {
      return request<ApiPromotionsResult>(`/promotions?branch_id=${encodeURIComponent(branchId)}`, {
        suppressUnauthorized: true,
      });
    }
    throw cause;
  }
}

export function fetchCart(token: string): Promise<CartResult> {
  return request<CartResult>('/cart', { token });
}

export function saveCart(
  token: string,
  items: CartItemPayload[],
  branchId?: string | null,
): Promise<CartResult> {
  return request<CartResult>('/cart', {
    method: 'PUT',
    body: branchId ? { items, branch_id: branchId } : { items },
    token,
  });
}

export function createOrder(
  token: string,
  payload: CreateOrderPayload,
  idempotencyKey: string,
): Promise<CreateOrderResult> {
  return request<CreateOrderResult>('/orders', {
    method: 'POST',
    body: payload,
    token,
    idempotencyKey,
  });
}

export interface ApiPublicBanner {
  id: string;
  title: string;
  subtitle: string;
  badge: string;
  image_url: string;
  target_path: string;
  starts_at: string;
  ends_at: string;
  sort_order: number;
}

export function fetchPublicBanners(): Promise<{ banners: ApiPublicBanner[] }> {
  return request<{ banners: ApiPublicBanner[] }>('/banners', {
    suppressUnauthorized: true,
  });
}

export function fetchStorefrontSettings(): Promise<{ ticker_text: string }> {
  return request<{ ticker_text: string }>('/storefront-settings', {
    suppressUnauthorized: true,
  });
}

export function claimMission(
  token: string,
  payload: { mission_id: string },
): Promise<{
  points_balance: number;
  points_added: number;
  mutation: ApiPointMutation;
}> {
  return request<{
    points_balance: number;
    points_added: number;
    mutation: ApiPointMutation;
  }>('/me/missions/claim', {
    method: 'POST',
    token,
    body: payload,
  });
}

export function simulateOrderPay(
  token: string,
  orderId: string,
): Promise<{
  order_id: string;
  payment_status: string;
  order_status: string;
  paid_at: string;
}> {
  return request<{
    order_id: string;
    payment_status: string;
    order_status: string;
    paid_at: string;
  }>(`/orders/${encodeURIComponent(orderId)}/simulate-pay`, {
    method: 'POST',
    token,
  });
}

export function cancelOrder(
  token: string,
  orderId: string,
  payload: { reason: string; note?: string },
): Promise<{
  order: ApiOrder;
  member_points_balance: number;
  idempotent_replay: boolean;
}> {
  return request<{
    order: ApiOrder;
    member_points_balance: number;
    idempotent_replay: boolean;
  }>(`/orders/${encodeURIComponent(orderId)}/cancel`, {
    method: 'POST',
    token,
    body: payload.note?.trim()
      ? { reason: payload.reason, note: payload.note.trim() }
      : { reason: payload.reason },
  });
}

export function reviewOrder(
  token: string,
  orderId: string,
  payload: { rating: number; comment?: string },
): Promise<{
  order_id: string;
  review: ApiOrderReview;
}> {
  return request<{
    order_id: string;
    review: ApiOrderReview;
  }>(`/orders/${encodeURIComponent(orderId)}/review`, {
    method: 'POST',
    token,
    body: { rating: payload.rating, comment: payload.comment?.trim() ?? '' },
  });
}

export function fetchProductBySlug(
  token: string,
  slug: string,
  branchId?: string,
): Promise<ApiProductDetailResult> {
  const query = branchId ? `?branch_id=${encodeURIComponent(branchId)}` : '';
  return request<ApiProductDetailResult>(`/products/${encodeURIComponent(slug)}${query}`, {
    token,
  });
}

export function fetchPublicProductBySlug(
  slug: string,
  branchId?: string,
): Promise<ApiProductDetailResult> {
  const query = branchId ? `?branch_id=${encodeURIComponent(branchId)}` : '';
  return request<ApiProductDetailResult>(`/products/${encodeURIComponent(slug)}${query}`, {
    suppressUnauthorized: true,
  });
}

export function fetchCourierOrders(token: string, limit = 50): Promise<CourierOrdersResult> {
  return request<CourierOrdersResult>(`/courier/orders?limit=${limit}`, { token });
}

export function updateCourierOrderStatus(
  token: string,
  orderId: string,
  status: 'delivering' | 'completed',
  note?: string,
  deliveryProofUrl?: string,
): Promise<CourierStatusUpdateResult> {
  const payload: {
    status: 'delivering' | 'completed';
    note?: string;
    delivery_proof_url?: string;
  } = { status };
  if (note?.trim()) {
    payload.note = note.trim();
  }
  if (deliveryProofUrl?.trim()) {
    payload.delivery_proof_url = deliveryProofUrl.trim();
  }
  return request<CourierStatusUpdateResult>(
    `/courier/orders/${encodeURIComponent(orderId)}/status`,
    {
      method: 'PATCH',
      token,
      body: payload,
    },
  );
}

export interface ApiRoutineItem {
  id: string;
  product_id: string;
  sku: string;
  name: string;
  category: string;
  unit: string;
  image_url: string;
  default_qty: number;
  notes: string | null;
  is_favorite: boolean;
  order_count: number;
  last_ordered_at: string;
  base_price: number | null;
  promo_price: number | null;
  effective_price: number | null;
  stock_qty: number;
  is_available: boolean;
}

export function fetchRoutineItems(
  token: string,
  branchId?: string,
): Promise<{ items: ApiRoutineItem[] }> {
  const qs = branchId ? `?branchId=${encodeURIComponent(branchId)}` : '';
  return request<{ items: ApiRoutineItem[] }>(`/me/routine-items${qs}`, { token });
}

export function createRoutineItem(
  token: string,
  payload: {
    product_id: string;
    default_qty?: number;
    notes?: string | null;
    is_favorite?: boolean;
  },
): Promise<{ item: ApiRoutineItem }> {
  return request<{ item: ApiRoutineItem }>('/me/routine-items', {
    method: 'POST',
    token,
    body: payload,
  });
}

export function updateRoutineItem(
  token: string,
  itemId: string,
  payload: {
    default_qty?: number;
    notes?: string | null;
    is_favorite?: boolean;
  },
): Promise<{ item: ApiRoutineItem }> {
  return request<{ item: ApiRoutineItem }>(`/me/routine-items/${encodeURIComponent(itemId)}`, {
    method: 'PATCH',
    token,
    body: payload,
  });
}

export function deleteRoutineItem(token: string, itemId: string): Promise<{ deleted: true }> {
  return request<{ deleted: true }>(`/me/routine-items/${encodeURIComponent(itemId)}`, {
    method: 'DELETE',
    token,
  });
}

export interface ApiAdminOrder {
  id: string;
  order_number: string;
  courier_id: string | null;
  courier_name: string | null;
  customer_name: string;
  customer_phone_masked: string;
  fulfillment_type: 'delivery' | 'pickup';
  delivery_address: string | null;
  delivery_slot: string;
  delivery_schedule_type: string;
  delivery_custom_time: string | null;
  subtotal: number;
  discount_amount: number;
  shipping_fee: number;
  grand_total: number;
  payment_method: string;
  payment_status: string;
  order_status: string;
  delivery_proof_url?: string | null;
  created_at: string;
  items: Array<{
    product_id: string;
    name: string;
    qty: number;
    unit_price: number;
    notes: string | null;
  }>;
}

export interface ApiAdminInventoryItem {
  product_id: string;
  sku: string;
  name: string;
  unit: string;
  base_price: number;
  promo_price: number | null;
  stock_qty: number;
  is_available: boolean;
}

export interface ApiAdminCourier {
  id: string;
  full_name: string;
  phone_masked: string;
}

export interface ApiBranchOnlineStatus {
  branch_id: string;
  branch_code: string;
  branch_name: string;
  is_online_open: boolean;
}

export interface ApiCsvReportResult {
  filename: string;
  csv: string;
  summary: {
    total_orders: number;
    completed_orders?: number;
    gross_revenue: number;
  };
}

export function fetchAdminOrders(token: string, limit = 50): Promise<{ orders: ApiAdminOrder[] }> {
  return request<{ orders: ApiAdminOrder[] }>(`/admin/orders?limit=${limit}`, { token });
}

export function updateAdminOrderStatus(
  token: string,
  orderId: string,
  status: 'preparing' | 'delivering' | 'ready_pickup' | 'completed' | 'cancelled',
  note?: string,
): Promise<{ order: ApiAdminOrder }> {
  return request<{ order: ApiAdminOrder }>(`/admin/orders/${encodeURIComponent(orderId)}/status`, {
    method: 'PATCH',
    token,
    body: note?.trim() ? { status, note: note.trim() } : { status },
  });
}

export function fetchAdminInventory(token: string): Promise<{ items: ApiAdminInventoryItem[] }> {
  return request<{ items: ApiAdminInventoryItem[] }>('/admin/inventory', { token });
}

export function updateAdminInventory(
  token: string,
  productId: string,
  payload: { stock_qty?: number; is_available?: boolean },
): Promise<{ item: ApiAdminInventoryItem }> {
  return request<{ item: ApiAdminInventoryItem }>(
    `/admin/inventory/${encodeURIComponent(productId)}`,
    {
      method: 'PATCH',
      token,
      body: payload,
    },
  );
}

export function fetchAdminCouriers(token: string): Promise<{ couriers: ApiAdminCourier[] }> {
  return request<{ couriers: ApiAdminCourier[] }>('/admin/couriers', { token });
}

/* ==========================================================================
 * Chat In-App (/v1/chats & /v1/admin/chats)
 * ========================================================================== */

export interface ApiChatOrderContext {
  id: string;
  orderNumber: string;
  orderStatus: string;
  grandTotal: number;
}

export interface ApiChatThread {
  id: string;
  customerId: string;
  customerName: string;
  customerPhone: string;
  branchId: string;
  branchName: string;
  branchHours: string;
  orderId: string | null;
  orderContext: ApiChatOrderContext | null;
  lastMessageBody: string | null;
  lastMessageRole: 'customer' | 'branch_admin' | null;
  lastMessageAt: string;
  unreadCount: number;
  createdAt: string;
}

export interface ApiChatMessage {
  id: string;
  threadId: string;
  senderRole: 'customer' | 'branch_admin';
  senderId: string;
  body: string;
  readAt: string | null;
  createdAt: string;
}

export function fetchCustomerChats(
  token: string,
): Promise<{ threads: ApiChatThread[]; totalUnread: number }> {
  return request<{ threads: ApiChatThread[]; totalUnread: number }>('/chats', { token });
}

export function openCustomerChat(
  token: string,
  payload: { branchId: string; orderId?: string | null },
): Promise<{ thread: ApiChatThread }> {
  return request<{ thread: ApiChatThread }>('/chats', {
    method: 'POST',
    token,
    body: payload.orderId
      ? { branchId: payload.branchId, orderId: payload.orderId }
      : { branchId: payload.branchId },
  });
}

export function fetchCustomerChatMessages(
  token: string,
  threadId: string,
): Promise<{ thread: ApiChatThread; messages: ApiChatMessage[] }> {
  return request<{ thread: ApiChatThread; messages: ApiChatMessage[] }>(
    `/chats/${encodeURIComponent(threadId)}/messages`,
    { token },
  );
}

export function sendCustomerChatMessage(
  token: string,
  threadId: string,
  body: string,
): Promise<{ message: ApiChatMessage }> {
  return request<{ message: ApiChatMessage }>(`/chats/${encodeURIComponent(threadId)}/messages`, {
    method: 'POST',
    token,
    body: { body },
  });
}

export function fetchAdminChats(
  token: string,
): Promise<{ threads: ApiChatThread[]; totalUnread: number }> {
  return request<{ threads: ApiChatThread[]; totalUnread: number }>('/admin/chats', { token });
}

export function fetchAdminChatMessages(
  token: string,
  threadId: string,
): Promise<{ thread: ApiChatThread; messages: ApiChatMessage[] }> {
  return request<{ thread: ApiChatThread; messages: ApiChatMessage[] }>(
    `/admin/chats/${encodeURIComponent(threadId)}/messages`,
    { token },
  );
}

export function sendAdminChatMessage(
  token: string,
  threadId: string,
  body: string,
): Promise<{ message: ApiChatMessage }> {
  return request<{ message: ApiChatMessage }>(
    `/admin/chats/${encodeURIComponent(threadId)}/messages`,
    {
      method: 'POST',
      token,
      body: { body },
    },
  );
}

export function assignAdminOrderCourier(
  token: string,
  orderId: string,
  courierId: string,
): Promise<{ order_id: string; courier_id: string; courier_name: string }> {
  return request<{ order_id: string; courier_id: string; courier_name: string }>(
    `/admin/orders/${encodeURIComponent(orderId)}/courier`,
    {
      method: 'PATCH',
      token,
      body: { courier_id: courierId },
    },
  );
}

export function fetchAdminBranchStatus(token: string): Promise<{ branch: ApiBranchOnlineStatus }> {
  return request<{ branch: ApiBranchOnlineStatus }>('/admin/branch-status', { token });
}

export function updateAdminBranchStatus(
  token: string,
  isOnlineOpen: boolean,
): Promise<{ branch: ApiBranchOnlineStatus }> {
  return request<{ branch: ApiBranchOnlineStatus }>('/admin/branch-status', {
    method: 'PATCH',
    token,
    body: { is_online_open: isOnlineOpen },
  });
}

export function fetchAdminDailyCsv(token: string): Promise<ApiCsvReportResult> {
  return request<ApiCsvReportResult>('/admin/reports/daily-csv', { token });
}

export interface ApiHqSalesPoint {
  label: string;
  revenue: number;
  prev: number;
  orders: number;
}

export interface ApiHqSalesSeries {
  daily: ApiHqSalesPoint[];
  weekly: ApiHqSalesPoint[];
  monthly: ApiHqSalesPoint[];
}

export interface ApiHqBranchSummary {
  branch_id: string;
  branch_code: string;
  branch_name: string;
  city: string;
  province?: string;
  address?: string;
  latitude?: number;
  longitude?: number;
  delivery_fee?: number;
  free_shipping_min?: number;
  operational_hours?: Record<string, string>;
  whatsapp?: string | null;
  is_active: boolean;
  is_online_open: boolean;
  out_of_stock_count: number;
  total_products: number;
  orders_count: number;
  members_count?: number;
  gross_revenue: number;
  avg_order_value?: number;
}

export interface ApiHqOverview {
  branches: ApiHqBranchSummary[];
  totals: {
    active_branches: number;
    online_open_branches: number;
    total_orders: number;
    total_members?: number;
    gross_revenue: number;
    avg_order_value?: number;
  };
  series?: ApiHqSalesSeries;
}

export interface ApiHqOrderItem {
  product_id: string;
  name: string;
  qty: number;
  unit_price: number;
  notes: string | null;
}

export interface ApiHqOrder {
  id: string;
  order_number: string;
  branch_id: string;
  branch_code: string;
  branch_name: string;
  customer_name: string;
  customer_member_code: string;
  customer_phone_masked: string;
  fulfillment_type: 'delivery' | 'pickup';
  delivery_address: string | null;
  delivery_slot: string;
  subtotal: number;
  discount_amount: number;
  shipping_fee: number;
  grand_total: number;
  points_earned: number;
  payment_method: string;
  payment_status: string;
  order_status: string;
  delivery_proof_url?: string | null;
  created_at: string;
  items: ApiHqOrderItem[];
}

export interface ApiHqBranchInventoryItem {
  product_id: string;
  sku: string;
  name: string;
  category: string;
  unit: string;
  base_price: number;
  promo_price: number | null;
  stock_qty: number;
  is_available: boolean;
}

export interface CreateHqBranchPayload {
  branch_code: string;
  name: string;
  city: string;
  province: string;
  address: string;
  latitude: number;
  longitude: number;
  delivery_fee: number;
  free_shipping_min: number;
  whatsapp?: string | null;
  operational_hours: Record<string, string>;
  is_online_open: boolean;
  catalog_source_branch_id?: string | null;
}

export interface ApiHqBanner {
  id: string;
  title: string;
  subtitle: string;
  badge: string;
  image_url: string;
  target_path: string;
  starts_at: string;
  ends_at: string;
  sort_order: number;
  is_active: boolean;
}

export interface ApiHqPromotion {
  id: string;
  branch_id: string | null;
  code: string;
  title: string;
  description: string;
  discount_type: string;
  discount_value: number;
  min_purchase: number;
  starts_at: string;
  ends_at: string;
  is_active: boolean;
}

export interface ApiHqTebusMurahItem {
  id: string;
  product_id: string;
  product_name: string;
  sku: string;
  branch_id: string | null;
  required_min_spend: number;
  special_price: number;
  is_active: boolean;
}

export interface ApiHqVoucher {
  id: string;
  code: string;
  title: string;
  description: string;
  discount_type: string;
  discount_value: number;
  min_purchase: number;
  quota: number;
  quota_used?: number;
  points_cost: number | null;
  valid_until: string;
  is_active: boolean;
}

export interface ApiHqMasterProduct {
  id: string;
  sku: string;
  barcode?: string | null;
  name: string;
  category: string;
  unit: string;
  description: string;
  image_url: string;
  is_tebus_murah: boolean;
  tebus_murah_min_spend: number | null;
  min_base_price: number;
  min_promo_price: number | null;
}

export function fetchHqOverview(token: string): Promise<ApiHqOverview> {
  return request<ApiHqOverview>('/hq/overview', { token });
}

export function createHqBranch(
  token: string,
  payload: CreateHqBranchPayload,
): Promise<{ branch: ApiHqBranchSummary }> {
  return request<{ branch: ApiHqBranchSummary }>('/hq/branches', {
    method: 'POST',
    token,
    body: payload,
  });
}

export function updateHqBranchOnlineStatus(
  token: string,
  branchId: string,
  isOnlineOpen: boolean,
): Promise<{ branch: ApiHqBranchSummary }> {
  return request<{ branch: ApiHqBranchSummary }>(
    `/hq/branches/${encodeURIComponent(branchId)}/online-status`,
    {
      method: 'PATCH',
      token,
      body: { is_online_open: isOnlineOpen },
    },
  );
}

export function fetchHqBranchInventory(
  token: string,
  branchId: string,
): Promise<{ items: ApiHqBranchInventoryItem[] }> {
  return request<{ items: ApiHqBranchInventoryItem[] }>(
    `/hq/branches/${encodeURIComponent(branchId)}/inventory`,
    { token },
  );
}

export interface ApiAvailableVoucher {
  id: string;
  code: string;
  title: string;
  description: string;
  discount_type: string;
  discount_value: number;
  min_purchase: number;
  quota: number;
  quota_used: number;
  valid_until: string;
  claimed: boolean;
}

export function fetchAvailableVouchers(
  token: string,
): Promise<{ vouchers: ApiAvailableVoucher[] }> {
  return request<{ vouchers: ApiAvailableVoucher[] }>('/me/vouchers/available', { token });
}

export function claimVoucher(token: string, code: string): Promise<{ voucher: ApiVoucher }> {
  return request<{ voucher: ApiVoucher }>('/me/vouchers/claim', {
    method: 'POST',
    token,
    body: { code },
  });
}

export function updateHqBranch(
  token: string,
  branchId: string,
  payload: {
    name: string;
    city: string;
    province: string;
    address: string;
    latitude: number;
    longitude: number;
    delivery_fee: number;
    free_shipping_min: number;
    whatsapp?: string | null;
    operational_hours?: Record<string, string>;
    is_online_open?: boolean;
    is_active?: boolean;
  },
): Promise<{ branch: ApiHqBranchSummary }> {
  return request<{ branch: ApiHqBranchSummary }>(`/hq/branches/${encodeURIComponent(branchId)}`, {
    method: 'PATCH',
    token,
    body: payload,
  });
}

export function deleteHqBranch(
  token: string,
  branchId: string,
): Promise<{ deleted: boolean; archived: boolean }> {
  return request<{ deleted: boolean; archived: boolean }>(
    `/hq/branches/${encodeURIComponent(branchId)}`,
    {
      method: 'DELETE',
      token,
    },
  );
}

export function updateHqBranchInventory(
  token: string,
  branchId: string,
  productId: string,
  payload: {
    stock_qty?: number;
    is_available?: boolean;
    base_price?: number;
    promo_price?: number | null;
  },
): Promise<{ item: ApiHqBranchInventoryItem }> {
  return request<{ item: ApiHqBranchInventoryItem }>(
    `/hq/branches/${encodeURIComponent(branchId)}/inventory/${encodeURIComponent(productId)}`,
    {
      method: 'PATCH',
      token,
      body: payload,
    },
  );
}

export function fetchHqOrders(
  token: string,
  branchId?: string,
  limit = 100,
): Promise<{ orders: ApiHqOrder[] }> {
  const params = new URLSearchParams({ limit: String(limit) });
  if (branchId) params.set('branch_id', branchId);
  return request<{ orders: ApiHqOrder[] }>(`/hq/orders?${params.toString()}`, { token });
}

export function updateHqOrderStatus(
  token: string,
  orderId: string,
  status: 'preparing' | 'delivering' | 'ready_pickup' | 'completed' | 'cancelled',
  note?: string,
): Promise<{ order: ApiHqOrder }> {
  return request<{ order: ApiHqOrder }>(`/hq/orders/${encodeURIComponent(orderId)}/status`, {
    method: 'PATCH',
    token,
    body: note?.trim() ? { status, note: note.trim() } : { status },
  });
}

export function fetchHqSettings(token: string): Promise<{ ticker_text: string }> {
  return request<{ ticker_text: string }>('/hq/settings', { token });
}

export function updateHqSettings(
  token: string,
  tickerText: string,
): Promise<{ ticker_text: string }> {
  return request<{ ticker_text: string }>('/hq/settings', {
    method: 'PATCH',
    token,
    body: { ticker_text: tickerText },
  });
}

export function fetchHqBanners(token: string): Promise<{ banners: ApiHqBanner[] }> {
  return request<{ banners: ApiHqBanner[] }>('/hq/banners', { token });
}

export function upsertHqBanner(
  token: string,
  payload: Omit<ApiHqBanner, 'id'>,
  id?: string,
): Promise<{ banner: ApiHqBanner }> {
  return request<{ banner: ApiHqBanner }>(
    id ? `/hq/banners/${encodeURIComponent(id)}` : '/hq/banners',
    {
      method: id ? 'PATCH' : 'POST',
      token,
      body: payload,
    },
  );
}

export function deleteHqBanner(token: string, id: string): Promise<{ deleted: true }> {
  return request<{ deleted: true }>(`/hq/banners/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    token,
  });
}

export function fetchHqPromotions(token: string): Promise<{ promotions: ApiHqPromotion[] }> {
  return request<{ promotions: ApiHqPromotion[] }>('/hq/promotions', { token });
}

export function upsertHqPromotion(
  token: string,
  payload: Omit<ApiHqPromotion, 'id'>,
  id?: string,
): Promise<{ promotion: ApiHqPromotion }> {
  return request<{ promotion: ApiHqPromotion }>(
    id ? `/hq/promotions/${encodeURIComponent(id)}` : '/hq/promotions',
    {
      method: id ? 'PATCH' : 'POST',
      token,
      body: payload,
    },
  );
}

export function deleteHqPromotion(token: string, id: string): Promise<{ deleted: true }> {
  return request<{ deleted: true }>(`/hq/promotions/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    token,
  });
}

export function fetchHqTebusMurah(token: string): Promise<{ items: ApiHqTebusMurahItem[] }> {
  return request<{ items: ApiHqTebusMurahItem[] }>('/hq/tebus-murah', { token });
}

export function upsertHqTebusMurah(
  token: string,
  payload: {
    product_id: string;
    branch_id: string | null;
    required_min_spend: number;
    special_price: number;
    is_active: boolean;
  },
): Promise<{ item: ApiHqTebusMurahItem }> {
  return request<{ item: ApiHqTebusMurahItem }>('/hq/tebus-murah', {
    method: 'POST',
    token,
    body: payload,
  });
}

export function deleteHqTebusMurah(token: string, id: string): Promise<{ deleted: true }> {
  return request<{ deleted: true }>(`/hq/tebus-murah/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    token,
  });
}

export function fetchHqVouchers(token: string): Promise<{ vouchers: ApiHqVoucher[] }> {
  return request<{ vouchers: ApiHqVoucher[] }>('/hq/vouchers', { token });
}

export function upsertHqVoucher(
  token: string,
  payload: Omit<ApiHqVoucher, 'id' | 'quota_used'>,
  id?: string,
): Promise<{ voucher: ApiHqVoucher }> {
  return request<{ voucher: ApiHqVoucher }>(
    id ? `/hq/vouchers/${encodeURIComponent(id)}` : '/hq/vouchers',
    {
      method: id ? 'PATCH' : 'POST',
      token,
      body: payload,
    },
  );
}

export function deleteHqVoucher(
  token: string,
  id: string,
): Promise<{ deleted: boolean; archived: boolean }> {
  return request<{ deleted: boolean; archived: boolean }>(
    `/hq/vouchers/${encodeURIComponent(id)}`,
    {
      method: 'DELETE',
      token,
    },
  );
}

export function fetchHqProducts(token: string): Promise<{ products: ApiHqMasterProduct[] }> {
  return request<{ products: ApiHqMasterProduct[] }>('/hq/products', { token });
}

export function upsertHqProduct(
  token: string,
  payload: {
    sku: string;
    barcode?: string | null;
    name: string;
    category: string;
    unit: string;
    description: string;
    image_url: string;
    is_tebus_murah: boolean;
    tebus_murah_min_spend: number | null;
    promo_price?: number | null;
    base_price?: number;
    apply_price_to_all_branches?: boolean;
  },
  id?: string,
): Promise<{ product: ApiHqMasterProduct }> {
  return request<{ product: ApiHqMasterProduct }>(
    id ? `/hq/products/${encodeURIComponent(id)}` : '/hq/products',
    {
      method: id ? 'PATCH' : 'POST',
      token,
      body: payload,
    },
  );
}

export function deleteHqProduct(
  token: string,
  id: string,
): Promise<{ deleted: boolean; archived: boolean }> {
  return request<{ deleted: boolean; archived: boolean }>(
    `/hq/products/${encodeURIComponent(id)}`,
    {
      method: 'DELETE',
      token,
    },
  );
}

export function fetchHqRevenueCsv(token: string): Promise<ApiCsvReportResult> {
  return request<ApiCsvReportResult>('/hq/reports/revenue-csv', { token });
}

export interface ApiHqStaffMember {
  id: string;
  full_name: string;
  phone_number: string;
  member_code: string;
  role: 'branch_admin' | 'courier' | 'hq_admin';
  assigned_branch_id: string | null;
  branch_name: string | null;
  branch_code: string | null;
  created_at: string;
}

export function fetchHqStaff(token: string): Promise<{ staff: ApiHqStaffMember[] }> {
  return request<{ staff: ApiHqStaffMember[] }>('/hq/staff', { token });
}

export function createHqStaff(
  token: string,
  payload: {
    full_name: string;
    phone_number: string;
    password: string;
    role: 'branch_admin' | 'courier' | 'hq_admin';
    assigned_branch_id: string | null;
  },
): Promise<{ staff: ApiHqStaffMember }> {
  return request<{ staff: ApiHqStaffMember }>('/hq/staff', {
    method: 'POST',
    token,
    body: payload,
  });
}

export function updateHqStaff(
  token: string,
  id: string,
  payload: {
    full_name: string;
    phone_number: string;
    role: 'branch_admin' | 'courier' | 'hq_admin';
    assigned_branch_id: string | null;
    new_password?: string;
  },
): Promise<{ staff: ApiHqStaffMember }> {
  return request<{ staff: ApiHqStaffMember }>(`/hq/staff/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    token,
    body: payload,
  });
}

export function deleteHqStaff(token: string, id: string): Promise<{ deleted: true }> {
  return request<{ deleted: true }>(`/hq/staff/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    token,
  });
}
