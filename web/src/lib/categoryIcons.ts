import { Apple, Carrot, House, Milk, Sandwich, Sparkles, Wheat } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { ProductCategoryCode } from '../data/product-catalog';

export const PRODUCT_CATEGORY_ICONS: Record<ProductCategoryCode, LucideIcon> = {
  'CAT-01': Wheat,
  'CAT-02': Sandwich,
  'CAT-03': Milk,
  'CAT-04': Apple,
  'CAT-05': Carrot,
  'CAT-06': Sparkles,
  'CAT-07': House,
};
