import { motion } from 'framer-motion';
import { Minus, Plus } from 'lucide-react';
import type { Product } from '../data/seed';
import { discountPercent, money } from '../lib/format';
import { quick, spring, tap } from '../lib/motion';

interface ProductCardProps {
  product: Product;
  qty: number;
  onAdd: (id: string) => void;
  onDec: (id: string) => void;
  onSelect?: (product: Product) => void;
  soldOut?: boolean;
  showTier?: boolean;
}

export default function ProductCard({
  product,
  qty,
  onAdd,
  onDec,
  onSelect,
  soldOut = product.soldOut ?? false,
}: ProductCardProps) {
  const isPromo = product.price < product.base;
  const pct = discountPercent(product);

  return (
    <article className={`p-card${soldOut ? ' is-soldout' : ''}`}>
      <div className="p-card-top">
        {onSelect ? (
          <button
            type="button"
            className="p-media p-media-btn"
            onClick={() => onSelect(product)}
            aria-label={`Lihat detail ${product.name}`}
          >
            <img src={product.img} alt={product.name} width={200} height={200} decoding="async" />
            {isPromo && pct > 0 ? <span className="p-disc tabular-num">-{pct}%</span> : null}
          </button>
        ) : (
          <div className="p-media">
            <img src={product.img} alt={product.name} width={200} height={200} decoding="async" />
            {isPromo && pct > 0 ? <span className="p-disc tabular-num">-{pct}%</span> : null}
          </div>
        )}
        <h3 className="p-name">
          {onSelect ? (
            <button type="button" className="p-title-btn" onClick={() => onSelect(product)}>
              {product.name}
            </button>
          ) : (
            product.name
          )}
        </h3>
      </div>

      <div className="p-card-bottom">
        <div className="p-price">
          {isPromo ? <s className="tabular-num">{money(product.base)}</s> : null}
          <strong className="tabular-num">{money(product.price)}</strong>
        </div>

        {soldOut ? (
          <button className="btn-add is-soldout-btn" type="button" disabled>
            Habis
          </button>
        ) : (
          <motion.div className="cart-morph-slot" layout transition={spring}>
            {qty > 0 ? (
              <motion.div
                key="quantity"
                layout="position"
                className="stepper"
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
                  <Minus size={13} strokeWidth={1.75} aria-hidden="true" />
                </motion.button>
                <motion.span
                  key={qty}
                  className="tabular-num"
                  initial={{ scale: 0.88, opacity: 0.65 }}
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
                  <Plus size={13} strokeWidth={1.75} aria-hidden="true" />
                </motion.button>
              </motion.div>
            ) : (
              <motion.button
                key="add"
                layout="position"
                className="btn-add"
                type="button"
                onClick={() => onAdd(product.id)}
                aria-label={`Tambah ${product.name} ke keranjang`}
                initial={{ opacity: 0.7, scale: 0.97 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={spring}
                whileTap={tap}
              >
                <span>+ Beli</span>
              </motion.button>
            )}
          </motion.div>
        )}
      </div>
    </article>
  );
}
