import { motion } from 'framer-motion';
import { Heart, Lock, Minus, Plus } from 'lucide-react';
import type { Product } from '../data/seed';
import { discountPercent, money } from '../lib/format';
import { useCaptureFlyOrigin } from '../lib/flyToCart';
import { quick, spring, tap } from '../lib/motion';

interface ProductCardProps {
  product: Product;
  qty: number;
  onAdd: (id: string) => void;
  onDec: (id: string) => void;
  onSelect?: (product: Product) => void;
  isSaved?: boolean;
  onToggleSave?: (product: Product) => void;
  soldOut?: boolean;
  showTier?: boolean;
  compact?: boolean;
  actionLabel?: string;
  locked?: boolean;
  onLockedClick?: (product: Product) => void;
}

export default function ProductCard({
  product,
  qty,
  onAdd,
  onDec,
  onSelect,
  isSaved = false,
  onToggleSave,
  soldOut = product.soldOut ?? false,
  compact = false,
  actionLabel = '+ Keranjang',
  locked = false,
  onLockedClick,
}: ProductCardProps) {
  const captureFlyOrigin = useCaptureFlyOrigin();
  const pct = discountPercent(product);
  const isPromo = product.price < product.base && pct > 0;
  const isLowStock =
    !soldOut &&
    typeof product.stockQty === 'number' &&
    product.stockQty > 0 &&
    product.stockQty <= 5;

  return (
    <article
      className={`p-card${compact ? ' p-card--compact' : ''}${soldOut ? ' is-soldout' : ''}`}
    >
      <div className="p-card-top">
        <div className="p-media">
          {onSelect ? (
            <button
              type="button"
              className="p-media-trigger"
              onClick={() => onSelect(product)}
              aria-label={`Lihat detail ${product.name}`}
            >
              <img
                src={product.img}
                alt={product.name}
                width={200}
                height={200}
                loading="lazy"
                decoding="async"
              />
            </button>
          ) : (
            <div className="p-media-trigger">
              <img
                src={product.img}
                alt={product.name}
                width={200}
                height={200}
                loading="lazy"
                decoding="async"
              />
            </div>
          )}

          {isPromo ? (
            <span className="p-disc tabular-num" aria-label={`Diskon ${pct} persen`}>
              -{pct}%
            </span>
          ) : null}

          {onToggleSave ? (
            <motion.button
              type="button"
              className={`p-fav-btn${isSaved ? ' is-saved' : ''}`}
              onClick={(event) => {
                event.stopPropagation();
                onToggleSave(product);
              }}
              aria-label={
                isSaved ? `Hapus ${product.name} dari produk disimpan` : `Simpan ${product.name}`
              }
              aria-pressed={isSaved}
              whileTap={{ scale: 0.9 }}
              transition={quick}
            >
              <Heart
                size={13}
                strokeWidth={1.75}
                fill={isSaved ? 'currentColor' : 'none'}
                aria-hidden="true"
              />
            </motion.button>
          ) : null}
        </div>

        <h3 className="p-name">
          {onSelect ? (
            <button type="button" className="p-title-btn" onClick={() => onSelect(product)}>
              {product.name}
            </button>
          ) : (
            product.name
          )}
        </h3>
        {product.unit ? <span className="p-unit-meta">{product.unit}</span> : null}
      </div>

      <div className="p-card-bottom">
        <div className="p-price">
          <strong className="tabular-num">{money(product.price)}</strong>
          {isPromo ? (
            <span className="p-price-old-row">
              <s className="tabular-num">{money(product.base)}</s>
              <span className="p-disc-inline tabular-num">-{pct}%</span>
            </span>
          ) : null}
        </div>

        {isLowStock ? (
          <span className="p-low-stock-tag tabular-num">Sisa {product.stockQty}</span>
        ) : null}

        {soldOut ? (
          <button className="btn-add is-soldout-btn" type="button" disabled>
            Habis
          </button>
        ) : locked && qty === 0 ? (
          <motion.button
            className="btn-add is-locked-btn"
            type="button"
            onClick={() => onLockedClick?.(product)}
            aria-label={`${product.name} terkunci, minimal belanja belum terpenuhi`}
            whileTap={tap}
            transition={quick}
          >
            <Lock size={12} strokeWidth={1.75} aria-hidden="true" />
            <span>Terkunci</span>
          </motion.button>
        ) : (
          <motion.div className="cart-morph-slot" layout transition={spring}>
            {qty > 0 ? (
              <motion.div
                key="quantity"
                layout="position"
                className="stepper p-stepper"
                role="group"
                aria-label={`Jumlah ${product.name}`}
                initial={{ opacity: 0.7, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={spring}
              >
                <motion.button
                  type="button"
                  className="p-stepper-dec"
                  onClick={() => onDec(product.id)}
                  aria-label={`Kurangi ${product.name}`}
                  whileTap={tap}
                  transition={quick}
                >
                  <Minus size={13} strokeWidth={1.75} aria-hidden="true" />
                </motion.button>
                <motion.span
                  key={qty}
                  className="p-stepper-qty tabular-num"
                  initial={{ scale: 0.88, opacity: 0.65 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={quick}
                >
                  {qty}
                </motion.span>
                <motion.button
                  type="button"
                  className="p-stepper-inc"
                  onClick={(event) => {
                    if (locked) {
                      onLockedClick?.(product);
                      return;
                    }
                    captureFlyOrigin(product.id, event.currentTarget, product.img);
                    onAdd(product.id);
                  }}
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
                <span>{actionLabel}</span>
              </motion.button>
            )}
          </motion.div>
        )}
      </div>
    </article>
  );
}
