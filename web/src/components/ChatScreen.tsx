import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { ArrowLeft, MessageCircle, Package, Send, Store } from 'lucide-react';
import type { Branch } from '../data/seed';
import {
  apiErrorMessage,
  fetchCustomerChatMessages,
  fetchCustomerChats,
  openCustomerChat,
  sendCustomerChatMessage,
  type ApiChatMessage,
  type ApiChatThread,
} from '../lib/api';
import { money } from '../lib/format';
import '../styles/chat-in-app.css';

const QUICK_REPLIES = [
  'Pesanan saya sampai mana?',
  'Ada stok barang yang kosong?',
  'Saya ingin ubah catatan',
] as const;

const ORDER_STATUS_LABEL: Record<string, string> = {
  pending: 'Pesanan Diterima',
  confirmed: 'Pesanan Diterima',
  preparing: 'Sedang Disiapkan',
  delivering: 'Dalam Pengantaran',
  ready_pickup: 'Siap Diambil',
  completed: 'Selesai',
  cancelled: 'Dibatalkan',
};

function formatShortTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
}

function formatRelativeTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const diffMs = Date.now() - date.getTime();
  const diffMin = Math.floor(diffMs / 60000);
  if (diffMin < 1) return 'Baru saja';
  if (diffMin < 60) return `${diffMin} mnt`;
  const diffHour = Math.floor(diffMin / 60);
  if (diffHour < 24) return `${diffHour} jam`;
  return date.toLocaleDateString('id-ID', { day: '2-digit', month: 'short' });
}

export interface ChatScreenProps {
  token: string;
  activeBranch: Branch;
  threadId?: string;
  onSelectThread: (threadId: string) => void;
  onBackToList: () => void;
  onBackToHome: () => void;
  onUnreadChange?: (totalUnread: number) => void;
}

export default function ChatScreen({
  token,
  activeBranch,
  threadId,
  onSelectThread,
  onBackToList,
  onBackToHome,
  onUnreadChange,
}: ChatScreenProps) {
  const [threads, setThreads] = useState<ApiChatThread[]>([]);
  const [listLoading, setListLoading] = useState(true);
  const [listError, setListError] = useState<string | null>(null);
  const [startingBranchChat, setStartingBranchChat] = useState(false);

  const [activeThread, setActiveThread] = useState<ApiChatThread | null>(null);
  const [messages, setMessages] = useState<ApiChatMessage[]>([]);
  const [roomLoading, setRoomLoading] = useState(false);
  const [roomError, setRoomError] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  const loadThreads = useCallback(async () => {
    try {
      const res = await fetchCustomerChats(token);
      setThreads(res.threads);
      setListError(null);
      onUnreadChange?.(res.totalUnread);
    } catch (cause) {
      setListError(apiErrorMessage(cause));
    } finally {
      setListLoading(false);
    }
  }, [token, onUnreadChange]);

  useEffect(() => {
    let active = true;
    void fetchCustomerChats(token)
      .then((res) => {
        if (!active) return;
        setThreads(res.threads);
        setListError(null);
        onUnreadChange?.(res.totalUnread);
      })
      .catch((cause) => {
        if (active) setListError(apiErrorMessage(cause));
      })
      .finally(() => {
        if (active) setListLoading(false);
      });
    return () => {
      active = false;
    };
  }, [token, onUnreadChange]);

  useEffect(() => {
    if (!threadId) return;
    let active = true;
    const pollRoom = (silent: boolean) => {
      void fetchCustomerChatMessages(token, threadId)
        .then((res) => {
          if (!active) return;
          setActiveThread(res.thread);
          setMessages(res.messages);
          setRoomError(null);
          setRoomLoading(false);
          void loadThreads();
        })
        .catch((cause) => {
          if (!active) return;
          setRoomLoading(false);
          if (!silent) setRoomError(apiErrorMessage(cause));
        });
    };
    pollRoom(false);
    const timer = window.setInterval(() => pollRoom(true), 5000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [threadId, token, loadThreads]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, threadId]);

  const handleStartActiveBranchChat = async () => {
    if (startingBranchChat) return;
    setStartingBranchChat(true);
    try {
      const res = await openCustomerChat(token, { branchId: activeBranch.id });
      onSelectThread(res.thread.id);
    } catch (cause) {
      setListError(apiErrorMessage(cause));
    } finally {
      setStartingBranchChat(false);
    }
  };

  const handleSendText = async (rawText: string) => {
    const clean = rawText.trim();
    if (!threadId || !clean || sending) return;
    setSending(true);
    setRoomError(null);
    try {
      const res = await sendCustomerChatMessage(token, threadId, clean);
      setMessages((current) => [...current, res.message]);
      setDraft('');
      void loadThreads();
    } catch (cause) {
      setRoomError(apiErrorMessage(cause));
    } finally {
      setSending(false);
    }
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    void handleSendText(draft);
  };

  if (threadId) {
    const orderCtx = activeThread?.orderContext ?? null;
    return (
      <div className="fchat-page">
        <header className="fchat-toolbar">
          <div className="fchat-toolbar-inner">
            <button
              type="button"
              className="fchat-back-btn"
              onClick={onBackToList}
              aria-label="Kembali ke daftar chat"
            >
              <ArrowLeft size={20} strokeWidth={1.75} aria-hidden="true" />
            </button>
            <div className="fchat-toolbar-copy">
              <h1>{activeThread?.branchName ?? activeBranch.name}</h1>
              <p className="tabular-num">
                Buka {activeThread?.branchHours ?? activeBranch.hours} · Staf gerai aktif
              </p>
            </div>
          </div>
        </header>

        <main className="fchat-room-body">
          {orderCtx ? (
            <section className="fchat-order-context" aria-label="Konteks pesanan">
              <div className="fchat-order-context-left">
                <span className="fchat-order-context-ico" aria-hidden="true">
                  <Package size={16} strokeWidth={1.75} />
                </span>
                <div className="fchat-order-context-copy">
                  <strong className="mono tabular-num">{orderCtx.orderNumber}</strong>
                  <span className="tabular-num">Total {money(orderCtx.grandTotal)}</span>
                </div>
              </div>
              <span className="fchat-order-status-pill">
                {ORDER_STATUS_LABEL[orderCtx.orderStatus] ?? orderCtx.orderStatus}
              </span>
            </section>
          ) : null}

          {roomError ? (
            <div className="fapi-error-card" role="alert">
              <p>{roomError}</p>
            </div>
          ) : null}

          <div className="fchat-messages" role="log" aria-live="polite" aria-label="Riwayat pesan">
            {roomLoading && messages.length === 0 ? (
              <p className="fchat-thread-preview">Memuat percakapan...</p>
            ) : messages.length === 0 ? (
              <div className="fchat-empty">
                <img
                  src="/assets/empty/staff-fresh-empty.webp"
                  alt="Staf Fresh Swalayan siap membantu"
                  width={140}
                  height={140}
                />
                <h2>Mulai obrolan dengan gerai</h2>
                <p>
                  Tanyakan ketersediaan produk, status pesanan, atau catatan belanja Anda langsung
                  kepada staf gerai.
                </p>
              </div>
            ) : (
              messages.map((msg) => {
                const isMe = msg.senderRole === 'customer';
                return (
                  <div key={msg.id} className={`fchat-bubble-row ${isMe ? 'is-me' : 'is-them'}`}>
                    <div className="fchat-bubble">{msg.body}</div>
                    <span className="fchat-bubble-time tabular-num">
                      {isMe ? 'Anda' : (activeThread?.branchName ?? 'Toko')} ·{' '}
                      {formatShortTime(msg.createdAt)}
                    </span>
                  </div>
                );
              })
            )}
            <div ref={messagesEndRef} />
          </div>
        </main>

        <div className="fchat-composer-wrap">
          <div className="fchat-composer-inner">
            <div className="fchat-quick-chips no-scrollbar" aria-label="Pertanyaan cepat">
              {QUICK_REPLIES.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  className="fchat-quick-chip"
                  disabled={sending}
                  onClick={() => void handleSendText(prompt)}
                >
                  {prompt}
                </button>
              ))}
            </div>
            <form className="fchat-input-form" onSubmit={handleSubmit}>
              <input
                type="text"
                className="fchat-input"
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                placeholder="Tulis pesan untuk gerai..."
                aria-label="Tulis pesan untuk gerai"
                maxLength={1000}
                disabled={sending}
              />
              <button
                type="submit"
                className="fchat-send-btn"
                disabled={sending || !draft.trim()}
                aria-label="Kirim pesan"
              >
                <Send size={18} strokeWidth={1.75} aria-hidden="true" />
              </button>
            </form>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fchat-page">
      <header className="fchat-toolbar">
        <div className="fchat-toolbar-inner">
          <button
            type="button"
            className="fchat-back-btn"
            onClick={onBackToHome}
            aria-label="Kembali ke Beranda"
          >
            <ArrowLeft size={20} strokeWidth={1.75} aria-hidden="true" />
          </button>
          <div className="fchat-toolbar-copy">
            <h1>Chat Toko</h1>
            <p>Hubungi staf gerai Fresh Swalayan secara langsung</p>
          </div>
        </div>
      </header>

      <main className="fchat-container">
        <div className="fchat-start-card">
          <div className="fchat-start-copy">
            <strong>{activeBranch.name}</strong>
            <span className="tabular-num">Gerai aktif · Buka {activeBranch.hours}</span>
          </div>
          <button
            type="button"
            className="fchat-start-btn"
            onClick={() => void handleStartActiveBranchChat()}
            disabled={startingBranchChat}
          >
            <MessageCircle size={15} strokeWidth={1.75} aria-hidden="true" />
            <span>{startingBranchChat ? 'Membuka...' : 'Chat gerai aktif'}</span>
          </button>
        </div>

        {listError ? (
          <div className="fapi-error-card" role="alert">
            <p>{listError}</p>
          </div>
        ) : null}

        {listLoading ? (
          <p className="fchat-thread-preview">Memuat daftar obrolan...</p>
        ) : threads.length === 0 ? (
          <div className="fchat-empty">
            <img
              src="/assets/empty/staff-fresh-empty.webp"
              alt="Belum ada percakapan dengan gerai"
              width={140}
              height={140}
            />
            <h2>Belum ada obrolan dengan gerai</h2>
            <p>
              Mulai chat dengan staf {activeBranch.name} untuk menanyakan stok produk, promo cabang,
              atau bantuan pesanan Anda.
            </p>
          </div>
        ) : (
          <div className="fchat-thread-list">
            {threads.map((thread) => (
              <button
                key={thread.id}
                type="button"
                className="fchat-thread-card"
                onClick={() => onSelectThread(thread.id)}
              >
                <span className="fchat-thread-avatar" aria-hidden="true">
                  <Store size={20} strokeWidth={1.75} />
                </span>
                <div className="fchat-thread-body">
                  <div className="fchat-thread-top">
                    <strong>{thread.branchName}</strong>
                    <span className="fchat-thread-time tabular-num">
                      {formatRelativeTime(thread.lastMessageAt)}
                    </span>
                  </div>
                  <div className="fchat-thread-bottom">
                    <p className="fchat-thread-preview">
                      {thread.lastMessageBody
                        ? `${thread.lastMessageRole === 'customer' ? 'Anda: ' : ''}${thread.lastMessageBody}`
                        : thread.orderContext
                          ? `Pesanan ${thread.orderContext.orderNumber}`
                          : 'Ketuk untuk mulai percakapan'}
                    </p>
                    {thread.unreadCount > 0 ? (
                      <span className="fchat-unread-badge tabular-num">
                        {thread.unreadCount > 9 ? '9+' : thread.unreadCount}
                      </span>
                    ) : null}
                  </div>
                </div>
              </button>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
