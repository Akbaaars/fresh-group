import { clearSession } from './session';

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

export interface ApiOrderItem {
  product_id: string;
  name: string;
  qty: number;
  unit_price: number;
  notes: string | null;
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
}

function errorMessageOf(body: unknown): string {
  if (typeof body !== 'object' || body === null) return 'Permintaan belum dapat diproses.';
  const message = (body as { message?: unknown }).message;
  if (typeof message === 'string') return message;
  return 'Permintaan belum dapat diproses.';
}

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const headers: Record<string, string> = { Accept: 'application/json' };
  if (options.body !== undefined) headers['Content-Type'] = 'application/json';
  if (options.token) headers.Authorization = `Bearer ${options.token}`;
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
    if (response.status === 401 && !path.startsWith('/auth/')) {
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
  phoneNumber: string,
  password: string,
): Promise<AuthSessionResult> {
  return request<AuthSessionResult>('/auth/login', {
    method: 'POST',
    body: { phoneNumber, password },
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
  return request<MemberAddressesResult>(
    `/me/addresses/${encodeURIComponent(addressId)}/primary`,
    { method: 'PATCH', token },
  );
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

export function fetchBranchCatalog(
  token: string,
  branchId: string,
): Promise<ApiBranchCatalogResult> {
  return request<ApiBranchCatalogResult>(`/branches/${encodeURIComponent(branchId)}/products`, {
    token,
  });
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

export function fetchCourierOrders(token: string, limit = 50): Promise<CourierOrdersResult> {
  return request<CourierOrdersResult>(`/courier/orders?limit=${limit}`, { token });
}

export function updateCourierOrderStatus(
  token: string,
  orderId: string,
  status: 'delivering' | 'completed',
  note?: string,
): Promise<CourierStatusUpdateResult> {
  return request<CourierStatusUpdateResult>(
    `/courier/orders/${encodeURIComponent(orderId)}/status`,
    {
      method: 'PATCH',
      token,
      body: note?.trim() ? { status, note: note.trim() } : { status },
    },
  );
}
