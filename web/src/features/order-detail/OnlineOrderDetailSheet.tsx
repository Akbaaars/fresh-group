import { useEffect, useState, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import { motion } from 'framer-motion';
import { toast } from 'sonner';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Clock3,
  Coins,
  Copy,
  MapPin,
  MessageCircle,
  Package,
  RotateCcw,
  Star,
  Store,
  Truck,
  X,
} from 'lucide-react';
import DraggableBottomSheet, {
  SheetDescription,
  SheetTitle,
} from '../../components/DraggableBottomSheet';
import type { Branch, Product } from '../../data/seed';
import type { ApiOrder } from '../../lib/api';
import { money } from '../../lib/format';
import { quick, spring, tap } from '../../lib/motion';
import {
  CANCEL_REASONS,
  cancelOrderSchema,
  formatOrderDateTime,
  orderReviewSchema,
  resolveCatalogProduct,
  resolveOrderBranch,
  type OrderCancellationRecord,
  type OrderReviewRecord,
} from './schema';

interface OnlineOrderDetailSheetProps {
  order: ApiOrder;
  branches: readonly Branch[];
  activeBranch: Branch;
  products?: readonly Product[];
  availability: Record<string, boolean>;
  customerWhatsapp: string;
  cancellation?: OrderCancellationRecord;
  review?: OrderReviewRecord;
  onCancelOrder: (
    orderId: string,
    reason: string,
    note: string,
  ) => Promise<{ ok: true } | { ok: false; error: string }>;
  onSubmitReview: (orderId: string, rating: number, comment: string) => void;
  onReorderItems: (items: Array<{ id: string; qty: number }>) => void;
  onOpenStoreChat?: (branchId: string, orderId?: string) => void;
  onToast: (message: string) => void;
  onClose: () => void;
}

const PAYMENT_LABELS: Record<string, string> = {
  QRIS: 'QRIS',
  VA: 'Transfer Virtual Account',
  COD: 'Bayar di Tempat (COD)',
  KASIR: 'Bayar di Kasir Toko',
};

function isSafePodUrl(raw: string | null | undefined): raw is string {
  if (!raw) return false;
  const trimmed = raw.trim();
  return (
    /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/i.test(trimmed) ||
    /^https:\/\/\S+$/i.test(trimmed)
  );
}

function stepIndexOf(status: string): number {
  if (status === 'pending' || status === 'confirmed') return 0;
  if (status === 'preparing') return 1;
  if (status === 'delivering' || status === 'ready_pickup') return 2;
  if (status === 'completed') return 3;
  return 0;
}

export default function OnlineOrderDetailSheet({
  order,
  branches,
  activeBranch,
  products = [],
  availability,
  cancellation,
  review,
  onCancelOrder,
  onSubmitReview,
  onReorderItems,
  onOpenStoreChat,
  onToast,
  onClose,
}: OnlineOrderDetailSheetProps) {
  const [subModal, setSubModal] = useState<'cancel' | 'review' | null>(null);
  const [cancelReason, setCancelReason] = useState<string>(CANCEL_REASONS[0]);
  const [cancelNote, setCancelNote] = useState('');
  const [cancelError, setCancelError] = useState<string | null>(null);
  const [cancelling, setCancelling] = useState(false);
  const [rating, setRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [reviewError, setReviewError] = useState<string | null>(null);
  const [contactNotice, setContactNotice] = useState<string | null>(null);
  const [reorderNotice, setReorderNotice] = useState<string | null>(null);
  const [copiedOrderNo, setCopiedOrderNo] = useState(false);

  const handleCopyOrderNumber = async () => {
    try {
      await navigator.clipboard.writeText(order.order_number);
    } catch {
      // Clipboard API may be unavailable in restricted contexts
    }
    setCopiedOrderNo(true);
    toast.success(`Nomor pesanan ${order.order_number} disalin`);
    window.setTimeout(() => setCopiedOrderNo(false), 2000);
  };

  useEffect(() => {
    if (!subModal) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        setSubModal(null);
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [subModal]);

  const resolvedCancellation: OrderCancellationRecord | undefined =
    cancellation ??
    (order.cancellation_reason
      ? {
          orderId: order.id,
          reason: order.cancellation_reason,
          note: order.cancellation_note ?? '',
          cancelledAt: order.cancelled_at
            ? formatOrderDateTime(order.cancelled_at)
            : formatOrderDateTime(order.created_at),
        }
      : undefined);

  const resolvedReview: OrderReviewRecord | undefined =
    review ??
    (order.review
      ? {
          orderId: order.id,
          rating: order.review.rating,
          comment: order.review.comment,
          submittedAt: formatOrderDateTime(order.review.created_at),
        }
      : undefined);

  const effectiveStatus = resolvedCancellation ? 'cancelled' : order.order_status;
  const isCancelled = effectiveStatus === 'cancelled';
  const canCancel = effectiveStatus === 'pending' || effectiveStatus === 'confirmed';
  const canReview = effectiveStatus === 'completed';
  const isPickup = order.fulfillment_type === 'pickup';
  const resolvedBranch = resolveOrderBranch(branches, order.branch_id, order.branch_name);
  const branchLabel = resolvedBranch?.name ?? order.branch_name ?? 'Cabang Fresh Swalayan';
  const branchAddress =
    resolvedBranch?.address ??
    (isPickup ? 'Alamat gerai tersedia saat pengambilan di toko.' : 'Alamat pengantaran pelanggan');
  const currentStep = stepIndexOf(effectiveStatus);

  const steps = [
    {
      title: 'Pesanan Diterima',
      description: 'Pesanan Anda telah masuk dan sedang diteruskan ke petugas gerai.',
    },
    {
      title: 'Sedang Disiapkan',
      description: 'Petugas toko sedang memilih dan mengemas belanjaan Anda.',
    },
    {
      title: isPickup ? 'Siap Diambil di Toko' : 'Dalam Pengantaran',
      description: isPickup
        ? 'Pesanan siap diambil di Meja Layanan Pelanggan.'
        : 'Kurir sedang menuju alamat Anda.',
    },
    {
      title: 'Pesanan Selesai',
      description: 'Terima kasih telah berbelanja di Fresh Swalayan.',
    },
  ];

  const handleConfirmCancel = async (event: FormEvent) => {
    event.preventDefault();
    if (cancelling) return;
    const parsed = cancelOrderSchema.safeParse({
      reason: cancelReason,
      note: cancelNote,
    });
    if (!parsed.success) {
      setCancelError(parsed.error.issues[0]?.message ?? 'Periksa alasan pembatalan pesanan Anda.');
      return;
    }
    setCancelError(null);
    setCancelling(true);
    try {
      const res = await onCancelOrder(order.id, parsed.data.reason, parsed.data.note);
      if (res.ok) {
        setSubModal(null);
        onToast(`Pesanan ${order.order_number} berhasil dibatalkan.`);
      } else {
        setCancelError(res.error);
      }
    } finally {
      setCancelling(false);
    }
  };

  const handleConfirmReview = (event: FormEvent) => {
    event.preventDefault();
    const parsed = orderReviewSchema.safeParse({
      rating,
      comment: reviewComment,
    });
    if (!parsed.success) {
      setReviewError(parsed.error.issues[0]?.message ?? 'Lengkapi penilaian dan ulasan Anda.');
      return;
    }
    setReviewError(null);
    onSubmitReview(order.id, parsed.data.rating, parsed.data.comment);
    setSubModal(null);
    onToast('Terima kasih. Ulasan pesanan Anda telah disimpan.');
  };

  const handleReorder = () => {
    const itemsToAdd: Array<{ id: string; qty: number }> = [];
    const unavailableNames: string[] = [];

    for (const item of order.items) {
      const product = resolveCatalogProduct(item.product_id, products, item.name);
      if (!product || availability[product.id] === false) {
        unavailableNames.push(item.name);
        continue;
      }
      itemsToAdd.push({ id: product.id, qty: item.qty });
    }

    if (itemsToAdd.length === 0) {
      const msg = `Semua barang dari pesanan ini sedang habis atau belum tersedia di ${activeBranch.name}.`;
      setReorderNotice(msg);
      onToast(msg);
      return;
    }

    onReorderItems(itemsToAdd);
    if (unavailableNames.length > 0) {
      const msg = `${itemsToAdd.length} jenis barang ditambahkan ke keranjang. Stok habis di ${activeBranch.name}: ${unavailableNames.join(', ')}.`;
      setReorderNotice(msg);
      onToast(msg);
    } else {
      setReorderNotice(null);
    }
  };

  const subOverlayContent =
    subModal === 'cancel' ? (
      <div
        className="feature-subsheet-layer"
        role="dialog"
        aria-modal="true"
        aria-labelledby="cancel-submodal-title"
      >
        <button
          className="feature-subsheet-scrim"
          type="button"
          onClick={() => setSubModal(null)}
          aria-label="Tutup konfirmasi pembatalan"
        />
        <motion.div
          className="feature-subsheet-panel"
          initial={{ y: 24, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 20, opacity: 0 }}
          transition={spring}
        >
          <div className="feature-subsheet-head">
            <div>
              <span className="feature-eyebrow">Konfirmasi Pembatalan</span>
              <h3 id="cancel-submodal-title">Batalkan Pesanan {order.order_number}</h3>
            </div>
            <button
              className="icon-btn"
              type="button"
              onClick={() => setSubModal(null)}
              aria-label="Tutup"
            >
              <X size={18} aria-hidden="true" />
            </button>
          </div>
          <form className="feature-form" onSubmit={(e) => void handleConfirmCancel(e)} noValidate>
            <div className="feature-field">
              <span className="field-label">Pilih Alasan Pembatalan</span>
              <div className="feature-radio-list" role="radiogroup" aria-label="Alasan pembatalan">
                {CANCEL_REASONS.map((option) => (
                  <label key={option} className="feature-radio-option">
                    <input
                      type="radio"
                      name="cancel-reason"
                      checked={cancelReason === option}
                      onChange={() => setCancelReason(option)}
                    />
                    <span>{option}</span>
                  </label>
                ))}
              </div>
            </div>
            <div className="feature-field">
              <label className="field-label" htmlFor="cancel-note-input">
                Catatan Tambahan (opsional)
              </label>
              <textarea
                id="cancel-note-input"
                className="checkout-note"
                rows={2}
                maxLength={160}
                value={cancelNote}
                onChange={(event) => setCancelNote(event.target.value)}
                placeholder="Tambahkan keterangan bila perlu"
              />
            </div>
            {cancelError ? (
              <p className="feature-field-error" role="alert">
                {cancelError}
              </p>
            ) : null}
            <div className="feature-form-row">
              <button
                className="feature-btn-secondary"
                type="button"
                onClick={() => setSubModal(null)}
              >
                Kembali
              </button>
              <motion.button
                className="feature-btn-danger"
                type="submit"
                disabled={cancelling}
                whileTap={tap}
                transition={quick}
              >
                {cancelling ? 'Membatalkan...' : 'Ya, Batalkan Pesanan'}
              </motion.button>
            </div>
          </form>
        </motion.div>
      </div>
    ) : subModal === 'review' ? (
      <div
        className="feature-subsheet-layer"
        role="dialog"
        aria-modal="true"
        aria-labelledby="review-submodal-title"
      >
        <button
          className="feature-subsheet-scrim"
          type="button"
          onClick={() => setSubModal(null)}
          aria-label="Tutup form ulasan"
        />
        <motion.div
          className="feature-subsheet-panel"
          initial={{ y: 24, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 20, opacity: 0 }}
          transition={spring}
        >
          <div className="feature-subsheet-head">
            <div>
              <span className="feature-eyebrow">Ulasan Belanja Anda</span>
              <h3 id="review-submodal-title">Nilai Pesanan {order.order_number}</h3>
            </div>
            <button
              className="icon-btn"
              type="button"
              onClick={() => setSubModal(null)}
              aria-label="Tutup"
            >
              <X size={18} aria-hidden="true" />
            </button>
          </div>
          <form className="feature-form" onSubmit={handleConfirmReview} noValidate>
            <div className="feature-field">
              <span className="field-label">Kepuasan Anda (1–5 Bintang)</span>
              <div className="feature-star-picker" role="radiogroup" aria-label="Pilih bintang">
                {[1, 2, 3, 4, 5].map((value) => (
                  <button
                    key={value}
                    type="button"
                    role="radio"
                    aria-checked={rating === value}
                    aria-label={`${value} bintang`}
                    className={`feature-star-btn${value <= rating ? ' is-selected' : ''}`}
                    onClick={() => setRating(value)}
                  >
                    <Star size={20} strokeWidth={1.75} aria-hidden="true" />
                  </button>
                ))}
              </div>
            </div>
            <div className="feature-field">
              <label className="field-label" htmlFor="review-comment-input">
                Komentar Singkat
              </label>
              <textarea
                id="review-comment-input"
                className="checkout-note"
                rows={3}
                maxLength={240}
                value={reviewComment}
                onChange={(event) => setReviewComment(event.target.value)}
                placeholder="Bagikan pengalaman kesegaran produk dan layanan gerai kami"
              />
            </div>
            {reviewError ? (
              <p className="feature-field-error" role="alert">
                {reviewError}
              </p>
            ) : null}
            <div className="feature-form-row">
              <button
                className="feature-btn-secondary"
                type="button"
                onClick={() => setSubModal(null)}
              >
                Batal
              </button>
              <motion.button
                className="btn-primary"
                type="submit"
                whileTap={tap}
                transition={quick}
              >
                Kirim Ulasan
              </motion.button>
            </div>
          </form>
        </motion.div>
      </div>
    ) : null;

  return (
    <>
      <DraggableBottomSheet
        onClose={onClose}
        ariaLabelledBy="online-order-detail-title"
        panelClassName="feature-sheet-panel"
        dismissible={!subModal}
      >
        <div className="sheet-head">
          <div>
            <span className="feature-eyebrow">Detail Pesanan Aplikasi</span>
            <div className="ford-detail-title-row">
              <SheetTitle asChild>
                <h2 className="tabular-num" id="online-order-detail-title">
                  {order.order_number}
                </h2>
              </SheetTitle>
              <button
                type="button"
                className="ford-copy-order-btn"
                onClick={() => void handleCopyOrderNumber()}
                aria-label={`Salin nomor pesanan ${order.order_number}`}
              >
                {copiedOrderNo ? (
                  <>
                    <Check size={13} strokeWidth={1.75} aria-hidden="true" />
                    <span>Tersalin</span>
                  </>
                ) : (
                  <>
                    <Copy size={13} strokeWidth={1.75} aria-hidden="true" />
                    <span>Salin</span>
                  </>
                )}
              </button>
            </div>
            <SheetDescription asChild>
              <p className="tabular">
                {formatOrderDateTime(order.created_at)} · {branchLabel}
              </p>
            </SheetDescription>
          </div>
          <button className="icon-btn" type="button" onClick={onClose} aria-label="Tutup">
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <div className="sheet-body feature-sheet-body">
          <div className="feature-order-badges">
            <span className="feature-service-badge">
              {isPickup ? (
                <>
                  <Store size={13} strokeWidth={1.75} aria-hidden="true" />
                  <span>Ambil di Toko</span>
                </>
              ) : (
                <>
                  <Truck size={13} strokeWidth={1.75} aria-hidden="true" />
                  <span>Pesan Antar</span>
                </>
              )}
            </span>
            <span className={`order-status is-${effectiveStatus}`}>
              {isCancelled
                ? 'Pesanan Dibatalkan'
                : (steps[currentStep]?.title ?? 'Status Diperbarui')}
            </span>
          </div>

          {isCancelled ? (
            <section className="feature-order-cancelled" aria-label="Status pembatalan pesanan">
              <AlertTriangle size={18} strokeWidth={1.75} aria-hidden="true" />
              <div>
                <strong>Pesanan Dibatalkan</strong>
                <p>
                  {resolvedCancellation
                    ? `Alasan: ${resolvedCancellation.reason}${resolvedCancellation.note ? ` (${resolvedCancellation.note})` : ''}`
                    : 'Pesanan ini telah dibatalkan dan tidak dilanjutkan ke pengemasan.'}
                </p>
                {resolvedCancellation ? (
                  <small>Dibatalkan pada {resolvedCancellation.cancelledAt}</small>
                ) : null}
              </div>
            </section>
          ) : (
            <section className="feature-order-card" aria-label="Pelacakan status pesanan">
              <h3 className="feature-order-sec-title">Status Pesanan</h3>
              <ol className="feature-stepper">
                {steps.map((step, index) => {
                  const done = index < currentStep || (currentStep === 3 && index === 3);
                  const active = index === currentStep && currentStep < 3;
                  return (
                    <li
                      key={step.title}
                      className={`feature-step${done ? ' is-done' : ''}${active ? ' is-active' : ''}`}
                    >
                      <span className="feature-step-dot" aria-hidden="true">
                        {done ? (
                          <Check size={12} strokeWidth={2.25} />
                        ) : active ? (
                          <span className="feature-step-active-core" />
                        ) : (
                          index + 1
                        )}
                      </span>
                      <div className="feature-step-copy">
                        <strong>{step.title}</strong>
                        <p>{step.description}</p>
                      </div>
                    </li>
                  );
                })}
              </ol>
            </section>
          )}

          <div className="feature-wa-banner" role="note">
            <Clock3 size={16} strokeWidth={1.75} aria-hidden="true" />
            <span>
              Pantau pembaruan status pesanan secara langsung di halaman Pesanan aplikasi Fresh
              Swalayan.
            </span>
          </div>

          <section className="feature-order-card" aria-label="Rincian pengiriman atau pengambilan">
            <h3 className="feature-order-sec-title">
              {isPickup ? 'Lokasi Pengambilan di Toko' : 'Rincian Pengiriman'}
            </h3>
            <div className="feature-order-info-list">
              <div className="feature-order-info-row">
                <MapPin size={15} strokeWidth={1.75} aria-hidden="true" />
                <div>
                  <strong>{isPickup ? branchLabel : 'Alamat Tujuan Pengantaran'}</strong>
                  <p>
                    {isPickup
                      ? branchAddress
                      : (order.delivery_address ?? 'Alamat utama member terdaftar')}
                  </p>
                </div>
              </div>
              <div className="feature-order-info-row">
                <Clock3 size={15} strokeWidth={1.75} aria-hidden="true" />
                <div>
                  <strong>
                    {isPickup ? 'Jam Operasional Pengambilan' : 'Waktu Pengantaran'}
                    {!isPickup && order.delivery_schedule_type === 'custom' ? (
                      <span className="courier-custom-badge order-custom-inline">Waktu Custom</span>
                    ) : null}
                  </strong>
                  <p className="tabular">
                    {!isPickup &&
                    order.delivery_schedule_type === 'custom' &&
                    order.delivery_custom_time
                      ? order.delivery_custom_time
                      : order.delivery_slot}
                  </p>
                  {order.note ? <small>Catatan pesanan: {order.note}</small> : null}
                </div>
              </div>
            </div>
          </section>

          {isSafePodUrl(order.delivery_proof_url) ? (
            <section
              className="feature-order-card feature-order-pod"
              aria-label="Bukti pengantaran kurir"
            >
              <h3 className="feature-order-sec-title">Bukti Pengantaran Kurir</h3>
              <img
                src={order.delivery_proof_url}
                alt="Foto bukti pengantaran pesanan"
                className="feature-order-pod-img"
                width={320}
                height={200}
                loading="lazy"
                decoding="async"
              />
            </section>
          ) : null}

          <section className="feature-order-card" aria-label="Daftar barang dipesan">
            <h3 className="feature-order-sec-title">
              Daftar Barang ({order.items.reduce((sum, item) => sum + item.qty, 0)} item)
            </h3>
            <div className="feature-order-items">
              {order.items.map((item) => {
                const catalogMatch = resolveCatalogProduct(item.product_id, products, item.name);
                return (
                  <article key={`${item.product_id}-${item.name}`} className="feature-order-item">
                    {catalogMatch ? (
                      <img
                        src={catalogMatch.img}
                        alt={item.name}
                        width={48}
                        height={48}
                        decoding="async"
                      />
                    ) : (
                      <span className="feature-order-item-fallback" aria-hidden="true">
                        <Package size={18} strokeWidth={1.75} />
                      </span>
                    )}
                    <div className="feature-order-item-copy">
                      <strong>{item.name}</strong>
                      <span className="tabular">
                        x{item.qty} · {money(item.unit_price)}
                      </span>
                      {item.notes ? <small>Catatan: {item.notes}</small> : null}
                    </div>
                    <strong className="feature-order-item-sub tabular">
                      {money(item.unit_price * item.qty)}
                    </strong>
                  </article>
                );
              })}
            </div>
          </section>

          <section className="feature-order-card" aria-label="Rincian pembayaran dan poin">
            <h3 className="feature-order-sec-title">Rincian Pembayaran &amp; Poin</h3>
            <dl className="feature-order-summary">
              <div>
                <dt>Metode Pembayaran</dt>
                <dd>{PAYMENT_LABELS[order.payment_method] ?? order.payment_method}</dd>
              </div>
              <div>
                <dt>Total Harga Barang</dt>
                <dd className="tabular">{money(order.subtotal)}</dd>
              </div>
              <div>
                <dt>Ongkos Kirim</dt>
                <dd className="tabular">
                  {order.shipping_fee === 0 ? 'Gratis' : money(order.shipping_fee)}
                </dd>
              </div>
              <div>
                <dt>Diskon Voucher</dt>
                <dd className="tabular">
                  {order.discount_amount > 0 ? `−${money(order.discount_amount)}` : '-'}
                </dd>
              </div>
              <div>
                <dt>Potongan Fresh Poin</dt>
                <dd className="tabular">
                  {order.points_redeemed > 0 ? `−${money(order.points_redeemed)}` : '-'}
                </dd>
              </div>
              <div className="is-total">
                <dt>Total Pembayaran</dt>
                <dd className="tabular">{money(order.grand_total)}</dd>
              </div>
              <div className="is-points">
                <dt>
                  <Coins size={13} strokeWidth={1.75} aria-hidden="true" />
                  <span>
                    {effectiveStatus === 'completed'
                      ? 'Perolehan Fresh Poin'
                      : 'Estimasi Fresh Poin'}
                  </span>
                </dt>
                <dd className="tabular">
                  +{order.points_earned.toLocaleString('id-ID')} Fresh Poin
                </dd>
              </div>
            </dl>
          </section>

          {resolvedReview ? (
            <section className="feature-review-saved" aria-label="Ulasan Anda">
              <div
                className="feature-review-stars"
                aria-label={`${resolvedReview.rating} dari 5 bintang`}
              >
                {[1, 2, 3, 4, 5].map((value) => (
                  <Star
                    key={value}
                    size={15}
                    strokeWidth={1.75}
                    className={value <= resolvedReview.rating ? 'is-filled' : ''}
                    aria-hidden="true"
                  />
                ))}
                <strong>Ulasan Anda ({resolvedReview.rating}/5)</strong>
              </div>
              <p>{resolvedReview.comment}</p>
              <small>Dikirim pada {resolvedReview.submittedAt}</small>
            </section>
          ) : null}

          {contactNotice ? (
            <div className="feature-inline-success" role="status">
              <CheckCircle2 size={16} strokeWidth={1.75} aria-hidden="true" />
              <span>{contactNotice}</span>
            </div>
          ) : null}

          {reorderNotice ? (
            <div className="feature-inline-error" role="status">
              {reorderNotice}
            </div>
          ) : null}
        </div>

        <footer className="feature-sheet-footer">
          {!isCancelled && effectiveStatus !== 'completed' ? (
            <div className="feature-order-actions feature-order-actions--active">
              <button
                className="feature-btn-secondary"
                type="button"
                onClick={() => {
                  if (onOpenStoreChat) {
                    onClose();
                    onOpenStoreChat(resolvedBranch?.id ?? order.branch_id, order.id);
                  } else {
                    const message = `Chat gerai ${branchLabel} belum tersedia saat ini.`;
                    setContactNotice(message);
                    onToast(message);
                  }
                }}
              >
                <MessageCircle size={15} strokeWidth={1.75} aria-hidden="true" />
                <span>Hubungi Toko</span>
              </button>

              {canCancel ? (
                <button
                  className="feature-btn-danger"
                  type="button"
                  onClick={() => {
                    setCancelError(null);
                    setSubModal('cancel');
                  }}
                >
                  <X size={15} strokeWidth={1.75} aria-hidden="true" />
                  <span>Batalkan Pesanan</span>
                </button>
              ) : null}
            </div>
          ) : (
            <div className="feature-order-actions feature-order-actions--done">
              {canReview && !resolvedReview ? (
                <button
                  className="feature-btn-secondary"
                  type="button"
                  onClick={() => {
                    setReviewError(null);
                    setSubModal('review');
                  }}
                >
                  <Star size={15} strokeWidth={1.75} aria-hidden="true" />
                  <span>Beri Ulasan</span>
                </button>
              ) : null}

              <motion.button
                className="btn-primary feature-order-reorder"
                type="button"
                onClick={handleReorder}
                whileTap={tap}
                transition={quick}
              >
                <RotateCcw size={15} strokeWidth={1.75} aria-hidden="true" />
                <span>Beli Lagi</span>
              </motion.button>
            </div>
          )}
        </footer>
      </DraggableBottomSheet>
      {subOverlayContent && typeof document !== 'undefined'
        ? createPortal(subOverlayContent, document.body)
        : null}
    </>
  );
}
