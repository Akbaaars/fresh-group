import type { Product } from '../data/seed';

export type StockState = Record<string, Record<string, boolean>>;

export function isAvailable(stock: StockState, branchId: string, product: Product): boolean {
  return stock[branchId]?.[product.id] ?? !product.soldOut;
}
