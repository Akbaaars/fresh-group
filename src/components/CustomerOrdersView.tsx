import { useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  MessageSquare,
  PackageCheck,
  ReceiptText,
  ShoppingBag,
  Store,
  Truck,
} from 'lucide-react';
import { useFreshStore } from '../state/FreshStoreContext';
import type { Order, OrderStatus } from '../types/freshgroup';
import { formatRupiah, getOrderStatusLabel } from '../utils/commerce';

function StatusBadge({ status }: { status: OrderStatus }) {
  const isDone = status === 'completed';
  const isReady = status === 'ready_pickup' || status === 'delivering';

  const classes = isDone
    ? 'bg-[#ECFDF5] text-[#065F46] border-[#059669]/30'
    : isReady
    ? 'bg-[#FFFBEB] text-[#78350F] border-[#F59E0B]/40'
    : 'bg-[#FFF7ED] text-[#9A3412] border-[#EA580C]/30';

  const Icon = isDone
    ? CheckCircle2
    : status === 'ready_pickup'
    ? Store
    : status === 'delivering'
    ? Truck
    : status === 'preparing'
    ? PackageCheck
    : Clock;

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-bold ${classes}`}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
      <span>{getOrderStatusLabel(status)}</span>
    </span>
  );
}

export function CustomerOrdersView() {
  const { orders, branches, member, setCustomerTab } = useFreshStore();
  const [scope, setScope] = useState<'mine' | 'all'>('mine');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const visibleOrders = orders.filter((o) =>
    scope === 'mine' ? o.memberCode === member.memberCode : true
  );

  const getBranchName = (branchId: string) =>
    branches.find((b) => b.id === branchId)?.name ?? 'Cabang Fresh Group';

  return (
    <div className="space-y-3 px-3 pt-3 pb-6">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h1 className="font-display text-base font-bold text-[#0F172A]">Riwayat & Lacak Pesanan</h1>
          <p className="text-xs text-[#475569]">
            Pembaruan status dari Kasir Mode Owner tampil otomatis di sini.
          </p>
        </div>
      </div>

      {/* Scope Toggle */}
      <div
        role="tablist"
        aria-label="Filter Daftar Pesanan"
        className="grid grid-cols-2 gap-1 rounded-lg border border-[#E2E8F0] bg-white p-1"
      >
        <button
          type="button"
          role="tab"
          aria-selected={scope === 'mine'}
          onClick={() => setScope('mine')}
          className={`min-h-[40px] rounded-md px-3 text-xs font-bold transition-colors ${
            scope === 'mine'
              ? 'bg-[#059669] text-white'
              : 'text-[#475569] hover:text-[#0F172A]'
          }`}
        >
          Pesanan Saya ({orders.filter((o) => o.memberCode === member.memberCode).length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={scope === 'all'}
          onClick={() => setScope('all')}
          className={`min-h-[40px] rounded-md px-3 text-xs font-bold transition-colors ${
            scope === 'all'
              ? 'bg-[#059669] text-white'
              : 'text-[#475569] hover:text-[#0F172A]'
          }`}
        >
          Semua Cabang ({orders.length})
        </button>
      </div>

      {visibleOrders.length === 0 ? (
        <div className="flex flex-col items-center rounded-xl border border-[#E2E8F0] bg-white px-4 py-10 text-center">
          <ReceiptText className="h-9 w-9 text-[#475569]" strokeWidth={1.5} aria-hidden="true" />
          <p className="mt-2.5 text-sm font-bold text-[#0F172A]">Belum Ada Pesanan</p>
          <p className="mt-1 max-w-[260px] text-xs text-[#475569]">
            Mulai belanja kebutuhan harian Anda dan pantau proses kasir secara langsung.
          </p>
          <button
            type="button"
            onClick={() => setCustomerTab('home')}
            className="mt-4 flex min-h-[44px] items-center gap-1.5 rounded-lg bg-[#059669] px-4 text-xs font-bold text-white hover:bg-[#047857]"
          >
            <ShoppingBag className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            <span>Mulai Belanja</span>
          </button>
        </div>
      ) : (
        <div className="space-y-2.5">
          {visibleOrders.map((order: Order) => {
            const isExpanded = expandedId === order.id;
            return (
              <article
                key={order.id}
                className="overflow-hidden rounded-xl border border-[#E2E8F0] bg-white p-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-mono-code truncate text-[11px] font-semibold text-[#475569]">
                      {order.orderNumber}
                    </p>
                    <p className="mt-0.5 truncate text-xs font-bold text-[#0F172A]">
                      {getBranchName(order.branchId)}
                    </p>
                    <p className="text-[11px] text-[#475569]">
                      {order.createdAt} · {order.fulfillmentType === 'pickup' ? 'Ambil di Toko' : 'Antar Kurir'}
                    </p>
                  </div>
                  <StatusBadge status={order.status} />
                </div>

                {/* Items Preview */}
                <div className="mt-2.5 border-t border-[#E2E8F0] pt-2">
                  <ul className="space-y-1 text-xs text-[#0F172A]">
                    {order.items.map((item, idx) => (
                      <li key={`${item.productId}-${idx}`} className="flex items-center justify-between gap-2">
                        <span className="truncate">
                          <span className="tabular-nums font-semibold">{item.qty}×</span> {item.name}
                        </span>
                        <span className="tabular-nums shrink-0 font-semibold">
                          {formatRupiah(item.qty * item.unitPrice)}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-2.5 flex items-center justify-between border-t border-[#E2E8F0] pt-2">
                  <div>
                    <span className="text-[11px] text-[#475569]">Total Bayar ({order.paymentMethod})</span>
                    <p className="tabular-nums text-sm font-bold text-[#0F172A]">
                      {formatRupiah(order.grandTotal)}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setExpandedId(isExpanded ? null : order.id)}
                    aria-expanded={isExpanded}
                    className="flex min-h-[40px] items-center gap-1 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 text-xs font-semibold text-[#0F172A] hover:bg-[#F1F5F9]"
                  >
                    <span>{isExpanded ? 'Tutup Detail' : 'E-Struk & WA'}</span>
                    {isExpanded ? (
                      <ChevronUp className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                    ) : (
                      <ChevronDown className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                    )}
                  </button>
                </div>

                {isExpanded && (
                  <div className="mt-3 space-y-2.5 border-t border-[#E2E8F0] pt-2.5 text-xs">
                    <div className="rounded-lg bg-[#F8FAFC] p-2.5">
                      <p className="font-bold text-[#0F172A]">Rincian Pengiriman & Pembayaran</p>
                      <p className="mt-1 text-[#475569]">{order.deliveryAddress}</p>
                      <p className="text-[#475569]">Jadwal: {order.deliverySlot}</p>
                      <div className="mt-2 space-y-1 border-t border-[#E2E8F0] pt-2 tabular-nums">
                        <div className="flex justify-between">
                          <span className="text-[#475569]">Subtotal Barang</span>
                          <span>{formatRupiah(order.subtotal)}</span>
                        </div>
                        {order.discountAmount > 0 && (
                          <div className="flex justify-between text-[#059669]">
                            <span>Diskon Voucher ({order.voucherCode})</span>
                            <span>-{formatRupiah(order.discountAmount)}</span>
                          </div>
                        )}
                        {order.pointsDiscount > 0 && (
                          <div className="flex justify-between text-[#B45309]">
                            <span>Potongan Fresh Poin</span>
                            <span>-{formatRupiah(order.pointsDiscount)}</span>
                          </div>
                        )}
                        <div className="flex justify-between">
                          <span className="text-[#475569]">Ongkos Kirim</span>
                          <span>{order.shippingFee === 0 ? 'Gratis' : formatRupiah(order.shippingFee)}</span>
                        </div>
                        <div className="flex justify-between font-bold text-[#0F172A]">
                          <span>Estimasi Fresh Poin</span>
                          <span className="text-[#059669]">+{order.pointsEarned} Poin</span>
                        </div>
                      </div>
                    </div>

                    <div className="rounded-lg border border-[#E2E8F0] bg-[#ECFDF5]/60 p-2.5">
                      <p className="flex items-center gap-1.5 font-bold text-[#065F46]">
                        <MessageSquare className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                        <span>Riwayat Notifikasi WhatsApp Cabang</span>
                      </p>
                      <ul className="mt-1.5 space-y-1.5">
                        {order.whatsappLogs.map((log) => (
                          <li key={log.id} className="text-[11px] leading-relaxed text-[#0F172A]">
                            <span className="font-semibold text-[#047857]">{log.timestamp}</span> —{' '}
                            {log.message}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
