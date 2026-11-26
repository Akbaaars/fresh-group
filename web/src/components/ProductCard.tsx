import { motion } from 'framer-motion';
import { Minus, Plus } from 'lucide-react';
import type { Product } from '../data/seed';
import { discountPercent, money } from '../lib/format';
import { quick, tap } from '../lib/motion';

interface QtyControlProps {
  product: Product;
  qty: number;
  onAdd: (id: string) => void;
  onDec: (id: string) => void;
}

function QtyControl({ product, qty, onAdd, onDec }: QtyControlProps) {
  if (qty > 0) {
    return (
      <div className="stepper" role="group" aria-label={`Jumlah ${product.name}`}>
        <motion.button
          type="button"
          onClick={() => onDec(product.id)}
          aria-label={`Kurangi ${product.name}`}
          whileTap={tap}
          transition={quick}
        >
          <Minus size={14} aria-hidden="true" />
        </motion.button>
        <motion.span
          key={qty}
          className="tabular"
          initial={{ scale: 0.82, opacity: 0.5 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.15 }}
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
          <Plus size={14} aria-hidden="true" />
        </motion.button>
      </div>
    );
  }

  return (
    <motion.button
      className="btn-add"
      type="button"
      onClick={() => onAdd(product.id)}
      aria-label={`Tambah ${product.name} ke keranjang`}
      whileTap={tap}
      transition={quick}
    >
      <Plus size={14} aria-hidden="true" />
      <span>Tambah</span>
    </motion.button>
  );
}

interface ProductCardProps extends QtyControlProps {
  soldOut?: boolean;
  showLabelBar?: boolean;
  showTier?: boolean;
}

export default function ProductCard({
  product,
  qty,
  onAdd,
  onDec,
  soldOut = product.soldOut ?? false,
  showLabelBar = false,
  showTier = false,
}: ProductCardProps) {
  const isPromo = product.price < product.base;
  const pct = discountPercent(product);

  return (
    <article className={`p-card${soldOut ? ' is-soldout' : ''}`}>
      <div className="p-media">
        <img src={product.img} alt={product.name} decoding="async" />
        {isPromo ? <span className="p-disc">-{pct}%</span> : null}
        {product.jsm ? <span className="p-jsm">JSM</span> : null}
        {showLabelBar ? <span className="p-catbar">{product.cat}</span> : null}
      </div>
      <div className="p-body">
        <p className="p-meta">
          {product.cat} · {product.unit}
        </p>
        <h3>{product.name}</h3>
        <div className="p-price">
          {isPromo ? (
            <s className="tabular">{money(product.base)}</s>
          ) : (
            <span className="p-normal">Harga cabang</span>
          )}
          <strong className={`tabular${isPromo ? ' is-promo' : ''}`}>{money(product.price)}</strong>
          <span className="p-points">+{product.points} poin</span>
        </div>
        {showTier && product.grosir ? (
          <span className="p-tier">
            Beli {product.grosir.qty} · {money(product.grosir.price)}/pcs
          </span>
        ) : null}
        {showTier && isPromo ? (
          <p className="p-saving">Hemat {money(product.base - product.price)}</p>
        ) : null}
        {soldOut ? (
          <button className="btn-add" type="button" disabled>
            Stok habis
          </button>
        ) : (
          <QtyControl product={product} qty={qty} onAdd={onAdd} onDec={onDec} />
        )}
      </div>
    </article>
  );
}
