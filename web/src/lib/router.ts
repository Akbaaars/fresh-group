import { useSyncExternalStore } from 'react';
import type { Role, Screen } from '../types';

export const LOGIN_PATH = '/login';
export const HOME_PATH = '/';

const ROUTE_CHANGE_EVENT = 'fresh-group:route-change';

export type ParsedRoute =
  | { kind: 'login' }
  | {
      kind: 'protected';
      role: Role;
      screen: Screen;
      productSlug?: string;
    };

export function normalizePathname(raw: string): string {
  const pathOnly = raw.split(/[?#]/, 1)[0] ?? '/';
  if (!pathOnly || pathOnly === '/') return '/';
  const collapsed = pathOnly.replace(/\/+/g, '/').replace(/\/+$/, '');
  return collapsed.startsWith('/') ? collapsed : `/${collapsed}`;
}

/**
 * Satu-satunya rute publik tanpa autentikasi adalah /login.
 */
export function isPublicPath(pathname: string): boolean {
  return normalizePathname(pathname) === LOGIN_PATH;
}

/**
 * Memastikan tujuan pengalihan pasca-login selalu berupa path internal yang aman.
 */
export function sanitizeInternalPath(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed.startsWith('/') || trimmed.startsWith('//') || /^\/[a-zA-Z]+:/.test(trimmed)) {
    return HOME_PATH;
  }
  const normalized = normalizePathname(trimmed);
  return normalized === LOGIN_PATH ? HOME_PATH : normalized;
}

export function parseAppRoute(pathname: string): ParsedRoute {
  const normalized = normalizePathname(pathname);
  if (normalized === LOGIN_PATH) {
    return { kind: 'login' };
  }
  if (normalized === '/admin' || normalized.startsWith('/admin/')) {
    return { kind: 'protected', role: 'admin', screen: 'home' };
  }
  if (normalized === '/owner' || normalized.startsWith('/owner/')) {
    return { kind: 'protected', role: 'owner', screen: 'home' };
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
  if (normalized === '/akun') {
    return { kind: 'protected', role: 'customer', screen: 'account' };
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
    return {
      kind: 'protected',
      role: 'customer',
      screen: 'belanja',
      productSlug: decoded.trim() || undefined,
    };
  }
  return { kind: 'protected', role: 'customer', screen: 'home' };
}

export function pathForView(role: Role, screen: Screen): string {
  if (role === 'admin') return '/admin';
  if (role === 'owner') return '/owner';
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
