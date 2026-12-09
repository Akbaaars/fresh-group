import type { ProductCategoryCode } from '../data/product-catalog';

/**
 * Peta path terpusat untuk 15 aset visual baru Fresh Swalayan.
 * Seluruh nama file dan ekstensi (.webp) telah diverifikasi langsung terhadap
 * web/public/assets/auth/ (8 file) dan web/public/assets/categories/ (7 file).
 */
export const AUTH_ASSETS = {
  heroDelivery: '/assets/auth/auth-hero-delivery.webp',
  heroBasket: '/assets/auth/auth-hero-basket.webp',
  heroRewards: '/assets/auth/auth-hero-rewards.webp',
  iconUserLock: '/assets/auth/auth-icon-user-lock.webp',
  iconPadlock: '/assets/auth/auth-icon-padlock.webp',
  storefrontHeader: '/assets/auth/auth-storefront-header.webp',
  unregisteredPhone: '/assets/auth/auth-unregistered-phone.webp',
  welcomeStaffGreeting: '/assets/auth/welcome-staff-greeting.webp',
} as const;

export const CATEGORY_ASSETS: Record<ProductCategoryCode, string> = {
  'CAT-01': '/assets/categories/cat-sembako.webp',
  'CAT-02': '/assets/categories/cat-makanan.webp',
  'CAT-03': '/assets/categories/cat-susu-minum.webp',
  'CAT-04': '/assets/categories/cat-buah-segar.webp',
  'CAT-05': '/assets/categories/cat-sayuran.webp',
  'CAT-06': '/assets/categories/cat-perawatan-diri.webp',
  'CAT-07': '/assets/categories/cat-rumah-tangga.webp',
} as const;
