-- Migrasi 013: Fitur Chat In-App antara pelanggan dan admin cabang Fresh Swalayan.

CREATE TABLE IF NOT EXISTS chat_threads (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  branch_id UUID NOT NULL REFERENCES branches(id) ON DELETE CASCADE,
  order_id UUID NULL REFERENCES orders(id) ON DELETE SET NULL,
  last_message_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (customer_id, branch_id)
);

CREATE INDEX IF NOT EXISTS chat_threads_customer_idx
  ON chat_threads (customer_id, last_message_at DESC);

CREATE INDEX IF NOT EXISTS chat_threads_branch_idx
  ON chat_threads (branch_id, last_message_at DESC);

CREATE TABLE IF NOT EXISTS chat_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  thread_id UUID NOT NULL REFERENCES chat_threads(id) ON DELETE CASCADE,
  sender_role VARCHAR(20) NOT NULL CHECK (sender_role IN ('customer', 'branch_admin')),
  sender_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  body TEXT NOT NULL,
  read_at TIMESTAMPTZ NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS chat_messages_thread_created_idx
  ON chat_messages (thread_id, created_at ASC);

CREATE INDEX IF NOT EXISTS chat_messages_unread_idx
  ON chat_messages (thread_id, sender_role)
  WHERE read_at IS NULL;
