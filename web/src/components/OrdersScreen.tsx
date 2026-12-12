import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronRight, QrCode, ReceiptText, Store } from 'lucide-react';
import type { Branch, Product } from '../data/seed';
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
type OrderStatusFilter = 'all' | 'active' | 'completed' | 'cancelled';

const STATUS_FILTER_OPTIONS: ReadonlyArray<{ id: OrderStatusFilter; label: string }> = [
  { id: 'all', label: 'Semua' },
  { id: 'active', label: 'Berlangsung' },
  { id: 'completed', label: 'Selesai' },
  { id: 'cancelled', label: 'Dibatalkan' },
];

const STATUS_LABELS: Record<string, string> = {
  pending: 'Pesanan Diterima',
  confirmed: 'Pesanan Diterima',
  preparing: 'Sedang Disiapkan',
  delivering: 'Dalam Pengantaran',
  ready_pickup: 'Siap Diambil',
  completed: 'Selesai',
  cancelled: 'Dibatalkan',
};

const PAYMENT_LABELS: Record<string, string> = {
  QRIS: 'QRIS',
  VA: 'Virtual Account',
  COD: 'Bayar di Tempat (COD)',
  KASIR: 'Bayar di Kasir',
};

function itemCount(order: ApiOrder): number {
  return order.items.reduce((sum, item) => sum + item.qty, 0);
}

interface OrdersScreenProps {
  session: Session | null;
  branches: readonly Branch[];
  activeBranch: Branch;
  products?: readonly Product[];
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
  initialTab?: OrderTab;
}

export default function OrdersScreen({
  session,
  branches,
  activeBranch,
  products = [],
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
  initialTab = 'app',
}: OrdersScreenProps) {
  const [tab, setTab] = useState<OrderTab>(initialTab);
  const [statusFilter, setStatusFilter] = useState<OrderStatusFilter>('all');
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

  const enrichedOrders = useMemo(() => {
    return orders.map((order) => {
      const override = statusOverrides[order.id];
      const effectiveOrder: ApiOrder = override
        ? {
            ...order,
            order_status: override.status,
            payment_status: override.paymentStatus ?? order.payment_status,
          }
        : order;
      const effectiveStatus = cancellations[order.id] ? 'cancelled' : effectiveOrder.order_status;
      return { order, effectiveOrder, effectiveStatus };
    });
  }, [orders, statusOverrides, cancellations]);

  const filteredOrders = useMemo(() => {
    if (statusFilter === 'all') return enrichedOrders;
    return enrichedOrders.filter(({ effectiveStatus }) => {
      if (statusFilter === 'completed') return effectiveStatus === 'completed';
      if (statusFilter === 'cancelled') return effectiveStatus === 'cancelled';
      return effectiveStatus !== 'completed' && effectiveStatus !== 'cancelled';
    });
  }, [enrichedOrders, statusFilter]);

  return (
    <main className="app-main ford-screen-canvas">
      <div className="app-container">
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
            <ReceiptText size={15} strokeWidth={1.75} aria-hidden="true" />
            <span>Transaksi di Aplikasi</span>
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
            <Store size={15} strokeWidth={1.75} aria-hidden="true" />
            <span>Transaksi di Toko</span>
          </motion.button>
        </div>

        <section
          id="orders-panel-app"
          role="tabpanel"
          aria-labelledby="orders-tab-app"
          hidden={tab !== 'app'}
        >
          {session && !loading && !error && orders.length > 0 ? (
            <div
              className="ford-filter-bar no-scrollbar"
              role="group"
              aria-label="Filter status pesanan"
            >
              {STATUS_FILTER_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  className={`ford-filter-pill${statusFilter === opt.id ? ' is-active' : ''}`}
                  aria-pressed={statusFilter === opt.id}
                  onClick={() => setStatusFilter(opt.id)}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          ) : null}

          {!session ? (
            <div className="fbrand-empty">
              <img
                src="/assets/empty/staff-fresh-empty.webp"
                alt="Masuk untuk melihat transaksi di aplikasi"
                className="fbrand-empty-img"
                width={148}
                height={148}
                decoding="async"
              />
              <h3>Masuk untuk melihat transaksi Anda</h3>
              <p>
                Riwayat pesanan tersimpan di akun member. Masuk dengan nomor WhatsApp yang
                terdaftar.
              </p>
              <button className="btn-primary" type="button" onClick={onLogin}>
                Masuk dengan nomor WhatsApp
              </button>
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
                  Muat ulang
                </button>
              </div>
            </div>
          ) : orders.length === 0 ? (
            <div className="fbrand-empty">
              <img
                src="/assets/empty/staff-fresh-empty.webp"
                alt="Belum ada transaksi di aplikasi"
                className="fbrand-empty-img"
                width={148}
                height={148}
                decoding="async"
              />
              <h3>Belum ada transaksi di aplikasi</h3>
              <p>
                Pesanan antar dan ambil di toko akan muncul di sini setelah Anda membuat pesanan.
              </p>
              <button className="btn-primary" type="button" onClick={onShop}>
                Mulai belanja
              </button>
            </div>
          ) : filteredOrders.length === 0 ? (
            <div className="fbrand-empty">
              <h3>Tidak ada pesanan pada filter ini</h3>
              <p>Pilih kategori status lain untuk melihat riwayat transaksi Anda.</p>
              <button className="btn-primary" type="button" onClick={() => setStatusFilter('all')}>
                Tampilkan Semua Pesanan
              </button>
            </div>
          ) : (
            <div className="order-list ford-compact-list">
              {filteredOrders.map(({ order, effectiveOrder, effectiveStatus }) => {
                const isActiveStatus =
                  effectiveStatus !== 'completed' && effectiveStatus !== 'cancelled';
                return (
                  <motion.article
                    className="order-card order-card--interactive ford-compact-card"
                    key={order.id}
                    role="button"
                    tabIndex={0}
                    aria-label={`Lihat rincian pesanan ${order.order_number}`}
                    onClick={() => setSelectedOrder(effectiveOrder)}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter' || event.key === ' ') {
                        event.preventDefault();
                        setSelectedOrder(effectiveOrder);
                      }
                    }}
                    whileTap={{ scale: 0.99 }}
                    transition={quick}
                  >
                    {/* Baris Atas: Nomor Pesanan + Tanggal/Jam singkat di kiri, Badge Status ringkas di kanan */}
                    <header className="ford-compact-top">
                      <div className="ford-compact-id">
                        <strong className="ford-compact-num tabular-num">
                          {order.order_number}
                        </strong>
                        <span className="ford-compact-date">{longDateLabel(order.created_at)}</span>
                      </div>
                      <span className={`order-status ford-status-badge is-${effectiveStatus}`}>
                        {isActiveStatus ? (
                          <span className="order-status-pulse" aria-hidden="true" />
                        ) : null}
                        <span>{STATUS_LABELS[effectiveStatus] ?? 'Diproses'}</span>
                      </span>
                    </header>

                    {/* Baris Tengah: Nama Cabang + Metode (Pesan Antar / Ambil di Toko · Metode Bayar) */}
                    <p className="ford-compact-mid">
                      <span>{order.branch_name ?? 'Cabang Fresh'}</span>
                      <span className="ford-compact-dot" aria-hidden="true">
                        ·
                      </span>
                      <span>
                        {order.fulfillment_type === 'pickup' ? 'Ambil di Toko' : 'Pesan Antar'}
                      </span>
                      <span className="ford-compact-dot" aria-hidden="true">
                        ·
                      </span>
                      <span>{PAYMENT_LABELS[order.payment_method] ?? order.payment_method}</span>
                    </p>

                    {/* Baris Bawah: Jumlah item (X item) di kiri, Total harga + panah > di kanan */}
                    <footer className="ford-compact-bot">
                      <span className="ford-compact-qty tabular-num">{itemCount(order)} item</span>
                      <div className="ford-compact-total-wrap">
                        <strong className="ford-compact-total tabular-num">
                          {money(order.grand_total)}
                        </strong>
                        <ChevronRight
                          size={16}
                          strokeWidth={1.75}
                          className="ford-compact-chev"
                          aria-hidden="true"
                        />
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
            <div className="fbrand-empty">
              <img
                src="/assets/empty/staff-fresh-empty.webp"
                alt="Masuk untuk melihat struk toko"
                className="fbrand-empty-img"
                width={148}
                height={148}
                decoding="async"
              />
              <h3>Masuk untuk melihat struk toko</h3>
              <p>
                Struk dari kasir gerai tersimpan di akun member setelah Anda memindai Kartu Member
              </p>
              <button className="btn-primary" type="button" onClick={onLogin}>
                Masuk dengan nomor WhatsApp
              </button>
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
                  Muat ulang
                </button>
              </div>
            </div>
          ) : receipts.length === 0 ? (
            <div className="fbrand-empty">
              <img
                src="/assets/empty/staff-fresh-empty.webp"
                alt="Belum ada transaksi di toko"
                className="fbrand-empty-img"
                width={148}
                height={148}
                decoding="async"
              />
              <h3>Belum ada transaksi di toko</h3>
              <p>Tunjukkan Kartu Member di kasir gerai. Struk belanja otomatis tersimpan di sini</p>
              <div className="orders-actions">
                <button className="btn-primary" type="button" onClick={onOpenMember}>
                  <QrCode size={15} strokeWidth={1.75} aria-hidden="true" />
                  Buka Kartu Member
                </button>
                <button className="text-link" type="button" onClick={onShop}>
                  Mulai belanja
                </button>
              </div>
            </div>
          ) : (
            <div className="order-list ford-compact-list">
              {receipts.map((receipt) => (
                <motion.article
                  className="order-card order-card--interactive ford-compact-card"
                  key={receipt.id}
                  role="button"
                  tabIndex={0}
                  aria-label={`Lihat struk toko ${receipt.receipt_number}`}
                  onClick={() => setSelectedReceipt(receipt)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' || event.key === ' ') {
                      event.preventDefault();
                      setSelectedReceipt(receipt);
                    }
                  }}
                  whileTap={{ scale: 0.99 }}
                  transition={quick}
                >
                  <header className="ford-compact-top">
                    <div className="ford-compact-id">
                      <strong className="ford-compact-num tabular-num">
                        {receipt.receipt_number}
                      </strong>
                      <span className="ford-compact-date">
                        {longDateLabel(receipt.purchased_at)}
                      </span>
                    </div>
                    <span className="order-status ford-status-badge is-completed">
                      +{receipt.points_earned.toLocaleString('id-ID')} poin
                    </span>
                  </header>

                  <p className="ford-compact-mid">
                    <span>{receipt.branch_name}</span>
                    <span className="ford-compact-dot" aria-hidden="true">
                      ·
                    </span>
                    <span>Transaksi di Toko</span>
                  </p>

                  <footer className="ford-compact-bot">
                    <span className="ford-compact-qty tabular-num">
                      {receipt.items.reduce((sum, item) => sum + item.qty, 0)} item
                    </span>
                    <div className="ford-compact-total-wrap">
                      <strong className="ford-compact-total tabular-num">
                        {money(receipt.total_amount)}
                      </strong>
                      <ChevronRight
                        size={16}
                        strokeWidth={1.75}
                        className="ford-compact-chev"
                        aria-hidden="true"
                      />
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
              products={products}
              availability={availability}
              customerWhatsapp={customerWhatsapp ?? session?.member.phoneMasked ?? '-'}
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
              products={products}
              availability={availability}
              memberCode={session?.member.memberCode ?? '-'}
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
