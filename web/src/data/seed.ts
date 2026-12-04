import { PRODUCT_CATEGORIES, PRODUCT_CATALOG, type ProductCategoryCode } from './product-catalog';

export type City = string;

export interface Branch {
  id: string;
  code: string;
  city: City;
  name: string;
  area: string;
  hours: string;
  /** Jarak contoh saat lokasi perangkat tidak tersedia. */
  distance: string;
  /** Titik perkiraan cabang untuk saran "lokasi terdekat" (haversine). */
  lat: number;
  lng: number;
  freeShip: number;
  deliveryFee: number;
  tebusMin: number;
  address: string;
  whatsapp?: string;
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
  img: string;
  jsm?: boolean;
  soldOut?: boolean;
  grosir?: { qty: number; price: number };
}

export const BRANCHES: Branch[] = [
  {
    id: 'br-jmb-01',
    code: 'FG-JMB-01',
    city: 'Jambi',
    name: 'Fresh One Mayang',
    area: 'Simpang III Sipin',
    hours: '08.00–21.00',
    distance: '3,4 km',
    lat: -1.6109,
    lng: 103.5741,
    freeShip: 75000,
    deliveryFee: 8000,
    tebusMin: 50000,
    address: 'Jl. Ir. H. Juanda, Simpang III Sipin, Kec. Kota Baru, Kota Jambi 36129',
  },
  {
    id: 'br-jmb-02',
    code: 'FG-JMB-02',
    city: 'Jambi',
    name: 'Fresh Mart Tugujuang',
    area: 'Telanaipura',
    hours: '08.00–21.00',
    distance: '2,1 km',
    lat: -1.6065,
    lng: 103.5815,
    freeShip: 75000,
    deliveryFee: 8000,
    tebusMin: 50000,
    address: 'Kawasan Tugu Juang, Kec. Telanaipura, Kota Jambi, Jambi',
  },
  {
    id: 'br-jmb-03',
    code: 'FG-JMB-03',
    city: 'Jambi',
    name: 'Fresh Talang Bakung',
    area: 'Paal Merah',
    hours: '08.00–21.00',
    distance: '5,0 km',
    lat: -1.6392,
    lng: 103.5948,
    freeShip: 75000,
    deliveryFee: 8000,
    tebusMin: 50000,
    address: 'Kawasan Talang Bakung, Kec. Paal Merah, Kota Jambi, Jambi',
  },
  {
    id: 'br-jmb-04',
    code: 'FG-JMB-04',
    city: 'Jambi',
    name: 'Fresh Selincah',
    area: 'Jambi Timur',
    hours: '08.00–21.00',
    distance: '1,2 km',
    lat: -1.6039,
    lng: 103.6302,
    freeShip: 75000,
    deliveryFee: 8000,
    tebusMin: 50000,
    address: 'Jl. Sentot Ali Basa, Payo Selincah, Kec. Jambi Tim., Kota Jambi 36135',
  },
  {
    id: 'br-plg-01',
    code: 'FG-PLG-01',
    city: 'Palembang',
    name: 'Fresh Ulu Palembang',
    area: '7 Ulu',
    hours: '09.00–21.00',
    distance: '1,8 km',
    lat: -3.0083,
    lng: 104.7552,
    freeShip: 85000,
    deliveryFee: 10000,
    tebusMin: 50000,
    whatsapp: '0852-8368-5588',
    address:
      'Jl. Jenderal Ahmad Yani, 7 Ulu, Kec. Seberang Ulu I, Kota Palembang, Sumatera Selatan 30111',
  },
  {
    id: 'br-plg-02',
    code: 'FG-PLG-02',
    city: 'Palembang',
    name: 'Fresh Sekip',
    area: 'Sekip',
    hours: '08.00–21.00',
    distance: '3,2 km',
    lat: -2.978,
    lng: 104.744,
    freeShip: 85000,
    deliveryFee: 10000,
    tebusMin: 50000,
    address: 'Kawasan Sekip, Kota Palembang, Sumatera Selatan',
  },
  {
    id: 'br-plg-03',
    code: 'FG-PLG-03',
    city: 'Palembang',
    name: 'Fresh Sukabangun',
    area: 'Sukarami',
    hours: '08.00–21.00',
    distance: '4,6 km',
    lat: -2.945,
    lng: 104.735,
    freeShip: 85000,
    deliveryFee: 10000,
    tebusMin: 50000,
    address: 'Kawasan Sukabangun, Kec. Sukarami, Kota Palembang, Sumatera Selatan',
  },
  {
    id: 'br-plg-04',
    code: 'FG-PLG-04',
    city: 'Palembang',
    name: 'Fresh Talker',
    area: 'Talang Keramat',
    hours: '08.00–21.00',
    distance: '6,1 km',
    lat: -3.02,
    lng: 104.78,
    freeShip: 85000,
    deliveryFee: 10000,
    tebusMin: 50000,
    address: 'Kawasan Talang Keramat, Palembang, Sumatera Selatan',
  },
  {
    id: 'br-tng-01',
    code: 'FG-TNG-01',
    city: 'Tangerang',
    name: 'Fresh Jatiuwung',
    area: 'Cibodas',
    hours: '08.00–21.30',
    distance: '4,2 km',
    lat: -6.1548,
    lng: 106.5825,
    freeShip: 80000,
    deliveryFee: 9000,
    tebusMin: 50000,
    whatsapp: '0813-6732-2112',
    address:
      'Jl. Gatot Subroto, RT.001/RW.003, Jatiuwung, Kec. Cibodas, Kota Tangerang, Banten 15237',
  },
];

export const CITIES: City[] = ['Jambi', 'Palembang', 'Tangerang'];

function skuImage(sku: string): string {
  return `/images/products/${sku}.png`;
}

const PRODUCT_PRESENTATION: Record<string, Partial<Product>> = {
  'FG-SMB-003': {
    id: 'beras',
    base: 74500,
    price: 67900,
    img: skuImage('FG-SMB-003'),
    jsm: true,
    grosir: { qty: 2, price: 65900 },
  },
  'FG-SMB-001': {
    id: 'minyak',
    base: 35900,
    price: 32500,
    img: skuImage('FG-SMB-001'),
    jsm: true,
    grosir: { qty: 3, price: 31500 },
  },
  'FG-BUH-002': {
    id: 'apel',
    base: 37900,
    price: 35000,
    img: skuImage('FG-BUH-002'),
    jsm: true,
  },
  'FG-MNM-001': {
    id: 'susu',
    base: 18900,
    price: 17900,
    img: skuImage('FG-MNM-001'),
    jsm: true,
    grosir: { qty: 3, price: 17200 },
  },
  'FG-SMB-008': {
    id: 'telur',
    base: 28500,
    price: 28500,
    img: skuImage('FG-SMB-008'),
    soldOut: true,
  },
  'FG-SMB-005': {
    id: 'gula',
    base: 17500,
    price: 17500,
    img: skuImage('FG-SMB-005'),
    grosir: { qty: 5, price: 16800 },
  },
  'FG-MKN-001': {
    id: 'ayam',
    base: 3200,
    price: 3200,
    img: skuImage('FG-MKN-001'),
  },
  'FG-SYR-001': {
    id: 'sayur',
    base: 4500,
    price: 4500,
    img: skuImage('FG-SYR-001'),
  },
};

function slugifyProductName(name: string): string {
  return name
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function buildProductDescription(
  name: string,
  category: string,
  unit: string,
  isTebus = false,
): string {
  const tebusPrefix = isTebus
    ? 'Produk promo Tebus Murah pilihan Fresh Swalayan dengan syarat minimum belanja cabang. '
    : '';
  const lowerCat = category.toLowerCase();
  if (lowerCat.includes('buah')) {
    return `${tebusPrefix}${name} (${unit}) diseleksi setiap pagi dari pemasok tepercaya untuk menjaga rasa manis alami, tekstur renyah, dan kesegaran optimal. Dikemas higienis sebelum diantar atau diambil di toko. Saran penyimpanan: simpan di laci chiller kulkas pada suhu 2–6°C dan cuci bersih sebelum disajikan.`;
  }
  if (lowerCat.includes('sayur')) {
    return `${tebusPrefix}${name} (${unit}) dipetik segar dan melalui sortir mutu harian oleh petugas gerai Fresh Swalayan agar daun dan tekstur tetap prima. Cocok untuk tumisan, sup, maupun hidangan keluarga sehari-hari. Saran penyimpanan: bungkus kering dalam wadah tertutup atau kantong berlubang di lemari pendingin.`;
  }
  if (lowerCat.includes('susu') || lowerCat.includes('minum')) {
    return `${tebusPrefix}${name} dalam kemasan ${unit} asli bersegel pabrik dengan kontrol tanggal kedaluwarsa rutin di setiap cabang. Praktis dinikmati kapan saja untuk menunjang kebutuhan cairan dan nutrisi harian keluarga. Saran penyimpanan: simpan di tempat sejuk terhindar dari sinar matahari langsung; setelah dibuka, simpan di kulkas dan segera habiskan.`;
  }
  if (lowerCat.includes('sembako')) {
    return `${tebusPrefix}${name} kemasan ${unit} berkualitas terjamin untuk kebutuhan pokok dapur sehari-hari. Produk diambil langsung dari distributor resmi dalam kondisi segel utuh dan diperiksa ulang saat pengemasan. Saran penyimpanan: simpan di wadah kering, bersih, tertutup rapat, dan jauh dari area lembap.`;
  }
  if (lowerCat.includes('makanan')) {
    return `${tebusPrefix}${name} (${unit}) hadir dengan kemasan resmi bersegel rapi untuk cita rasa konsisten dan praktis disajikan di rumah. Setiap unit diperiksa kondisi kemasan serta masa simpannya sebelum diserahkan ke pelanggan. Saran penyimpanan: letakkan di tempat sejuk dan kering serta tutup rapat kembali setelah dibuka.`;
  }
  if (lowerCat.includes('perawatan')) {
    return `${tebusPrefix}${name} kemasan ${unit} merupakan produk perawatan diri orisinal dari distributor resmi yang terjamin keasliannya. Nyaman digunakan untuk rutinitas kebersihan dan perawatan keluarga setiap hari. Saran penyimpanan: tutup rapat setelah pemakaian dan simpan di tempat kering pada suhu ruang.`;
  }
  return `${tebusPrefix}${name} kemasan ${unit} membantu menjaga kebersihan dan kenyamanan rumah tangga secara praktis dan efisien. Produk orisinal bersegel pabrik dengan pemeriksaan kemasan menyeluruh sebelum dikirim. Saran penyimpanan: simpan di tempat kering, terhindar dari panas berlebih, dan jauh dari jangkauan anak-anak.`;
}

export const PRODUCTS: Product[] = PRODUCT_CATALOG.map((catalogProduct) => {
  const category = PRODUCT_CATEGORIES.find((item) => item.code === catalogProduct.categoryCode);
  const presentation = PRODUCT_PRESENTATION[catalogProduct.sku] ?? {};
  const price = presentation.price ?? catalogProduct.sellPrice;

  if (!category) throw new Error(`Kategori ${catalogProduct.categoryCode} tidak ditemukan.`);

  return {
    id: presentation.id ?? catalogProduct.sku,
    sku: catalogProduct.sku,
    slug: slugifyProductName(catalogProduct.name),
    name: catalogProduct.name,
    cat: catalogProduct.category,
    catLabel: category.label,
    categoryCode: catalogProduct.categoryCode,
    department: catalogProduct.department,
    subCategory: catalogProduct.subCategory,
    brand: catalogProduct.brand,
    unit: catalogProduct.unit,
    description: buildProductDescription(
      catalogProduct.name,
      catalogProduct.category,
      catalogProduct.unit,
    ),
    base: presentation.base ?? catalogProduct.sellPrice,
    price,
    points: Math.floor(price / 1000),
    img: presentation.img ?? skuImage(catalogProduct.sku),
    ...(presentation.jsm ? { jsm: true } : {}),
    ...(presentation.soldOut ? { soldOut: true } : {}),
    ...(presentation.grosir ? { grosir: presentation.grosir } : {}),
  };
});

export interface FrequentItem {
  productId: string;
  timesPerMonth: number;
}

export const FREQUENT_ITEMS: FrequentItem[] = [
  { productId: 'sayur', timesPerMonth: 8 },
  { productId: 'susu', timesPerMonth: 6 },
  { productId: 'beras', timesPerMonth: 4 },
  { productId: 'apel', timesPerMonth: 3 },
  { productId: 'minyak', timesPerMonth: 2 },
];

export const ROUTINE_CADENCES = [
  { id: 'weekly', label: 'Mingguan', days: 7 },
  { id: 'biweekly', label: '2 minggu', days: 14 },
  { id: 'monthly', label: 'Bulanan', days: 30 },
] as const;

export type RoutineCadence = (typeof ROUTINE_CADENCES)[number]['id'];

export interface RoutineItem {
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

const isoDaysFromNow = (days: number): string => {
  const date = new Date();
  date.setHours(12, 0, 0, 0);
  date.setDate(date.getDate() + days);
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
};

export const ROUTINE_LISTS: RoutineList[] = [
  {
    id: 'routine-bulanan',
    name: 'Belanja Bulanan',
    cadence: 'monthly',
    nextDate: isoDaysFromNow(18),
    items: [
      { productId: 'beras', qty: 2 },
      { productId: 'minyak', qty: 2 },
      { productId: 'gula', qty: 1 },
      { productId: 'susu', qty: 2 },
    ],
  },
  {
    id: 'routine-dapur',
    name: 'Kebutuhan Dapur',
    cadence: 'weekly',
    nextDate: isoDaysFromNow(5),
    items: [
      { productId: 'sayur', qty: 2 },
      { productId: 'ayam', qty: 1 },
      { productId: 'apel', qty: 1 },
      { productId: 'gula', qty: 1 },
    ],
  },
];

export const TEBUS_PRODUCTS: Product[] = [
  {
    id: 'tebus-minyak',
    sku: 'FG-TEBUS-MINYAK-1L',
    slug: slugifyProductName('Vipco Minyak Goreng Sawit Pouch 1 Liter'),
    name: 'Vipco Minyak Goreng Sawit Pouch 1 Liter',
    cat: 'Sembako & Bahan Pokok',
    catLabel: 'Sembako',
    categoryCode: 'CAT-01',
    department: 'Dry Food / Groceries',
    subCategory: 'Minyak Goreng',
    brand: 'Vipco',
    unit: 'Pouch 1 Liter',
    description: buildProductDescription(
      'Vipco Minyak Goreng Sawit Pouch 1 Liter',
      'Sembako & Bahan Pokok',
      'Pouch 1 Liter',
      true,
    ),
    base: 18500,
    price: 12900,
    points: 13,
    img: '/images/products/FG-SMB-002.png',
  },
  {
    id: 'tebus-gula',
    sku: 'FG-TEBUS-GULA-1K',
    slug: slugifyProductName('Gulaku Gula Kristal Putih Premium 1 Kg'),
    name: 'Gulaku Gula Kristal Putih Premium 1 Kg',
    cat: 'Sembako & Bahan Pokok',
    catLabel: 'Sembako',
    categoryCode: 'CAT-01',
    department: 'Dry Food / Groceries',
    subCategory: 'Gula & Garam',
    brand: 'Gulaku',
    unit: 'Pack 1 Kg',
    description: buildProductDescription(
      'Gulaku Gula Kristal Putih Premium 1 Kg',
      'Sembako & Bahan Pokok',
      'Pack 1 Kg',
      true,
    ),
    base: 17500,
    price: 11500,
    points: 12,
    img: '/images/products/FG-SMB-005.png',
  },
  {
    id: 'tebus-susu',
    sku: 'FG-TEBUS-SUSU-1L',
    slug: slugifyProductName('Frisian Flag Susu UHT Purefarm Full Cream 946 ml'),
    name: 'Frisian Flag Susu UHT Purefarm Full Cream 946 ml',
    cat: 'Susu & Minuman',
    catLabel: 'Susu & Minum',
    categoryCode: 'CAT-03',
    department: 'Dry Food / Groceries',
    subCategory: 'Susu UHT & Steril',
    brand: 'Frisian Flag',
    unit: 'Kotak 946 ml',
    description: buildProductDescription(
      'Frisian Flag Susu UHT Purefarm Full Cream 946 ml',
      'Susu & Minuman',
      'Kotak 946 ml',
      true,
    ),
    base: 18900,
    price: 13900,
    points: 14,
    img: '/images/products/FG-MNM-001.png',
  },
];

export const PROMO_CAMPAIGN = {
  name: 'Promo Belanja Pilihan',
  kicker: 'Harga cabang aktif',
  description:
    'Temukan harga spesial dan penawaran pilihan untuk kebutuhan harian Anda di cabang aktif.',
  periodLabel: 'Berjalan di cabang aktif',
} as const;

export interface Voucher {
  code: string;
  title: string;
  description: string;
  minSpend: number;
  validUntil: string;
  kind: 'fixed' | 'shipping';
  value: number;
}

export const VOUCHERS: Voucher[] = [
  {
    code: 'FRESHHEMAT10',
    title: 'Potongan Belanja Rp 10.000',
    description: 'Berlaku untuk belanja harian di semua cabang Fresh Group.',
    minSpend: 50000,
    validUntil: '31 Desember 2026',
    kind: 'fixed',
    value: 10000,
  },
  {
    code: 'ONGKIRGRATIS',
    title: 'Gratis Ongkir',
    description: 'Subsidi ongkir kurir untuk pesanan antar di cabang aktif.',
    minSpend: 40000,
    validUntil: '31 Desember 2026',
    kind: 'shipping',
    value: 0,
  },
  {
    code: 'FRESHBARU25',
    title: 'Diskon Pengguna Baru Rp 25.000',
    description: 'Potongan belanja pertama untuk member baru di cabang aktif.',
    minSpend: 100000,
    validUntil: '31 Desember 2026',
    kind: 'fixed',
    value: 25000,
  },
];

export const MEMBER = {
  name: 'Budi Santoso',
  code: 'FGJ-2026-8841',
  phone: '0812-7400-1122',
  points: 12500,
  vouchers: 3,
  level: 'GOLD',
  freshStar: 450,
  stamp: 4,
  memberSince: '02 Mar 2026',
  address: 'Jl. Kolonel Abunjani No. 12, Sipin, Kota Jambi',
};

export const HERO_IMAGE = '/images/fresh-store.webp';
export const LOGO_IMAGE = '/images/logo-fresh.jpg';
