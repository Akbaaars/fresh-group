import React from 'react';
import { MessageCircle, Check, Package, Truck, Store } from 'lucide-react';
import { Branch, Order, OrderStatus } from '../types/freshgroup';
import { formatRupiah, getOrderStatusLabel } from '../utils/commerce';

interface CustomerOrdersViewProps {
  orders: Order[];
  branches: Branch[];
  onGoShop: () => void;
}

const STEP_LABELS_DELIVERY: { key: OrderStatus[]; label: string }[] = [
  { key: ['pending', 'confirmed'], label: 'Diterima' },
  { key: ['preparing'], label: 'Dikemas' },
  { key: ['delivering'], label: 'Dikirim' },
  { key: ['completed'], label: 'Selesai' },
];

const STEP_LABELS_PICKUP: { key: OrderStatus[]; label: string }[] = [
  { key: ['pending', 'confirmed'], label: 'Diterima' },
  { key: ['preparing'], label: 'Disiapkan' },
  { key: ['ready_pickup'], label: 'Siap Diambil' },
  { key: ['completed'], label: 'Selesai' },
];

function getStepIndex(status: OrderStatus): number {
  switch (status) {
    case 'pending':
    case 'confirmed':
      return 0;
    case 'preparing':
      return 1;
    case 'delivering':
    case 'ready_pickup':
      return 2;
    case 'completed':
      return 3;
    default:
      return 0;
  }
}

export const CustomerOrdersView: React.FC<CustomerOrdersViewProps> = ({
  orders,
  branches,
  onGoShop,
}) => {
  const branchMap = new Map(branches.map((b) => [b.id, b]));

  return (
    <div className="max-w-5xl mx-auto px-4 md:px-6 pt-6 pb-24 md:pb-16 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">
            Pelacakan Pesanan &amp; Notifikasi WhatsApp
          </h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Setiap pembaruan dari kasir cabang langsung tersinkron ke sini dan terkirim otomatis ke WhatsApp Anda.
          </p>
        </div>
        <button
          type="button"
          onClick={onGoShop}
          className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold cursor-pointer whitespace-nowrap self-start"
        >
          Belanja Lagi
        </button>
      </div>

      {orders.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center">
          <Package className="w-10 h-10 text-slate-400 mx-auto mb-3" aria-hidden="true" />
          <h2 className="text-base font-bold text-slate-900">Belum ada pesanan aktif</h2>
          <p className="text-sm text-slate-500 mt-1">
            Buat pesanan dari katalog belanja untuk melihat pelacakan real-time dan notifikasi WhatsApp otomatis.
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          {orders.map((order) => {
            const branch = branchMap.get(order.branchId);
            const steps =
              order.fulfillmentType === 'pickup'
                ? STEP_LABELS_PICKUP
                : STEP_LABELS_DELIVERY;
            const currentIdx = getStepIndex(order.status);

            return (
              <article
                key={order.id}
                className="bg-white border border-slate-200 rounded-2xl p-5 md:p-6 space-y-5"
              >
                {/* Header */}
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-4 border-b border-slate-100">
                  <div>
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500">
                      <span className="font-mono-code font-semibold text-slate-800">
                        {order.orderNumber}
                      </span>
                      <span className="text-slate-400">
                        · {order.createdAt} · {order.paymentMethod}
                      </span>
                    </div>
                    <h2 className="text-base md:text-lg font-bold text-slate-900 mt-1 flex items-center gap-2">
                      {order.fulfillmentType === 'pickup' ? (
                        <Store className="w-4 h-4 text-emerald-600 shrink-0" aria-hidden="true" />
                      ) : (
                        <Truck className="w-4 h-4 text-emerald-600 shrink-0" aria-hidden="true" />
                      )}
                      <span>{branch?.name ?? order.branchId}</span>
                    </h2>
                  </div>

                  <div className="text-left md:text-right">
                    <p className="text-xs font-semibold text-emerald-700">
                      {getOrderStatusLabel(order.status)}
                    </p>
                    <p className="text-lg font-extrabold text-slate-900 tabular-nums mt-0.5">
                      {formatRupiah(order.grandTotal)}
                    </p>
                  </div>
                </div>

                {/* 4-Stage Stepper */}
                <div className="grid grid-cols-4 gap-2">
                  {steps.map((st, idx) => {
                    const done = idx <= currentIdx;
                    const isCurrent = idx === currentIdx;
                    return (
                      <div key={st.label} className="space-y-1.5">
                        <div className="flex items-center gap-2">
                          <div
                            className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${
                              done
                                ? 'bg-emerald-600 text-white'
                                : 'bg-slate-100 text-slate-400'
                            }`}
                          >
                            {done ? <Check className="w-3.5 h-3.5" /> : idx + 1}
                          </div>
                          <div
                            className={`h-1 flex-1 rounded-full ${
                              idx < currentIdx ? 'bg-emerald-600' : 'bg-slate-200'
                            }`}
                          />
                        </div>
                        <p
                          className={`text-xs ${
                            isCurrent
                              ? 'font-bold text-emerald-700'
                              : done
                              ? 'font-semibold text-slate-800'
                              : 'text-slate-400'
                          }`}
                        >
                          {st.label}
                        </p>
                      </div>
                    );
                  })}
                </div>

                {/* Item Summary & WhatsApp Bridge */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 pt-2">
                  <div className="space-y-2">
                    <h3 className="text-xs font-semibold text-slate-500">
                      Rincian Item ({order.items.reduce((a, b) => a + b.qty, 0)} barang)
                    </h3>
                    <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl px-3.5">
                      {order.items.map((item) => (
                        <div
                          key={`${order.id}-${item.productId}`}
                          className="py-2.5 flex items-start justify-between gap-3 text-xs"
                        >
                          <div className="min-w-0">
                            <p className="font-semibold text-slate-900">
                              {item.qty}x {item.name}
                            </p>
                            {item.notes && (
                              <p className="text-slate-500 mt-0.5">Catatan: {item.notes}</p>
                            )}
                          </div>
                          <span className="font-bold text-slate-800 tabular-nums shrink-0">
                            {formatRupiah(item.unitPrice * item.qty)}
                          </span>
                        </div>
                      ))}
                    </div>
                    <p className="text-xs text-slate-500 pt-1">
                      Tujuan: {order.deliveryAddress} · {order.deliverySlot}
                    </p>
                  </div>

                  {/* WhatsApp Automated Notification Bridge */}
                  <div className="bg-emerald-50/50 border border-emerald-200 rounded-xl p-4 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 text-xs font-bold text-emerald-900">
                        <MessageCircle className="w-4 h-4 text-emerald-600" aria-hidden="true" />
                        <span>Notifikasi WhatsApp Otomatis ({order.customerPhone})</span>
                      </div>
                      <span className="text-xs text-emerald-700 font-medium">Terkirim</span>
                    </div>

                    <div className="space-y-2 max-h-44 overflow-y-auto">
                      {order.whatsappLogs.map((log) => (
                        <div
                          key={log.id}
                          className="bg-white border border-emerald-100 rounded-lg p-2.5 text-xs"
                        >
                          <div className="flex items-center justify-between text-slate-400 mb-1">
                            <span className="font-semibold text-emerald-700">
                              Fresh Group Bot WA
                            </span>
                            <span className="tabular-nums">{log.timestamp}</span>
                          </div>
                          <p className="text-slate-700 leading-relaxed">{log.message}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
