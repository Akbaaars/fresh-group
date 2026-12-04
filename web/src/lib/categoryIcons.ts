import {
  BowlFood,
  Carrot,
  Coffee,
  Grains,
  House,
  OrangeSlice,
  Sparkle,
  type Icon as PhosphorIcon,
} from '@phosphor-icons/react';
import type { ProductCategoryCode } from '../data/product-catalog';

export const PRODUCT_CATEGORY_ICONS: Record<ProductCategoryCode, PhosphorIcon> = {
  'CAT-01': Grains,
  'CAT-02': BowlFood,
  'CAT-03': Coffee,
  'CAT-04': OrangeSlice,
  'CAT-05': Carrot,
  'CAT-06': Sparkle,
  'CAT-07': House,
};
