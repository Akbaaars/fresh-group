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
  showTier = false,
}: ProductCardProps) {
  const isPromo = product.price < product.base;
  const pct = discountPercent(product);

  return (
    <article className={`p-card${soldOut ? ' is-soldout' : ''}`}>
      {onSelect ? (
        <button
          type="button"
          className="p-media p-media-btn"
          onClick={() => onSelect(product)}
          aria-label={`Lihat detail ${product.name}`}
        >
          <img src={product.img} alt={product.name} width={200} height={200} decoding="async" />
          {isPromo ? <span className="p-disc tabular">-{pct}%</span> : null}
          {product.jsm ? <span className="p-jsm">JSM</span> : null}
        </button>
      ) : (
        <div className="p-media">
          <img src={product.img} alt={product.name} width={200} height={200} decoding="async" />
          {isPromo ? <span className="p-disc tabular">-{pct}%</span> : null}
          {product.jsm ? <span className="p-jsm">JSM</span> : null}
        </div>
      )}
      <div className="p-body">
        <p className="p-meta">
          {product.catLabel} · {product.unit}
        </p>
        <h3>
          {onSelect ? (
            <button type="button" className="p-title-btn" onClick={() => onSelect(product)}>
              {product.name}
            </button>
          ) : (
            product.name
          )}
        </h3>
        <div className="p-price">
          {isPromo ? (
            <s className="tabular">{money(product.base)}</s>
          ) : (
            <span className="p-normal">Harga cabang</span>
          )}
          <strong className={`tabular${isPromo ? ' is-promo' : ''}`}>{money(product.price)}</strong>
          <span className="p-points tabular">+{product.points} poin</span>
        </div>
        {showTier && product.grosir ? (
          <span className="p-tier">
            Beli {product.grosir.qty} · {money(product.grosir.price)}/pcs
          </span>
        ) : null}
        {showTier && isPromo ? (
          <p className="p-saving tabular">Hemat {money(product.base - product.price)}</p>
        ) : null}
        {soldOut ? (
          <button className="btn-add" type="button" disabled>
            Stok habis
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
                  <Minus size={14} strokeWidth={1.75} aria-hidden="true" />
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
                  onClick={() => onAdd(product.id)}
                  aria-label={`Tambah ${product.name}`}
                  whileTap={tap}
                  transition={quick}
                >
                  <Plus size={14} strokeWidth={1.75} aria-hidden="true" />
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
                <Plus size={14} strokeWidth={1.75} aria-hidden="true" />
                <span>Keranjang</span>
              </motion.button>
            )}
          </motion.div>
        )}
      </div>
    </article>
  );
}
