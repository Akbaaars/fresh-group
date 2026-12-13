import type { ProductCategoryCode } from './product-catalog';

export type City = string;

export interface Branch {
  id: string;
  code: string;
  city: City;
  name: string;
  area: string;
  hours: string;
  /** Jarak cabang ketika koordinat perangkat belum dibagikan. */
  distance: string;
  /** Titik koordinat cabang untuk saran lokasi terdekat (haversine). */
  lat: number;
  lng: number;
  freeShip: number;
  deliveryFee: number;
  tebusMin: number;
  address: string;
  whatsapp?: string;
  isOnlineOpen?: boolean;
}

export interface Product {
  id: string;
  sku: string;
  slug: string;
  barcode?: string;
  name: string;
  cat: string;
  catLabel: string;
  categoryCode: ProductCategoryCode;
  department: string;
  subCategory: string;
  brand: string;
  unit: string;
  description: string;
  base: number;
  price: number;
  points: number;
  stockQty?: number;
  img: string;
  jsm?: boolean;
  soldOut?: boolean;
  tebusMinSpend?: number | null;
  grosir?: { qty: number; price: number };
}

export const ROUTINE_CADENCES = [
  { id: 'weekly', label: 'Mingguan', days: 7 },
  { id: 'biweekly', label: '2 minggu', days: 14 },
  { id: 'monthly', label: 'Bulanan', days: 30 },
] as const;

export type RoutineCadence = (typeof ROUTINE_CADENCES)[number]['id'];

export interface RoutineItem {
  id?: string;
  productId: string;
  qty: number;
}

export interface RoutineList {
  id: string;
  name: string;
  cadence: RoutineCadence;
  nextDate: string;
  items: RoutineItem[];
}

export interface RoutineDraft {
  name: string;
  cadence: RoutineCadence;
  items: RoutineItem[];
}

export interface Voucher {
  code: string;
  title: string;
  description: string;
  minSpend: number;
  validUntil: string;
  kind: 'fixed' | 'percentage' | 'shipping';
  value: number;
}

export const HERO_IMAGE = '/images/fresh-store.webp';
export const LOGO_IMAGE = '/images/logo-fresh.jpg';
