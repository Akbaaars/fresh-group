import { motion } from 'framer-motion';
import { FlaskConical, ShoppingCart } from 'lucide-react';
import { quick, spring, tap } from '../lib/motion';

interface FloatingActionsProps {
  cartCount: number;
  onCheckout: () => void;
  onOpenRoles: () => void;
}

export default function FloatingActions({
  cartCount,
  onCheckout,
  onOpenRoles,
}: FloatingActionsProps) {
  return (
    <div className="float-dock">
      <motion.button
        className="float-demo"
        type="button"
        onClick={onOpenRoles}
        aria-label="Buka pengalih peran mode demo"
        title="Ganti peran demo"
        whileTap={tap}
        transition={quick}
      >
        <FlaskConical size={17} aria-hidden="true" />
      </motion.button>

      <motion.button
        className="float-cart"
        type="button"
        onClick={onCheckout}
        aria-label={`Buka keranjang, ${cartCount} item`}
        whileTap={tap}
        transition={quick}
      >
        <ShoppingCart size={20} aria-hidden="true" />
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
    </div>
  );
}
