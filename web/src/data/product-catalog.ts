export const PRODUCT_CATEGORIES = [
  {
    code: 'CAT-01',
    department: 'Dry Food / Groceries',
    name: 'Sembako & Bahan Pokok',
    label: 'Sembako',
  },
  {
    code: 'CAT-02',
    department: 'Dry Food / Groceries',
    name: 'Makanan & Mi Instan',
    label: 'Makanan',
  },
  {
    code: 'CAT-03',
    department: 'Dry Food / Groceries',
    name: 'Susu & Minuman',
    label: 'Susu & Minum',
  },
  {
    code: 'CAT-04',
    department: 'Fresh Food',
    name: 'Buah Segar',
    label: 'Buah Segar',
  },
  {
    code: 'CAT-05',
    department: 'Fresh Food',
    name: 'Sayuran Segar',
    label: 'Sayuran',
  },
  {
    code: 'CAT-06',
    department: 'Non-Food / FMCG',
    name: 'Perawatan Diri',
    label: 'Perawatan Diri',
  },
  {
    code: 'CAT-07',
    department: 'Non-Food / FMCG',
    name: 'Kebersihan Rumah Tangga',
    label: 'Rumah Tangga',
  },
] as const;

export type ProductCategory = (typeof PRODUCT_CATEGORIES)[number];
export type ProductCategoryCode = ProductCategory['code'];
