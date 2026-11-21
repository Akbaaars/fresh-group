export function money(value: number): string {
  return 'Rp ' + Math.round(value).toLocaleString('id-ID');
}

export function discountPercent(product: { base: number; price: number }): number {
  if (product.price >= product.base) return 0;
  return Math.round(((product.base - product.price) / product.base) * 100);
}
