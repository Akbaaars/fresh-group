export type CatalogCategoryCode =
  'CAT-01' | 'CAT-02' | 'CAT-03' | 'CAT-04' | 'CAT-05' | 'CAT-06' | 'CAT-07';

export interface CatalogProduct {
  sku: string;
  categoryCode: CatalogCategoryCode;
  category: string;
  name: string;
  unit: string;
  sellPrice: number;
  initialStock: number;
}

type ProductRow = readonly [
  sku: string,
  name: string,
  unit: string,
  sellPrice: number,
  stock: number,
];

const CATEGORY_NAMES: Record<CatalogCategoryCode, string> = {
  'CAT-01': 'Sembako & Bahan Pokok',
  'CAT-02': 'Makanan & Mi Instan',
  'CAT-03': 'Susu & Minuman',
  'CAT-04': 'Buah Segar',
  'CAT-05': 'Sayuran Segar',
  'CAT-06': 'Perawatan Diri',
  'CAT-07': 'Kebersihan Rumah Tangga',
};

const CATALOG_ROWS: ReadonlyArray<{
  categoryCode: CatalogCategoryCode;
  products: readonly ProductRow[];
}> = [
  {
    categoryCode: 'CAT-01',
    products: [
      ['FG-SMB-001', 'Vipco Minyak Goreng Sawit Pouch 2 Liter', 'Pouch 2 Liter', 35900, 120],
      ['FG-SMB-002', 'Vipco Minyak Goreng Sawit Pouch 1 Liter', 'Pouch 1 Liter', 18500, 150],
      ['FG-SMB-003', 'Topi Koki Beras Setra Ramos 5 Kg', 'Sak 5 Kg', 74500, 85],
      ['FG-SMB-004', 'Raja Ultima Beras Pandan Wangi 5 Kg', 'Sak 5 Kg', 78900, 60],
      ['FG-SMB-005', 'Gulaku Gula Kristal Putih Premium 1 Kg', 'Pack 1 Kg', 17500, 140],
      ['FG-SMB-006', 'Refina Garam Meja Beryodium 500 g', 'Pack 500 g', 6500, 95],
      ['FG-SMB-007', 'Bogasari Segitiga Biru Tepung Terigu 1 Kg', 'Pack 1 Kg', 12900, 110],
      ['FG-SMB-008', 'Telur Ayam Negeri Segar Curah 1 Kg', 'Tray / 1 Kg', 28500, 75],
    ],
  },
  {
    categoryCode: 'CAT-02',
    products: [
      ['FG-MKN-001', 'Indomie Mi Goreng Original 85 g', 'Bungkus 85 g', 3200, 300],
      ['FG-MKN-002', 'Indomie Kuah Rasa Soto Mie 70 g', 'Bungkus 70 g', 3100, 260],
      ['FG-MKN-003', 'Mie Sedaap Mi Goreng Original 90 g', 'Bungkus 90 g', 3200, 240],
      ['FG-MKN-004', 'Pop Mie Kuah Rasa Ayam Cup 75 g', 'Cup 75 g', 5500, 130],
      ['FG-MKN-005', 'Bango Kecap Manis Refill 520 ml', 'Pouch 520 ml', 23500, 90],
      ['FG-MKN-006', 'ABC Sambal Asli Botol 335 ml', 'Botol 335 ml', 16500, 80],
      ['FG-MKN-007', 'Roma Malkist Crackers 135 g', 'Pack 135 g', 8200, 100],
      ['FG-MKN-008', 'Chitato Keripik Kentang Rasa Sapi Panggang 68 g', 'Pack 68 g', 11500, 95],
    ],
  },
  {
    categoryCode: 'CAT-03',
    products: [
      ['FG-MNM-001', 'Frisian Flag Susu UHT Purefarm Full Cream 946 ml', 'Kotak 946 ml', 18900, 85],
      ['FG-MNM-002', 'Ultra Milk Susu UHT Rasa Cokelat 250 ml', 'Kotak 250 ml', 6900, 160],
      ['FG-MNM-003', 'Nestle Bear Brand Susu Steril Kaleng 189 ml', 'Kaleng 189 ml', 10800, 140],
      ['FG-MNM-004', 'Nestle Dancow FortiGro Instant Cokelat 400 g', 'Box 400 g', 43500, 55],
      ['FG-MNM-005', 'Indomilk Kental Manis Putih Pouch 545 g', 'Pouch 545 g', 16900, 75],
      ['FG-MNM-006', 'Kapal Api Kopi Bubuk Special 165 g', 'Pack 165 g', 14500, 90],
      ['FG-MNM-007', 'SariWangi Teh Asli Celup Isi 25 Kantong', 'Box 25 Kantong', 7500, 110],
      ['FG-MNM-008', 'Aqua Air Mineral Botol 600 ml', 'Botol 600 ml', 4000, 220],
    ],
  },
  {
    categoryCode: 'CAT-04',
    products: [
      ['FG-BUH-001', 'Pisang Cavendish Sunpride Sisir (±1 Kg)', 'Sisir / ±1 Kg', 22500, 45],
      ['FG-BUH-002', 'Apel Fuji Super Wangshan 1 Kg', 'Pack / 1 Kg', 37900, 40],
      ['FG-BUH-003', 'Jeruk Medan Manis Pilihan 1 Kg', 'Pack / 1 Kg', 25500, 50],
      ['FG-BUH-004', 'Semangka Merah Tanpa Biji Utuh (±3 Kg)', 'Buah / ±3 Kg', 29500, 30],
      ['FG-BUH-005', 'Pepaya California Matang Pohon (±1.2 Kg)', 'Buah / ±1.2 Kg', 13500, 35],
      ['FG-BUH-006', 'Anggur Merah Red Globe Seedless 500 g', 'Pack 500 g', 29900, 28],
    ],
  },
  {
    categoryCode: 'CAT-05',
    products: [
      ['FG-SYR-001', 'Bayam Hijau Segar Petik 250 g', 'Ikat / 250 g', 4500, 45],
      ['FG-SYR-002', 'Kangkung Akar Segar 250 g', 'Ikat / 250 g', 4200, 50],
      ['FG-SYR-003', 'Sawi Hijau / Caisim Segar 250 g', 'Ikat / 250 g', 4800, 40],
      ['FG-SYR-004', 'Wortel Brastagi Manis Segar 500 g', 'Pack 500 g', 9500, 55],
      ['FG-SYR-005', 'Tomat Merah Segar Pilihan 500 g', 'Pack 500 g', 8900, 60],
      ['FG-SYR-006', 'Kentang Dieng Kuning Ukuran Sedang 1 Kg', 'Pack 1 Kg', 18900, 50],
      ['FG-SYR-007', 'Cabai Merah Keriting Segar 250 g', 'Pack 250 g', 14500, 40],
      [
        'FG-SYR-008',
        'Bawang Merah Brebes & Bawang Putih Kating (Paket 500 g)',
        'Pack 500 g',
        21500,
        55,
      ],
    ],
  },
  {
    categoryCode: 'CAT-06',
    products: [
      ['FG-PRD-001', 'Lifebuoy Sabun Mandi Batang Total 10 (110 g)', 'Batang 110 g', 5200, 140],
      [
        'FG-PRD-002',
        'Giv Sabun Mandi Batang White Mulberry & Collagen 76 g',
        'Batang 76 g',
        3900,
        130,
      ],
      [
        'FG-PRD-003',
        'Biore Guard Sabun Mandi Cair Lively Refresh Refill 400 ml',
        'Pouch 400 ml',
        21500,
        85,
      ],
      ['FG-PRD-004', 'Lux Sabun Mandi Cair Soft Rose Refill 400 ml', 'Pouch 400 ml', 21900, 80],
      [
        'FG-PRD-005',
        'Paseo Smart Facial Tissue Soft Pack 250 Sheets (2 Ply)',
        'Pack 250 Sheets',
        12900,
        120,
      ],
      [
        'FG-PRD-006',
        'Nice Facial Tissue Genuine Soft Pack 180 Sheets (2 Ply)',
        'Pack 180 Sheets',
        9500,
        135,
      ],
      [
        'FG-PRD-007',
        'Pepsodent Pasta Gigi Pencegah Gigi Berlubang 190 g',
        'Tube 190 g',
        13500,
        110,
      ],
      ['FG-PRD-008', 'Pantene Sampo Anti Ketombe 130 ml', 'Botol 130 ml', 19900, 75],
    ],
  },
  {
    categoryCode: 'CAT-07',
    products: [
      ['FG-RMT-001', 'Rinso Anti Noda Classic Fresh Deterjen Bubuk 770 g', 'Pack 770 g', 21900, 90],
      ['FG-RMT-002', 'Daia Deterjen Bubuk Bunga 800 g', 'Pack 800 g', 17500, 95],
      [
        'FG-RMT-003',
        'Molto Pelembut & Pewangi Pakaian All-in-1 Blue 650 ml',
        'Pouch 650 ml',
        18500,
        80,
      ],
      [
        'FG-RMT-004',
        'Sunlight Sabun Cuci Piring Jeruk Nipis Refill 650 ml',
        'Pouch 650 ml',
        14200,
        125,
      ],
      [
        'FG-RMT-005',
        'Wipol Karbol Cemara Pembersih Lantai Refill 750 ml',
        'Pouch 750 ml',
        16200,
        85,
      ],
      [
        'FG-RMT-006',
        'Baygon Aerosol Anti Nyamuk & Kecoa Flower Garden 600 ml',
        'Kaleng 600 ml',
        38900,
        50,
      ],
    ],
  },
];

export const PRODUCT_CATALOG: CatalogProduct[] = CATALOG_ROWS.flatMap(
  ({ categoryCode, products }) =>
    products.map(([sku, name, unit, sellPrice, initialStock]) => ({
      sku,
      categoryCode,
      category: CATEGORY_NAMES[categoryCode],
      name,
      unit,
      sellPrice,
      initialStock,
    })),
);
