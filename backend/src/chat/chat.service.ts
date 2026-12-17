import { ForbiddenException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import type { AuthUser } from '../auth/auth-user.js';
import { DATABASE, type Database } from '../database/database.types.js';
import type { OpenChatThreadInput, SendChatMessageInput } from './chat.schema.js';

export interface ChatOrderContext {
  id: string;
  orderNumber: string;
  orderStatus: string;
  grandTotal: number;
}

export interface ChatThreadSummary {
  id: string;
  customerId: string;
  customerName: string;
  customerPhone: string;
  branchId: string;
  branchName: string;
  branchHours: string;
  orderId: string | null;
  orderContext: ChatOrderContext | null;
  lastMessageBody: string | null;
  lastMessageRole: 'customer' | 'branch_admin' | null;
  lastMessageAt: string;
  unreadCount: number;
  createdAt: string;
}

export interface ChatMessageDto {
  id: string;
  threadId: string;
  senderRole: 'customer' | 'branch_admin';
  senderId: string;
  body: string;
  readAt: string | null;
  createdAt: string;
}

interface ThreadRow {
  id: string;
  customer_id: string;
  customer_name: string;
  customer_phone: string;
  branch_id: string;
  branch_name: string;
  branch_hours: string | null;
  order_id: string | null;
  order_number: string | null;
  order_status: string | null;
  order_grand_total: number | string | null;
  last_message_body: string | null;
  last_message_role: 'customer' | 'branch_admin' | null;
  last_message_at: Date | string;
  unread_count: number | string;
  created_at: Date | string;
}

interface MessageRow {
  id: string;
  thread_id: string;
  sender_role: 'customer' | 'branch_admin';
  sender_id: string;
  body: string;
  read_at: Date | string | null;
  created_at: Date | string;
}

function toIso(value: Date | string | null | undefined): string {
  if (!value) return new Date().toISOString();
  return value instanceof Date ? value.toISOString() : new Date(value).toISOString();
}

function maskPhone(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (digits.length < 8) return phone;
  return `${digits.slice(0, 4)}-****-${digits.slice(-4)}`;
}

function mapThread(row: ThreadRow, maskCustomerPhone: boolean): ChatThreadSummary {
  const orderContext: ChatOrderContext | null =
    row.order_id && row.order_number
      ? {
          id: row.order_id,
          orderNumber: row.order_number,
          orderStatus: row.order_status ?? 'pending',
          grandTotal: Number(row.order_grand_total ?? 0),
        }
      : null;

  return {
    id: row.id,
    customerId: row.customer_id,
    customerName: row.customer_name,
    customerPhone: maskCustomerPhone ? maskPhone(row.customer_phone) : row.customer_phone,
    branchId: row.branch_id,
    branchName: row.branch_name,
    branchHours: row.branch_hours?.trim() || '08.00 - 21.00',
    orderId: row.order_id,
    orderContext,
    lastMessageBody: row.last_message_body,
    lastMessageRole: row.last_message_role,
    lastMessageAt: toIso(row.last_message_at),
    unreadCount: Number(row.unread_count ?? 0),
    createdAt: toIso(row.created_at),
  };
}

function mapMessage(row: MessageRow): ChatMessageDto {
  return {
    id: row.id,
    threadId: row.thread_id,
    senderRole: row.sender_role,
    senderId: row.sender_id,
    body: row.body,
    readAt: row.read_at ? toIso(row.read_at) : null,
    createdAt: toIso(row.created_at),
  };
}

const THREAD_SELECT_SQL = `
  SELECT
    t.id,
    t.customer_id,
    u.full_name AS customer_name,
    u.phone_number AS customer_phone,
    t.branch_id,
    b.name AS branch_name,
    COALESCE(b.operational_hours->>'open', '08.00') || ' - ' || COALESCE(b.operational_hours->>'close', '21.00') AS branch_hours,
    t.order_id,
    o.order_number,
    o.order_status,
    o.grand_total AS order_grand_total,
    lm.body AS last_message_body,
    lm.sender_role AS last_message_role,
    t.last_message_at,
    t.created_at,
    (
      SELECT COUNT(*)::int
      FROM chat_messages cm
      WHERE cm.thread_id = t.id
        AND cm.sender_role = $2
        AND cm.read_at IS NULL
    ) AS unread_count
  FROM chat_threads t
  JOIN users u ON u.id = t.customer_id
  JOIN branches b ON b.id = t.branch_id
  LEFT JOIN orders o ON o.id = t.order_id
  LEFT JOIN LATERAL (
    SELECT body, sender_role
    FROM chat_messages
    WHERE thread_id = t.id
    ORDER BY created_at DESC
    LIMIT 1
  ) lm ON true
`;

@Injectable()
export class ChatService {
  constructor(@Inject(DATABASE) private readonly db: Database) {}

  async listCustomerThreads(user: AuthUser): Promise<{
    threads: ChatThreadSummary[];
    totalUnread: number;
  }> {
    const result = await this.db.query<ThreadRow>(
      `${THREAD_SELECT_SQL}
       WHERE t.customer_id = $1
       ORDER BY t.last_message_at DESC
       LIMIT 50`,
      [user.userId, 'branch_admin'],
    );
    const threads = result.rows.map((row) => mapThread(row, false));
    const totalUnread = threads.reduce((sum, item) => sum + item.unreadCount, 0);
    return { threads, totalUnread };
  }

  async openOrCreateThread(
    user: AuthUser,
    input: OpenChatThreadInput,
  ): Promise<{ thread: ChatThreadSummary }> {
    const branchResult = await this.db.query<{ id: string }>(
      'SELECT id FROM branches WHERE id = $1 LIMIT 1',
      [input.branchId],
    );
    if (!branchResult.rows[0]) {
      throw new NotFoundException({
        error: 'BRANCH_NOT_FOUND',
        message: 'Gerai tidak ditemukan.',
      });
    }

    let verifiedOrderId: string | null = null;
    if (input.orderId) {
      const orderResult = await this.db.query<{ id: string; user_id: string }>(
        'SELECT id, user_id FROM orders WHERE id = $1 LIMIT 1',
        [input.orderId],
      );
      const order = orderResult.rows[0];
      if (order && order.user_id === user.userId) {
        verifiedOrderId = order.id;
      }
    }

    const upsert = await this.db.query<{ id: string }>(
      `INSERT INTO chat_threads (customer_id, branch_id, order_id, last_message_at)
       VALUES ($1, $2, $3, NOW())
       ON CONFLICT (customer_id, branch_id)
       DO UPDATE SET
         order_id = COALESCE($3, chat_threads.order_id)
       RETURNING id`,
      [user.userId, input.branchId, verifiedOrderId],
    );
    const threadId = upsert.rows[0]?.id;
    if (!threadId) {
      throw new NotFoundException({
        error: 'THREAD_CREATE_FAILED',
        message: 'Gagal membuka ruang obrolan.',
      });
    }

    const detail = await this.db.query<ThreadRow>(
      `${THREAD_SELECT_SQL}
       WHERE t.id = $1
       LIMIT 1`,
      [threadId, 'branch_admin'],
    );
    const row = detail.rows[0];
    if (!row) {
      throw new NotFoundException({
        error: 'THREAD_NOT_FOUND',
        message: 'Ruang obrolan tidak ditemukan.',
      });
    }
    return { thread: mapThread(row, false) };
  }

  async getCustomerMessages(
    user: AuthUser,
    threadId: string,
  ): Promise<{ thread: ChatThreadSummary; messages: ChatMessageDto[] }> {
    const check = await this.db.query<{ id: string; customer_id: string }>(
      'SELECT id, customer_id FROM chat_threads WHERE id = $1 LIMIT 1',
      [threadId],
    );
    const existing = check.rows[0];
    if (!existing) {
      throw new NotFoundException({
        error: 'THREAD_NOT_FOUND',
        message: 'Percakapan tidak ditemukan.',
      });
    }
    if (existing.customer_id !== user.userId) {
      throw new ForbiddenException({
        error: 'THREAD_FORBIDDEN',
        message: 'Anda tidak memiliki akses pada percakapan ini.',
      });
    }

    await this.db.query(
      `UPDATE chat_messages
       SET read_at = NOW()
       WHERE thread_id = $1 AND sender_role = 'branch_admin' AND read_at IS NULL`,
      [threadId],
    );

    const [threadRes, msgRes] = await Promise.all([
      this.db.query<ThreadRow>(`${THREAD_SELECT_SQL} WHERE t.id = $1 LIMIT 1`, [
        threadId,
        'branch_admin',
      ]),
      this.db.query<MessageRow>(
        `SELECT id, thread_id, sender_role, sender_id, body, read_at, created_at
         FROM chat_messages
         WHERE thread_id = $1
         ORDER BY created_at ASC
         LIMIT 200`,
        [threadId],
      ),
    ]);

    const threadRow = threadRes.rows[0];
    if (!threadRow) {
      throw new NotFoundException({
        error: 'THREAD_NOT_FOUND',
        message: 'Percakapan tidak ditemukan.',
      });
    }

    return {
      thread: mapThread(threadRow, false),
      messages: msgRes.rows.map(mapMessage),
    };
  }

  async sendCustomerMessage(
    user: AuthUser,
    threadId: string,
    input: SendChatMessageInput,
  ): Promise<{ message: ChatMessageDto }> {
    const check = await this.db.query<{ id: string; customer_id: string }>(
      'SELECT id, customer_id FROM chat_threads WHERE id = $1 LIMIT 1',
      [threadId],
    );
    const existing = check.rows[0];
    if (!existing) {
      throw new NotFoundException({
        error: 'THREAD_NOT_FOUND',
        message: 'Percakapan tidak ditemukan.',
      });
    }
    if (existing.customer_id !== user.userId) {
      throw new ForbiddenException({
        error: 'THREAD_FORBIDDEN',
        message: 'Anda tidak memiliki akses pada percakapan ini.',
      });
    }

    return this.db.withTransaction(async (tx) => {
      const inserted = await tx.query<MessageRow>(
        `INSERT INTO chat_messages (thread_id, sender_role, sender_id, body)
         VALUES ($1, 'customer', $2, $3)
         RETURNING id, thread_id, sender_role, sender_id, body, read_at, created_at`,
        [threadId, user.userId, input.body.trim()],
      );
      await tx.query('UPDATE chat_threads SET last_message_at = NOW() WHERE id = $1', [threadId]);
      const msg = inserted.rows[0];
      if (!msg) {
        throw new NotFoundException({
          error: 'MESSAGE_SEND_FAILED',
          message: 'Gagal mengirim pesan.',
        });
      }
      return { message: mapMessage(msg) };
    });
  }

  private requireAdminBranchId(user: AuthUser): string {
    if (!user.assignedBranchId) {
      throw new ForbiddenException({
        error: 'BRANCH_SCOPE_REQUIRED',
        message: 'Akun admin cabang belum terhubung ke cabang aktif.',
      });
    }
    return user.assignedBranchId;
  }

  async listAdminThreads(user: AuthUser): Promise<{
    threads: ChatThreadSummary[];
    totalUnread: number;
  }> {
    const branchId = this.requireAdminBranchId(user);
    const result = await this.db.query<ThreadRow>(
      `${THREAD_SELECT_SQL}
       WHERE t.branch_id = $1
       ORDER BY t.last_message_at DESC
       LIMIT 100`,
      [branchId, 'customer'],
    );
    const threads = result.rows.map((row) => mapThread(row, true));
    const totalUnread = threads.reduce((sum, item) => sum + item.unreadCount, 0);
    return { threads, totalUnread };
  }

  async getAdminMessages(
    user: AuthUser,
    threadId: string,
  ): Promise<{ thread: ChatThreadSummary; messages: ChatMessageDto[] }> {
    const branchId = this.requireAdminBranchId(user);
    const check = await this.db.query<{ id: string; branch_id: string }>(
      'SELECT id, branch_id FROM chat_threads WHERE id = $1 LIMIT 1',
      [threadId],
    );
    const existing = check.rows[0];
    if (!existing) {
      throw new NotFoundException({
        error: 'THREAD_NOT_FOUND',
        message: 'Percakapan tidak ditemukan.',
      });
    }
    if (existing.branch_id !== branchId) {
      throw new ForbiddenException({
        error: 'BRANCH_FORBIDDEN',
        message: 'Percakapan ini bukan milik cabang Anda.',
      });
    }

    await this.db.query(
      `UPDATE chat_messages
       SET read_at = NOW()
       WHERE thread_id = $1 AND sender_role = 'customer' AND read_at IS NULL`,
      [threadId],
    );

    const [threadRes, msgRes] = await Promise.all([
      this.db.query<ThreadRow>(`${THREAD_SELECT_SQL} WHERE t.id = $1 LIMIT 1`, [
        threadId,
        'customer',
      ]),
      this.db.query<MessageRow>(
        `SELECT id, thread_id, sender_role, sender_id, body, read_at, created_at
         FROM chat_messages
         WHERE thread_id = $1
         ORDER BY created_at ASC
         LIMIT 200`,
        [threadId],
      ),
    ]);

    const threadRow = threadRes.rows[0];
    if (!threadRow) {
      throw new NotFoundException({
        error: 'THREAD_NOT_FOUND',
        message: 'Percakapan tidak ditemukan.',
      });
    }

    return {
      thread: mapThread(threadRow, true),
      messages: msgRes.rows.map(mapMessage),
    };
  }

  async sendAdminMessage(
    user: AuthUser,
    threadId: string,
    input: SendChatMessageInput,
  ): Promise<{ message: ChatMessageDto }> {
    const branchId = this.requireAdminBranchId(user);
    const check = await this.db.query<{ id: string; branch_id: string }>(
      'SELECT id, branch_id FROM chat_threads WHERE id = $1 LIMIT 1',
      [threadId],
    );
    const existing = check.rows[0];
    if (!existing) {
      throw new NotFoundException({
        error: 'THREAD_NOT_FOUND',
        message: 'Percakapan tidak ditemukan.',
      });
    }
    if (existing.branch_id !== branchId) {
      throw new ForbiddenException({
        error: 'BRANCH_FORBIDDEN',
        message: 'Percakapan ini bukan milik cabang Anda.',
      });
    }

    return this.db.withTransaction(async (tx) => {
      const inserted = await tx.query<MessageRow>(
        `INSERT INTO chat_messages (thread_id, sender_role, sender_id, body)
         VALUES ($1, 'branch_admin', $2, $3)
         RETURNING id, thread_id, sender_role, sender_id, body, read_at, created_at`,
        [threadId, user.userId, input.body.trim()],
      );
      await tx.query('UPDATE chat_threads SET last_message_at = NOW() WHERE id = $1', [threadId]);
      const msg = inserted.rows[0];
      if (!msg) {
        throw new NotFoundException({
          error: 'MESSAGE_SEND_FAILED',
          message: 'Gagal mengirim balasan.',
        });
      }
      return { message: mapMessage(msg) };
    });
  }
}
