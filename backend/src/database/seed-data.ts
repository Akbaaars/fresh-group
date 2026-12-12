import { hashPassword } from '../auth/password.js';
import type { Queryable } from './database.types.js';
import { PRODUCT_CATALOG } from './product-catalog.js';

export const DEFAULT_MEMBER_SEED_PASSWORD =
  process.env.SEED_MEMBER_PASSWORD?.trim() || 'Fresh12345';

export const SEED_IDS = {
  regions: {
    jambi: '11111111-1111-4111-8111-111111111111',
    palembang: '11111111-1111-4111-8111-111111111112',
    tangerang: '11111111-1111-4111-8111-111111111113',
  },
  branches: {
    // FG-JMB-01 — cabang default aplikasi.
    oneMayang: '22222222-2222-4222-8222-222222222201',
    // FG-JMB-02
    tugujuang: '22222222-2222-4222-8222-222222222202',
    // FG-PLG-01
    ulu: '22222222-2222-4222-8222-222222222203',
    // FG-TNG-01
    jatiuwung: '22222222-2222-4222-8222-222222222204',
    // FG-JMB-03, FG-JMB-04, FG-PLG-02, FG-PLG-03, FG-PLG-04
    talangBakung: '22222222-2222-4222-8222-222222222205',
    selincah: '22222222-2222-4222-8222-222222222206',
    sekip: '22222222-2222-4222-8222-222222222207',
    sukabangun: '22222222-2222-4222-8222-222222222208',
    talker: '22222222-2222-4222-8222-222222222209',
    /** Alias historis: id ini kini dipakai FG-JMB-01 Fresh One Mayang. */
    sentot: '22222222-2222-4222-8222-222222222201',
  },
  member: '33333333-3333-4333-8333-333333333301',
  memberBeta: '33333333-3333-4333-8333-333333333301',
  admin: '33333333-3333-4333-8333-333333333302',
  hqAdmin: '33333333-3333-4333-8333-333333333303',
  owner: '33333333-3333-4333-8333-333333333303',
  courier: '33333333-3333-4333-8333-333333333304',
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
    freshbaru25: '55555555-5555-4555-8555-555555555503',
    kasirfresh5: '55555555-5555-4555-8555-555555555504',
  },
  promotions: {
    hargaSuper: '66666666-6666-4666-8666-666666666601',
    gratisOngkir: '66666666-6666-4666-8666-666666666602',
    promoUlu: '66666666-6666-4666-8666-666666666603',
    promoOneMayang: '66666666-6666-4666-8666-666666666604',
  },
  receipt: '77777777-7777-4777-8777-777777777701',
  addresses: {
    utama: '88888888-8888-4888-8888-888888888801',
    kantor: '88888888-8888-4888-8888-888888888802',
  },
  pointLedgers: {
    receipt: '99999999-9999-4999-8999-999999999901',
    order: '99999999-9999-4999-8999-999999999902',
    redeem: '99999999-9999-4999-8999-999999999903',
    bonus: '99999999-9999-4999-8999-999999999904',
  },
} as const;

export const SEED_POINTS_MEMBER = 12500;
/** Nama lama dipertahankan agar pemanggil lama tetap kompilasi. */
export const SEED_POINTS_BETA = SEED_POINTS_MEMBER;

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
  whatsapp: string | null;
}

interface ProductSeed {
  id: string;
  sku: string;
  barcode: string | null;
  name: string;
  category: string;
  unit: string;
  description: string;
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
    id: SEED_IDS.branches.ulu,
    regionId: SEED_IDS.regions.palembang,
    code: 'FG-PLG-01',
    name: 'Fresh Ulu Palembang',
    address:
      'Jl. Jenderal Ahmad Yani, 7 Ulu, Kec. Seberang Ulu I, Kota Palembang, Sumatera Selatan 30111',
    latitude: -3.0083,
    longitude: 104.7552,
    freeShippingMin: 85000,
    deliveryFee: 10000,
    hours: { 'Senin-Minggu': '09:00-21:00' },
    whatsapp: '0852-8368-5588',
  },
  {
    id: SEED_IDS.branches.sekip,
    regionId: SEED_IDS.regions.palembang,
    code: 'FG-PLG-02',
    name: 'Fresh Sekip',
    address: 'Kawasan Sekip, Kota Palembang, Sumatera Selatan',
    latitude: -2.978,
    longitude: 104.744,
    freeShippingMin: 85000,
    deliveryFee: 10000,
    hours: { 'Senin-Minggu': '08:00-21:00' },
    whatsapp: null,
  },
  {
    id: SEED_IDS.branches.sukabangun,
    regionId: SEED_IDS.regions.palembang,
    code: 'FG-PLG-03',
    name: 'Fresh Sukabangun',
    address: 'Kawasan Sukabangun, Kec. Sukarami, Kota Palembang, Sumatera Selatan',
    latitude: -2.945,
    longitude: 104.735,
    freeShippingMin: 85000,
    deliveryFee: 10000,
    hours: { 'Senin-Minggu': '08:00-21:00' },
    whatsapp: null,
  },
  {
    id: SEED_IDS.branches.talker,
    regionId: SEED_IDS.regions.palembang,
    code: 'FG-PLG-04',
    name: 'Fresh Talker (Talang Keramat)',
    address: 'Kawasan Talang Keramat, Palembang, Sumatera Selatan',
    latitude: -3.02,
    longitude: 104.78,
    freeShippingMin: 85000,
    deliveryFee: 10000,
    hours: { 'Senin-Minggu': '08:00-21:00' },
    whatsapp: null,
  },
  {
    id: SEED_IDS.branches.oneMayang,
    regionId: SEED_IDS.regions.jambi,
    code: 'FG-JMB-01',
    name: 'Fresh One Mayang',
    address: 'Jl. Ir. H. Juanda, Simpang III Sipin, Kec. Kota Baru, Kota Jambi, Jambi 36129',
    latitude: -1.6109,
    longitude: 103.5741,
    freeShippingMin: 75000,
    deliveryFee: 8000,
    hours: { 'Senin-Minggu': '08:00-21:00' },
    whatsapp: null,
  },
  {
    id: SEED_IDS.branches.tugujuang,
    regionId: SEED_IDS.regions.jambi,
    code: 'FG-JMB-02',
    name: 'Fresh Mart Tugujuang',
    address: 'Kawasan Tugu Juang, Kec. Telanaipura, Kota Jambi, Jambi',
    latitude: -1.6065,
    longitude: 103.5815,
    freeShippingMin: 75000,
    deliveryFee: 8000,
    hours: { 'Senin-Minggu': '08:00-21:00' },
    whatsapp: null,
  },
  {
    id: SEED_IDS.branches.talangBakung,
    regionId: SEED_IDS.regions.jambi,
    code: 'FG-JMB-03',
    name: 'Fresh Talang Bakung',
    address: 'Kawasan Talang Bakung, Kec. Paal Merah, Kota Jambi, Jambi',
    latitude: -1.6392,
    longitude: 103.5948,
    freeShippingMin: 75000,
    deliveryFee: 8000,
    hours: { 'Senin-Minggu': '08:00-21:00' },
    whatsapp: null,
  },
  {
    id: SEED_IDS.branches.selincah,
    regionId: SEED_IDS.regions.jambi,
    code: 'FG-JMB-04',
    name: 'Fresh Selincah',
    address: 'Jl. Sentot Ali Basa, Payo Selincah, Kec. Jambi Tim., Kota Jambi, Jambi 36135',
    latitude: -1.6039,
    longitude: 103.6302,
    freeShippingMin: 75000,
    deliveryFee: 8000,
    hours: { 'Senin-Minggu': '08:00-21:00' },
    whatsapp: null,
  },
  {
    id: SEED_IDS.branches.jatiuwung,
    regionId: SEED_IDS.regions.tangerang,
    code: 'FG-TNG-01',
    name: 'Fresh Jatiuwung',
    address:
      'Jl. Gatot Subroto, RT.001/RW.003, Jatiuwung, Kec. Cibodas, Kota Tangerang, Banten 15237',
    latitude: -6.1548,
    longitude: 106.5825,
    freeShippingMin: 80000,
    deliveryFee: 9000,
    hours: { 'Senin-Minggu': '08:00-21:30' },
    whatsapp: '0813-6732-2112',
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

function catalogImage(sku: string): string {
  return `/images/products/${sku}.webp`;
}

export function buildProductDescription(
  name: string,
  category: string,
  unit: string,
  isTebusMurah = false,
): string {
  const tebusNote = isTebusMurah
    ? ' Produk ini tersedia dengan harga spesial Tebus Murah setelah memenuhi syarat minimum belanja pada cabang aktif.'
    : '';

  if (category.includes('Buah')) {
    return `${name} merupakan buah segar pilihan harian yang disortir langsung oleh tim kualitas Fresh Swalayan untuk menjaga rasa manis alami, aroma, dan tingkat kematangan terbaik. Dikemas higienis dalam satuan ${unit} agar aman selama pengantaran. Saran penyimpanan: simpan di laci pendingin kulkas (4–8°C) dan cuci bersih dengan air mengalir sebelum dikonsumsi.${tebusNote}`;
  }
  if (category.includes('Sayur')) {
    return `${name} dipetik dan dikirim rutin dari mitra pemasok lokal agar tetap renyah, bersih, dan kaya nutrisi. Dikemas rapi dalam satuan ${unit} yang siap diolah untuk masakan harian keluarga. Saran penyimpanan: simpan dalam wadah tertutup atau chiller kulkas (2–6°C) dan segera konsumsi dalam 2–3 hari untuk kesegaran optimal.${tebusNote}`;
  }
  if (category.includes('Susu') || category.includes('Minum')) {
    return `${name} diproses secara higienis dengan standar mutu terjaga untuk memenuhi kebutuhan hidrasi dan nutrisi keluarga setiap hari. Hadir dalam kemasan ${unit} yang tersegel rapat dan praktis disajikan. Saran penyimpanan: simpan di tempat sejuk dan kering jauh dari sinar matahari langsung; setelah dibuka, simpan di kulkas dan habiskan dalam 2–4 hari.${tebusNote}`;
  }
  if (category.includes('Makanan')) {
    return `${name} dibuat dari bahan pilihan dengan cita rasa konsisten untuk menemani menu praktis dan camilan harian keluarga. Dikemas rapat dalam satuan ${unit} dengan tanggal kedaluwarsa terpantau di setiap cabang. Saran penyimpanan: simpan di tempat sejuk, kering, dan tertutup rapat setelah kemasan dibuka.${tebusNote}`;
  }
  if (category.includes('Perawatan')) {
    return `${name} diformulasikan untuk perawatan kebersihan dan kenyamanan harian seluruh anggota keluarga dengan kualitas terjamin asli. Dikemas praktis dalam satuan ${unit} yang mudah digunakan dan disimpan. Saran penyimpanan: tutup rapat setelah pemakaian dan simpan di tempat kering pada suhu ruang serta hindari paparan panas berlebih.${tebusNote}`;
  }
  if (category.includes('Kebersihan') || category.includes('Rumah')) {
    return `${name} membantu menjaga kebersihan rumah tangga secara efektif dan efisien dengan formula terpercaya. Hadir dalam kemasan ${unit} yang kuat dan tidak mudah bocor saat pengiriman. Saran penyimpanan: simpan di tempat kering pada suhu ruang, jauhkan dari jangkauan anak-anak dan bahan makanan.${tebusNote}`;
  }
  return `${name} merupakan bahan pokok berkualitas pilihan dengan mutu terjamin dan stok rutin di seluruh gerai Fresh Swalayan. Dikemas rapat dalam satuan ${unit} untuk menjaga kebersihan serta kualitas isi hingga ke dapur Anda. Saran penyimpanan: simpan di tempat sejuk, kering, dan terhindar dari sinar matahari langsung; tutup rapat kembali setelah dibuka.${tebusNote}`;
}

const CATALOG_PRODUCTS: ProductSeed[] = PRODUCT_CATALOG.map((product) => ({
  id: productIdForSku(product.sku),
  sku: product.sku,
  barcode: null,
  name: product.name,
  category: product.category,
  unit: product.unit,
  description: buildProductDescription(product.name, product.category, product.unit, false),
  imageUrl: catalogImage(product.sku),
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
    description: buildProductDescription(
      'Vipco Minyak Goreng Sawit Pouch 1 Liter',
      'Sembako & Bahan Pokok',
      'Pouch 1 Liter',
      true,
    ),
    imageUrl: '/images/products/FG-SMB-002.webp',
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
    description: buildProductDescription(
      'Gulaku Gula Kristal Putih Premium 1 Kg',
      'Sembako & Bahan Pokok',
      'Pack 1 Kg',
      true,
    ),
    imageUrl: '/images/products/FG-SMB-005.webp',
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
    description: buildProductDescription(
      'Frisian Flag Susu UHT Purefarm Full Cream 946 ml',
      'Susu & Minuman',
      'Kotak 946 ml',
      true,
    ),
    imageUrl: '/images/products/FG-MNM-001.webp',
    isTebusMurah: true,
    tebusMinSpend: 50000,
    basePrice: 18900,
    promoPrice: 13900,
    initialStock: 12,
  },
];

export const SEED_PRODUCTS = [...CATALOG_PRODUCTS, ...TEBUS_PRODUCTS];
const PRODUCTS: ProductSeed[] = SEED_PRODUCTS;

/**
 * Stok awal demo per cabang. FG-JMB-01 dipertahankan sesuai skenario uji
 * integrasi; cabang lain memakai variasi deterministik agar tampilan stok
 * tidak seragam tanpa mengarang angka acak.
 */
const STOCK_OVERRIDES: Record<string, Record<string, number>> = {
  [SEED_IDS.branches.oneMayang]: {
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
};

function initialStockFor(
  branchId: string,
  branchIndex: number,
  productIndex: number,
  product: ProductSeed,
): number {
  const explicit = STOCK_OVERRIDES[branchId]?.[product.id];
  if (explicit !== undefined) return explicit;
  if (product.sku === 'FG-SMB-008') return branchIndex % 3 === 0 ? 0 : 20 + branchIndex;
  return Math.max(1, product.initialStock - ((branchIndex * 11 + productIndex * 7) % 35));
}

const MEMBER_SEED = {
  id: SEED_IDS.member,
  phone: '081274001122',
  name: 'Budi Santoso',
  code: 'FGJ-2026-8841',
  email: '',
  birthDate: '1994-05-14',
  tier: 'GOLD',
  points: SEED_POINTS_MEMBER,
  freshStar: 450,
  stamp: 4,
  memberSince: '2026-03-02',
};

const VOUCHER_SEEDS = [
  {
    id: SEED_IDS.vouchers.freshhemat10,
    code: 'FRESHHEMAT10',
    title: 'Potongan Belanja Rp 10.000',
    description: 'Berlaku untuk belanja harian di semua cabang Fresh Group.',
    type: 'fixed',
    value: 10000,
    minPurchase: 50000,
    quota: 1000,
  },
  {
    id: SEED_IDS.vouchers.ongkirgratis,
    code: 'ONGKIRGRATIS',
    title: 'Gratis Ongkos Kirim',
    description: 'Subsidi ongkir kurir untuk pesanan antar di cabang aktif.',
    type: 'free_shipping',
    value: 10000,
    minPurchase: 40000,
    quota: 1000,
  },
  {
    id: SEED_IDS.vouchers.freshbaru25,
    code: 'FRESHBARU25',
    title: 'Diskon Pengguna Baru Rp 25.000',
    description: 'Potongan belanja pertama untuk member baru di cabang aktif.',
    type: 'fixed',
    value: 25000,
    minPurchase: 100000,
    quota: 500,
  },
  {
    id: SEED_IDS.vouchers.kasirfresh5,
    code: 'KASIRFRESH5',
    title: 'Potongan Kasir Toko Rp 5.000',
    description: 'Potongan khusus pembayaran langsung di kasir gerai Fresh Swalayan.',
    type: 'fixed',
    value: 5000,
    minPurchase: 50000,
    quota: 1000,
  },
] as const;

const PROMOTION_SEEDS = [
  {
    id: SEED_IDS.promotions.hargaSuper,
    branchId: null,
    code: 'HARGA-SUPER-NASIONAL',
    title: 'Harga Super Hari Ini',
    description:
      'Penawaran terbatas langsung dari gerai pilihan Anda. Hemat hingga 25% untuk kebutuhan harian.',
    type: 'percentage',
    value: 25,
    minPurchase: 50000,
    endsAt: '2026-12-31T23:59:59+07:00',
  },
  {
    id: SEED_IDS.promotions.gratisOngkir,
    branchId: null,
    code: 'GRATIS-ONGKIR-NASIONAL',
    title: 'Gratis Ongkir',
    description: 'Gratis ongkos kirim untuk layanan Pesan Antar dari gerai pilihan Anda.',
    type: 'free_shipping',
    value: 8000,
    minPurchase: 75000,
    endsAt: '2026-12-31T23:59:59+07:00',
  },
  {
    id: SEED_IDS.promotions.promoUlu,
    branchId: SEED_IDS.branches.ulu,
    code: 'PROMO-ULU-10',
    title: 'Potongan Rp 10.000 Khusus Ulu',
    description: 'Potongan belanja khusus pelanggan Fresh Ulu Palembang.',
    type: 'fixed',
    value: 10000,
    minPurchase: 75000,
    endsAt: '2026-12-31T23:59:59+07:00',
  },
  {
    id: SEED_IDS.promotions.promoOneMayang,
    branchId: SEED_IDS.branches.oneMayang,
    code: 'PROMO-JMB-05',
    title: 'Potongan Rp 5.000 Khusus One Mayang',
    description: 'Potongan belanja khusus pelanggan Fresh One Mayang.',
    type: 'fixed',
    value: 5000,
    minPurchase: 50000,
    endsAt: '2026-12-31T23:59:59+07:00',
  },
] as const;

async function upsertVoucher(
  db: Queryable,
  voucher: (typeof VOUCHER_SEEDS)[number],
): Promise<void> {
  await db.query(
    `INSERT INTO vouchers (id, code, title, description, discount_type, discount_value, min_purchase,
       quota, valid_until, is_active)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, '2026-12-31T23:59:59+07:00', TRUE)
     ON CONFLICT (id) DO UPDATE SET
       code = EXCLUDED.code,
       title = EXCLUDED.title,
       description = EXCLUDED.description,
       discount_type = EXCLUDED.discount_type,
       discount_value = EXCLUDED.discount_value,
       min_purchase = EXCLUDED.min_purchase,
       quota = EXCLUDED.quota,
       valid_until = EXCLUDED.valid_until,
       is_active = EXCLUDED.is_active`,
    [
      voucher.id,
      voucher.code,
      voucher.title,
      voucher.description,
      voucher.type,
      voucher.value,
      voucher.minPurchase,
      voucher.quota,
    ],
  );
}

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
         free_shipping_min, delivery_fee, safety_stock_buffer, is_active, operational_hours,
         whatsapp)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 2, TRUE, $10::jsonb, $11)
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
         operational_hours = EXCLUDED.operational_hours,
         whatsapp = EXCLUDED.whatsapp`,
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
        branch.whatsapp,
      ],
    );
  }

  const defaultMemberPasswordHash = hashPassword(DEFAULT_MEMBER_SEED_PASSWORD);

  await db.query(
    `INSERT INTO users (id, phone_number, full_name, member_code, role, assigned_branch_id,
       points_balance, tier, fresh_star, stamp, member_since, email, birth_date)
     VALUES ($1, $2, $3, $4, 'customer', NULL, $5, $6, $7, $8, $9::date, $10, $11::date)
     ON CONFLICT (id) DO UPDATE SET
       phone_number = EXCLUDED.phone_number,
       full_name = EXCLUDED.full_name,
       member_code = EXCLUDED.member_code,
       role = EXCLUDED.role,
       assigned_branch_id = EXCLUDED.assigned_branch_id,
       tier = EXCLUDED.tier,
       fresh_star = EXCLUDED.fresh_star,
       stamp = EXCLUDED.stamp,
       member_since = EXCLUDED.member_since,
       email = EXCLUDED.email,
       birth_date = EXCLUDED.birth_date`,
    [
      MEMBER_SEED.id,
      MEMBER_SEED.phone,
      MEMBER_SEED.name,
      MEMBER_SEED.code,
      MEMBER_SEED.points,
      MEMBER_SEED.tier,
      MEMBER_SEED.freshStar,
      MEMBER_SEED.stamp,
      MEMBER_SEED.memberSince,
      MEMBER_SEED.email,
      MEMBER_SEED.birthDate,
    ],
  );

  await db.query(
    `INSERT INTO user_credentials (user_id, password_hash)
     VALUES ($1, $2)
     ON CONFLICT (user_id) DO NOTHING`,
    [MEMBER_SEED.id, defaultMemberPasswordHash],
  );

  await db.query(
    `INSERT INTO users (id, phone_number, full_name, member_code, role, assigned_branch_id)
     VALUES ($1, '081274002201', 'Kepala Toko Mayang', 'FGA-JMB-01', 'branch_admin', $2)
     ON CONFLICT (id) DO UPDATE SET
       phone_number = EXCLUDED.phone_number,
       full_name = EXCLUDED.full_name,
       member_code = EXCLUDED.member_code,
       role = EXCLUDED.role,
       assigned_branch_id = EXCLUDED.assigned_branch_id`,
    [SEED_IDS.admin, SEED_IDS.branches.oneMayang],
  );

  await db.query(
    `INSERT INTO user_credentials (user_id, password_hash)
     VALUES ($1, $2)
     ON CONFLICT (user_id) DO NOTHING`,
    [SEED_IDS.admin, defaultMemberPasswordHash],
  );

  await db.query(
    `INSERT INTO users (id, phone_number, full_name, member_code, role, assigned_branch_id)
     VALUES ($1, '081274000001', 'Admin Pusat Fresh Group', 'FGH-2026-0001', 'hq_admin', NULL)
     ON CONFLICT (id) DO UPDATE SET
       phone_number = EXCLUDED.phone_number,
       full_name = EXCLUDED.full_name,
       member_code = EXCLUDED.member_code,
       role = EXCLUDED.role,
       assigned_branch_id = EXCLUDED.assigned_branch_id`,
    [SEED_IDS.hqAdmin],
  );

  await db.query(
    `INSERT INTO user_credentials (user_id, password_hash)
     VALUES ($1, $2)
     ON CONFLICT (user_id) DO NOTHING`,
    [SEED_IDS.hqAdmin, defaultMemberPasswordHash],
  );

  await db.query(
    `INSERT INTO users (id, phone_number, full_name, member_code, role, assigned_branch_id)
     VALUES ($1, '081274009901', 'Rian Hidayat', 'FGC-JMB-01', 'courier', $2)
     ON CONFLICT (id) DO UPDATE SET
       phone_number = EXCLUDED.phone_number,
       full_name = EXCLUDED.full_name,
       member_code = EXCLUDED.member_code,
       role = EXCLUDED.role,
       assigned_branch_id = EXCLUDED.assigned_branch_id`,
    [SEED_IDS.courier, SEED_IDS.branches.oneMayang],
  );

  await db.query(
    `INSERT INTO user_credentials (user_id, password_hash)
     VALUES ($1, $2)
     ON CONFLICT (user_id) DO NOTHING`,
    [SEED_IDS.courier, defaultMemberPasswordHash],
  );

  for (const [productIndex, product] of PRODUCTS.entries()) {
    await db.query(
      `INSERT INTO products (id, sku, barcode, name, category, unit, description, image_url,
         is_tebus_murah, tebus_murah_min_spend)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
       ON CONFLICT (id) DO UPDATE SET
         sku = EXCLUDED.sku,
         barcode = EXCLUDED.barcode,
         name = EXCLUDED.name,
         category = EXCLUDED.category,
         unit = EXCLUDED.unit,
         description = CASE
           WHEN length(btrim(products.description)) = 0 THEN EXCLUDED.description
           ELSE products.description
         END,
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
        product.description,
        product.imageUrl,
        product.isTebusMurah,
        product.tebusMinSpend,
      ],
    );

    for (const [branchIndex, branch] of BRANCHES.entries()) {
      const stock = initialStockFor(branch.id, branchIndex, productIndex, product);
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

  for (const voucher of VOUCHER_SEEDS) {
    await upsertVoucher(db, voucher);
  }

  for (const voucher of VOUCHER_SEEDS) {
    await db.query(
      `INSERT INTO user_vouchers (user_id, voucher_id, status)
       VALUES ($1, $2, 'available')
       ON CONFLICT (user_id, voucher_id) DO NOTHING`,
      [MEMBER_SEED.id, voucher.id],
    );
  }

  for (const promotion of PROMOTION_SEEDS) {
    await db.query(
      `INSERT INTO promotions (id, branch_id, code, title, description, discount_type,
         discount_value, min_purchase, ends_at, is_active)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, TRUE)
       ON CONFLICT (code) DO UPDATE SET
         branch_id = EXCLUDED.branch_id,
         title = EXCLUDED.title,
         description = EXCLUDED.description,
         discount_type = EXCLUDED.discount_type,
         discount_value = EXCLUDED.discount_value,
         min_purchase = EXCLUDED.min_purchase,
         ends_at = EXCLUDED.ends_at,
         is_active = EXCLUDED.is_active`,
      [
        promotion.id,
        promotion.branchId,
        promotion.code,
        promotion.title,
        promotion.description,
        promotion.type,
        promotion.value,
        promotion.minPurchase,
        promotion.endsAt,
      ],
    );
  }

  for (const branch of BRANCHES) {
    for (const product of TEBUS_PRODUCTS) {
      const specialPrice = product.promoPrice ?? product.basePrice;
      await db.query(
        `INSERT INTO tebus_murah_items (product_id, branch_id, required_min_spend,
           special_price, is_active)
         VALUES ($1, $2, $3, $4, TRUE)
         ON CONFLICT (product_id, branch_id) DO UPDATE SET
           required_min_spend = EXCLUDED.required_min_spend,
           special_price = EXCLUDED.special_price,
           is_active = EXCLUDED.is_active`,
        [product.id, branch.id, product.tebusMinSpend ?? 50000, specialPrice],
      );
    }
  }

  await db.query(
    `INSERT INTO store_receipts (id, receipt_number, user_id, branch_id, total_amount,
       points_earned, purchased_at)
     VALUES ($1, 'STR-PLG01-20261128-0001', $2, $3, 129300, 129, '2026-11-28T10:15:00+07:00')
     ON CONFLICT (receipt_number) DO UPDATE SET
       total_amount = EXCLUDED.total_amount,
       points_earned = EXCLUDED.points_earned,
       purchased_at = EXCLUDED.purchased_at`,
    [SEED_IDS.receipt, MEMBER_SEED.id, SEED_IDS.branches.ulu],
  );

  const receiptItems = [
    { productId: SEED_IDS.products.beras, qty: 1, unitPrice: 74500 },
    { productId: SEED_IDS.products.minyak, qty: 1, unitPrice: 35900 },
    { productId: SEED_IDS.products.susu, qty: 1, unitPrice: 18900 },
  ];
  for (const item of receiptItems) {
    await db.query(
      `INSERT INTO store_receipt_items (receipt_id, product_id, qty, unit_price)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (receipt_id, product_id) DO UPDATE SET
         qty = EXCLUDED.qty,
         unit_price = EXCLUDED.unit_price`,
      [SEED_IDS.receipt, item.productId, item.qty, item.unitPrice],
    );
  }

  const addressSeeds = [
    {
      id: SEED_IDS.addresses.utama,
      label: 'Rumah',
      recipientName: MEMBER_SEED.name,
      whatsapp: MEMBER_SEED.phone,
      city: 'Jambi',
      streetDetail:
        'Jl. Prof. Dr. Sumantri Brojonegoro No. 18, Sipin, Kec. Telanaipura, Kota Jambi',
      isPrimary: true,
    },
    {
      id: SEED_IDS.addresses.kantor,
      label: 'Kantor',
      recipientName: MEMBER_SEED.name,
      whatsapp: MEMBER_SEED.phone,
      city: 'Jambi',
      streetDetail: 'Jl. Jenderal Sudirman No. 48, Tambak Sari, Kec. Jambi Selatan, Kota Jambi',
      isPrimary: false,
    },
  ];
  for (const addr of addressSeeds) {
    await db.query(
      `INSERT INTO user_addresses (
         id, user_id, label, recipient_name, whatsapp, city, street_detail, is_primary
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       ON CONFLICT (id) DO NOTHING`,
      [
        addr.id,
        MEMBER_SEED.id,
        addr.label,
        addr.recipientName,
        addr.whatsapp,
        addr.city,
        addr.streetDetail,
        addr.isPrimary,
      ],
    );
  }

  const pointLedgerSeeds = [
    {
      id: SEED_IDS.pointLedgers.receipt,
      source: 'offline_pos_scan',
      delta: 129,
      balanceAfter: 12500,
      title: 'Poin Belanja Toko · Fresh Ulu Palembang',
      description: 'Tambahan poin dari transaksi kasir QR Member.',
      createdAt: '2026-11-28T10:15:00+07:00',
    },
    {
      id: SEED_IDS.pointLedgers.order,
      source: 'online_order',
      delta: 420,
      balanceAfter: 12371,
      title: 'Pesanan Aplikasi · Fresh One Mayang',
      description: 'Perolehan poin belanja kebutuhan rumah tangga.',
      createdAt: '2026-11-25T14:20:00+07:00',
    },
    {
      id: SEED_IDS.pointLedgers.redeem,
      source: 'redemption',
      delta: -2500,
      balanceAfter: 11951,
      title: 'Potongan Checkout · Aplikasi',
      description: 'Penggunaan saldo Fresh Poin untuk potongan pembayaran.',
      createdAt: '2026-11-22T09:10:00+07:00',
    },
    {
      id: SEED_IDS.pointLedgers.bonus,
      source: 'online_order',
      delta: 1200,
      balanceAfter: 14451,
      title: 'Bonus Poin Member',
      description: 'Apresiasi transaksi rutin bulanan Fresh Group.',
      createdAt: '2026-11-14T16:00:00+07:00',
    },
  ];
  for (const ledger of pointLedgerSeeds) {
    await db.query(
      `INSERT INTO point_ledgers (
         id, user_id, order_id, source, delta_points, balance_after, title, description, created_at
       )
       VALUES ($1, $2, NULL, $3, $4, $5, $6, $7, $8::timestamptz)
       ON CONFLICT (id) DO NOTHING`,
      [
        ledger.id,
        MEMBER_SEED.id,
        ledger.source,
        ledger.delta,
        ledger.balanceAfter,
        ledger.title,
        ledger.description,
        ledger.createdAt,
      ],
    );
  }

  const routineItemSeeds = [
    {
      productId: SEED_IDS.products.beras,
      defaultQty: 1,
      notes: 'Pilih karung yang utuh tidak sobek',
      isFavorite: true,
      orderCount: 8,
      lastOrderedAt: '2026-11-28T10:15:00+07:00',
    },
    {
      productId: SEED_IDS.products.minyak,
      defaultQty: 2,
      notes: null,
      isFavorite: true,
      orderCount: 6,
      lastOrderedAt: '2026-11-25T14:20:00+07:00',
    },
    {
      productId: SEED_IDS.products.susu,
      defaultQty: 3,
      notes: 'Varian Full Cream',
      isFavorite: false,
      orderCount: 5,
      lastOrderedAt: '2026-11-25T14:20:00+07:00',
    },
    {
      productId: SEED_IDS.products.telur,
      defaultQty: 1,
      notes: 'Pilih yang cangkangnya bersih',
      isFavorite: true,
      orderCount: 9,
      lastOrderedAt: '2026-11-22T09:10:00+07:00',
    },
    {
      productId: SEED_IDS.products.gula,
      defaultQty: 2,
      notes: null,
      isFavorite: false,
      orderCount: 4,
      lastOrderedAt: '2026-11-18T11:00:00+07:00',
    },
    {
      productId: SEED_IDS.products.ayam,
      defaultQty: 1,
      notes: 'Potong 8 bagian',
      isFavorite: false,
      orderCount: 7,
      lastOrderedAt: '2026-11-20T08:30:00+07:00',
    },
  ];
  for (const item of routineItemSeeds) {
    await db.query(
      `INSERT INTO user_routine_items (
         user_id, product_id, default_qty, notes, is_favorite, order_count, last_ordered_at
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7::timestamptz)
       ON CONFLICT (user_id, product_id) DO NOTHING`,
      [
        MEMBER_SEED.id,
        item.productId,
        item.defaultQty,
        item.notes,
        item.isFavorite,
        item.orderCount,
        item.lastOrderedAt,
      ],
    );
  }

  const bannerSeeds = [
    {
      id: 'aaaa1111-1111-4111-8111-111111111101',
      title: 'Harga Super Mingguan Fresh Swalayan',
      subtitle: 'Hemat hingga 25% untuk sembako, buah segar, dan kebutuhan dapur.',
      badge: 'HARGA SUPER',
      imageUrl: '/images/products/FG-SMB-001.webp',
      targetPath: '/promo',
      sortOrder: 1,
    },
    {
      id: 'aaaa1111-1111-4111-8111-111111111102',
      title: 'Tebus Murah Mulai Belanja Rp 50.000',
      subtitle: 'Lengkapi keranjang dan pilih produk tebus murah pilihan gerai.',
      badge: 'TEBUS MURAH',
      imageUrl: '/images/products/FG-SMB-002.webp',
      targetPath: '/promo',
      sortOrder: 2,
    },
  ];
  for (const banner of bannerSeeds) {
    await db.query(
      `INSERT INTO hero_banners (
         id, title, subtitle, badge, image_url, target_path, starts_at, ends_at, sort_order, is_active
       )
       VALUES ($1, $2, $3, $4, $5, $6, NOW() - INTERVAL '1 day', NOW() + INTERVAL '90 days', $7, TRUE)
       ON CONFLICT (id) DO NOTHING`,
      [
        banner.id,
        banner.title,
        banner.subtitle,
        banner.badge,
        banner.imageUrl,
        banner.targetPath,
        banner.sortOrder,
      ],
    );
  }
}
