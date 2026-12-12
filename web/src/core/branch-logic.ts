import { z } from 'zod';
import type { Branch, Product } from '../data/seed';
import type { Coordinates } from '../lib/geo';
import type { StockState } from '../lib/stock';

export type OfficialCity = 'Palembang' | 'Jambi' | 'Tangerang';

export type OfficialBranchCode =
  | 'FG-PLG-01'
  | 'FG-PLG-02'
  | 'FG-PLG-03'
  | 'FG-PLG-04'
  | 'FG-JMB-01'
  | 'FG-JMB-02'
  | 'FG-JMB-03'
  | 'FG-JMB-04'
  | 'FG-TNG-01';

export interface OfficialBranchSpec {
  id: string;
  branchCode: OfficialBranchCode;
  city: OfficialCity;
  name: string;
  area: string;
  address: string;
  openHour: string;
  closeHour: string;
  openMinute: number;
  closeMinute: number;
  whatsapp?: string;
  coordinates: Coordinates;
  freeShippingThreshold: number;
  deliveryFee: number;
  tebusMurahThreshold: number;
  isDefault?: boolean;
}

export const OFFICIAL_CITIES: readonly OfficialCity[] = ['Palembang', 'Jambi', 'Tangerang'];

export const DEFAULT_BRANCH_CODE: OfficialBranchCode = 'FG-JMB-01';

export const OFFICIAL_BRANCHES: readonly OfficialBranchSpec[] = [
  {
    id: 'br-jmb-01',
    branchCode: 'FG-JMB-01',
    city: 'Jambi',
    name: 'Fresh One Mayang',
    area: 'Simpang III Sipin',
    address: 'Jl. Ir. H. Juanda, Simpang III Sipin, Kec. Kota Baru, Kota Jambi 36129',
    openHour: '08.00',
    closeHour: '21.00',
    openMinute: 8 * 60,
    closeMinute: 21 * 60,
    coordinates: { lat: -1.6109, lng: 103.5741 },
    freeShippingThreshold: 75000,
    deliveryFee: 8000,
    tebusMurahThreshold: 50000,
    isDefault: true,
  },
  {
    id: 'br-jmb-02',
    branchCode: 'FG-JMB-02',
    city: 'Jambi',
    name: 'Fresh Mart Tugujuang',
    area: 'Telanaipura',
    address: 'Kawasan Tugu Juang, Kec. Telanaipura, Kota Jambi, Jambi',
    openHour: '08.00',
    closeHour: '21.00',
    openMinute: 8 * 60,
    closeMinute: 21 * 60,
    coordinates: { lat: -1.6065, lng: 103.5815 },
    freeShippingThreshold: 75000,
    deliveryFee: 8000,
    tebusMurahThreshold: 50000,
  },
  {
    id: 'br-jmb-03',
    branchCode: 'FG-JMB-03',
    city: 'Jambi',
    name: 'Fresh Talang Bakung',
    area: 'Paal Merah',
    address: 'Kawasan Talang Bakung, Kec. Paal Merah, Kota Jambi, Jambi',
    openHour: '08.00',
    closeHour: '21.00',
    openMinute: 8 * 60,
    closeMinute: 21 * 60,
    coordinates: { lat: -1.6392, lng: 103.5948 },
    freeShippingThreshold: 75000,
    deliveryFee: 8000,
    tebusMurahThreshold: 50000,
  },
  {
    id: 'br-jmb-04',
    branchCode: 'FG-JMB-04',
    city: 'Jambi',
    name: 'Fresh Selincah',
    area: 'Sentot Ali Basya',
    address: 'Jl. Sentot Ali Basya, Payo Selincah, Kec. Jambi Tim., Kota Jambi 36135',
    openHour: '08.00',
    closeHour: '21.00',
    openMinute: 8 * 60,
    closeMinute: 21 * 60,
    coordinates: { lat: -1.6039, lng: 103.6302 },
    freeShippingThreshold: 75000,
    deliveryFee: 8000,
    tebusMurahThreshold: 50000,
  },
  {
    id: 'br-plg-01',
    branchCode: 'FG-PLG-01',
    city: 'Palembang',
    name: 'Fresh Ulu Palembang',
    area: '7 Ulu',
    address:
      'Jl. Jenderal Ahmad Yani, 7 Ulu, Kec. Seberang Ulu I, Kota Palembang, Sumatera Selatan 30111',
    openHour: '09.00',
    closeHour: '21.00',
    openMinute: 9 * 60,
    closeMinute: 21 * 60,
    whatsapp: '0852-8368-5588',
    coordinates: { lat: -3.0083, lng: 104.7552 },
    freeShippingThreshold: 85000,
    deliveryFee: 10000,
    tebusMurahThreshold: 50000,
  },
  {
    id: 'br-plg-02',
    branchCode: 'FG-PLG-02',
    city: 'Palembang',
    name: 'Fresh Sekip',
    area: 'Sekip',
    address: 'Kawasan Sekip, Kota Palembang, Sumatera Selatan',
    openHour: '08.00',
    closeHour: '21.00',
    openMinute: 8 * 60,
    closeMinute: 21 * 60,
    coordinates: { lat: -2.978, lng: 104.744 },
    freeShippingThreshold: 85000,
    deliveryFee: 10000,
    tebusMurahThreshold: 50000,
  },
  {
    id: 'br-plg-03',
    branchCode: 'FG-PLG-03',
    city: 'Palembang',
    name: 'Fresh Sukabangun',
    area: 'Sukarami',
    address: 'Kawasan Sukabangun, Kec. Sukarami, Kota Palembang, Sumatera Selatan',
    openHour: '08.00',
    closeHour: '21.00',
    openMinute: 8 * 60,
    closeMinute: 21 * 60,
    coordinates: { lat: -2.945, lng: 104.735 },
    freeShippingThreshold: 85000,
    deliveryFee: 10000,
    tebusMurahThreshold: 50000,
  },
  {
    id: 'br-plg-04',
    branchCode: 'FG-PLG-04',
    city: 'Palembang',
    name: 'Fresh Talker (Talang Keramat)',
    area: 'Talang Keramat',
    address: 'Kawasan Talang Keramat, Palembang, Sumatera Selatan',
    openHour: '08.00',
    closeHour: '21.00',
    openMinute: 8 * 60,
    closeMinute: 21 * 60,
    coordinates: { lat: -3.02, lng: 104.78 },
    freeShippingThreshold: 85000,
    deliveryFee: 10000,
    tebusMurahThreshold: 50000,
  },
  {
    id: 'br-tng-01',
    branchCode: 'FG-TNG-01',
    city: 'Tangerang',
    name: 'Fresh Jatiuwung',
    area: 'Cibodas',
    address:
      'Jl. Gatot Subroto, RT.001/RW.003, Jatiuwung, Kec. Cibodas, Kota Tangerang, Banten 15237',
    openHour: '08.00',
    closeHour: '21.30',
    openMinute: 8 * 60,
    closeMinute: 21 * 60 + 30,
    whatsapp: '0813-6732-2112',
    coordinates: { lat: -6.1548, lng: 106.5825 },
    freeShippingThreshold: 80000,
    deliveryFee: 9000,
    tebusMurahThreshold: 50000,
  },
];

export const OFFICIAL_BRANCH_META: Record<OfficialBranchCode, OfficialBranchSpec> = {
  'FG-JMB-01': OFFICIAL_BRANCHES[0]!,
  'FG-JMB-02': OFFICIAL_BRANCHES[1]!,
  'FG-JMB-03': OFFICIAL_BRANCHES[2]!,
  'FG-JMB-04': OFFICIAL_BRANCHES[3]!,
  'FG-PLG-01': OFFICIAL_BRANCHES[4]!,
  'FG-PLG-02': OFFICIAL_BRANCHES[5]!,
  'FG-PLG-03': OFFICIAL_BRANCHES[6]!,
  'FG-PLG-04': OFFICIAL_BRANCHES[7]!,
  'FG-TNG-01': OFFICIAL_BRANCHES[8]!,
};

const CITY_CENTER_COORDINATES: Record<OfficialCity, Coordinates> = {
  Jambi: { lat: -1.6101, lng: 103.6131 },
  Palembang: { lat: -2.9761, lng: 104.7754 },
  Tangerang: { lat: -6.1702, lng: 106.6403 },
};

const ID_TO_CODE: Record<string, OfficialBranchCode> = {
  'br-jmb-01': 'FG-JMB-01',
  '22222222-2222-4222-8222-222222222201': 'FG-JMB-01',
  'br-jmb-02': 'FG-JMB-02',
  '22222222-2222-4222-8222-222222222202': 'FG-JMB-02',
  'br-jmb-03': 'FG-JMB-03',
  '22222222-2222-4222-8222-222222222205': 'FG-JMB-03',
  'br-jmb-04': 'FG-JMB-04',
  '22222222-2222-4222-8222-222222222206': 'FG-JMB-04',
  'br-plg-01': 'FG-PLG-01',
  '22222222-2222-4222-8222-222222222203': 'FG-PLG-01',
  'br-plg-02': 'FG-PLG-02',
  '22222222-2222-4222-8222-222222222207': 'FG-PLG-02',
  'br-plg-03': 'FG-PLG-03',
  '22222222-2222-4222-8222-222222222208': 'FG-PLG-03',
  'br-plg-04': 'FG-PLG-04',
  '22222222-2222-4222-8222-222222222209': 'FG-PLG-04',
  'br-tng-01': 'FG-TNG-01',
  '22222222-2222-4222-8222-222222222204': 'FG-TNG-01',
};

export const branchSearchSchema = z.object({
  query: z.string().trim().max(80),
  city: z.string().min(1),
});

export interface BranchOperationalStatus {
  isOpen: boolean;
  label: 'Buka' | 'Tutup';
  openHour: string;
  closeHour: string;
  hoursLabel: string;
  hoursWib: string;
  friendlyStatus: string;
  detailText: string;
}

export interface BranchDistanceEntry {
  branch: Branch;
  code: string;
  km: number | null;
  distanceLabel: string;
  isNearest: boolean;
  status: BranchOperationalStatus;
}

export interface CartRemovedItem {
  product: Product;
  qty: number;
  reason: string;
}

export interface CartAdjustedItem {
  product: Product;
  previousQty: number;
  nextQty: number;
  maxStock: number;
}

export interface CartPriceChangedItem {
  product: Product;
  qty: number;
  previousPrice: number;
  effectivePrice: number;
}

export interface CartBranchValidation {
  hasConflicts: boolean;
  hasDifferences: boolean;
  removedItems: CartRemovedItem[];
  adjustedItems: CartAdjustedItem[];
  priceChangedItems: CartPriceChangedItem[];
  validCart: Record<string, number>;
}

const EARTH_RADIUS_KM = 6371;

export function getBranchCode(branch: Pick<Branch, 'id' | 'code'>): string {
  if (branch.code && branch.code in OFFICIAL_BRANCH_META) {
    return branch.code;
  }
  return ID_TO_CODE[branch.id] ?? branch.code ?? branch.id;
}

export function getOfficialBranchMeta(
  branch: Pick<Branch, 'id' | 'code'>,
): OfficialBranchSpec | null {
  const code = getBranchCode(branch);
  if (code in OFFICIAL_BRANCH_META) {
    return OFFICIAL_BRANCH_META[code as OfficialBranchCode];
  }
  return null;
}

export function getCoordinatesForCity(city: string): Coordinates | null {
  const normalized = city.trim().toLowerCase();
  if (normalized.includes('palembang')) return CITY_CENTER_COORDINATES.Palembang;
  if (normalized.includes('jambi')) return CITY_CENTER_COORDINATES.Jambi;
  if (normalized.includes('tangerang')) return CITY_CENTER_COORDINATES.Tangerang;
  return null;
}

export function calculateDistanceKm(from: Coordinates, to: Coordinates): number {
  const toRad = (value: number) => (value * Math.PI) / 180;
  const dLat = toRad(to.lat - from.lat);
  const dLng = toRad(to.lng - from.lng);
  const lat1 = toRad(from.lat);
  const lat2 = toRad(to.lat);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.min(1, Math.sqrt(h)));
}

export function formatDistanceKm(km: number, approximate = false): string {
  const formatted = km.toLocaleString('id-ID', {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  });
  return approximate ? `±${formatted} km` : `${formatted} km`;
}

export function parseSampleDistanceKm(distanceText: string): number | null {
  const cleaned = distanceText.replace(/[^0-9.,]/g, '').replace(',', '.');
  if (!cleaned) return null;
  const parsed = Number(cleaned);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : null;
}

export function getBranchDisplayDistance(
  branch: Pick<Branch, 'id' | 'lat' | 'lng' | 'distance'>,
  coords: Coordinates | null,
): string {
  if (coords) {
    return formatDistanceKm(calculateDistanceKm(coords, branch));
  }
  const sampleKm = parseSampleDistanceKm(branch.distance);
  if (sampleKm !== null) {
    return formatDistanceKm(sampleKm);
  }
  return branch.distance && branch.distance !== '-' ? branch.distance : 'Lokasi gerai';
}

function parseHoursMinutes(
  hours: string,
): { openMinute: number; closeMinute: number; openHour: string; closeHour: string } | null {
  const match = /(\d{1,2})[:.](\d{2})\s*[–-]\s*(\d{1,2})[:.](\d{2})/.exec(hours);
  if (!match) return null;
  const openH = Number(match[1]);
  const openM = Number(match[2]);
  const closeH = Number(match[3]);
  const closeM = Number(match[4]);
  if (
    !Number.isInteger(openH) ||
    !Number.isInteger(openM) ||
    !Number.isInteger(closeH) ||
    !Number.isInteger(closeM)
  ) {
    return null;
  }
  const openHour = `${String(openH).padStart(2, '0')}.${String(openM).padStart(2, '0')}`;
  const closeHour = `${String(closeH).padStart(2, '0')}.${String(closeM).padStart(2, '0')}`;
  return {
    openMinute: openH * 60 + openM,
    closeMinute: closeH * 60 + closeM,
    openHour,
    closeHour,
  };
}

export function getBranchOperationalStatus(
  branch: Pick<Branch, 'id' | 'code' | 'hours' | 'isOnlineOpen'>,
  now: Date = new Date(),
): BranchOperationalStatus {
  const meta = getOfficialBranchMeta(branch);
  const parsedFromApi = parseHoursMinutes(branch.hours);
  const openMinute = parsedFromApi?.openMinute ?? meta?.openMinute ?? 8 * 60;
  const closeMinute = parsedFromApi?.closeMinute ?? meta?.closeMinute ?? 21 * 60;
  const openHour = parsedFromApi?.openHour ?? meta?.openHour ?? '08.00';
  const closeHour = parsedFromApi?.closeHour ?? meta?.closeHour ?? '21.00';
  const hoursLabel = `${openHour}–${closeHour}`;
  const currentMinute = now.getHours() * 60 + now.getMinutes();
  const onlineOpen = branch.isOnlineOpen !== false;
  const isOpen = onlineOpen && currentMinute >= openMinute && currentMinute < closeMinute;
  const label: 'Buka' | 'Tutup' = isOpen ? 'Buka' : 'Tutup';
  const hoursWib = `${hoursLabel} WIB`;
  const friendlyStatus = !onlineOpen
    ? 'Tutup sementara'
    : isOpen
      ? `Buka · ${hoursLabel}`
      : `Buka pukul ${openHour}`;
  const detailText = !onlineOpen
    ? 'Layanan online tutup sementara'
    : isOpen
      ? `Buka s.d. ${closeHour} WIB`
      : `Buka pukul ${openHour} WIB`;

  return {
    isOpen,
    label,
    openHour,
    closeHour,
    hoursLabel,
    hoursWib,
    friendlyStatus,
    detailText,
  };
}

export function sortBranchesByDistance(
  branches: readonly Branch[],
  coords: Coordinates | null,
  activeBranchId?: string | null,
  now: Date = new Date(),
  markNearest = Boolean(coords),
): BranchDistanceEntry[] {
  const rows: BranchDistanceEntry[] = branches.map((branch) => {
    const code = getBranchCode(branch);
    const computedKm = coords ? calculateDistanceKm(coords, branch) : null;
    const sampleKm = parseSampleDistanceKm(branch.distance);
    const distanceLabel =
      computedKm !== null
        ? formatDistanceKm(computedKm)
        : sampleKm !== null
          ? formatDistanceKm(sampleKm)
          : branch.city;

    return {
      branch,
      code,
      km: computedKm,
      distanceLabel,
      isNearest: false,
      status: getBranchOperationalStatus(branch, now),
    };
  });

  if (coords) {
    rows.sort((a, b) => (a.km ?? Number.POSITIVE_INFINITY) - (b.km ?? Number.POSITIVE_INFINITY));
    if (markNearest && rows[0]) {
      rows[0].isNearest = true;
    }
    return rows;
  }

  rows.sort((a, b) => {
    const aActive = activeBranchId && a.branch.id === activeBranchId ? 0 : 1;
    const bActive = activeBranchId && b.branch.id === activeBranchId ? 0 : 1;
    if (aActive !== bActive) return aActive - bActive;
    const aDefault = a.code === DEFAULT_BRANCH_CODE ? 0 : 1;
    const bDefault = b.code === DEFAULT_BRANCH_CODE ? 0 : 1;
    if (aDefault !== bDefault) return aDefault - bDefault;
    return a.branch.name.localeCompare(b.branch.name, 'id-ID');
  });

  return rows;
}

export function filterBranches(
  entries: readonly BranchDistanceEntry[],
  rawQuery: string,
  rawCity: string,
): BranchDistanceEntry[] {
  const parsed = branchSearchSchema.safeParse({ query: rawQuery, city: rawCity });
  const query = (parsed.success ? parsed.data.query : rawQuery.trim()).toLowerCase();
  const city = parsed.success ? parsed.data.city : rawCity;

  return entries.filter(({ branch, code }) => {
    const cityMatches = city === 'Semua' || city === 'Semua Kota' || branch.city === city;
    if (!cityMatches) return false;
    if (!query) return true;
    return (
      branch.name.toLowerCase().includes(query) ||
      branch.area.toLowerCase().includes(query) ||
      branch.address.toLowerCase().includes(query) ||
      branch.city.toLowerCase().includes(query) ||
      code.toLowerCase().includes(query)
    );
  });
}

/**
 * Penyesuaian stok regional per kode cabang.
 * `StockState` dari Admin Cabang selalu didahulukan jika tersedia.
 */
const BRANCH_OUT_OF_STOCK_IDS: Partial<Record<OfficialBranchCode, ReadonlySet<string>>> = {
  'FG-JMB-01': new Set(['telur']),
  'FG-JMB-02': new Set(['telur', 'ayam']),
  'FG-JMB-03': new Set(['sayur']),
  'FG-JMB-04': new Set(['telur', 'FG-MKN-003']),
  'FG-PLG-01': new Set(['sayur', 'FG-BUH-001']),
  'FG-PLG-02': new Set(['ayam', 'FG-SYR-002']),
  'FG-PLG-03': new Set(['apel', 'FG-RMT-002']),
  'FG-PLG-04': new Set(['sayur', 'telur']),
  'FG-TNG-01': new Set(['sayur', 'FG-SMB-004']),
};

/**
 * Batas stok maksimal di gerai tertentu untuk item segar/promo berjumlah besar.
 */
const BRANCH_STOCK_CAPS: Partial<Record<OfficialBranchCode, Record<string, number>>> = {
  'FG-JMB-02': { beras: 3, susu: 4 },
  'FG-JMB-03': { minyak: 3, gula: 4 },
  'FG-JMB-04': { beras: 3, apel: 3 },
  'FG-PLG-01': { beras: 3, minyak: 3 },
  'FG-PLG-02': { gula: 4, susu: 3 },
  'FG-PLG-03': { minyak: 3, sayur: 4 },
  'FG-PLG-04': { beras: 2, susu: 3 },
  'FG-TNG-01': { beras: 3, apel: 4 },
};

/**
 * Selisih harga regional deterministik per cabang.
 * Cabang default FG-JMB-01 menggunakan harga dasar katalog (delta 0).
 */
const REGIONAL_PRICE_DELTAS: Partial<Record<OfficialBranchCode, Record<string, number>>> = {
  'FG-JMB-02': {
    beras: 500,
    minyak: 300,
  },
  'FG-JMB-03': {
    beras: 1000,
    gula: 300,
  },
  'FG-JMB-04': {
    minyak: 400,
    susu: 200,
  },
  'FG-PLG-01': {
    beras: 1500,
    minyak: 600,
    gula: 500,
    apel: -500,
  },
  'FG-PLG-02': {
    beras: 1500,
    minyak: 800,
    susu: 400,
  },
  'FG-PLG-03': {
    beras: 2000,
    gula: 500,
    susu: 500,
  },
  'FG-PLG-04': {
    beras: 2000,
    minyak: 1000,
  },
  'FG-TNG-01': {
    beras: -1000,
    minyak: -500,
    susu: -300,
    apel: 1000,
  },
};

export function isBranchStockAvailable(
  stock: StockState,
  branch: Pick<Branch, 'id' | 'code'>,
  product: Product,
): boolean {
  const override = stock[branch.id]?.[product.id];
  if (override !== undefined) {
    return override;
  }
  const code = getBranchCode(branch);
  if (code in BRANCH_OUT_OF_STOCK_IDS) {
    const outSet = BRANCH_OUT_OF_STOCK_IDS[code as OfficialBranchCode];
    if (outSet) {
      return !outSet.has(product.id) && !outSet.has(product.sku);
    }
  }
  return !product.soldOut;
}

export function getBranchStockLimit(
  stock: StockState,
  branch: Pick<Branch, 'id' | 'code'>,
  product: Product,
): number {
  if (!isBranchStockAvailable(stock, branch, product)) {
    return 0;
  }
  const code = getBranchCode(branch);
  if (code in BRANCH_STOCK_CAPS) {
    const caps = BRANCH_STOCK_CAPS[code as OfficialBranchCode];
    const cap = caps?.[product.id] ?? caps?.[product.sku];
    if (typeof cap === 'number' && cap > 0) {
      return cap;
    }
  }
  return 99;
}

export function getEffectiveBranchPrice(
  branch: Pick<Branch, 'id' | 'code'>,
  product: Product,
): number {
  const code = getBranchCode(branch);
  if (!(code in REGIONAL_PRICE_DELTAS)) {
    return product.price;
  }
  const deltas = REGIONAL_PRICE_DELTAS[code as OfficialBranchCode];
  const delta = deltas?.[product.id] ?? deltas?.[product.sku] ?? 0;
  return Math.max(500, product.price + delta);
}

export function applyBranchProductPricing(
  branch: Pick<Branch, 'id' | 'code'>,
  product: Product,
): Product {
  const effectivePrice = getEffectiveBranchPrice(branch, product);
  if (effectivePrice === product.price) {
    return product;
  }
  return {
    ...product,
    price: effectivePrice,
    points: Math.floor(effectivePrice / 1000),
  };
}

export function validateCartForTargetBranch(
  cart: Record<string, number>,
  targetBranch: Branch,
  previousBranch: Branch | null,
  stock: StockState,
  catalogProducts: readonly Product[],
): CartBranchValidation {
  const productById = new Map<string, Product>(catalogProducts.map((item) => [item.id, item]));
  const removedItems: CartRemovedItem[] = [];
  const adjustedItems: CartAdjustedItem[] = [];
  const priceChangedItems: CartPriceChangedItem[] = [];
  const validCart: Record<string, number> = {};

  for (const [productId, rawQty] of Object.entries(cart)) {
    const qty = Math.max(0, Math.trunc(rawQty));
    if (qty <= 0) continue;

    const product = productById.get(productId);
    if (!product) {
      validCart[productId] = qty;
      continue;
    }

    const maxStock = getBranchStockLimit(stock, targetBranch, product);
    if (maxStock === 0) {
      removedItems.push({
        product,
        qty,
        reason: `Stok habis di ${targetBranch.name}`,
      });
      continue;
    }

    const nextQty = Math.min(qty, maxStock);
    if (nextQty < qty) {
      adjustedItems.push({
        product,
        previousQty: qty,
        nextQty,
        maxStock,
      });
    }

    const previousPrice = previousBranch
      ? getEffectiveBranchPrice(previousBranch, product)
      : product.price;
    const effectivePrice = getEffectiveBranchPrice(targetBranch, product);

    if (effectivePrice !== previousPrice) {
      priceChangedItems.push({
        product,
        qty: nextQty,
        previousPrice,
        effectivePrice,
      });
    }

    validCart[product.id] = nextQty;
  }

  const hasConflicts =
    removedItems.length > 0 || adjustedItems.length > 0 || priceChangedItems.length > 0;

  return {
    hasConflicts,
    hasDifferences: hasConflicts,
    removedItems,
    adjustedItems,
    priceChangedItems,
    validCart,
  };
}
