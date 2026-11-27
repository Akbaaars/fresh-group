const BRANCH_API_IDS: Record<string, string> = {
  'br-jmb-01': '22222222-2222-4222-8222-222222222201',
  'br-jmb-02': '22222222-2222-4222-8222-222222222202',
  'br-plg-01': '22222222-2222-4222-8222-222222222203',
  'br-tng-01': '22222222-2222-4222-8222-222222222204',
};

const PRODUCT_API_IDS: Record<string, string> = {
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
};

export function branchApiId(branchId: string): string {
  const id = BRANCH_API_IDS[branchId];
  if (!id) throw new Error(`Cabang ${branchId} belum dipetakan ke API.`);
  return id;
}

export function productApiId(productId: string): string {
  const id = PRODUCT_API_IDS[productId];
  if (!id) throw new Error(`Produk ${productId} belum dipetakan ke API.`);
  return id;
}

/** Kebalikan dari productApiId; null bila produk tidak dikenal di katalog web. */
export function productSlug(apiId: string): string | null {
  const entry = Object.entries(PRODUCT_API_IDS).find(([, id]) => id === apiId);
  return entry ? entry[0] : null;
}
