export type City = 'Jambi' | 'Palembang' | 'Tangerang';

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
}

export interface Product {
  id: string;
  sku: string;
  barcode: string;
  name: string;
  cat: string;
  unit: string;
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
    name: 'Sentot Ali Basya',
    area: 'Payo Selincah',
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
    id: 'br-jmb-02',
    code: 'FG-JMB-02',
    city: 'Jambi',
    name: 'One Mayang',
    area: 'Simpang III Sipin',
    hours: '08.00–21.00',
    distance: '3,4 km',
    lat: -1.6109,
    lng: 103.5741,
    freeShip: 75000,
    deliveryFee: 8000,
    tebusMin: 50000,
    address: 'Jl. Ir. H. Juanda, Simpang III Sipin, Kota Baru, Kota Jambi 36129',
  },
  {
    id: 'br-plg-01',
    code: 'FG-PLG-01',
    city: 'Palembang',
    name: 'Ulu Palembang',
    area: '7 Ulu',
    hours: '09.00–21.00',
    distance: '1,8 km',
    lat: -3.0083,
    lng: 104.7552,
    freeShip: 85000,
    deliveryFee: 10000,
    tebusMin: 55000,
    address: 'Jl. Jenderal Ahmad Yani, 7 Ulu, Seberang Ulu I, Kota Palembang 30111',
  },
  {
    id: 'br-tng-01',
    code: 'FG-TNG-01',
    city: 'Tangerang',
    name: 'Jatiuwung',
    area: 'Cibodas',
    hours: '08.00–21.30',
    distance: '4,2 km',
    lat: -6.1548,
    lng: 106.5825,
    freeShip: 80000,
    deliveryFee: 9000,
    tebusMin: 50000,
    address: 'Jl. Gatot Subroto, Jatiuwung, Kec. Cibodas, Kota Tangerang 15237',
  },
];

export const CITIES: City[] = ['Jambi', 'Palembang', 'Tangerang'];

export const PRODUCTS: Product[] = [
  {
    id: 'beras',
    sku: 'FG-SMB-001',
    barcode: '8992761110012',
    name: 'Beras Pulen Wangi Keluarga',
    cat: 'Sembako',
    unit: '5 Kg',
    base: 74500,
    price: 67900,
    points: 67,
    img: '/images/beras.jpg',
    jsm: true,
    grosir: { qty: 2, price: 65900 },
  },
  {
    id: 'minyak',
    sku: 'FG-SMB-002',
    barcode: '8992761110029',
    name: 'Minyak Goreng Sawit Jernih',
    cat: 'Sembako',
    unit: 'Pouch 2 L',
    base: 38000,
    price: 32500,
    points: 32,
    img: '/images/minyak.jpg',
    jsm: true,
    grosir: { qty: 3, price: 31500 },
  },
  {
    id: 'apel',
    sku: 'FG-SYR-003',
    barcode: '8992761110036',
    name: 'Apel Fuji & Jeruk Mandarin',
    cat: 'Sayur & Buah',
    unit: '1 Kg',
    base: 45000,
    price: 35000,
    points: 35,
    img: '/images/buah.jpg',
    jsm: true,
  },
  {
    id: 'susu',
    sku: 'FG-SSU-007',
    barcode: '8992761110074',
    name: 'Susu UHT Full Cream Keluarga',
    cat: 'Susu & Sarapan',
    unit: 'Kotak 1 L',
    base: 21500,
    price: 17900,
    points: 17,
    img: '/images/susu.jpg',
    jsm: true,
    grosir: { qty: 3, price: 17200 },
  },
  {
    id: 'telur',
    sku: 'FG-DGN-006',
    barcode: '8992761110067',
    name: 'Telur Ayam Negeri Segar',
    cat: 'Daging & Ikan',
    unit: 'Tray 1 Kg',
    base: 29500,
    price: 29500,
    points: 29,
    img: '/images/protein.jpg',
    soldOut: true,
  },
  {
    id: 'gula',
    sku: 'FG-SMB-008',
    barcode: '8992761110081',
    name: 'Gula Pasir Tebu Putih Alami',
    cat: 'Sembako',
    unit: 'Pack 1 Kg',
    base: 17500,
    price: 17500,
    points: 17,
    img: '/images/gula.jpg',
    grosir: { qty: 5, price: 16800 },
  },
  {
    id: 'ayam',
    sku: 'FG-DGN-005',
    barcode: '8992761110050',
    name: 'Dada Ayam Fillet Segar',
    cat: 'Daging & Ikan',
    unit: '500 g',
    base: 34000,
    price: 28900,
    points: 28,
    img: '/images/protein.jpg',
    jsm: true,
  },
  {
    id: 'sayur',
    sku: 'FG-SYR-004',
    barcode: '8992761110043',
    name: 'Paket Sayur Hijau & Cabai',
    cat: 'Sayur & Buah',
    unit: 'Ikat 500 g',
    base: 18500,
    price: 14900,
    points: 14,
    img: '/images/sayur.jpg',
  },
];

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

export const ROUTINE_LISTS: RoutineList[] = [
  {
    id: 'routine-bulanan',
    name: 'Belanja Bulanan',
    cadence: 'monthly',
    nextDate: '2026-12-01',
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
    nextDate: '2026-11-28',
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
    sku: 'FG-TM-010',
    barcode: '8992761110104',
    name: 'Minyak Goreng Hemat',
    cat: 'Kebutuhan Harian',
    unit: 'Botol 1 L',
    base: 19500,
    price: 12900,
    points: 13,
    img: '/images/minyak.jpg',
  },
  {
    id: 'tebus-gula',
    sku: 'FG-TM-011',
    barcode: '8992761110111',
    name: 'Gula Pasir Premium',
    cat: 'Kebutuhan Harian',
    unit: 'Pack 1 Kg',
    base: 17500,
    price: 11500,
    points: 12,
    img: '/images/gula.jpg',
  },
  {
    id: 'tebus-susu',
    sku: 'FG-TM-012',
    barcode: '8992761110128',
    name: 'Susu UHT Sarapan',
    cat: 'Kebutuhan Harian',
    unit: 'Kotak 1 L',
    base: 21500,
    price: 13900,
    points: 14,
    img: '/images/susu.jpg',
  },
];

export const PROMO_CAMPAIGN = {
  name: 'Harga Spesial JSM',
  kicker: 'Harga cabang aktif',
  description:
    'Sembako, buah segar, dan protein pilihan dengan harga khusus. Stok dan harga mengikuti cabang aktif.',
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
];

export const MEMBER = {
  name: 'Beta Tester',
  code: 'FGJ-2026-8841',
  phone: '0812-7400-1122',
  points: 12500,
  vouchers: 2,
  level: 'Fresh Gold',
  address: 'Jl. Kolonel Abunjani No. 12, Sipin, Kota Jambi',
};

export const HERO_IMAGE = '/images/hero.jpg';
export const LOGO_IMAGE = '/images/logo-fresh.jpg';
