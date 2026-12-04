-- Pengaturan profil akun (email, tanggal lahir), buku alamat pelanggan,
-- asal voucher tukar poin, detail mutasi poin, pembatalan, dan ulasan pesanan.

ALTER TABLE users
  ADD COLUMN IF NOT EXISTS email VARCHAR(150) NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS birth_date DATE;

CREATE TABLE IF NOT EXISTS user_addresses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  label VARCHAR(30) NOT NULL,
  recipient_name VARCHAR(80) NOT NULL,
  whatsapp VARCHAR(24) NOT NULL,
  city VARCHAR(60) NOT NULL,
  street_detail VARCHAR(240) NOT NULL,
  is_primary BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS user_addresses_user_idx
  ON user_addresses (user_id, is_primary DESC, created_at ASC);

ALTER TABLE user_vouchers
  ADD COLUMN IF NOT EXISTS source VARCHAR(20) NOT NULL DEFAULT 'bawaan';

ALTER TABLE user_vouchers
  DROP CONSTRAINT IF EXISTS user_vouchers_source_check;

ALTER TABLE user_vouchers
  ADD CONSTRAINT user_vouchers_source_check CHECK (source IN ('bawaan', 'tukar_poin'));

ALTER TABLE point_ledgers
  ADD COLUMN IF NOT EXISTS title VARCHAR(150) NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS description TEXT NOT NULL DEFAULT '';

ALTER TABLE orders
  ADD COLUMN IF NOT EXISTS cancellation_reason VARCHAR(160),
  ADD COLUMN IF NOT EXISTS cancellation_note VARCHAR(160),
  ADD COLUMN IF NOT EXISTS cancelled_at TIMESTAMPTZ;

CREATE TABLE IF NOT EXISTS order_reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID UNIQUE NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  rating INT NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment VARCHAR(240) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS order_reviews_user_idx
  ON order_reviews (user_id, created_at DESC);
