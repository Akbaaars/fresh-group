-- Pisahkan kredensial autentikasi (password_hash, lockout, token_version) ke tabel khusus `user_credentials`
-- agar tabel `users` hanya memuat identitas bisnis, profil member, dan ringkasan loyalitas.
-- Tambahkan juga `branch_id` opsional pada `member_cart_items` serta pengaman integritas alamat utama & poin.

CREATE TABLE IF NOT EXISTS user_credentials (
  user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  password_hash TEXT NOT NULL,
  password_updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  token_version INT NOT NULL DEFAULT 1 CHECK (token_version >= 1),
  failed_login_attempts INT NOT NULL DEFAULT 0 CHECK (failed_login_attempts >= 0),
  locked_until TIMESTAMPTZ,
  last_login_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'users'
      AND column_name = 'password_hash'
  ) THEN
    INSERT INTO user_credentials (user_id, password_hash)
    SELECT id, password_hash
    FROM users
    WHERE password_hash IS NOT NULL AND length(btrim(password_hash)) > 0
    ON CONFLICT (user_id) DO NOTHING;

    ALTER TABLE users DROP COLUMN password_hash;
  END IF;
END $$;

-- Pastikan setiap akun memiliki maksimal satu alamat utama sebelum membuat indeks unik parsial.
WITH ranked_primary AS (
  SELECT id,
         ROW_NUMBER() OVER (PARTITION BY user_id ORDER BY updated_at DESC, created_at ASC) AS rn
  FROM user_addresses
  WHERE is_primary = TRUE
)
UPDATE user_addresses ua
SET is_primary = FALSE
FROM ranked_primary rp
WHERE ua.id = rp.id AND rp.rn > 1;

CREATE UNIQUE INDEX IF NOT EXISTS user_addresses_one_primary_idx
  ON user_addresses (user_id)
  WHERE is_primary = TRUE;

-- Simpan cabang opsional pada keranjang akun agar lintas perangkat tetap konsisten.
ALTER TABLE member_cart_items
  ADD COLUMN IF NOT EXISTS branch_id UUID REFERENCES branches(id);

CREATE INDEX IF NOT EXISTS member_cart_items_branch_idx
  ON member_cart_items (branch_id);

-- Cegah pengkreditan poin online_order ganda untuk pesanan yang sama di level database.
CREATE UNIQUE INDEX IF NOT EXISTS point_ledgers_unique_online_order_idx
  ON point_ledgers (order_id)
  WHERE source = 'online_order' AND order_id IS NOT NULL;
