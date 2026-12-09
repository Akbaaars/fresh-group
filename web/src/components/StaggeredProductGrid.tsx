import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import type { Product } from '../data/seed';
import ProductCard from './ProductCard';

interface StaggeredProductGridProps {
  gridKey: string;
  className?: string;
  products: readonly Product[];
  cart: Record<string, number>;
  availability: Record<string, boolean>;
  savedIds?: ReadonlySet<string>;
  onAdd: (id: string) => void;
  onDec: (id: string) => void;
  onSelectProduct?: (product: Product) => void;
  onToggleSave?: (product: Product) => void;
  showTier?: boolean;
  actionLabel?: string;
  locked?: boolean;
  onLockedClick?: (product: Product) => void;
  skeletonCount?: number;
  loading?: boolean;
}

const gridContainerVariants = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.03,
    },
  },
};

const gridItemVariants = {
  hidden: { opacity: 0, y: 8 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.22, ease: 'easeOut' as const },
  },
};

export default function StaggeredProductGrid({
  gridKey,
  className = 'p-grid',
  products,
  cart,
  availability,
  savedIds,
  onAdd,
  onDec,
  onSelectProduct,
  onToggleSave,
  showTier = false,
  actionLabel,
  locked = false,
  onLockedClick,
  skeletonCount = 6,
  loading = false,
}: StaggeredProductGridProps) {
  const [settledKey, setSettledKey] = useState(gridKey);
  const prefersReducedMotion =
    typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const showSkeleton = loading || (!prefersReducedMotion && settledKey !== gridKey);

  useEffect(() => {
    if (settledKey === gridKey) return;
    const delay = prefersReducedMotion ? 0 : 190;
    const timer = window.setTimeout(() => {
      setSettledKey(gridKey);
    }, delay);
    return () => window.clearTimeout(timer);
  }, [gridKey, settledKey, prefersReducedMotion]);

  if (showSkeleton) {
    const count = loading ? skeletonCount : Math.min(skeletonCount, Math.max(3, products.length));
    return (
      <div className={className} role="status" aria-label="Memperbarui daftar produk">
        {Array.from({ length: count }, (_, idx) => (
          <div className="p-card p-card-skeleton" key={idx} aria-hidden="true">
            <div className="p-card-top">
              <div className="p-media p-sk-media" />
              <span className="sk sk-line sk-w-90" />
              <span className="sk sk-line sk-w-60" />
            </div>
            <div className="p-card-bottom">
              <span className="sk sk-line sk-w-40" />
              <span className="sk sk-btn" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <motion.div
      key={gridKey}
      className={className}
      variants={gridContainerVariants}
      initial="hidden"
      animate="visible"
    >
      {products.map((product) => (
        <motion.div key={product.id} className="p-grid-item" variants={gridItemVariants}>
          <ProductCard
            product={product}
            qty={cart[product.id] ?? 0}
            soldOut={availability[product.id] === false}
            isSaved={savedIds?.has(product.id) ?? false}
            onAdd={onAdd}
            onDec={onDec}
            onSelect={onSelectProduct}
            onToggleSave={onToggleSave}
            showTier={showTier}
            actionLabel={actionLabel}
            locked={locked}
            onLockedClick={onLockedClick}
          />
        </motion.div>
      ))}
    </motion.div>
  );
}
