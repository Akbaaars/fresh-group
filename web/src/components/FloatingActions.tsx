import { motion } from 'framer-motion';
import { ShoppingCart } from 'lucide-react';
import { quick, spring, tap } from '../lib/motion';

interface FloatingActionsProps {
  cartCount: number;
  onCheckout: () => void;
}

export default function FloatingActions({ cartCount, onCheckout }: FloatingActionsProps) {
  return (
    <motion.button
      className="float-cart"
      type="button"
      onClick={onCheckout}
      aria-label={`Buka keranjang, ${cartCount} item`}
      whileTap={tap}
      transition={quick}
    >
      <ShoppingCart size={20} strokeWidth={1.75} aria-hidden="true" />
      {cartCount > 0 ? (
        <motion.span
          key={cartCount}
          className="float-cart-count tabular"
          initial={{ scale: 0.7, opacity: 0.4 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={spring}
        >
          {cartCount}
        </motion.span>
      ) : null}
    </motion.button>
  );
}
