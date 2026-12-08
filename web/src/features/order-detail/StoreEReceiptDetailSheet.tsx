import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Check, Coins, Copy, ReceiptText, RotateCcw, Store, X } from 'lucide-react';
import DraggableBottomSheet, {
  SheetDescription,
  SheetTitle,
} from '../../components/DraggableBottomSheet';
import type { Branch, Product } from '../../data/seed';
import type { ApiReceipt } from '../../lib/api';
import { money } from '../../lib/format';
import { quick, tap } from '../../lib/motion';
import { formatOrderDateTime, resolveCatalogProduct, resolveOrderBranch } from './schema';

interface StoreEReceiptDetailSheetProps {
  receipt: ApiReceipt;
  branches: readonly Branch[];
  activeBranch: Branch;
  products?: readonly Product[];
  availability: Record<string, boolean>;
  memberCode: string;
  onReorderItems: (items: Array<{ id: string; qty: number }>) => void;
  onToast: (message: string) => void;
  onClose: () => void;
}

export default function StoreEReceiptDetailSheet({
  receipt,
  branches,
  activeBranch,
  products = [],
  availability,
  memberCode,
  onReorderItems,
  onToast,
  onClose,
}: StoreEReceiptDetailSheetProps) {
  const [copied, setCopied] = useState(false);
  const [reorderNotice, setReorderNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(false), 2000);
    return () => window.clearTimeout(timer);
  }, [copied]);

  const resolvedBranch = resolveOrderBranch(branches, undefined, receipt.branch_name);
  const branchCode = resolvedBranch?.code ?? 'FG-GERAI';
  const branchAddress =
    resolvedBranch?.address ?? 'Gerai resmi Fresh Swalayan · Alamat cabang tercatat di kasir.';
  const totalQty = receipt.items.reduce((sum, item) => sum + item.qty, 0);

  const copyReceiptNumber = async () => {
    try {
      await navigator.clipboard.writeText(receipt.receipt_number);
      setCopied(true);
      onToast(`Nomor struk ${receipt.receipt_number} disalin.`);
    } catch {
      onToast(`Nomor struk: ${receipt.receipt_number}`);
    }
  };

  const handleReorder = () => {
    const itemsToAdd: Array<{ id: string; qty: number }> = [];
    const unavailableNames: string[] = [];

    for (const item of receipt.items) {
      const product = resolveCatalogProduct(item.product_id, products, item.name);
      if (!product || availability[product.id] === false) {
        unavailableNames.push(item.name);
        continue;
      }
      itemsToAdd.push({ id: product.id, qty: item.qty });
    }

    if (itemsToAdd.length === 0) {
      const message = `Barang pada struk ini belum tersedia untuk pesan online di ${activeBranch.name}.`;
      setReorderNotice(message);
      onToast(message);
      return;
    }

    onReorderItems(itemsToAdd);
    if (unavailableNames.length > 0) {
      const message = `${itemsToAdd.length} jenis barang ditambahkan ke keranjang. Belum tersedia di ${activeBranch.name}: ${unavailableNames.join(', ')}.`;
      setReorderNotice(message);
      onToast(message);
    } else {
      setReorderNotice(null);
      onToast(`${itemsToAdd.length} jenis barang dari struk dimasukkan ke keranjang.`);
    }
  };

  return (
    <DraggableBottomSheet
      onClose={onClose}
      ariaLabelledBy="store-receipt-detail-title"
      panelClassName="feature-sheet-panel"
    >
      <div className="sheet-head">
        <div>
          <span className="feature-eyebrow">Struk Digital Toko</span>
          <SheetTitle asChild>
            <h2 className="tabular-num" id="store-receipt-detail-title">
              {receipt.receipt_number}
            </h2>
          </SheetTitle>
          <SheetDescription asChild>
            <p className="tabular">{formatOrderDateTime(receipt.purchased_at)}</p>
          </SheetDescription>
        </div>
        <button className="icon-btn" type="button" onClick={onClose} aria-label="Tutup">
          <X size={18} aria-hidden="true" />
        </button>
      </div>

      <div className="sheet-body feature-sheet-body">
        <article className="feature-receipt-paper" aria-label="Struk kasir digital">
          <header className="feature-receipt-header">
            <span className="feature-receipt-store-badge">
              <Store size={14} strokeWidth={1.75} aria-hidden="true" />
              <span>Struk Kasir Resmi</span>
            </span>
            <h3>
              <span className="tabular-num">{branchCode}</span> · Fresh Swalayan -{' '}
              {receipt.branch_name}
            </h3>
            <p>{branchAddress}</p>
          </header>

          <div className="feature-receipt-divider" aria-hidden="true" />

          <dl className="feature-receipt-meta">
            <div>
              <dt>Nomor Struk Kasir</dt>
              <dd className="tabular-num">{receipt.receipt_number}</dd>
            </div>
            <div>
              <dt>Tanggal &amp; Jam</dt>
              <dd className="tabular">{formatOrderDateTime(receipt.purchased_at)}</dd>
            </div>
            <div>
              <dt>ID Member Dipindai</dt>
              <dd className="mono">{memberCode}</dd>
            </div>
          </dl>

          <div className="feature-receipt-divider" aria-hidden="true" />

          <div className="feature-receipt-items-head">
            <strong>Daftar Belanja Kasir</strong>
            <span className="tabular">{totalQty} item</span>
          </div>

          <ul className="feature-receipt-items">
            {receipt.items.map((item) => (
              <li key={`${item.product_id}-${item.name}`}>
                <div className="feature-receipt-item-main">
                  <strong>{item.name}</strong>
                  <small className="tabular">
                    {item.qty} × {money(item.unit_price)}
                  </small>
                </div>
                <strong className="tabular">{money(item.unit_price * item.qty)}</strong>
              </li>
            ))}
          </ul>

          <div className="feature-receipt-divider" aria-hidden="true" />

          <dl className="feature-order-summary">
            <div>
              <dt>Total Barang</dt>
              <dd className="tabular">{totalQty} item</dd>
            </div>
            <div>
              <dt>Pembayaran</dt>
              <dd>Kasir Toko Fisik</dd>
            </div>
            <div className="is-total">
              <dt>Total Belanja</dt>
              <dd className="tabular">{money(receipt.total_amount)}</dd>
            </div>
            <div className="is-points">
              <dt>
                <Coins size={13} strokeWidth={1.75} aria-hidden="true" />
                <span>Perolehan Fresh Poin</span>
              </dt>
              <dd className="tabular">
                +{receipt.points_earned.toLocaleString('id-ID')} Fresh Poin
              </dd>
            </div>
          </dl>

          <div className="feature-receipt-points-badge" role="note">
            <Coins size={15} strokeWidth={1.75} aria-hidden="true" />
            <span className="tabular">
              Anda mendapatkan +{receipt.points_earned.toLocaleString('id-ID')} Fresh Poin dari
              transaksi ini.
            </span>
          </div>

          <p className="feature-receipt-foot-note">
            <ReceiptText size={13} strokeWidth={1.75} aria-hidden="true" />
            <span>Simpan struk digital ini sebagai bukti transaksi resmi Anda di gerai.</span>
          </p>
        </article>

        {reorderNotice ? (
          <div className="feature-inline-error" role="status">
            {reorderNotice}
          </div>
        ) : null}

        <div className="feature-order-actions">
          <motion.button
            className="feature-btn-secondary"
            type="button"
            onClick={copyReceiptNumber}
            whileTap={tap}
            transition={quick}
          >
            {copied ? (
              <>
                <Check size={15} strokeWidth={1.75} aria-hidden="true" />
                <span>Tersalin</span>
              </>
            ) : (
              <>
                <Copy size={15} strokeWidth={1.75} aria-hidden="true" />
                <span>Salin No. Struk</span>
              </>
            )}
          </motion.button>
          <motion.button
            className="btn-primary feature-order-reorder"
            type="button"
            onClick={handleReorder}
            whileTap={tap}
            transition={quick}
          >
            <RotateCcw size={15} strokeWidth={1.75} aria-hidden="true" />
            <span>Pesan Lagi Online</span>
          </motion.button>
        </div>
      </div>
    </DraggableBottomSheet>
  );
}
