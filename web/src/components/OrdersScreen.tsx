import { lazy, Suspense, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, ChevronRight, QrCode, ReceiptText, Store } from 'lucide-react';
import type { Branch } from '../data/seed';
import { BRANCHES, MEMBER } from '../data/seed';
import { firstOf } from '../lib/collections';
import { useDialogInteractions } from '../lib/useDialogInteractions';
import type { OrderCancellationRecord, OrderReviewRecord } from '../features/order-detail/schema';
import type { CourierStatusOverride } from './CourierScreen';

const OnlineOrderDetailSheet = lazy(
  () => import('../features/order-detail/OnlineOrderDetailSheet'),
);
const StoreEReceiptDetailSheet = lazy(
  () => import('../features/order-detail/StoreEReceiptDetailSheet'),
);
import {
  apiErrorMessage,
  fetchOrders,
  fetchReceipts,
  type ApiOrder,
  type ApiReceipt,
} from '../lib/api';
import { longDateLabel, money } from '../lib/format';
import { quick, spring, tap } from '../lib/motion';
import type { Session } from '../lib/session';

type OrderTab = 'app' | 'store';

const STATUS_LABELS: Record<string, string> = {
  pending: 'Pesanan Diterima',
  confirmed: 'Pesanan Diterima',
  preparing: 'Sedang Disiapkan',
  delivering: 'Dalam Pengantaran',
  ready_pickup: 'Siap Diambil di Toko',
  completed: 'Pesanan Selesai',
  cancelled: 'Pesanan Dibatalkan',
};

const PAYMENT_LABELS: Record<string, string> = {
  QRIS: 'QRIS',
  VA: 'Virtual Account',
  COD: 'Bayar di Tempat (COD)',
  KASIR: 'Bayar di kasir',
};

function OrderArt({ variant }: { variant: OrderTab }) {
  if (variant === 'store') {
    return (
      <svg viewBox="0 0 200 130" aria-hidden="true">
        <rect className="oa-card" x="28" y="18" width="144" height="92" rx="12" />
        <path className="oa-line" d="M42 42h62M42 58h46M42 74h34" />
        <rect className="oa-accent" x="116" y="58" width="44" height="42" rx="7" />
        <path className="oa-accent-line" d="M116 67h44l-4-8h-36Z" />
        <path className="oa-accent-line" d="M130 100V84h16v16" />
        <path className="oa-soft" d="M56 96h32" />
        <circle className="oa-badge" cx="160" cy="32" r="13" />
        <path className="oa-badge-line" d="M155 32h10M160 27v10" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 200 130" aria-hidden="true">
      <rect className="oa-card" x="28" y="18" width="144" height="92" rx="12" />
      <path className="oa-line" d="M42 42h116M42 58h72M42 74h54" />
      <rect className="oa-accent" x="116" y="62" width="44" height="38" rx="7" />
      <path className="oa-accent-line" d="M127 62v-6a7 7 0 0 1 14 0v6" />
      <circle className="oa-dot" cx="138" cy="79" r="4" />
      <path className="oa-soft" d="M56 96h38" />
      <circle className="oa-badge" cx="160" cy="32" r="13" />
      <path className="oa-badge-line" d="M155 32h10M160 27v10" />
    </svg>
  );
}

function itemCount(order: ApiOrder): number {
  return order.items.reduce((sum, item) => sum + item.qty, 0);
}

interface OrdersScreenProps {
  session: Session | null;
  branches?: readonly Branch[];
  activeBranch?: Branch;
  availability?: Record<string, boolean>;
  customerWhatsapp?: string;
  cancellations?: Record<string, OrderCancellationRecord>;
  reviews?: Record<string, OrderReviewRecord>;
  statusOverrides?: Record<string, CourierStatusOverride>;
  onCancelOrder?: (orderId: string, reason: string, note: string) => void;
  onSubmitReview?: (orderId: string, rating: number, comment: string) => void;
  onReorderItems?: (items: Array<{ id: string; qty: number }>) => void;
  onToast?: (message: string) => void;
  onLogin: () => void;
  onShop: () => void;
  onOpenMember: () => void;
}

export default function OrdersScreen({
  session,
  branches = BRANCHES,
  activeBranch = firstOf(BRANCHES),
  availability = {},
  customerWhatsapp,
  cancellations = {},
  reviews = {},
  statusOverrides = {},
  onCancelOrder = () => undefined,
  onSubmitReview = () => undefined,
  onReorderItems = () => undefined,
  onToast = () => undefined,
  onLogin,
  onShop,
  onOpenMember,
}: OrdersScreenProps) {
  const [tab, setTab] = useState<OrderTab>('app');
  const [orders, setOrders] = useState<ApiOrder[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [receipts, setReceipts] = useState<ApiReceipt[]>([]);
  const [receiptsLoading, setReceiptsLoading] = useState(false);
  const [receiptsError, setReceiptsError] = useState<string | null>(null);
  const [receiptsReloadKey, setReceiptsReloadKey] = useState(0);
  const [selectedOrder, setSelectedOrder] = useState<ApiOrder | null>(null);
  const [selectedReceipt, setSelectedReceipt] = useState<ApiReceipt | null>(null);

  useDialogInteractions(Boolean(selectedOrder || selectedReceipt), () => {
    setSelectedOrder(null);
    setSelectedReceipt(null);
  });

  useEffect(() => {
    if (!session) return;

    let active = true;
    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const result = await fetchOrders(session.token);
        if (active) setOrders(result.orders);
      } catch (cause) {
        if (active) setError(apiErrorMessage(cause));
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();

    return () => {
      active = false;
    };
  }, [session, reloadKey]);

  useEffect(() => {
    if (!session || tab !== 'store') return;

    let active = true;
    const load = async () => {
      setReceiptsLoading(true);
      setReceiptsError(null);
      try {
        const result = await fetchReceipts(session.token);
        if (active) setReceipts(result.receipts);
      } catch (cause) {
        if (active) setReceiptsError(apiErrorMessage(cause));
      } finally {
        if (active) setReceiptsLoading(false);
      }
    };
    void load();

    return () => {
      active = false;
    };
  }, [session, tab, receiptsReloadKey]);

  return (
    <main className="app-main">
      <div className="app-container">
        <div className="shop-head">
          <p>Lihat status pesanan online dan informasi keanggotaan Anda.</p>
        </div>

        <div className="shop-tabs" role="tablist" aria-label="Jenis transaksi">
          <motion.button
            id="orders-tab-app"
            type="button"
            role="tab"
            className={tab === 'app' ? 'is-active' : ''}
            aria-selected={tab === 'app'}
            aria-controls="orders-panel-app"
            onClick={() => setTab('app')}
            whileTap={tap}
            transition={quick}
          >
            {tab === 'app' ? (
              <motion.span className="tab-ind" layoutId="shop-tab-indicator" transition={spring} />
            ) : null}
            <ReceiptText size={15} aria-hidden="true" />
            <span>Pesanan Online</span>
          </motion.button>
          <motion.button
            id="orders-tab-store"
            type="button"
            role="tab"
            className={tab === 'store' ? 'is-active' : ''}
            aria-selected={tab === 'store'}
            aria-controls="orders-panel-store"
            onClick={() => setTab('store')}
            whileTap={tap}
            transition={quick}
          >
            {tab === 'store' ? (
              <motion.span className="tab-ind" layoutId="shop-tab-indicator" transition={spring} />
            ) : null}
            <Store size={15} aria-hidden="true" />
            <span>Struk Belanja Toko</span>
          </motion.button>
        </div>

        <section
          id="orders-panel-app"
          role="tabpanel"
          aria-labelledby="orders-tab-app"
          hidden={tab !== 'app'}
        >
          {!session ? (
            <div className="orders-empty">
              <div className="orders-art">
                <OrderArt variant="app" />
              </div>
              <div className="orders-copy">
                <h2>Masuk untuk melihat pesanan</h2>
                <p>
                  Riwayat pesanan tersimpan di akun member. Masuk dengan nomor WhatsApp yang
                  terdaftar.
                </p>
                <button className="btn-primary" type="button" onClick={onLogin}>
                  Masuk dengan nomor WhatsApp
                  <ArrowRight size={15} aria-hidden="true" />
                </button>
              </div>
            </div>
          ) : loading ? (
            <div className="order-list" role="status" aria-label="Memuat riwayat pesanan">
              {[0, 1, 2].map((row) => (
                <div className="order-card order-skeleton" key={row} aria-hidden="true">
                  <div className="sk-row">
                    <span className="sk sk-line sk-w-40" />
                    <span className="sk sk-pill" />
                  </div>
                  <span className="sk sk-line sk-w-70" />
                  <span className="sk sk-line sk-w-90" />
                  <div className="sk-row">
                    <span className="sk sk-line sk-w-25" />
                    <span className="sk sk-line sk-w-20" />
                  </div>
                </div>
              ))}
            </div>
          ) : error ? (
            <div className="orders-empty">
              <div className="orders-copy">
                <h2>Riwayat pesanan belum dapat dimuat</h2>
                <p role="alert">{error}</p>
                <button
                  className="btn-primary"
                  type="button"
                  onClick={() => setReloadKey((current) => current + 1)}
                >
                  Coba lagi
                </button>
              </div>
            </div>
          ) : orders.length === 0 ? (
            <div className="orders-empty">
              <div className="orders-art">
                <OrderArt variant="app" />
              </div>
              <div className="orders-copy">
                <h2>Belum ada pesanan</h2>
                <p>
                  Pesanan antar dan ambil di toko akan muncul di sini setelah Anda membuat pesanan.
                </p>
                <button className="btn-primary" type="button" onClick={onShop}>
                  Mulai belanja
                  <ArrowRight size={15} aria-hidden="true" />
                </button>
              </div>
            </div>
          ) : (
            <div className="order-list">
              {orders.map((order) => {
                const override = statusOverrides[order.id];
                const effectiveOrder: ApiOrder = override
                  ? {
                      ...order,
                      order_status: override.status,
                      payment_status: override.paymentStatus ?? order.payment_status,
                    }
                  : order;
                const effectiveStatus = cancellations[order.id]
                  ? 'cancelled'
                  : effectiveOrder.order_status;
                const isActiveStatus =
                  effectiveStatus !== 'completed' && effectiveStatus !== 'cancelled';
                const scheduleText =
                  order.delivery_schedule_type === 'custom' && order.delivery_custom_time
                    ? order.delivery_custom_time
                    : order.delivery_slot;
                return (
                  <motion.article
                    className="order-card order-card--interactive"
                    key={order.id}
                    onClick={() => setSelectedOrder(effectiveOrder)}
                    whileTap={{ scale: 0.985 }}
                    transition={quick}
                  >
                    <header className="order-card-head">
                      <div>
                        <strong className="mono">{order.order_number}</strong>
                        <span>{longDateLabel(order.created_at)}</span>
                      </div>
                      <span className={`order-status is-${effectiveStatus}`}>
                        {isActiveStatus ? (
                          <span className="order-status-pulse" aria-hidden="true" />
                        ) : null}
                        <span>{STATUS_LABELS[effectiveStatus] ?? 'Status pesanan diperbarui'}</span>
                      </span>
                    </header>
                    <p className="order-meta">
                      {order.branch_name ?? 'Cabang Fresh'} ·{' '}
                      {order.fulfillment_type === 'pickup' ? 'Ambil di toko' : 'Antar ke alamat'} ·{' '}
                      {PAYMENT_LABELS[order.payment_method] ?? 'Metode pembayaran'}
                    </p>
                    <ul className="order-items">
                      {order.items.map((item) => (
                        <li key={item.product_id}>
                          <span>{item.name}</span>
                          <span className="tabular">
                            {item.qty}× · {money(item.unit_price * item.qty)}
                          </span>
                        </li>
                      ))}
                    </ul>
                    <footer className="order-foot">
                      <span>
                        {itemCount(order)} item · {scheduleText}
                        {order.delivery_schedule_type === 'custom' ? (
                          <span className="courier-custom-badge order-custom-inline">
                            Waktu Custom
                          </span>
                        ) : null}
                      </span>
                      <div className="feature-order-card-right">
                        <strong className="tabular">{money(order.grand_total)}</strong>
                        <button
                          type="button"
                          className="feature-card-detail-btn"
                          onClick={(event) => {
                            event.stopPropagation();
                            setSelectedOrder(effectiveOrder);
                          }}
                          aria-label={`Lihat detail pesanan ${order.order_number}`}
                        >
                          <span>Detail</span>
                          <ChevronRight size={13} strokeWidth={1.75} aria-hidden="true" />
                        </button>
                      </div>
                    </footer>
                  </motion.article>
                );
              })}
            </div>
          )}
        </section>

        <section
          id="orders-panel-store"
          role="tabpanel"
          aria-labelledby="orders-tab-store"
          hidden={tab !== 'store'}
        >
          {!session ? (
            <div className="orders-empty">
              <div className="orders-art">
                <OrderArt variant="store" />
              </div>
              <div className="orders-copy">
                <h2>Masuk untuk melihat struk toko</h2>
                <p>
                  Struk dari kasir fisik tersimpan di akun member setelah Anda memindai Kartu Kasir.
                </p>
                <button className="btn-primary" type="button" onClick={onLogin}>
                  Masuk dengan nomor WhatsApp
                  <ArrowRight size={15} aria-hidden="true" />
                </button>
              </div>
            </div>
          ) : receiptsLoading ? (
            <div className="order-list" role="status" aria-label="Memuat struk belanja toko">
              {[0, 1].map((row) => (
                <div className="order-card order-skeleton" key={row} aria-hidden="true">
                  <div className="sk-row">
                    <span className="sk sk-line sk-w-40" />
                    <span className="sk sk-pill" />
                  </div>
                  <span className="sk sk-line sk-w-70" />
                  <span className="sk sk-line sk-w-90" />
                </div>
              ))}
            </div>
          ) : receiptsError ? (
            <div className="orders-empty">
              <div className="orders-copy">
                <h2>Struk toko belum dapat dimuat</h2>
                <p role="alert">{receiptsError}</p>
                <button
                  className="btn-primary"
                  type="button"
                  onClick={() => setReceiptsReloadKey((current) => current + 1)}
                >
                  Coba lagi
                </button>
              </div>
            </div>
          ) : receipts.length === 0 ? (
            <div className="orders-empty">
              <div className="orders-art">
                <OrderArt variant="store" />
              </div>
              <div className="orders-copy">
                <h2>Belum ada transaksi di toko</h2>
                <p>
                  Tunjukkan Kartu Kasir di kasir fisik. Struk digital akan muncul di sini setelah
                  transaksi tercatat.
                </p>
                <div className="orders-actions">
                  <button className="btn-primary" type="button" onClick={onOpenMember}>
                    <QrCode size={15} aria-hidden="true" />
                    Buka Kartu Kasir
                  </button>
                  <button className="text-link" type="button" onClick={onShop}>
                    Mulai belanja
                    <ArrowRight size={14} aria-hidden="true" />
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="order-list">
              {receipts.map((receipt) => (
                <motion.article
                  className="order-card order-card--interactive"
                  key={receipt.id}
                  onClick={() => setSelectedReceipt(receipt)}
                  whileTap={{ scale: 0.985 }}
                  transition={quick}
                >
                  <header className="order-card-head">
                    <div>
                      <strong className="mono">{receipt.receipt_number}</strong>
                      <span>{longDateLabel(receipt.purchased_at)}</span>
                    </div>
                    <span className="order-status is-completed">
                      {receipt.points_earned.toLocaleString('id-ID')} poin
                    </span>
                  </header>
                  <p className="order-meta">{receipt.branch_name} · Struk belanja toko</p>
                  <ul className="order-items">
                    {receipt.items.map((item) => (
                      <li key={item.product_id}>
                        <span>{item.name}</span>
                        <span className="tabular">
                          {item.qty}× · {money(item.unit_price * item.qty)}
                        </span>
                      </li>
                    ))}
                  </ul>
                  <footer className="order-foot">
                    <span>{receipt.items.reduce((sum, item) => sum + item.qty, 0)} item</span>
                    <div className="feature-order-card-right">
                      <strong className="tabular">{money(receipt.total_amount)}</strong>
                      <button
                        type="button"
                        className="feature-card-detail-btn"
                        onClick={(event) => {
                          event.stopPropagation();
                          setSelectedReceipt(receipt);
                        }}
                        aria-label={`Lihat struk toko ${receipt.receipt_number}`}
                      >
                        <span>Struk</span>
                        <ChevronRight size={13} strokeWidth={1.75} aria-hidden="true" />
                      </button>
                    </div>
                  </footer>
                </motion.article>
              ))}
            </div>
          )}
        </section>
      </div>

      <Suspense fallback={null}>
        <AnimatePresence>
          {selectedOrder ? (
            <OnlineOrderDetailSheet
              key={selectedOrder.id}
              order={(() => {
                const override = statusOverrides[selectedOrder.id];
                if (!override) return selectedOrder;
                return {
                  ...selectedOrder,
                  order_status: override.status,
                  payment_status: override.paymentStatus ?? selectedOrder.payment_status,
                };
              })()}
              branches={branches}
              activeBranch={activeBranch}
              availability={availability}
              customerWhatsapp={customerWhatsapp ?? session?.member.phoneMasked ?? MEMBER.phone}
              cancellation={cancellations[selectedOrder.id]}
              review={reviews[selectedOrder.id]}
              onCancelOrder={onCancelOrder}
              onSubmitReview={onSubmitReview}
              onReorderItems={onReorderItems}
              onToast={onToast}
              onClose={() => setSelectedOrder(null)}
            />
          ) : null}
          {selectedReceipt ? (
            <StoreEReceiptDetailSheet
              key={selectedReceipt.id}
              receipt={selectedReceipt}
              branches={branches}
              activeBranch={activeBranch}
              availability={availability}
              memberCode={session?.member.memberCode ?? MEMBER.code}
              onReorderItems={onReorderItems}
              onToast={onToast}
              onClose={() => setSelectedReceipt(null)}
            />
          ) : null}
        </AnimatePresence>
      </Suspense>
    </main>
  );
}
