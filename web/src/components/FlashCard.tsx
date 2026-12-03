import { AnimatePresence, motion } from 'framer-motion';
import { Minus, Plus } from 'lucide-react';
import type { Product } from '../data/seed';
import { discountPercent, money } from '../lib/format';
import { quick, tap } from '../lib/motion';

interface FlashCardProps {
  product: Product;
  qty: number;
  soldOut?: boolean;
  onAdd: (id: string) => void;
  onDec: (id: string) => void;
}

export default function FlashCard({
  product,
  qty,
  soldOut = product.soldOut ?? false,
  onAdd,
  onDec,
}: FlashCardProps) {
  return (
    <article className="f-card">
      <div className="f-media">
        <img src={product.img} alt={product.name} decoding="async" />
        <span className="f-disc">-{discountPercent(product)}%</span>
        <span className="f-catbar">{product.catLabel}</span>
      </div>
      <div className="f-body">
        <h3>{product.name}</h3>
        <div className="f-price">
          <s className="tabular">{money(product.base)}</s>
          <strong className="tabular">{money(product.price)}</strong>
        </div>
        {soldOut ? (
          <button className="f-add" type="button" disabled>
            Stok habis
          </button>
        ) : (
          <AnimatePresence mode="wait" initial={false}>
            {qty > 0 ? (
              <motion.div
                key="quantity"
                className="f-stepper"
                role="group"
                aria-label={`Jumlah ${product.name}`}
                initial={{ opacity: 0, y: 2 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -2 }}
                transition={quick}
              >
                <motion.button
                  type="button"
                  onClick={() => onDec(product.id)}
                  aria-label={`Kurangi ${product.name}`}
                  whileTap={tap}
                  transition={quick}
                >
                  <Minus size={13} aria-hidden="true" />
                </motion.button>
                <motion.span
                  key={qty}
                  className="tabular"
                  initial={{ scale: 0.9, opacity: 0.7 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={quick}
                >
                  {qty}
                </motion.span>
                <motion.button
                  type="button"
                  onClick={() => onAdd(product.id)}
                  aria-label={`Tambah ${product.name}`}
                  whileTap={tap}
                  transition={quick}
                >
                  <Plus size={13} aria-hidden="true" />
                </motion.button>
              </motion.div>
            ) : (
              <motion.button
                key="add"
                className="f-add"
                type="button"
                onClick={() => onAdd(product.id)}
                aria-label={`Tambah ${product.name} ke keranjang`}
                initial={{ opacity: 0, y: 2 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -2 }}
                transition={quick}
                whileTap={tap}
              >
                <Plus size={13} aria-hidden="true" />
                Keranjang
              </motion.button>
            )}
          </AnimatePresence>
        )}
      </div>
    </article>
  );
}
