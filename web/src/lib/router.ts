import { useSyncExternalStore } from 'react';
import type { Role, Screen } from '../types';

export const LOGIN_PATH = '/login';
export const CMS_LOGIN_PATH = '/cms/login';
export const HOME_PATH = '/';

const ROUTE_CHANGE_EVENT = 'fresh-group:route-change';

export type AccountSubSheet =
  | 'profile'
  | 'address'
  | 'points'
  | 'missions'
  | 'vouchers'
  | 'member'
  | 'help'
  | 'settings'
  | 'membership'
  | 'stores';

export type UtilitySubSheet = 'scan' | 'favorites' | 'notices';

export type ParsedRoute =
  | { kind: 'login' }
  | { kind: 'cms-login' }
  | {
      kind: 'protected';
      role: Role;
      screen: Screen;
      productSlug?: string;
      orderId?: string;
      chatThreadId?: string;
      cmsTab?: string;
      accountSheet?: AccountSubSheet;
      utilitySheet?: UtilitySubSheet;
    };

export function normalizePathname(raw: string): string {
  const pathOnly = raw.split(/[?#]/, 1)[0] ?? '/';
  if (!pathOnly || pathOnly === '/') return '/';
  const collapsed = pathOnly.replace(/\/+/g, '/').replace(/\/+$/, '');
  return collapsed.startsWith('/') ? collapsed : `/${collapsed}`;
}

export function isCmsLoginPath(pathname: string): boolean {
  const normalized = normalizePathname(pathname);
  return (
    normalized === CMS_LOGIN_PATH ||
    normalized === '/admin/login' ||
    normalized === '/hq/login' ||
    normalized === '/kurir/login'
  );
}

export function isCmsPath(pathname: string): boolean {
  const normalized = normalizePathname(pathname);
  return (
    normalized === '/cms' ||
    normalized.startsWith('/cms/') ||
    normalized === '/admin' ||
    normalized.startsWith('/admin/') ||
    normalized === '/hq' ||
    normalized.startsWith('/hq/')
  );
}

export function isPublicPath(pathname: string): boolean {
  const normalized = normalizePathname(pathname);
  return normalized === LOGIN_PATH || isCmsLoginPath(normalized);
}

export function sanitizeInternalPath(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed.startsWith('/') || trimmed.startsWith('//') || /^\/[a-zA-Z]+:/.test(trimmed)) {
    return HOME_PATH;
  }
  const normalized = normalizePathname(trimmed);
  return isPublicPath(normalized) ? HOME_PATH : normalized;
}

export function productSlugOf(product: { name: string }): string {
  return product.name
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function productPathFor(product: { name: string; slug?: string; sku?: string }): string {
  const slug =
    product.slug?.trim() || productSlugOf(product) || product.sku?.toLowerCase() || 'produk';
  return `/product/${encodeURIComponent(slug)}`;
}

export function parseAppRoute(pathname: string): ParsedRoute {
  const normalized = normalizePathname(pathname);
  if (normalized === LOGIN_PATH) {
    return { kind: 'login' };
  }
  if (isCmsLoginPath(normalized)) {
    return { kind: 'cms-login' };
  }
  if (normalized === '/cms' || normalized.startsWith('/cms/')) {
    const tab = normalized.slice('/cms'.length).replace(/^\/+/, '').split('/', 1)[0];
    return { kind: 'protected', role: 'hq', screen: 'home', cmsTab: tab || undefined };
  }
  if (normalized === '/admin' || normalized.startsWith('/admin/')) {
    return { kind: 'protected', role: 'admin', screen: 'home' };
  }
  if (normalized === '/hq' || normalized.startsWith('/hq/')) {
    const tab = normalized.slice('/hq'.length).replace(/^\/+/, '').split('/', 1)[0];
    return { kind: 'protected', role: 'hq', screen: 'home', cmsTab: tab || undefined };
  }
  if (normalized === '/kurir' || normalized.startsWith('/kurir/')) {
    return { kind: 'protected', role: 'courier', screen: 'home' };
  }
  if (normalized === '/scan') {
    return { kind: 'protected', role: 'customer', screen: 'home', utilitySheet: 'scan' };
  }
  if (normalized === '/favorit') {
    return { kind: 'protected', role: 'customer', screen: 'home', utilitySheet: 'favorites' };
  }
  if (normalized === '/notifikasi') {
    return { kind: 'protected', role: 'customer', screen: 'home', utilitySheet: 'notices' };
  }
  if (normalized === '/belanja') {
    return { kind: 'protected', role: 'customer', screen: 'belanja' };
  }
  if (normalized === '/promo') {
    return { kind: 'protected', role: 'customer', screen: 'promo' };
  }
  if (normalized === '/pesanan') {
    return { kind: 'protected', role: 'customer', screen: 'orders' };
  }
  if (normalized.startsWith('/pesanan/')) {
    const rawId = normalized.slice('/pesanan/'.length).split('/', 1)[0] ?? '';
    const orderId = rawId.trim();
    return {
      kind: 'protected',
      role: 'customer',
      screen: 'orders',
      orderId: orderId || undefined,
    };
  }
  if (normalized === '/akun') {
    return { kind: 'protected', role: 'customer', screen: 'account' };
  }
  const accountSubMap: Record<string, AccountSubSheet> = {
    '/akun/profil': 'profile',
    '/akun/alamat': 'address',
    '/akun/poin': 'points',
    '/akun/misi': 'missions',
    '/akun/voucher': 'vouchers',
    '/akun/member': 'member',
    '/akun/bantuan': 'help',
    '/akun/pengaturan': 'settings',
    '/akun/tier': 'membership',
    '/akun/gerai': 'stores',
  };
  const matchedAccountSheet = accountSubMap[normalized];
  if (matchedAccountSheet) {
    return {
      kind: 'protected',
      role: 'customer',
      screen: 'account',
      accountSheet: matchedAccountSheet,
    };
  }
  if (normalized === '/chat') {
    return { kind: 'protected', role: 'customer', screen: 'chat' };
  }
  if (normalized.startsWith('/chat/')) {
    const rawId = normalized.slice('/chat/'.length).split('/', 1)[0] ?? '';
    const threadId = rawId.trim();
    return {
      kind: 'protected',
      role: 'customer',
      screen: 'chat',
      chatThreadId: threadId || undefined,
    };
  }
  if (normalized === '/search') {
    return { kind: 'protected', role: 'customer', screen: 'search' };
  }
  if (normalized === '/cart' || normalized === '/checkout') {
    return { kind: 'protected', role: 'customer', screen: 'checkout' };
  }
  if (normalized.startsWith('/product/')) {
    const rawSlug = normalized.slice('/product/'.length).split('/', 1)[0] ?? '';
    let decoded: string;
    try {
      decoded = decodeURIComponent(rawSlug);
    } catch {
      decoded = rawSlug;
    }
    const slug = decoded.trim();
    if (slug) {
      return {
        kind: 'protected',
        role: 'customer',
        screen: 'product',
        productSlug: slug,
      };
    }
    return { kind: 'protected', role: 'customer', screen: 'belanja' };
  }
  return { kind: 'protected', role: 'customer', screen: 'home' };
}

export function pathForUtilitySheet(sheet: UtilitySubSheet): string {
  switch (sheet) {
    case 'scan':
      return '/scan';
    case 'favorites':
      return '/favorit';
    case 'notices':
      return '/notifikasi';
  }
}

export function pathForOrderDetail(orderId: string): string {
  return `/pesanan/${encodeURIComponent(orderId)}`;
}

export function pathForChatThread(threadId?: string | null): string {
  return threadId ? `/chat/${encodeURIComponent(threadId)}` : '/chat';
}

export function pathForCmsTab(tab: string): string {
  return `/cms/${encodeURIComponent(tab)}`;
}

export function pathForAccountSheet(sheet: AccountSubSheet): string {
  switch (sheet) {
    case 'profile':
      return '/akun/profil';
    case 'address':
      return '/akun/alamat';
    case 'points':
      return '/akun/poin';
    case 'missions':
      return '/akun/misi';
    case 'vouchers':
      return '/akun/voucher';
    case 'member':
      return '/akun/member';
    case 'help':
      return '/akun/bantuan';
    case 'settings':
      return '/akun/pengaturan';
    case 'membership':
      return '/akun/tier';
    case 'stores':
      return '/akun/gerai';
  }
}

export function isKnownCustomerPath(pathname: string): boolean {
  const normalized = normalizePathname(pathname);
  if (normalized === HOME_PATH) return true;
  if (
    normalized === '/belanja' ||
    normalized === '/promo' ||
    normalized === '/pesanan' ||
    normalized.startsWith('/pesanan/') ||
    normalized === '/akun' ||
    normalized === '/search' ||
    normalized === '/cart' ||
    normalized === '/checkout' ||
    normalized === '/scan' ||
    normalized === '/favorit' ||
    normalized === '/notifikasi' ||
    normalized === '/chat' ||
    normalized.startsWith('/chat/') ||
    normalized.startsWith('/product/')
  ) {
    return true;
  }
  const parsed = parseAppRoute(normalized);
  return parsed.kind === 'protected' && parsed.role === 'customer' && Boolean(parsed.accountSheet);
}

export function pathForView(role: Role, screen: Screen): string {
  if (role === 'admin') return '/admin';
  if (role === 'hq') return '/hq';
  if (role === 'courier') return '/kurir';
  switch (screen) {
    case 'home':
      return '/';
    case 'belanja':
      return '/belanja';
    case 'promo':
      return '/promo';
    case 'orders':
      return '/pesanan';
    case 'account':
      return '/akun';
    case 'search':
      return '/search';
    case 'checkout':
      return '/checkout';
    case 'chat':
      return '/chat';
    case 'product':
      return '/belanja';
    default:
      return '/';
  }
}

export function getCurrentPathname(): string {
  if (typeof window === 'undefined') return LOGIN_PATH;
  return normalizePathname(window.location.pathname);
}

export function navigatePath(target: string, options: { replace?: boolean } = {}): void {
  if (typeof window === 'undefined') return;
  const normalized = normalizePathname(target);
  const current = normalizePathname(window.location.pathname);
  if (current === normalized && !window.location.search) {
    return;
  }
  if (options.replace) {
    window.history.replaceState(null, '', normalized);
  } else {
    window.history.pushState(null, '', normalized);
  }
  window.dispatchEvent(new Event(ROUTE_CHANGE_EVENT));
}

function subscribeRoute(callback: () => void): () => void {
  window.addEventListener('popstate', callback);
  window.addEventListener(ROUTE_CHANGE_EVENT, callback);
  return () => {
    window.removeEventListener('popstate', callback);
    window.removeEventListener(ROUTE_CHANGE_EVENT, callback);
  };
}

export function usePathname(): string {
  return useSyncExternalStore(subscribeRoute, getCurrentPathname, () => LOGIN_PATH);
}
