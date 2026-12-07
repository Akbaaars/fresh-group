import type { ReactNode } from 'react';
import { motion } from 'framer-motion';
import { quick, tap } from '../../lib/motion';

export type BentoTone = 'default' | 'subtle' | 'fresh' | 'brand' | 'promo';

interface BentoGridProps {
  className?: string;
  children: ReactNode;
  ariaLabel?: string;
}

export function BentoGrid({ className = '', children, ariaLabel }: BentoGridProps) {
  return (
    <div className={`bento-grid ${className}`.trim()} aria-label={ariaLabel}>
      {children}
    </div>
  );
}

interface BentoTileProps {
  tone?: BentoTone;
  highlight?: boolean;
  sheen?: boolean;
  className?: string;
  onClick?: () => void;
  ariaLabel?: string;
  ariaPressed?: boolean;
  children: ReactNode;
}

export function BentoTile({
  tone = 'default',
  highlight = false,
  sheen = false,
  className = '',
  onClick,
  ariaLabel,
  ariaPressed,
  children,
}: BentoTileProps) {
  const toneClass = tone === 'default' ? '' : `bento-tile--${tone}`;
  const highlightClass = highlight ? 'bento-tile--highlight' : '';
  const sheenClass = sheen ? 'bento-tile--sheen' : '';
  const interactiveClass = onClick ? 'bento-tile--interactive' : '';
  const classes = ['bento-tile', toneClass, highlightClass, sheenClass, interactiveClass, className]
    .filter(Boolean)
    .join(' ');

  if (onClick) {
    return (
      <motion.button
        type="button"
        className={classes}
        onClick={onClick}
        aria-label={ariaLabel}
        aria-pressed={ariaPressed}
        whileTap={tap}
        transition={quick}
      >
        {children}
      </motion.button>
    );
  }

  return (
    <div className={classes} aria-label={ariaLabel}>
      {children}
    </div>
  );
}

interface BentoSkeletonProps {
  height?: number;
  className?: string;
}

export function BentoSkeleton({ height = 96, className = '' }: BentoSkeletonProps) {
  return (
    <div className={`bento-skeleton ${className}`.trim()} style={{ height }} aria-hidden="true" />
  );
}
