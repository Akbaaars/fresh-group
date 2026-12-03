export function money(value: number): string {
  return 'Rp ' + Math.round(value).toLocaleString('id-ID');
}

export function discountPercent(product: { base: number; price: number }): number {
  if (product.price >= product.base) return 0;
  return Math.round(((product.base - product.price) / product.base) * 100);
}

/** Tanggal ringkas untuk kartu dan daftar, mis. "02 Mar 2026". */
export function dateLabel(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

/** Tanggal panjang, mis. "28 November 2026". */
export function longDateLabel(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}
