export type HomeStageId = 'untukmu' | 'harga-super' | 'brand-pilihan' | 'segar-hari-ini';

export interface HomeStageTheme {
  id: HomeStageId;
  label: string;
  iconSrc: string;
  stageClass: string;
  stickyClass: string;
  stageBgImage?: string;
  isLightStage: boolean;
  ribbonClass: string;
  headline: string;
  subheadline: string;
  miniCardRibbons: readonly [string, string, string, string];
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
    ribbonClass: 'fstage-ribbon--fresh',
    headline: 'Pilihan hemat hari ini',
    subheadline: 'Stok segar langsung dari gerai terdekat',
    miniCardRibbons: ['Stok Terlaris', 'Stok Terlaris', 'Pilihan Hemat', 'Pilihan Harian'],
  },
  'harga-super': {
    id: 'harga-super',
    label: 'Harga Super',
    iconSrc: '/assets/subtabs/tab-harga-super.webp',
    stageClass: 'fstage--harga-super',
    stickyClass: 'fstage-sticky--harga-super',
    isLightStage: false,
    ribbonClass: 'fstage-ribbon--promo',
    headline: 'Harga super minggu ini',
    subheadline: 'Hemat hingga 35% kebutuhan pokok pilihan',
    miniCardRibbons: ['Harga Super', 'Harga Super', 'Promo Cabang', 'Harga Spesial'],
  },
  'brand-pilihan': {
    id: 'brand-pilihan',
    label: 'Brand Pilihan',
    iconSrc: '/assets/subtabs/tab-brand-pilihan.webp',
    stageClass: 'fstage--brand-pilihan',
    stickyClass: 'fstage-sticky--brand-pilihan',
    stageBgImage: '/assets/stages/stage-brand-pilihan.webp',
    isLightStage: false,
    ribbonClass: 'fstage-ribbon--vip',
    headline: 'Brand pilihan eksklusif',
    subheadline: 'Bonus poin & promo khusus merek favorit',
    miniCardRibbons: ['2x Fresh Poin', 'Merek Pilihan', 'Bonus Poin', 'Edisi Member'],
  },
  'segar-hari-ini': {
    id: 'segar-hari-ini',
    label: 'Segar Hari Ini',
    iconSrc: '/assets/subtabs/tab-segar.webp',
    stageClass: 'fstage--segar-hari-ini',
    stickyClass: 'fstage-sticky--segar-hari-ini',
    stageBgImage: '/assets/stages/stage-segar-hari-ini.webp',
    isLightStage: true,
    ribbonClass: 'fstage-ribbon--fresh',
    headline: 'Panen segar pagi ini',
    subheadline: 'Buah & sayur dipilih segar tiap pagi',
    miniCardRibbons: ['Panen Pagi', 'Garansi Segar', 'Petani Lokal', 'Stok Baru'],
  },
};

export const SEARCH_PLACEHOLDERS: readonly string[] = [
  'Cari beras Topi Koki 5 kg',
  'Cari minyak goreng 2 liter',
  'Cari buah segar pagi ini',
  'Cari susu UHT keluarga',
];
