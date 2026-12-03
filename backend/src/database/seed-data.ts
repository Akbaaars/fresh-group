import type { Queryable } from './database.types.js';
import { PRODUCT_CATALOG } from './product-catalog.js';

export const SEED_IDS = {
  regions: {
    jambi: '11111111-1111-4111-8111-111111111111',
    palembang: '11111111-1111-4111-8111-111111111112',
    tangerang: '11111111-1111-4111-8111-111111111113',
  },
  branches: {
    sentot: '22222222-2222-4222-8222-222222222201',
    oneMayang: '22222222-2222-4222-8222-222222222202',
    ulu: '22222222-2222-4222-8222-222222222203',
    jatiuwung: '22222222-2222-4222-8222-222222222204',
  },
  memberBeta: '33333333-3333-4333-8333-333333333301',
  products: {
    beras: '44444444-4444-4444-8444-444444444401',
    minyak: '44444444-4444-4444-8444-444444444402',
    apel: '44444444-4444-4444-8444-444444444403',
    susu: '44444444-4444-4444-8444-444444444404',
    telur: '44444444-4444-4444-8444-444444444405',
    gula: '44444444-4444-4444-8444-444444444409',
    ayam: '44444444-4444-4444-8444-444444444410',
    sayur: '44444444-4444-4444-8444-444444444411',
    tebusMinyak: '44444444-4444-4444-8444-444444444406',
    tebusGula: '44444444-4444-4444-8444-444444444407',
    tebusSusu: '44444444-4444-4444-8444-444444444408',
  },
  vouchers: {
    freshhemat10: '55555555-5555-4555-8555-555555555501',
    ongkirgratis: '55555555-5555-4555-8555-555555555502',
  },
} as const;

export const SEED_POINTS_BETA = 12500;

interface RegionSeed {
  id: string;
  name: string;
  province: string;
}

interface BranchSeed {
  id: string;
  regionId: string;
  code: string;
  name: string;
  address: string;
  latitude: number;
  longitude: number;
  freeShippingMin: number;
  deliveryFee: number;
  hours: Record<string, string>;
}

interface ProductSeed {
  id: string;
  sku: string;
  barcode: string | null;
  name: string;
  category: string;
  unit: string;
  imageUrl: string;
  isTebusMurah: boolean;
  tebusMinSpend: number | null;
  basePrice: number;
  promoPrice: number | null;
  initialStock: number;
}

const REGIONS: RegionSeed[] = [
  { id: SEED_IDS.regions.jambi, name: 'Jambi', province: 'Jambi' },
  { id: SEED_IDS.regions.palembang, name: 'Palembang', province: 'Sumatera Selatan' },
  { id: SEED_IDS.regions.tangerang, name: 'Tangerang', province: 'Banten' },
];

const BRANCHES: BranchSeed[] = [
  {
    id: SEED_IDS.branches.sentot,
    regionId: SEED_IDS.regions.jambi,
    code: 'FG-JMB-01',
    name: 'Sentot Ali Basya',
    address: 'Jl. Sentot Ali Basa, Payo Selincah, Kec. Jambi Tim., Kota Jambi 36135',
    latitude: -1.6111,
    longitude: 103.6131,
    freeShippingMin: 75000,
    deliveryFee: 8000,
    hours: { 'Senin-Minggu': '08:00-21:00' },
  },
  {
    id: SEED_IDS.branches.oneMayang,
    regionId: SEED_IDS.regions.jambi,
    code: 'FG-JMB-02',
    name: 'One Mayang',
    address: 'Jl. Ir. H. Juanda, Simpang III Sipin, Kota Baru, Kota Jambi 36129',
    latitude: -1.628,
    longitude: 103.59,
    freeShippingMin: 75000,
    deliveryFee: 8000,
    hours: { 'Senin-Minggu': '08:00-21:00' },
  },
  {
    id: SEED_IDS.branches.ulu,
    regionId: SEED_IDS.regions.palembang,
    code: 'FG-PLG-01',
    name: 'Ulu',
    address: 'Jl. Jenderal Ahmad Yani, 7 Ulu, Seberang Ulu I, Kota Palembang 30111',
    latitude: -2.9761,
    longitude: 104.7754,
    freeShippingMin: 85000,
    deliveryFee: 10000,
    hours: { 'Senin-Minggu': '08:00-21:00' },
  },
  {
    id: SEED_IDS.branches.jatiuwung,
    regionId: SEED_IDS.regions.tangerang,
    code: 'FG-TNG-01',
    name: 'Jatiuwung',
    address: 'Jl. Gatot Subroto, Jatiuwung, Kec. Cibodas, Kota Tangerang 15237',
    latitude: -6.1783,
    longitude: 106.64,
    freeShippingMin: 80000,
    deliveryFee: 9000,
    hours: { 'Senin-Minggu': '08:00-21:00' },
  },
];

const PRODUCT_ID_OVERRIDES: Record<string, string> = {
  'FG-SMB-003': SEED_IDS.products.beras,
  'FG-SMB-001': SEED_IDS.products.minyak,
  'FG-BUH-002': SEED_IDS.products.apel,
  'FG-MNM-001': SEED_IDS.products.susu,
  'FG-SMB-008': SEED_IDS.products.telur,
  'FG-SMB-005': SEED_IDS.products.gula,
  'FG-MKN-001': SEED_IDS.products.ayam,
  'FG-SYR-001': SEED_IDS.products.sayur,
};

const SKU_PREFIX_IDS: Record<string, number> = {
  SMB: 1,
  MKN: 2,
  MNM: 3,
  BUH: 4,
  SYR: 5,
  PRD: 6,
  RMT: 7,
};

function productIdForSku(sku: string): string {
  const override = PRODUCT_ID_OVERRIDES[sku];
  if (override) return override;

  const match = /^FG-([A-Z]{3})-(\d{3})$/.exec(sku);
  const prefix = match?.[1];
  const sequenceText = match?.[2];
  if (!prefix || !sequenceText) throw new Error(`SKU ${sku} tidak memiliki format yang dikenal.`);

  const category = SKU_PREFIX_IDS[prefix];
  const sequence = Number(sequenceText);
  if (category === undefined || sequence < 1 || sequence > 99) {
    throw new Error(`SKU ${sku} tidak memiliki kategori atau nomor yang valid.`);
  }

  const suffix = String(category * 100 + sequence).padStart(12, '0');
  return `44444444-4444-4444-8444-${suffix}`;
}

const PROMO_PRICES: Record<string, number> = {
  'FG-SMB-003': 67900,
  'FG-SMB-001': 32500,
  'FG-BUH-002': 35000,
  'FG-MNM-001': 17900,
};

function catalogImage(sku: string, categoryCode: string): string {
  if (sku === 'FG-SMB-003') return '/images/beras.jpg';
  if (sku === 'FG-SMB-001') return '/images/minyak.jpg';
  if (sku === 'FG-SMB-005') return '/images/gula.jpg';
  if (sku === 'FG-SMB-008') return '/images/protein.jpg';
  if (categoryCode === 'CAT-03') return '/images/susu.jpg';
  if (categoryCode === 'CAT-04') return '/images/buah.jpg';
  if (categoryCode === 'CAT-05') return '/images/sayur.jpg';
  return '/images/product-placeholder.svg';
}

const CATALOG_PRODUCTS: ProductSeed[] = PRODUCT_CATALOG.map((product) => ({
  id: productIdForSku(product.sku),
  sku: product.sku,
  barcode: null,
  name: product.name,
  category: product.category,
  unit: product.unit,
  imageUrl: catalogImage(product.sku, product.categoryCode),
  isTebusMurah: false,
  tebusMinSpend: null,
  basePrice: product.sellPrice,
  promoPrice: PROMO_PRICES[product.sku] ?? null,
  initialStock: product.initialStock,
}));

const TEBUS_PRODUCTS: ProductSeed[] = [
  {
    id: SEED_IDS.products.tebusMinyak,
    sku: 'FG-TEBUS-MINYAK-1L',
    barcode: null,
    name: 'Vipco Minyak Goreng Sawit Pouch 1 Liter',
    category: 'Sembako & Bahan Pokok',
    unit: 'Pouch 1 Liter',
    imageUrl: '/images/minyak.jpg',
    isTebusMurah: true,
    tebusMinSpend: 50000,
    basePrice: 18500,
    promoPrice: 12900,
    initialStock: 12,
  },
  {
    id: SEED_IDS.products.tebusGula,
    sku: 'FG-TEBUS-GULA-1K',
    barcode: null,
    name: 'Gulaku Gula Kristal Putih Premium 1 Kg',
    category: 'Sembako & Bahan Pokok',
    unit: 'Pack 1 Kg',
    imageUrl: '/images/gula.jpg',
    isTebusMurah: true,
    tebusMinSpend: 50000,
    basePrice: 17500,
    promoPrice: 11500,
    initialStock: 12,
  },
  {
    id: SEED_IDS.products.tebusSusu,
    sku: 'FG-TEBUS-SUSU-1L',
    barcode: null,
    name: 'Frisian Flag Susu UHT Purefarm Full Cream 946 ml',
    category: 'Susu & Minuman',
    unit: 'Kotak 946 ml',
    imageUrl: '/images/susu.jpg',
    isTebusMurah: true,
    tebusMinSpend: 50000,
    basePrice: 18900,
    promoPrice: 13900,
    initialStock: 12,
  },
];

const PRODUCTS: ProductSeed[] = [...CATALOG_PRODUCTS, ...TEBUS_PRODUCTS];

const STOCK_BY_BRANCH: Record<string, Record<string, number>> = {
  [SEED_IDS.branches.sentot]: {
    [SEED_IDS.products.beras]: 24,
    [SEED_IDS.products.minyak]: 30,
    [SEED_IDS.products.apel]: 18,
    [SEED_IDS.products.susu]: 48,
    [SEED_IDS.products.telur]: 0,
    [SEED_IDS.products.gula]: 40,
    [SEED_IDS.products.ayam]: 16,
    [SEED_IDS.products.sayur]: 28,
    [SEED_IDS.products.tebusMinyak]: 12,
    [SEED_IDS.products.tebusGula]: 12,
    [SEED_IDS.products.tebusSusu]: 12,
  },
  [SEED_IDS.branches.oneMayang]: {
    [SEED_IDS.products.beras]: 16,
    [SEED_IDS.products.minyak]: 20,
    [SEED_IDS.products.apel]: 10,
    [SEED_IDS.products.susu]: 32,
    [SEED_IDS.products.telur]: 0,
    [SEED_IDS.products.gula]: 36,
    [SEED_IDS.products.ayam]: 14,
    [SEED_IDS.products.sayur]: 22,
    [SEED_IDS.products.tebusMinyak]: 8,
    [SEED_IDS.products.tebusGula]: 8,
    [SEED_IDS.products.tebusSusu]: 8,
  },
  [SEED_IDS.branches.ulu]: {
    [SEED_IDS.products.beras]: 20,
    [SEED_IDS.products.minyak]: 14,
    [SEED_IDS.products.apel]: 12,
    [SEED_IDS.products.susu]: 26,
    [SEED_IDS.products.telur]: 0,
    [SEED_IDS.products.gula]: 30,
    [SEED_IDS.products.ayam]: 12,
    [SEED_IDS.products.sayur]: 24,
    [SEED_IDS.products.tebusMinyak]: 10,
    [SEED_IDS.products.tebusGula]: 10,
    [SEED_IDS.products.tebusSusu]: 10,
  },
  [SEED_IDS.branches.jatiuwung]: {
    [SEED_IDS.products.beras]: 18,
    [SEED_IDS.products.minyak]: 18,
    [SEED_IDS.products.apel]: 14,
    [SEED_IDS.products.susu]: 30,
    [SEED_IDS.products.telur]: 0,
    [SEED_IDS.products.gula]: 32,
    [SEED_IDS.products.ayam]: 15,
    [SEED_IDS.products.sayur]: 20,
    [SEED_IDS.products.tebusMinyak]: 9,
    [SEED_IDS.products.tebusGula]: 9,
    [SEED_IDS.products.tebusSusu]: 9,
  },
};

export async function applySeed(db: Queryable): Promise<void> {
  for (const region of REGIONS) {
    await db.query(
      `INSERT INTO regions (id, name, province) VALUES ($1, $2, $3)
       ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, province = EXCLUDED.province`,
      [region.id, region.name, region.province],
    );
  }

  for (const branch of BRANCHES) {
    await db.query(
      `INSERT INTO branches (id, region_id, branch_code, name, address, latitude, longitude,
         free_shipping_min, delivery_fee, safety_stock_buffer, is_active, operational_hours)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 2, TRUE, $10::jsonb)
       ON CONFLICT (id) DO UPDATE SET
         region_id = EXCLUDED.region_id,
         branch_code = EXCLUDED.branch_code,
         name = EXCLUDED.name,
         address = EXCLUDED.address,
         latitude = EXCLUDED.latitude,
         longitude = EXCLUDED.longitude,
         free_shipping_min = EXCLUDED.free_shipping_min,
         delivery_fee = EXCLUDED.delivery_fee,
         safety_stock_buffer = EXCLUDED.safety_stock_buffer,
         is_active = EXCLUDED.is_active,
         operational_hours = EXCLUDED.operational_hours`,
      [
        branch.id,
        branch.regionId,
        branch.code,
        branch.name,
        branch.address,
        branch.latitude,
        branch.longitude,
        branch.freeShippingMin,
        branch.deliveryFee,
        JSON.stringify(branch.hours),
      ],
    );
  }

  await db.query(
    `INSERT INTO users (id, phone_number, full_name, member_code, role, assigned_branch_id, points_balance)
     VALUES ($1, '081274001122', 'Beta Tester', 'FGJ-2026-8841', 'customer', NULL, $2)
     ON CONFLICT (id) DO UPDATE SET
       phone_number = EXCLUDED.phone_number,
       full_name = EXCLUDED.full_name,
       member_code = EXCLUDED.member_code,
       role = EXCLUDED.role,
       assigned_branch_id = EXCLUDED.assigned_branch_id`,
    [SEED_IDS.memberBeta, SEED_POINTS_BETA],
  );

  for (const product of PRODUCTS) {
    await db.query(
      `INSERT INTO products (id, sku, barcode, name, category, unit, image_url,
         is_tebus_murah, tebus_murah_min_spend)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       ON CONFLICT (id) DO UPDATE SET
         sku = EXCLUDED.sku,
         barcode = EXCLUDED.barcode,
         name = EXCLUDED.name,
         category = EXCLUDED.category,
         unit = EXCLUDED.unit,
         image_url = EXCLUDED.image_url,
         is_tebus_murah = EXCLUDED.is_tebus_murah,
         tebus_murah_min_spend = EXCLUDED.tebus_murah_min_spend`,
      [
        product.id,
        product.sku,
        product.barcode,
        product.name,
        product.category,
        product.unit,
        product.imageUrl,
        product.isTebusMurah,
        product.tebusMinSpend,
      ],
    );

    for (const branch of BRANCHES) {
      const stock = STOCK_BY_BRANCH[branch.id]?.[product.id] ?? product.initialStock;
      await db.query(
        `INSERT INTO branch_inventories (branch_id, product_id, base_price, promo_price,
           stock_qty, is_available)
         VALUES ($1, $2, $3, $4, $5, $6)
         ON CONFLICT (branch_id, product_id) DO UPDATE SET
           base_price = EXCLUDED.base_price,
           promo_price = EXCLUDED.promo_price,
           stock_qty = EXCLUDED.stock_qty,
           is_available = EXCLUDED.is_available,
           updated_at = NOW()`,
        [branch.id, product.id, product.basePrice, product.promoPrice, stock, stock > 0],
      );
    }
  }

  await db.query(
    `INSERT INTO vouchers (id, code, title, discount_type, discount_value, min_purchase,
       quota, valid_until, is_active)
     VALUES ($1, 'FRESHHEMAT10', 'Potongan Belanja Rp 10.000', 'fixed', 10000, 50000,
       1000, '2026-12-31T23:59:59+07:00', TRUE)
     ON CONFLICT (id) DO UPDATE SET
       code = EXCLUDED.code,
       title = EXCLUDED.title,
       discount_type = EXCLUDED.discount_type,
       discount_value = EXCLUDED.discount_value,
       min_purchase = EXCLUDED.min_purchase,
       quota = EXCLUDED.quota,
       valid_until = EXCLUDED.valid_until,
       is_active = EXCLUDED.is_active`,
    [SEED_IDS.vouchers.freshhemat10],
  );

  await db.query(
    `INSERT INTO vouchers (id, code, title, discount_type, discount_value, min_purchase,
       quota, valid_until, is_active)
     VALUES ($1, 'ONGKIRGRATIS', 'Subsidi Ongkir Kurir Toko', 'free_shipping', 10000, 40000,
       1000, '2026-12-31T23:59:59+07:00', TRUE)
     ON CONFLICT (id) DO UPDATE SET
       code = EXCLUDED.code,
       title = EXCLUDED.title,
       discount_type = EXCLUDED.discount_type,
       discount_value = EXCLUDED.discount_value,
       min_purchase = EXCLUDED.min_purchase,
       quota = EXCLUDED.quota,
       valid_until = EXCLUDED.valid_until,
       is_active = EXCLUDED.is_active`,
    [SEED_IDS.vouchers.ongkirgratis],
  );
}
