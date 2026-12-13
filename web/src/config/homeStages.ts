export type HomeStageId = 'untukmu' | 'harga-super' | 'brand-pilihan' | 'segar-hari-ini';

export interface StageMiniCardItem {
  id: string;
  title: string;
  imageSrc: string;
  ribbon: string;
  targetCategory?: string;
  targetPromoTab?: 'special' | 'voucher';
}

export interface HomeStageTheme {
  id: HomeStageId;
  label: string;
  iconSrc: string;
  stageClass: string;
  stickyClass: string;
  fullBgImage?: string;
  stageEyebrow?: string;
  stageHeading?: string;
  stageSubheading?: string;
  isLightStage: boolean;
  miniCardVariant?: 'super' | 'brand' | 'segar';
  miniCards?: readonly [StageMiniCardItem, StageMiniCardItem, StageMiniCardItem, StageMiniCardItem];
}

export const HOME_STAGE_ORDER: readonly HomeStageId[] = [
  'untukmu',
  'harga-super',
  'brand-pilihan',
  'segar-hari-ini',
];

export const HOME_STAGE_THEMES: Record<HomeStageId, HomeStageTheme> = {
  untukmu: {
    id: 'untukmu',
    label: 'Untukmu',
    iconSrc: '/assets/subtabs/tab-untukmu.webp',
    stageClass: 'fstage--untukmu',
    stickyClass: 'fstage-sticky--untukmu',
    isLightStage: false,
  },
  'harga-super': {
    id: 'harga-super',
    label: 'Harga Super',
    iconSrc: '/assets/subtabs/tab-harga-super.webp',
    stageClass: 'fstage--harga-super',
    stickyClass: 'fstage-sticky--harga-super',
    fullBgImage: '/assets/bg-stage-super.webp',
    stageEyebrow: 'PROMO HEMAT HARIAN',
    stageHeading: 'Harga Super Hari Ini',
    stageSubheading: 'Potongan langsung untuk kebutuhan pokok dan rumah tangga',
    isLightStage: false,
    miniCardVariant: 'super',
    miniCards: [
      {
        id: 'super-sembako',
        title: 'Sembako Hemat',
        imageSrc: '/assets/mini/mini-sembako.webp',
        ribbon: 'Diskon 25%',
        targetCategory: 'Sembako',
      },
      {
        id: 'super-dapur',
        title: 'Dapur & Mi',
        imageSrc: '/assets/mini/mini-dapur-instan.webp',
        ribbon: 'Harga Super',
        targetCategory: 'Makanan',
      },
      {
        id: 'super-minuman',
        title: 'Minuman & Snack',
        imageSrc: '/assets/mini/mini-minuman-snack.webp',
        ribbon: 'Diskon 30%',
        targetCategory: 'Susu & Minum',
      },
      {
        id: 'super-rumah',
        title: 'Rumah Tangga',
        imageSrc: '/assets/mini/mini-kebersihan.webp',
        ribbon: 'Hemat 35%',
        targetCategory: 'Rumah Tangga',
      },
    ],
  },
  'brand-pilihan': {
    id: 'brand-pilihan',
    label: 'Brand Pilihan',
    iconSrc: '/assets/subtabs/tab-brand-pilihan.webp',
    stageClass: 'fstage--brand-pilihan',
    stickyClass: 'fstage-sticky--brand-pilihan',
    fullBgImage: '/assets/bg-stage-brand.webp',
    stageEyebrow: 'KOLEKSI TERKURASI',
    stageHeading: 'Brand Pilihan Keluarga',
    stageSubheading: 'Produk favorit dengan bonus Fresh Poin di cabang aktif',
    isLightStage: false,
    miniCardVariant: 'brand',
    miniCards: [
      {
        id: 'brand-perawatan',
        title: 'Perawatan Tubuh',
        imageSrc: '/assets/mini/mini-perawatan.webp',
        ribbon: 'Diskon 25%',
        targetCategory: 'Perawatan Diri',
      },
      {
        id: 'brand-susu',
        title: 'Susu & Snack',
        imageSrc: '/assets/mini/mini-minuman-snack.webp',
        ribbon: 'Diskon 20%',
        targetCategory: 'Susu & Minum',
      },
      {
        id: 'brand-homecare',
        title: 'Home Care',
        imageSrc: '/assets/mini/mini-kebersihan.webp',
        ribbon: 'Hemat 30%',
        targetCategory: 'Rumah Tangga',
      },
      {
        id: 'brand-dapur',
        title: 'Dapur Pilihan',
        imageSrc: '/assets/mini/mini-dapur-instan.webp',
        ribbon: 'Bonus Poin',
        targetPromoTab: 'special',
      },
    ],
  },
  'segar-hari-ini': {
    id: 'segar-hari-ini',
    label: 'Segar Hari Ini',
    iconSrc: '/assets/subtabs/tab-segar.webp',
    stageClass: 'fstage--segar-hari-ini',
    stickyClass: 'fstage-sticky--segar-hari-ini',
    stageEyebrow: 'PANEN PAGI CABANG',
    stageHeading: 'Segar Hari Ini',
    stageSubheading: 'Buah, sayur, dan bahan dapur dipilih langsung setiap pagi',
    isLightStage: true,
    miniCardVariant: 'segar',
    miniCards: [
      {
        id: 'segar-buah',
        title: 'Buah Segar',
        imageSrc: '/assets/mini/mini-buah-segar.webp',
        ribbon: 'Panen Pagi',
        targetCategory: 'Buah Segar',
      },
      {
        id: 'segar-sayur',
        title: 'Sayur Pagi',
        imageSrc: '/assets/mini/mini-sayur-pagi.webp',
        ribbon: 'Diskon 15%',
        targetCategory: 'Sayuran',
      },
      {
        id: 'segar-telur',
        title: 'Telur & Susu',
        imageSrc: '/assets/mini/mini-telur-susu.webp',
        ribbon: 'Stok Segar',
        targetCategory: 'Susu & Minum',
      },
      {
        id: 'segar-bumbu',
        title: 'Bumbu Dapur',
        imageSrc: '/assets/mini/mini-bumbu-dapur.webp',
        ribbon: 'Hemat 20%',
        targetCategory: 'Sembako',
      },
    ],
  },
};

export const SEARCH_PLACEHOLDERS: readonly string[] = [
  'Cari beras Topi Koki 5 kg',
  'Cari minyak goreng 2 liter',
  'Cari buah segar pagi ini',
  'Cari susu UHT keluarga',
];
