import { useCallback, useEffect, useMemo, useState, type ChangeEvent } from 'react';
import { motion } from 'framer-motion';
import {
  Banknote,
  Camera,
  CheckCircle2,
  Clock3,
  MapPin,
  MessageCircle,
  Package,
  RefreshCw,
  Store,
  Truck,
  UserRound,
  X,
} from 'lucide-react';
import { resizeImageFileToDataUrl } from './cms/cmsUtils';
import type { Branch } from '../data/seed';
import {
  apiErrorMessage,
  fetchCourierOrders,
  fetchOrders,
  updateCourierOrderStatus,
  type ApiCourierOrder,
  type ApiOrder,
} from '../lib/api';
import { longDateLabel, money } from '../lib/format';
import { branchApiId } from '../lib/mapping';
import { quick, spring, tap } from '../lib/motion';
import type { Session } from '../lib/session';
import '../styles/ops-wave4.css';

export interface CourierStatusOverride {
  status: 'delivering' | 'completed';
  paymentStatus?: string;
  updatedAt: string;
}

type CourierTab = 'active' | 'completed';

interface CourierScreenProps {
  session: Session;
  branch: Branch;
  customerName: string;
  customerWhatsapp: string;
  statusOverrides: Record<string, CourierStatusOverride>;
  onSyncOrderStatus: (orderId: string, next: CourierStatusOverride) => void;
  onChangeBranch: () => void;
  onToast: (message: string) => void;
}

function sanitizeWhatsAppUrl(phone: string, orderNumber: string): string | null {
  const digits = phone.replace(/\D/g, '');
  if (digits.length < 8) return null;
  let normalized = digits;
  if (normalized.startsWith('0')) {
    normalized = `62${normalized.slice(1)}`;
  } else if (!normalized.startsWith('62')) {
    normalized = `62${normalized}`;
  }
  const text = encodeURIComponent(
    `Halo, saya kurir Fresh Swalayan. Saya akan mengantarkan pesanan ${orderNumber} ke alamat Anda.`,
  );
  return `https://wa.me/${normalized}?text=${text}`;
}

function isSameJakartaDay(iso: string): boolean {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  return formatter.format(new Date(iso)) === formatter.format(new Date());
}

function statusLabelOf(status: string): string {
  if (status === 'delivering') return 'Dalam Pengantaran';
  if (status === 'completed') return 'Selesai';
  if (status === 'preparing') return 'Siap Diantar';
  return 'Menunggu Pengantaran';
}

function toCourierItemFromCustomerOrder(
  order: ApiOrder,
  branchName: string,
  customerName: string,
  customerPhone: string,
  override?: CourierStatusOverride,
): ApiCourierOrder {
  const status = override?.status ?? order.order_status;
  const paymentStatus = override?.paymentStatus ?? order.payment_status;
  return {
    id: order.id,
    order_number: order.order_number,
    branch_id: order.branch_id,
    branch_name: order.branch_name ?? branchName,
    courier_id: order.courier_id ?? null,
    customer_name: customerName,
    customer_phone: customerPhone,
    delivery_address: order.delivery_address ?? 'Alamat pengantaran pelanggan',
    delivery_slot: order.delivery_slot,
    delivery_schedule_type: order.delivery_schedule_type ?? 'instant',
    delivery_custom_time: order.delivery_custom_time ?? null,
    shipping_fee: order.shipping_fee,
    grand_total: order.grand_total,
    points_earned: order.points_earned,
    payment_method: order.payment_method,
    payment_status: paymentStatus,
    order_status: status,
    created_at: order.created_at,
    items: order.items,
  };
}

export default function CourierScreen({
  session,
  branch,
  customerName,
  customerWhatsapp,
  statusOverrides,
  onSyncOrderStatus,
  onChangeBranch,
  onToast,
}: CourierScreenProps) {
  const isRealCourier = session.member.role === 'courier';
  const [tab, setTab] = useState<CourierTab>('active');
  const [rawCourierOrders, setRawCourierOrders] = useState<ApiCourierOrder[]>([]);
  const [rawCustomerOrders, setRawCustomerOrders] = useState<ApiOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [podByOrderId, setPodByOrderId] = useState<Record<string, string>>({});

  const loadOrders = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      if (isRealCourier) {
        const result = await fetchCourierOrders(session.token, 50);
        setRawCourierOrders(result.orders);
      } else {
        const result = await fetchOrders(session.token, 50);
        setRawCustomerOrders(result.orders);
      }
    } catch (cause) {
      setError(apiErrorMessage(cause));
    } finally {
      setLoading(false);
    }
  }, [isRealCourier, session.token]);

  useEffect(() => {
    let active = true;
    const request = isRealCourier
      ? fetchCourierOrders(session.token, 50).then((result) => {
          if (active) setRawCourierOrders(result.orders);
        })
      : fetchOrders(session.token, 50).then((result) => {
          if (active) setRawCustomerOrders(result.orders);
        });
    request
      .then(() => {
        if (active) setError(null);
      })
      .catch((cause: unknown) => {
        if (active) setError(apiErrorMessage(cause));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [isRealCourier, session.token]);

  const targetBranchApiId = useMemo(() => {
    try {
      return branchApiId(branch.id);
    } catch {
      return branch.id;
    }
  }, [branch.id]);

  const orders = useMemo<ApiCourierOrder[]>(() => {
    if (isRealCourier) {
      return rawCourierOrders;
    }
    const deliveryOrders = rawCustomerOrders.filter(
      (order) =>
        order.fulfillment_type === 'delivery' &&
        order.order_status !== 'cancelled' &&
        (order.branch_id === targetBranchApiId || order.branch_id === branch.id),
    );
    return deliveryOrders
      .map((order) =>
        toCourierItemFromCustomerOrder(
          order,
          branch.name,
          customerName,
          customerWhatsapp,
          statusOverrides[order.id],
        ),
      )
      .filter(
        (order) =>
          order.order_status !== 'completed' ||
          isSameJakartaDay(statusOverrides[order.id]?.updatedAt ?? order.created_at),
      );
  }, [
    isRealCourier,
    rawCourierOrders,
    rawCustomerOrders,
    targetBranchApiId,
    branch.id,
    branch.name,
    customerName,
    customerWhatsapp,
    statusOverrides,
  ]);

  const activeOrders = useMemo(
    () => orders.filter((order) => order.order_status !== 'completed'),
    [orders],
  );
  const completedOrders = useMemo(
    () => orders.filter((order) => order.order_status === 'completed'),
    [orders],
  );
  const readyCount = useMemo(
    () => activeOrders.filter((order) => order.order_status !== 'delivering').length,
    [activeOrders],
  );
  const deliveringCount = useMemo(
    () => activeOrders.filter((order) => order.order_status === 'delivering').length,
    [activeOrders],
  );

  const visibleOrders = tab === 'active' ? activeOrders : completedOrders;

  const handlePodSelect = async (orderId: string, event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      onToast('Gunakan foto berformat JPG, PNG, atau WebP untuk bukti pengantaran.');
      return;
    }
    try {
      const dataUrl = await resizeImageFileToDataUrl(file, 800, 260_000);
      setPodByOrderId((prev) => ({ ...prev, [orderId]: dataUrl }));
      onToast('Foto bukti antar siap dikirim saat pengantaran diselesaikan.');
    } catch (cause) {
      onToast(cause instanceof Error ? cause.message : 'Gagal memproses foto bukti antar.');
    }
  };

  const handleAdvanceStatus = async (order: ApiCourierOrder) => {
    const nextStatus: 'delivering' | 'completed' =
      order.order_status === 'delivering' ? 'completed' : 'delivering';
    const proofUrl = nextStatus === 'completed' ? podByOrderId[order.id] : undefined;
    setUpdatingId(order.id);
    try {
      if (isRealCourier) {
        const result = await updateCourierOrderStatus(
          session.token,
          order.id,
          nextStatus,
          undefined,
          proofUrl,
        );
        setRawCourierOrders((current) =>
          current.map((item) => (item.id === order.id ? result.order : item)),
        );
        if (nextStatus === 'completed' && proofUrl) {
          setPodByOrderId((prev) => {
            const next = { ...prev };
            delete next[order.id];
            return next;
          });
        }
        onSyncOrderStatus(order.id, {
          status: nextStatus,
          paymentStatus: result.order.payment_status,
          updatedAt: new Date().toISOString(),
        });
        onToast(
          nextStatus === 'delivering'
            ? `Pengantaran ${order.order_number} dimulai.`
            : result.points_credited > 0
              ? `Pengantaran ${order.order_number} selesai. +${result.points_credited.toLocaleString('id-ID')} Fresh Poin dikreditkan.`
              : `Pengantaran ${order.order_number} selesai.`,
        );
      } else {
        const nextPaymentStatus =
          nextStatus === 'completed' && order.payment_method === 'COD'
            ? 'paid'
            : order.payment_status;
        onSyncOrderStatus(order.id, {
          status: nextStatus,
          paymentStatus: nextPaymentStatus,
          updatedAt: new Date().toISOString(),
        });
        onToast(
          nextStatus === 'delivering'
            ? `Status ${order.order_number} diperbarui: Dalam Pengantaran.`
            : `Status ${order.order_number} selesai dan tersinkron ke halaman Pesanan.`,
        );
      }
    } catch (cause) {
      onToast(apiErrorMessage(cause));
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <main className="app-main courier-main">
      <div className="app-container">
        <section className="courier-hero" aria-label="Ringkasan tugas kurir">
          <div className="courier-hero-top">
            <div className="courier-branch">
              <span className="courier-branch-ico">
                <Truck size={18} strokeWidth={1.75} aria-hidden="true" />
              </span>
              <div>
                <span className="eyebrow">Kurir Pengantaran</span>
                <h1>{isRealCourier ? (orders[0]?.branch_name ?? branch.name) : branch.name}</h1>
                <p>
                  {branch.city} · Jam operasional {branch.hours}
                </p>
              </div>
            </div>
            <div className="courier-hero-actions">
              <motion.button
                type="button"
                className="courier-btn-ghost"
                onClick={() => void loadOrders()}
                disabled={loading}
                aria-label="Segarkan daftar pengantaran"
                whileTap={tap}
                transition={quick}
              >
                <RefreshCw size={14} strokeWidth={1.75} aria-hidden="true" />
                <span>Segarkan</span>
              </motion.button>
              {!isRealCourier ? (
                <motion.button
                  type="button"
                  className="courier-btn-ghost"
                  onClick={onChangeBranch}
                  whileTap={tap}
                  transition={quick}
                >
                  <Store size={14} strokeWidth={1.75} aria-hidden="true" />
                  <span>Ganti cabang</span>
                </motion.button>
              ) : null}
            </div>
          </div>

          <div className="courier-stats" role="group" aria-label="Jumlah pengantaran">
            <div className="courier-stat">
              <strong className="tabular">{readyCount}</strong>
              <span>Siap Antar</span>
            </div>
            <div className="courier-stat is-delivering">
              <strong className="tabular">{deliveringCount}</strong>
              <span>Di Jalan</span>
            </div>
            <div className="courier-stat is-done">
              <strong className="tabular">{completedOrders.length}</strong>
              <span>Selesai</span>
            </div>
          </div>
        </section>

        <div className="shop-tabs courier-tabs" role="tablist" aria-label="Filter pengantaran">
          <motion.button
            id="courier-tab-active"
            type="button"
            role="tab"
            className={tab === 'active' ? 'is-active' : ''}
            aria-selected={tab === 'active'}
            aria-controls="courier-panel-list"
            onClick={() => setTab('active')}
            whileTap={tap}
            transition={quick}
          >
            {tab === 'active' ? (
              <motion.span
                className="tab-ind"
                layoutId="courier-tab-indicator"
                transition={spring}
              />
            ) : null}
            <Truck size={15} strokeWidth={1.75} aria-hidden="true" />
            <span>Antrean Aktif ({activeOrders.length})</span>
          </motion.button>
          <motion.button
            id="courier-tab-completed"
            type="button"
            role="tab"
            className={tab === 'completed' ? 'is-active' : ''}
            aria-selected={tab === 'completed'}
            aria-controls="courier-panel-list"
            onClick={() => setTab('completed')}
            whileTap={tap}
            transition={quick}
          >
            {tab === 'completed' ? (
              <motion.span
                className="tab-ind"
                layoutId="courier-tab-indicator"
                transition={spring}
              />
            ) : null}
            <CheckCircle2 size={15} strokeWidth={1.75} aria-hidden="true" />
            <span>Selesai Hari Ini ({completedOrders.length})</span>
          </motion.button>
        </div>

        <section
          id="courier-panel-list"
          role="tabpanel"
          aria-labelledby={tab === 'active' ? 'courier-tab-active' : 'courier-tab-completed'}
        >
          {loading ? (
            <div className="order-list" role="status" aria-label="Memuat antrean pengantaran">
              {[0, 1].map((idx) => (
                <div className="order-card order-skeleton" key={idx} aria-hidden="true">
                  <div className="sk-row">
                    <span className="sk sk-line sk-w-40" />
                    <span className="sk sk-pill" />
                  </div>
                  <span className="sk sk-line sk-w-90" />
                  <span className="sk sk-line sk-w-60" />
                </div>
              ))}
            </div>
          ) : error ? (
            <div className="orders-empty">
              <div className="orders-copy">
                <h2>Antrean pengantaran belum dapat dimuat</h2>
                <p role="alert">{error}</p>
                <button type="button" className="btn-primary" onClick={() => void loadOrders()}>
                  Coba lagi
                </button>
              </div>
            </div>
          ) : visibleOrders.length === 0 ? (
            <div className="orders-empty courier-empty">
              <div className="orders-copy">
                <span className="courier-empty-ico">
                  {tab === 'active' ? (
                    <Truck size={22} strokeWidth={1.75} aria-hidden="true" />
                  ) : (
                    <CheckCircle2 size={22} strokeWidth={1.75} aria-hidden="true" />
                  )}
                </span>
                <h2>
                  {tab === 'active'
                    ? 'Belum ada pesanan siap diantar'
                    : 'Belum ada pengantaran selesai hari ini'}
                </h2>
                <p>
                  {tab === 'active'
                    ? `Pesanan Pesan Antar pada cabang ${branch.name} akan tampil otomatis di sini.`
                    : `Pengantaran yang sudah Anda selesaikan hari ini di ${branch.name} tercatat di sini.`}
                </p>
              </div>
            </div>
          ) : (
            <div className="courier-list">
              {visibleOrders.map((order) => {
                const isDelivering = order.order_status === 'delivering';
                const isCompleted = order.order_status === 'completed';
                const isCustomSchedule = order.delivery_schedule_type === 'custom';
                const isCodUnpaid =
                  order.payment_method === 'COD' && order.payment_status !== 'paid';
                const isPaid = order.payment_status === 'paid';
                const waUrl = sanitizeWhatsAppUrl(order.customer_phone, order.order_number);
                const totalQty = order.items.reduce((sum, item) => sum + item.qty, 0);
                const busy = updatingId === order.id;

                return (
                  <article className="courier-card" key={order.id}>
                    <header className="courier-card-head">
                      <div>
                        <strong className="mono">{order.order_number}</strong>
                        <span className="tabular">{longDateLabel(order.created_at)}</span>
                      </div>
                      <span className={`order-status is-${order.order_status}`}>
                        {!isCompleted ? (
                          <span className="courier-status-dot" aria-hidden="true" />
                        ) : null}
                        <span>{statusLabelOf(order.order_status)}</span>
                      </span>
                    </header>

                    <div className="courier-schedule-row">
                      <Clock3 size={14} strokeWidth={1.75} aria-hidden="true" />
                      <span className="courier-schedule-text tabular">
                        {isCustomSchedule && order.delivery_custom_time
                          ? order.delivery_custom_time
                          : order.delivery_slot}
                      </span>
                      {isCustomSchedule ? (
                        <span className="courier-custom-badge">Waktu Custom</span>
                      ) : order.delivery_schedule_type === 'slot' ? (
                        <span className="courier-slot-badge">Slot Jadwal</span>
                      ) : (
                        <span className="courier-slot-badge">Secepatnya</span>
                      )}
                    </div>

                    <div className="courier-info-grid">
                      <div className="courier-info-row">
                        <UserRound size={15} strokeWidth={1.75} aria-hidden="true" />
                        <div>
                          <strong>{order.customer_name}</strong>
                          <span className="tabular">{order.customer_phone}</span>
                        </div>
                      </div>
                      <div className="courier-info-row">
                        <MapPin size={15} strokeWidth={1.75} aria-hidden="true" />
                        <div>
                          <strong>Alamat Pengantaran</strong>
                          <p>{order.delivery_address}</p>
                        </div>
                      </div>
                      <div className="courier-info-row">
                        <Package size={15} strokeWidth={1.75} aria-hidden="true" />
                        <div>
                          <strong className="tabular">
                            {totalQty} barang · {order.branch_name}
                          </strong>
                          <p className="courier-items-line">
                            {order.items.map((item) => `${item.qty}× ${item.name}`).join(', ')}
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="courier-payment-bar">
                      <div
                        className={`courier-pay-badge${isPaid ? ' is-paid' : isCodUnpaid ? ' is-cod' : ' is-pending'}`}
                      >
                        <Banknote size={14} strokeWidth={1.75} aria-hidden="true" />
                        <span className="tabular">
                          {isPaid
                            ? order.payment_method === 'COD'
                              ? `Sudah Dibayar (COD ${money(order.grand_total)})`
                              : `Sudah Dibayar (${order.payment_method})`
                            : isCodUnpaid
                              ? `COD ${money(order.grand_total)}`
                              : `${order.payment_method} · Menunggu Pembayaran`}
                        </span>
                      </div>
                      <strong className="courier-total tabular">{money(order.grand_total)}</strong>
                    </div>

                    {isDelivering && isRealCourier ? (
                      <div className="courier-pod-box">
                        {podByOrderId[order.id] ? (
                          <div className="courier-pod-preview">
                            <img
                              src={podByOrderId[order.id]}
                              alt={`Pratinjau bukti antar ${order.order_number}`}
                              width={56}
                              height={56}
                            />
                            <div className="courier-pod-copy">
                              <strong>Foto bukti antar terlampir</strong>
                              <span>Akan tersimpan untuk dilihat pelanggan.</span>
                            </div>
                            <button
                              type="button"
                              className="courier-pod-remove"
                              aria-label="Hapus foto bukti antar"
                              onClick={() =>
                                setPodByOrderId((prev) => {
                                  const next = { ...prev };
                                  delete next[order.id];
                                  return next;
                                })
                              }
                            >
                              <X size={14} strokeWidth={1.75} aria-hidden="true" />
                            </button>
                          </div>
                        ) : (
                          <label className="courier-pod-btn">
                            <Camera size={15} strokeWidth={1.75} aria-hidden="true" />
                            <span>Foto Bukti Antar (Opsional)</span>
                            <input
                              type="file"
                              accept="image/jpeg,image/png,image/webp"
                              capture="environment"
                              onChange={(event) => void handlePodSelect(order.id, event)}
                              className="sr-only"
                            />
                          </label>
                        )}
                      </div>
                    ) : isCompleted && order.delivery_proof_url ? (
                      <div className="courier-pod-box">
                        <div className="courier-pod-preview">
                          <img
                            src={order.delivery_proof_url}
                            alt={`Bukti antar ${order.order_number}`}
                            width={56}
                            height={56}
                            loading="lazy"
                            decoding="async"
                          />
                          <div className="courier-pod-copy">
                            <strong>Bukti antar tersimpan</strong>
                            <span>Sudah tercatat di detail pesanan pelanggan.</span>
                          </div>
                        </div>
                      </div>
                    ) : null}

                    <footer className="courier-card-actions">
                      {waUrl ? (
                        <a
                          className="courier-wa-btn"
                          href={waUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          <MessageCircle size={15} strokeWidth={1.75} aria-hidden="true" />
                          <span>Hubungi via WhatsApp</span>
                        </a>
                      ) : null}

                      {!isCompleted ? (
                        <motion.button
                          type="button"
                          className={`btn-primary courier-action-btn${isDelivering ? ' is-finish' : ''}`}
                          disabled={busy}
                          onClick={() => void handleAdvanceStatus(order)}
                          whileTap={tap}
                          transition={quick}
                        >
                          {isDelivering ? (
                            <>
                              <CheckCircle2 size={15} strokeWidth={1.75} aria-hidden="true" />
                              <span>{busy ? 'Menyimpan…' : 'Selesaikan Pengantaran'}</span>
                            </>
                          ) : (
                            <>
                              <Truck size={15} strokeWidth={1.75} aria-hidden="true" />
                              <span>{busy ? 'Menyimpan…' : 'Mulai Pengantaran'}</span>
                            </>
                          )}
                        </motion.button>
                      ) : (
                        <span className="courier-done-note">
                          <CheckCircle2 size={14} strokeWidth={1.75} aria-hidden="true" />
                          <span>Pesanan telah diterima pelanggan</span>
                        </span>
                      )}
                    </footer>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
