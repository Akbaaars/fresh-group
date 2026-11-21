import { Minus, Plus } from 'lucide-react';
import type { Product } from '../data/seed';
import { discountPercent, money } from '../lib/format';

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
        <span className="f-catbar">{product.cat}</span>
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
        ) : qty > 0 ? (
          <div className="f-stepper" role="group" aria-label={`Jumlah ${product.name}`}>
            <button
              type="button"
              onClick={() => onDec(product.id)}
              aria-label={`Kurangi ${product.name}`}
            >
              <Minus size={13} aria-hidden="true" />
            </button>
            <span className="tabular">{qty}</span>
            <button
              type="button"
              onClick={() => onAdd(product.id)}
              aria-label={`Tambah ${product.name}`}
            >
              <Plus size={13} aria-hidden="true" />
            </button>
          </div>
        ) : (
          <button
            className="f-add"
            type="button"
            onClick={() => onAdd(product.id)}
            aria-label={`Tambah ${product.name} ke keranjang`}
          >
            <Plus size={13} aria-hidden="true" />
            Keranjang
          </button>
        )}
      </div>
    </article>
  );
}
