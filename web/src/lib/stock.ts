import type { Branch, Product } from '../data/seed';
import { isBranchStockAvailable } from '../core/branch-logic';

export type StockState = Record<string, Record<string, boolean>>;

export function isAvailable(
  stock: StockState,
  branchOrId: string | Pick<Branch, 'id' | 'code'>,
  product: Product,
): boolean {
  const branchRef = typeof branchOrId === 'string' ? { id: branchOrId, code: '' } : branchOrId;
  return isBranchStockAvailable(stock, branchRef, product);
}
