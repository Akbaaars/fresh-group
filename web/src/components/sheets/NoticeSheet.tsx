import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, Bell, ChevronRight, Percent, ReceiptText, Ticket } from 'lucide-react';
import {
  type AppNotification,
  type NotificationCategory,
  type NotificationTarget,
} from '../../lib/notifications';
import { quick, spring, tap } from '../../lib/motion';

interface NoticeSheetProps {
  notifications: readonly AppNotification[];
  readIds: ReadonlySet<string>;
  unreadCount: number;
  onMarkRead: (id: string) => void;
  onMarkAllRead: () => void;
  onNavigateTarget: (target: NotificationTarget) => void;
  onClose: () => void;
}

const TABS: ReadonlyArray<{ id: NotificationCategory; label: string }> = [
  { id: 'orders', label: 'Pesanan & Akun' },
  { id: 'promo', label: 'Promo & Voucher' },
];

export default function NoticeSheet({
  notifications,
  readIds,
  unreadCount,
  onMarkRead,
  onMarkAllRead,
  onNavigateTarget,
  onClose,
}: NoticeSheetProps) {
  const [tab, setTab] = useState<NotificationCategory>('orders');

  const items = useMemo(
    () => notifications.filter((notice) => notice.category === tab),
    [notifications, tab],
  );

  const unreadByTab = useMemo(() => {
    let orders = 0;
    let promo = 0;
    for (const notice of notifications) {
      if (readIds.has(notice.id)) continue;
      if (notice.category === 'orders') orders += 1;
      else promo += 1;
    }
    return { orders, promo };
  }, [notifications, readIds]);

  const handleOpenItem = (notice: AppNotification) => {
    onMarkRead(notice.id);
    onClose();
    onNavigateTarget(notice.target);
  };

  const renderIcon = (notice: AppNotification) => {
    if (notice.target === 'vouchers') {
      return <Ticket size={17} strokeWidth={1.75} aria-hidden="true" />;
    }
    if (notice.target === 'promo') {
      return <Percent size={17} strokeWidth={1.75} aria-hidden="true" />;
    }
    if (notice.target === 'orders') {
      return <ReceiptText size={17} strokeWidth={1.75} aria-hidden="true" />;
    }
    return <Bell size={17} strokeWidth={1.75} aria-hidden="true" />;
  };

  return (
    <div
      className="focus-overlay-layer"
      role="dialog"
      aria-modal="true"
      aria-labelledby="notice-sheet-title"
    >
      <motion.div
        className="focus-overlay-shell"
        initial={{ y: 20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 20, opacity: 0 }}
        transition={spring}
      >
        <header className="focus-toolbar">
          <div className="app-container focus-toolbar-row">
            <button
              type="button"
              className="focus-toolbar-btn"
              onClick={onClose}
              aria-label="Kembali"
            >
              <ArrowLeft size={19} strokeWidth={1.75} aria-hidden="true" />
            </button>
            <div className="focus-toolbar-copy">
              <h1 id="notice-sheet-title">Notifikasi</h1>
            </div>
            {unreadCount > 0 ? (
              <button type="button" className="notice-mark-all-btn" onClick={onMarkAllRead}>
                Tandai semua dibaca
              </button>
            ) : null}
          </div>

          <div className="app-container">
            <div className="notice-tabs" role="tablist" aria-label="Kategori notifikasi">
              {TABS.map((item) => {
                const active = tab === item.id;
                const tabUnread = unreadByTab[item.id];
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    className={`notice-tab${active ? ' is-active' : ''}`}
                    onClick={() => setTab(item.id)}
                  >
                    <span>{item.label}</span>
                    {tabUnread > 0 ? (
                      <span className="notice-tab-count tabular-num">{tabUnread}</span>
                    ) : null}
                    {active ? (
                      <motion.span
                        className="notice-tab-ind"
                        layoutId="notice-tab-underline"
                        transition={spring}
                      />
                    ) : null}
                  </button>
                );
              })}
            </div>
          </div>
        </header>

        <div className="focus-overlay-body">
          <div className="app-container notice-stack">
            {items.length === 0 ? (
              <div className="fbrand-empty" role="status">
                <img
                  src="/assets/empty/staff-fresh-empty.webp"
                  alt="Belum ada notifikasi"
                  className="fbrand-empty-img"
                  width={148}
                  height={148}
                  decoding="async"
                />
                <h3>Belum ada notifikasi</h3>
                <p>
                  Informasi pesanan, promo cabang aktif, dan voucher Anda akan muncul secara
                  otomatis di sini.
                </p>
              </div>
            ) : (
              <ul className="notice-list">
                {items.map((notice) => {
                  const isUnread = !readIds.has(notice.id);
                  return (
                    <li key={notice.id}>
                      <motion.button
                        type="button"
                        className={`notice-item${isUnread ? ' is-unread' : ''}`}
                        onClick={() => handleOpenItem(notice)}
                        whileTap={tap}
                        transition={quick}
                      >
                        {isUnread ? (
                          <span className="notice-unread-corner" aria-hidden="true" />
                        ) : null}
                        <span className={`notice-item-ico notice-item-ico--${notice.accent}`}>
                          {renderIcon(notice)}
                        </span>
                        <span className="notice-item-copy">
                          <span className="notice-item-head">
                            <strong>{notice.title}</strong>
                            {isUnread ? (
                              <span className="notice-unread-dot" aria-label="Belum dibaca" />
                            ) : null}
                          </span>
                          <span className="notice-item-body">{notice.body}</span>
                          <span className="notice-item-time tabular-num">{notice.timeLabel}</span>
                        </span>
                        <ChevronRight
                          size={16}
                          strokeWidth={1.75}
                          className="notice-item-arrow"
                          aria-hidden="true"
                        />
                      </motion.button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      </motion.div>
    </div>
  );
}
