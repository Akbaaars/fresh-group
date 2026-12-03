-- Loyalitas member, kepemilikan voucher, struk toko, promo, dan riwayat status pesanan.
-- Semua data operasional baru mengikuti isolasi branch_id pada arsitektur multi-cabang.

ALTER TABLE branches ADD COLUMN whatsapp VARCHAR(24);

ALTER TABLE vouchers ADD COLUMN description TEXT NOT NULL DEFAULT '';

ALTER TABLE users
  ADD COLUMN tier VARCHAR(40) NOT NULL DEFAULT 'MEMBER',
  ADD COLUMN fresh_star INT NOT NULL DEFAULT 0 CHECK (fresh_star >= 0),
  ADD COLUMN stamp INT NOT NULL DEFAULT 0 CHECK (stamp >= 0),
  ADD COLUMN member_since DATE NOT NULL DEFAULT CURRENT_DATE;

ALTER TABLE orders ADD COLUMN voucher_id UUID REFERENCES vouchers(id);

-- Voucher yang dimiliki member. Kuota global tetap dipertahankan pada tabel vouchers.
CREATE TABLE user_vouchers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  voucher_id UUID NOT NULL REFERENCES vouchers(id),
  status VARCHAR(20) NOT NULL DEFAULT 'available'
    CHECK (status IN ('available', 'used', 'expired')),
  claimed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  used_at TIMESTAMPTZ,
  order_id UUID REFERENCES orders(id) ON DELETE SET NULL,
  UNIQUE (user_id, voucher_id)
);

CREATE INDEX user_vouchers_user_status_idx ON user_vouchers (user_id, status);

-- Arsip struk digital dari pemindaian QR Member di kasir fisik.
CREATE TABLE store_receipts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  receipt_number VARCHAR(40) UNIQUE NOT NULL,
  user_id UUID NOT NULL REFERENCES users(id),
  branch_id UUID NOT NULL REFERENCES branches(id),
  total_amount DECIMAL(12, 2) NOT NULL CHECK (total_amount >= 0),
  points_earned INT NOT NULL DEFAULT 0 CHECK (points_earned >= 0),
  purchased_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX store_receipts_user_purchased_idx ON store_receipts (user_id, purchased_at DESC);

CREATE TABLE store_receipt_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  receipt_id UUID NOT NULL REFERENCES store_receipts(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES products(id),
  qty INT NOT NULL CHECK (qty > 0),
  unit_price DECIMAL(12, 2) NOT NULL CHECK (unit_price >= 0),
  UNIQUE (receipt_id, product_id)
);

CREATE INDEX store_receipt_items_receipt_idx ON store_receipt_items (receipt_id);

-- Promo dapat berlaku nasional (branch_id NULL) atau khusus satu cabang.
CREATE TABLE promotions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  branch_id UUID REFERENCES branches(id),
  code VARCHAR(40) UNIQUE NOT NULL,
  title VARCHAR(150) NOT NULL,
  description TEXT NOT NULL,
  discount_type VARCHAR(20) NOT NULL
    CHECK (discount_type IN ('percentage', 'fixed', 'free_shipping')),
  discount_value DECIMAL(12, 2) NOT NULL CHECK (discount_value >= 0),
  min_purchase DECIMAL(12, 2) NOT NULL DEFAULT 0 CHECK (min_purchase >= 0),
  starts_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  ends_at TIMESTAMPTZ NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE INDEX promotions_branch_idx ON promotions (branch_id);

-- Daftar Tebus Murah per cabang; terbuka saat subtotal mencapai required_min_spend.
CREATE TABLE tebus_murah_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES products(id),
  branch_id UUID REFERENCES branches(id),
  required_min_spend DECIMAL(12, 2) NOT NULL CHECK (required_min_spend >= 0),
  special_price DECIMAL(12, 2) NOT NULL CHECK (special_price > 0),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  UNIQUE (product_id, branch_id)
);

CREATE INDEX tebus_murah_items_branch_idx ON tebus_murah_items (branch_id);

-- Riwayat 4 tahap status pesanan beserta catatan notifikasi WhatsApp.
CREATE TABLE order_status_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  status VARCHAR(25) NOT NULL
    CHECK (status IN ('pending', 'confirmed', 'preparing', 'delivering', 'ready_pickup', 'completed', 'cancelled')),
  note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX order_status_events_order_idx ON order_status_events (order_id, created_at);
