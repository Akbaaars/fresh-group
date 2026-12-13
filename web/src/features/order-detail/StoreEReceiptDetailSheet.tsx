import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Check, Download, RotateCcw, Share2, X } from 'lucide-react';
import type { Branch, Product } from '../../data/seed';
import type { ApiReceipt } from '../../lib/api';
import { money } from '../../lib/format';
import { quick, spring, tap } from '../../lib/motion';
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

function downloadThermalReceiptPng(
  receipt: ApiReceipt,
  branchName: string,
  branchCode: string,
  branchAddress: string,
  memberCode: string,
  dppAmount: number,
  ppnAmount: number,
): void {
  const canvas = document.createElement('canvas');
  const width = 640;
  const lineCount = 24 + receipt.items.length * 2;
  const height = Math.max(760, lineCount * 28 + 120);
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, width, height);

  ctx.fillStyle = '#1c1917';
  ctx.font = 'bold 20px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  let y = 52;
  ctx.fillText(`FRESH SWALAYAN - ${branchName.toUpperCase()}`, width / 2, y);
  y += 26;
  ctx.font = '14px "JetBrains Mono", monospace';
  ctx.fillText(branchAddress.slice(0, 48), width / 2, y);
  y += 28;

  const drawDashed = () => {
    ctx.fillText('------------------------------------------------', width / 2, y);
    y += 26;
  };

  drawDashed();
  ctx.textAlign = 'left';
  const leftX = 44;
  const rightX = width - 44;
  const drawRow = (left: string, right: string, bold = false) => {
    ctx.font = `${bold ? 'bold ' : ''}15px "JetBrains Mono", monospace`;
    ctx.textAlign = 'left';
    ctx.fillText(left, leftX, y);
    ctx.textAlign = 'right';
    ctx.fillText(right, rightX, y);
    y += 26;
  };

  drawRow('Bon', receipt.receipt_number);
  drawRow('Gerai', `${branchName} (${branchCode})`);
  drawRow('Tanggal', formatOrderDateTime(receipt.purchased_at));
  drawRow('Member', memberCode);
  ctx.textAlign = 'center';
  drawDashed();

  for (const item of receipt.items) {
    drawRow(item.name.slice(0, 32), money(item.unit_price * item.qty), true);
    drawRow(`  ${item.qty} x ${money(item.unit_price)}`, '');
  }

  ctx.textAlign = 'center';
  drawDashed();
  drawRow('TOTAL BELANJA', money(receipt.total_amount), true);
  drawRow('DPP (Dasar Pengenaan Pajak)', money(dppAmount));
  drawRow('PPN 11%', money(ppnAmount));
  drawRow('Fresh Poin Diperoleh', `+${receipt.points_earned} Poin`, true);
  ctx.textAlign = 'center';
  drawDashed();
  ctx.font = '13px "JetBrains Mono", monospace';
  ctx.fillText('TERIMA KASIH ATAS KUNJUNGAN ANDA', width / 2, y);

  const link = document.createElement('a');
  link.download = `Bukti-Pembayaran-${receipt.receipt_number}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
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
  const [shared, setShared] = useState(false);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  useEffect(() => {
    if (!shared) return;
    const timer = window.setTimeout(() => setShared(false), 2000);
    return () => window.clearTimeout(timer);
  }, [shared]);

  const resolvedBranch = resolveOrderBranch(branches, undefined, receipt.branch_name);
  const branchCode = resolvedBranch?.code ?? 'FG-GERAI';
  const branchAddress =
    resolvedBranch?.address ?? 'Gerai resmi Fresh Swalayan · Alamat cabang tercatat di kasir.';
  const totalQty = receipt.items.reduce((sum, item) => sum + item.qty, 0);
  const dppAmount = Math.round(receipt.total_amount / 1.11);
  const ppnAmount = Math.max(0, receipt.total_amount - dppAmount);

  const handleShareReceipt = async () => {
    const summaryText = `Bukti Pembayaran Fresh Swalayan (${receipt.branch_name}) · Bon ${receipt.receipt_number} · Total ${money(receipt.total_amount)}`;
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: `Bukti Pembayaran ${receipt.receipt_number}`,
          text: summaryText,
        });
        return;
      } catch {
        // Fallback to clipboard copy
      }
    }
    try {
      await navigator.clipboard.writeText(summaryText);
      setShared(true);
      onToast(`Ringkasan struk ${receipt.receipt_number} disalin.`);
    } catch {
      onToast(`Nomor Bon: ${receipt.receipt_number}`);
    }
  };

  const handleDownloadReceipt = () => {
    downloadThermalReceiptPng(
      receipt,
      receipt.branch_name,
      branchCode,
      branchAddress,
      memberCode,
      dppAmount,
      ppnAmount,
    );
    onToast(`Struk ${receipt.receipt_number} berhasil diunduh.`);
  };

  const handleReorder = () => {
    const itemsToAdd: Array<{ id: string; qty: number }> = [];
    for (const item of receipt.items) {
      const product = resolveCatalogProduct(item.product_id, products, item.name);
      if (!product || availability[product.id] === false) continue;
      itemsToAdd.push({ id: product.id, qty: item.qty });
    }
    if (itemsToAdd.length === 0) {
      onToast(`Barang pada struk ini belum tersedia untuk pesan online di ${activeBranch.name}.`);
      return;
    }
    onReorderItems(itemsToAdd);
  };

  return (
    <motion.div
      className="fthermal-screen"
      role="dialog"
      aria-modal="true"
      aria-labelledby="store-receipt-detail-title"
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 14 }}
      transition={spring}
    >
      <header className="fthermal-appbar">
        <div className="app-container fthermal-appbar-inner">
          <button
            type="button"
            className="fthermal-close-btn"
            onClick={onClose}
            aria-label="Tutup Bukti Pembayaran"
          >
            <X size={20} strokeWidth={1.75} aria-hidden="true" />
          </button>
          <h1 id="store-receipt-detail-title" className="fthermal-appbar-title">
            Bukti Pembayaran
          </h1>
          <button type="button" className="fthermal-reorder-link" onClick={handleReorder}>
            <RotateCcw size={14} strokeWidth={1.75} aria-hidden="true" />
            <span>Beli Lagi</span>
          </button>
        </div>
      </header>

      <div className="fthermal-retention-ribbon" role="note">
        <span>Bukti pembayaran kasir tersimpan otomatis selama 90 hari terakhir</span>
      </div>

      <div className="fthermal-body">
        <div className="app-container fthermal-paper-wrap">
          <article className="fthermal-paper mono" aria-label="Struk kasir thermal">
            <header className="fthermal-store-head">
              <strong>FRESH SWALAYAN · {receipt.branch_name.toUpperCase()}</strong>
              <span>Kode Gerai: {branchCode}</span>
              <p>{branchAddress}</p>
            </header>

            <div className="fthermal-dashed" aria-hidden="true" />

            <dl className="fthermal-meta">
              <div>
                <dt>Bon</dt>
                <dd className="tabular-num">{receipt.receipt_number}</dd>
              </div>
              <div>
                <dt>Gerai</dt>
                <dd>
                  {receipt.branch_name} ({branchCode})
                </dd>
              </div>
              <div>
                <dt>Tanggal</dt>
                <dd className="tabular-num">{formatOrderDateTime(receipt.purchased_at)}</dd>
              </div>
              <div>
                <dt>Member</dt>
                <dd>{memberCode}</dd>
              </div>
            </dl>

            <div className="fthermal-dashed" aria-hidden="true" />

            <ul className="fthermal-items">
              {receipt.items.map((item) => (
                <li key={`${item.product_id}-${item.name}`}>
                  <div className="fthermal-item-title">{item.name}</div>
                  <div className="fthermal-item-calc tabular-num">
                    <span>
                      {item.qty} x {money(item.unit_price)}
                    </span>
                    <strong>{money(item.unit_price * item.qty)}</strong>
                  </div>
                </li>
              ))}
            </ul>

            <div className="fthermal-dashed" aria-hidden="true" />

            <dl className="fthermal-totals tabular-num">
              <div>
                <dt>Total Item ({totalQty} pcs)</dt>
                <dd>{money(receipt.total_amount)}</dd>
              </div>
              <div className="is-grand">
                <dt>TOTAL TUNAI / QRIS POS</dt>
                <dd>{money(receipt.total_amount)}</dd>
              </div>
              <div>
                <dt>DPP</dt>
                <dd>{money(dppAmount)}</dd>
              </div>
              <div>
                <dt>PPN 11%</dt>
                <dd>{money(ppnAmount)}</dd>
              </div>
            </dl>

            <div className="fthermal-dashed" aria-hidden="true" />

            <dl className="fthermal-points tabular-num">
              <div>
                <dt>Perolehan Transaksi Ini</dt>
                <dd>+{receipt.points_earned.toLocaleString('id-ID')} Fresh Poin</dd>
              </div>
            </dl>

            <footer className="fthermal-paper-foot">
              <p>TERIMA KASIH ATAS KUNJUNGAN ANDA</p>
              <small>Layanan Konsumen WA: 0852-8368-5588</small>
            </footer>
          </article>
        </div>
      </div>

      <footer className="fthermal-footer">
        <div className="app-container fthermal-footer-inner">
          <motion.button
            type="button"
            className="feature-btn-secondary fthermal-btn"
            onClick={() => void handleShareReceipt()}
            whileTap={tap}
            transition={quick}
          >
            {shared ? (
              <>
                <Check size={16} strokeWidth={1.75} aria-hidden="true" />
                <span>Tersalin</span>
              </>
            ) : (
              <>
                <Share2 size={16} strokeWidth={1.75} aria-hidden="true" />
                <span>Bagikan</span>
              </>
            )}
          </motion.button>
          <motion.button
            type="button"
            className="btn-primary fthermal-btn"
            onClick={handleDownloadReceipt}
            whileTap={tap}
            transition={quick}
          >
            <Download size={16} strokeWidth={1.75} aria-hidden="true" />
            <span>Unduh Struk</span>
          </motion.button>
        </div>
      </footer>
    </motion.div>
  );
}
