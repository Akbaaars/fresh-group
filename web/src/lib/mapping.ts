import { PRODUCT_CATEGORIES } from '../data/product-catalog';
import type { Branch, Product } from '../data/seed';
import type { ApiBranch, ApiCatalogItem, ApiTebusMurahItem } from './api';

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const BRANCH_API_IDS: Record<string, string> = {
  'br-jmb-01': '22222222-2222-4222-8222-222222222201',
  'br-jmb-02': '22222222-2222-4222-8222-222222222202',
  'br-jmb-03': '22222222-2222-4222-8222-222222222205',
  'br-jmb-04': '22222222-2222-4222-8222-222222222206',
  'br-plg-01': '22222222-2222-4222-8222-222222222203',
  'br-plg-02': '22222222-2222-4222-8222-222222222207',
  'br-plg-03': '22222222-2222-4222-8222-222222222208',
  'br-plg-04': '22222222-2222-4222-8222-222222222209',
  'br-tng-01': '22222222-2222-4222-8222-222222222204',
};

const PRODUCT_API_IDS = {
  beras: '44444444-4444-4444-8444-444444444401',
  minyak: '44444444-4444-4444-8444-444444444402',
  apel: '44444444-4444-4444-8444-444444444403',
  susu: '44444444-4444-4444-8444-444444444404',
  telur: '44444444-4444-4444-8444-444444444405',
  gula: '44444444-4444-4444-8444-444444444409',
  ayam: '44444444-4444-4444-8444-444444444410',
  sayur: '44444444-4444-4444-8444-444444444411',
  'tebus-minyak': '44444444-4444-4444-8444-444444444406',
  'tebus-gula': '44444444-4444-4444-8444-444444444407',
  'tebus-susu': '44444444-4444-4444-8444-444444444408',
} as const;

const SKU_PREFIXES: Record<string, number> = {
  SMB: 1,
  MKN: 2,
  MNM: 3,
  BUH: 4,
  SYR: 5,
  PRD: 6,
  RMT: 7,
};

const PREFIX_BY_CATEGORY = Object.fromEntries(
  Object.entries(SKU_PREFIXES).map(([prefix, category]) => [category, prefix]),
) as Record<number, string>;

const LEGACY_SKU_API_IDS: Record<string, string> = {
  'FG-SMB-003': PRODUCT_API_IDS.beras,
  'FG-SMB-001': PRODUCT_API_IDS.minyak,
  'FG-BUH-002': PRODUCT_API_IDS.apel,
  'FG-MNM-001': PRODUCT_API_IDS.susu,
  'FG-SMB-008': PRODUCT_API_IDS.telur,
  'FG-SMB-005': PRODUCT_API_IDS.gula,
  'FG-MKN-001': PRODUCT_API_IDS.ayam,
  'FG-SYR-001': PRODUCT_API_IDS.sayur,
};

const CATEGORY_SHORT_LABELS: Record<string, string> = {
  Sembako: 'Sembako',
  Makanan: 'Makanan',
  'Susu & Minum': 'Susu & Minum',
  'Susu & Minuman': 'Susu & Minum',
  'Buah Segar': 'Buah Segar',
  Sayuran: 'Sayuran',
  'Perawatan Diri': 'Perawatan',
  'Rumah Tangga': 'Rumah Tangga',
};

const KNOWN_BRANDS: readonly string[] = [
  'Frisian Flag',
  'Topi Koki',
  'Sania',
  'Bimoli',
  'Vipco',
  'Gulaku',
  'Indomie',
  'Mie Sedaap',
  'Roma',
  'Tango',
  'Ultra Milk',
  'Bear Brand',
  'Kapal Api',
  'Teh Botol',
  'Aqua',
  'Lifebuoy',
  'Pepsodent',
  'Sunsilk',
  'Rinso',
  'Sunlight',
  'Molto',
  'So Klin',
  'Wipol',
  'ABC',
  'Bango',
  'Royco',
  'Masako',
  'Blue Band',
  'Kraft',
  'Nestle',
];

function inferBrandFromName(name: string): string {
  const lower = name.toLowerCase();
  for (const brand of KNOWN_BRANDS) {
    if (lower.includes(brand.toLowerCase())) {
      return brand;
    }
  }
  const firstToken = name.trim().split(/\s+/)[0];
  return firstToken && firstToken.length > 1 ? firstToken : 'Fresh Swalayan';
}

function normalizeCategoryName(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed === 'Susu & Minuman') return 'Susu & Minum';
  return trimmed || 'Sembako';
}

function apiIdForSku(sku: string): string | null {
  const match = /^FG-([A-Z]{3})-(\d{3})$/.exec(sku);
  const prefix = match?.[1];
  const sequenceText = match?.[2];
  if (!prefix || !sequenceText) return null;
  const category = SKU_PREFIXES[prefix];
  const sequence = Number(sequenceText);
  if (category === undefined || sequence < 1 || sequence > 99) return null;
  const suffix = String(category * 100 + sequence).padStart(12, '0');
  return `44444444-4444-4444-8444-${suffix}`;
}

export function branchApiId(branchId: string): string {
  if (UUID_PATTERN.test(branchId)) return branchId;
  const id = BRANCH_API_IDS[branchId];
  if (!id) throw new Error(`Cabang ${branchId} belum dipetakan ke API.`);
  return id;
}

export function branchFromApi(api: ApiBranch): Branch {
  const rawHours = Object.values(api.operational_hours)[0] ?? '08:00-21:00';
  const hours = rawHours.replace(/:/g, '.').replace(/-/g, '–');
  const addressParts = api.address
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean);
  const area = addressParts[1] ?? api.city;

  return {
    id: api.id,
    code: api.code,
    city: api.city,
    name: api.name,
    area,
    hours,
    distance: '-',
    lat: api.latitude,
    lng: api.longitude,
    freeShip: api.free_shipping_min,
    deliveryFee: api.delivery_fee,
    tebusMin: 50000,
    address: api.address,
    whatsapp: api.whatsapp ?? undefined,
    isOnlineOpen: api.is_online_open ?? true,
  };
}

const TEBUS_IMAGE_SKU_MAP: Record<string, string> = {
  'FG-TEBUS-MINYAK-1L': 'FG-SMB-002',
  'FG-TEBUS-GULA-1K': 'FG-SMB-005',
  'FG-TEBUS-SUSU-1L': 'FG-MNM-001',
};

const CATALOG_SKU_PATTERN = /^FG-(?:SMB|MKN|MNM|BUH|SYR|PRD|RMT)-\d{3}$/i;
const LOCAL_PRODUCT_IMAGE_PATTERN = /^(\/images\/products\/[^/?#]+)\.(png|jpe?g|webp)$/i;

const EXTERNAL_OR_DATA_IMAGE_PATTERN = /^(?:https?:\/\/|data:image\/)/i;

export function normalizeProductImageUrl(
  imageUrl: string | null | undefined,
  sku?: string,
): string {
  const trimmed = (imageUrl ?? '').trim();
  const normalizedSku = sku?.trim().toUpperCase();
  const mappedSku = normalizedSku
    ? (TEBUS_IMAGE_SKU_MAP[normalizedSku] ??
      (CATALOG_SKU_PATTERN.test(normalizedSku) ? normalizedSku : undefined))
    : undefined;

  if (mappedSku && !EXTERNAL_OR_DATA_IMAGE_PATTERN.test(trimmed)) {
    return `/images/products/${mappedSku}.webp`;
  }

  if (LOCAL_PRODUCT_IMAGE_PATTERN.test(trimmed)) {
    return trimmed.replace(LOCAL_PRODUCT_IMAGE_PATTERN, '$1.webp');
  }

  if (trimmed) {
    return trimmed;
  }

  return mappedSku ? `/images/products/${mappedSku}.webp` : '/images/product-placeholder.svg';
}

export function productFromApi(item: ApiCatalogItem, tebusOverride?: ApiTebusMurahItem): Product {
  const cat = normalizeCategoryName(item.category);
  const categoryMeta =
    PRODUCT_CATEGORIES.find((entry) => entry.name === cat || entry.label === cat) ??
    PRODUCT_CATEGORIES[0];
  const effectivePrice = tebusOverride ? tebusOverride.special_price : item.price;
  const basePrice = Math.max(item.base_price, effectivePrice);
  const isPromo = effectivePrice < basePrice;

  return {
    id: item.product_id,
    sku: item.sku,
    slug: item.slug,
    barcode: item.barcode ?? undefined,
    name: item.name,
    brand: inferBrandFromName(item.name),
    cat,
    catLabel: CATEGORY_SHORT_LABELS[cat] ?? categoryMeta.label,
    categoryCode: categoryMeta.code,
    department: categoryMeta.department,
    subCategory: cat,
    unit: item.unit,
    price: effectivePrice,
    base: basePrice,
    img: normalizeProductImageUrl(item.image_url, item.sku),
    description: item.description,
    stockQty: item.stock_qty,
    soldOut: !item.is_available || item.stock_qty <= 0,
    jsm: isPromo && !item.is_tebus_murah,
    tebusMinSpend: tebusOverride
      ? tebusOverride.required_min_spend
      : item.is_tebus_murah
        ? (item.tebus_murah_min_spend ?? 50000)
        : null,
    points: Math.max(1, Math.floor(effectivePrice / 1000)),
  };
}

export function resolveBranchById(
  branches: readonly Branch[],
  savedId: string | null,
): Branch | undefined {
  if (!savedId) return undefined;
  const direct = branches.find((item) => item.id === savedId);
  if (direct) return direct;
  const mappedUuid = BRANCH_API_IDS[savedId];
  if (mappedUuid) {
    return branches.find((item) => item.id === mappedUuid);
  }
  return undefined;
}

export function productApiId(productId: string): string {
  if (UUID_PATTERN.test(productId)) return productId;
  const directId = Object.entries(PRODUCT_API_IDS).find(([slug]) => slug === productId)?.[1];
  const id = LEGACY_SKU_API_IDS[productId] ?? directId ?? apiIdForSku(productId);
  if (!id) throw new Error(`Produk ${productId} belum dipetakan ke API.`);
  return id;
}

/** Kebalikan dari productApiId; mengembalikan UUID langsung bila produk sudah berbasis UUID API. */
export function productSlug(apiId: string): string | null {
  if (UUID_PATTERN.test(apiId)) return apiId;
  const entry = Object.entries(PRODUCT_API_IDS).find(([, id]) => id === apiId);
  if (entry) return entry[0];
  if (!/^44444444-4444-4444-8444-\d{12}$/.test(apiId)) return null;
  const suffix = Number(apiId.slice(-12));
  if (!Number.isInteger(suffix)) return null;
  const category = Math.floor(suffix / 100);
  const sequence = suffix % 100;
  const prefix = PREFIX_BY_CATEGORY[category];
  return prefix && sequence > 0 ? `FG-${prefix}-${String(sequence).padStart(3, '0')}` : null;
}
