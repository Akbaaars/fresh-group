import { motion } from 'framer-motion';
import { Minus, Plus } from 'lucide-react';
import type { Product } from '../data/seed';
import { discountPercent, money } from '../lib/format';
import { useCaptureFlyOrigin } from '../lib/flyToCart';
import { quick, spring, tap } from '../lib/motion';
import AnimatedNumber from './AnimatedNumber';

interface FlashCardProps {
  product: Product;
  qty: number;
  soldOut?: boolean;
  onAdd: (id: string) => void;
  onDec: (id: string) => void;
  onSelect?: (product: Product) => void;
}

export default function FlashCard({
  product,
  qty,
  soldOut = product.soldOut ?? false,
  onAdd,
  onDec,
  onSelect,
}: FlashCardProps) {
  const captureFlyOrigin = useCaptureFlyOrigin();
  return (
    <article className="f-card">
      {onSelect ? (
        <button
          type="button"
          className="f-media f-media-btn"
          onClick={() => onSelect(product)}
          aria-label={`Lihat detail ${product.name}`}
        >
          <img src={product.img} alt={product.name} width={200} height={200} decoding="async" />
          <span className="f-disc">-{discountPercent(product)}%</span>
        </button>
      ) : (
        <div className="f-media">
          <img src={product.img} alt={product.name} width={200} height={200} decoding="async" />
          <span className="f-disc">-{discountPercent(product)}%</span>
        </div>
      )}
      <div className="f-body">
        <h3>
          {onSelect ? (
            <button type="button" className="p-title-btn" onClick={() => onSelect(product)}>
              {product.name}
            </button>
          ) : (
            product.name
          )}
        </h3>
        <div className="f-price">
          <s className="tabular">{money(product.base)}</s>
          <strong className="tabular">
            <AnimatedNumber value={product.price} variant="currency" />
          </strong>
        </div>
        {soldOut ? (
          <button className="f-add" type="button" disabled>
            Stok habis
          </button>
        ) : (
          <motion.div className="cart-morph-slot" layout transition={spring}>
            {qty > 0 ? (
              <motion.div
                key="quantity"
                layout="position"
                className="f-stepper"
                role="group"
                aria-label={`Jumlah ${product.name}`}
                initial={{ opacity: 0.7, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={spring}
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
                  initial={{ scale: 0.88, opacity: 0.65 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={quick}
                >
                  {qty}
                </motion.span>
                <motion.button
                  type="button"
                  onClick={(event) => {
                    captureFlyOrigin(product.id, event.currentTarget, product.img);
                    onAdd(product.id);
                  }}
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
                layout="position"
                className="f-add"
                type="button"
                onClick={(event) => {
                  captureFlyOrigin(product.id, event.currentTarget, product.img);
                  onAdd(product.id);
                }}
                aria-label={`Tambah ${product.name} ke keranjang`}
                initial={{ opacity: 0.7, scale: 0.97 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={spring}
                whileTap={tap}
              >
                <Plus size={13} aria-hidden="true" />
                Keranjang
              </motion.button>
            )}
          </motion.div>
        )}
      </div>
    </article>
  );
}
