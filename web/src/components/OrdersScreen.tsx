import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronRight, Package, QrCode, ReceiptText, RotateCcw, Store } from 'lucide-react';
import type { Branch, Product } from '../data/seed';
import { useDialogInteractions } from '../lib/useDialogInteractions';
import {
  resolveCatalogProduct,
  type OrderCancellationRecord,
  type OrderReviewRecord,
} from '../features/order-detail/schema';
import type { CourierStatusOverride } from './CourierScreen';
import { EmptyOrdersArt } from './FreshIllustrations';
import '../styles/commerce-wave3.css';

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
  onCancelOrder?: (
    orderId: string,
    reason: string,
    note: string,
  ) => Promise<{ ok: true } | { ok: false; error: string }>;
  onSubmitReview?: (orderId: string, rating: number, comment: string) => void;
  onReorderItems?: (items: Array<{ id: string; qty: number }>) => void;
  onOpenStoreChat?: (branchId: string, orderId?: string) => void;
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
  onCancelOrder = async () => ({ ok: true }),
  onSubmitReview = () => undefined,
  onReorderItems = () => undefined,
  onOpenStoreChat,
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

  const statusCounts = useMemo<Record<OrderStatusFilter, number>>(() => {
    const counts: Record<OrderStatusFilter, number> = {
      all: enrichedOrders.length,
      active: 0,
      completed: 0,
      cancelled: 0,
    };
    for (const { effectiveStatus } of enrichedOrders) {
      if (effectiveStatus === 'completed') counts.completed += 1;
      else if (effectiveStatus === 'cancelled') counts.cancelled += 1;
      else counts.active += 1;
    }
    return counts;
  }, [enrichedOrders]);

  const filteredOrders = useMemo(() => {
    if (statusFilter === 'all') return enrichedOrders;
    return enrichedOrders.filter(({ effectiveStatus }) => {
      if (statusFilter === 'completed') return effectiveStatus === 'completed';
      if (statusFilter === 'cancelled') return effectiveStatus === 'cancelled';
      return effectiveStatus !== 'completed' && effectiveStatus !== 'cancelled';
    });
  }, [enrichedOrders, statusFilter]);

  const handleCardReorder = (order: ApiOrder) => {
    const itemsToAdd: Array<{ id: string; qty: number }> = [];
    for (const item of order.items) {
      const resolved = resolveCatalogProduct(item.product_id, products, item.name);
      if (!resolved) continue;
      const isAvail = availability[resolved.id] ?? !resolved.soldOut;
      if (!isAvail) continue;
      itemsToAdd.push({ id: resolved.id, qty: item.qty });
    }
    if (itemsToAdd.length === 0) {
      onToast(`Produk pada pesanan ${order.order_number} belum tersedia di ${activeBranch.name}.`);
      return;
    }
    onReorderItems(itemsToAdd);
  };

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
              {STATUS_FILTER_OPTIONS.map((opt) => {
                const count = statusCounts[opt.id];
                return (
                  <button
                    key={opt.id}
                    type="button"
                    className={`ford-filter-pill${statusFilter === opt.id ? ' is-active' : ''}`}
                    aria-pressed={statusFilter === opt.id}
                    onClick={() => setStatusFilter(opt.id)}
                  >
                    <span>{opt.label}</span>
                    {count > 0 ? (
                      <span className="ford-filter-count tabular-num">{count}</span>
                    ) : null}
                  </button>
                );
              })}
            </div>
          ) : null}

          {!session ? (
            <div className="fbrand-empty">
              <EmptyOrdersArt
                width={180}
                height={120}
                className="fbrand-empty-art"
                label="Masuk untuk melihat transaksi di aplikasi"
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
              <EmptyOrdersArt
                width={180}
                height={120}
                className="fbrand-empty-art"
                label="Belum ada transaksi di aplikasi"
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
              <EmptyOrdersArt
                width={180}
                height={120}
                className="fbrand-empty-art"
                label="Tidak ada pesanan pada filter ini"
              />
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
                const leadItem = order.items[0];
                const leadProduct = leadItem
                  ? resolveCatalogProduct(leadItem.product_id, products, leadItem.name)
                  : undefined;
                const totalItemsCount = itemCount(order);
                return (
                  <article className="order-card ford-compact-card" key={order.id}>
                    <button
                      type="button"
                      className="ford-card-trigger"
                      aria-label={`Lihat rincian pesanan ${order.order_number}`}
                      onClick={() => setSelectedOrder(effectiveOrder)}
                    >
                      {/* Baris Atas: Nomor Pesanan + Tanggal/Jam singkat di kiri, Badge Status ringkas di kanan */}
                      <header className="ford-compact-top">
                        <div className="ford-compact-id">
                          <strong className="ford-compact-num tabular-num">
                            {order.order_number}
                          </strong>
                          <span className="ford-compact-date">
                            {longDateLabel(order.created_at)}
                          </span>
                        </div>
                        <span className={`order-status ford-status-badge is-${effectiveStatus}`}>
                          {isActiveStatus ? (
                            <span className="order-status-pulse" aria-hidden="true" />
                          ) : null}
                          <span>{STATUS_LABELS[effectiveStatus] ?? 'Diproses'}</span>
                        </span>
                      </header>

                      {/* Pratinjau produk utama + cabang */}
                      <div className="ford-compact-preview">
                        <span className="ford-compact-thumb" aria-hidden="true">
                          {leadProduct ? (
                            <img
                              src={leadProduct.img}
                              alt=""
                              width={40}
                              height={40}
                              loading="lazy"
                              decoding="async"
                            />
                          ) : (
                            <Package size={18} strokeWidth={1.75} />
                          )}
                        </span>
                        <div className="ford-compact-preview-copy">
                          <strong className="ford-compact-lead-name">
                            {leadItem?.name ?? 'Pesanan Fresh Swalayan'}
                          </strong>
                          <p className="ford-compact-mid">
                            <span>{order.branch_name ?? 'Cabang Fresh'}</span>
                            <span className="ford-compact-dot" aria-hidden="true">
                              ·
                            </span>
                            <span>
                              {order.fulfillment_type === 'pickup'
                                ? 'Ambil di Toko'
                                : 'Pesan Antar'}
                            </span>
                            <span className="ford-compact-dot" aria-hidden="true">
                              ·
                            </span>
                            <span>
                              {PAYMENT_LABELS[order.payment_method] ?? order.payment_method}
                            </span>
                          </p>
                        </div>
                      </div>
                    </button>

                    {/* Baris Bawah: Jumlah item & Total harga + tombol aksi Beli Lagi terpisah */}
                    <footer className="ford-compact-bot">
                      <button
                        type="button"
                        className="ford-compact-total-trigger"
                        onClick={() => setSelectedOrder(effectiveOrder)}
                      >
                        <span className="ford-compact-qty tabular-num">{totalItemsCount} item</span>
                        <span className="ford-compact-dot" aria-hidden="true">
                          ·
                        </span>
                        <strong className="ford-compact-total tabular-num">
                          {money(order.grand_total)}
                        </strong>
                        <ChevronRight
                          size={15}
                          strokeWidth={1.75}
                          className="ford-compact-chev"
                          aria-hidden="true"
                        />
                      </button>

                      {products.length > 0 && order.items.length > 0 ? (
                        <button
                          type="button"
                          className="ford-reorder-btn"
                          onClick={() => handleCardReorder(order)}
                          aria-label={`Beli lagi pesanan ${order.order_number}`}
                        >
                          <RotateCcw size={13} strokeWidth={1.75} aria-hidden="true" />
                          <span>Beli Lagi</span>
                        </button>
                      ) : null}
                    </footer>
                  </article>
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
              <EmptyOrdersArt
                width={180}
                height={120}
                className="fbrand-empty-art"
                label="Masuk untuk melihat struk toko"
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
              <EmptyOrdersArt
                width={180}
                height={120}
                className="fbrand-empty-art"
                label="Belum ada transaksi di toko"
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
                <article className="order-card ford-compact-card" key={receipt.id}>
                  <button
                    type="button"
                    className="ford-card-trigger"
                    aria-label={`Lihat struk toko ${receipt.receipt_number}`}
                    onClick={() => setSelectedReceipt(receipt)}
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
                  </button>
                </article>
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
              onCancelOrder={async (orderId, reason, note) => {
                const res = await onCancelOrder(orderId, reason, note);
                if (res.ok) {
                  setOrders((current) =>
                    current.map((item) =>
                      item.id === orderId
                        ? {
                            ...item,
                            order_status: 'cancelled',
                            cancellation_reason: reason,
                            cancellation_note: note || null,
                            cancelled_at: new Date().toISOString(),
                          }
                        : item,
                    ),
                  );
                  setSelectedOrder(null);
                  setStatusFilter('cancelled');
                  setReloadKey((k) => k + 1);
                }
                return res;
              }}
              onSubmitReview={onSubmitReview}
              onReorderItems={onReorderItems}
              onOpenStoreChat={onOpenStoreChat}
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
