-- Fresh Group — 9 tabel inti (docs/04) + sequence nomor invoice.
-- Dijalankan sekali oleh backend/src/database/migrate.ts.

CREATE TABLE regions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(100) NOT NULL,
  province VARCHAR(100) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE branches (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  region_id UUID NOT NULL REFERENCES regions(id),
  branch_code VARCHAR(32) UNIQUE NOT NULL,
  name VARCHAR(150) NOT NULL,
  address TEXT NOT NULL,
  latitude DECIMAL(10, 7) NOT NULL,
  longitude DECIMAL(10, 7) NOT NULL,
  free_shipping_min DECIMAL(12, 2) NOT NULL DEFAULT 100000 CHECK (free_shipping_min >= 0),
  delivery_fee DECIMAL(12, 2) NOT NULL DEFAULT 0 CHECK (delivery_fee >= 0),
  safety_stock_buffer INT NOT NULL DEFAULT 2 CHECK (safety_stock_buffer >= 0),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  operational_hours JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  phone_number VARCHAR(20) UNIQUE NOT NULL,
  full_name VARCHAR(150) NOT NULL,
  member_code VARCHAR(32) UNIQUE NOT NULL,
  role VARCHAR(20) NOT NULL CHECK (role IN ('customer', 'branch_admin', 'owner')),
  assigned_branch_id UUID REFERENCES branches(id),
  points_balance INT NOT NULL DEFAULT 0 CHECK (points_balance >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT users_branch_admin_requires_branch
    CHECK (role <> 'branch_admin' OR assigned_branch_id IS NOT NULL)
);

CREATE TABLE products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sku VARCHAR(64) UNIQUE NOT NULL,
  barcode VARCHAR(64) UNIQUE NOT NULL,
  name VARCHAR(200) NOT NULL,
  category VARCHAR(80) NOT NULL,
  unit VARCHAR(40) NOT NULL,
  image_url TEXT NOT NULL,
  is_tebus_murah BOOLEAN NOT NULL DEFAULT FALSE,
  tebus_murah_min_spend DECIMAL(12, 2) DEFAULT 50000 CHECK (tebus_murah_min_spend >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT products_tebus_murah_requires_min_spend
    CHECK (is_tebus_murah = FALSE OR tebus_murah_min_spend IS NOT NULL)
);

CREATE TABLE branch_inventories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  branch_id UUID NOT NULL REFERENCES branches(id),
  product_id UUID NOT NULL REFERENCES products(id),
  base_price DECIMAL(12, 2) NOT NULL CHECK (base_price > 0),
  promo_price DECIMAL(12, 2) CHECK (promo_price IS NULL OR promo_price > 0),
  stock_qty INT NOT NULL DEFAULT 0 CHECK (stock_qty >= 0),
  is_available BOOLEAN NOT NULL DEFAULT TRUE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (branch_id, product_id)
);

CREATE TABLE vouchers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code VARCHAR(40) UNIQUE NOT NULL,
  title VARCHAR(150) NOT NULL,
  discount_type VARCHAR(20) NOT NULL CHECK (discount_type IN ('fixed', 'percentage', 'free_shipping')),
  discount_value DECIMAL(12, 2) NOT NULL CHECK (discount_value >= 0),
  min_purchase DECIMAL(12, 2) NOT NULL DEFAULT 0 CHECK (min_purchase >= 0),
  quota INT NOT NULL DEFAULT 1000 CHECK (quota >= 0),
  valid_until TIMESTAMPTZ NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE SEQUENCE order_number_seq START WITH 1 INCREMENT BY 1;

CREATE TABLE orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_number VARCHAR(40) UNIQUE NOT NULL,
  idempotency_key VARCHAR(100) UNIQUE NOT NULL,
  user_id UUID NOT NULL REFERENCES users(id),
  branch_id UUID NOT NULL REFERENCES branches(id),
  fulfillment_type VARCHAR(20) NOT NULL CHECK (fulfillment_type IN ('delivery', 'pickup')),
  delivery_address TEXT,
  delivery_slot VARCHAR(60) NOT NULL,
  subtotal DECIMAL(12, 2) NOT NULL CHECK (subtotal >= 0),
  discount_amount DECIMAL(12, 2) NOT NULL DEFAULT 0 CHECK (discount_amount >= 0),
  points_redeemed INT NOT NULL DEFAULT 0 CHECK (points_redeemed >= 0),
  shipping_fee DECIMAL(12, 2) NOT NULL DEFAULT 0 CHECK (shipping_fee >= 0),
  grand_total DECIMAL(12, 2) NOT NULL CHECK (grand_total >= 0),
  points_earned INT NOT NULL DEFAULT 0 CHECK (points_earned >= 0),
  payment_method VARCHAR(30) NOT NULL CHECK (payment_method IN ('QRIS', 'VA', 'COD', 'KASIR')),
  payment_status VARCHAR(20) NOT NULL DEFAULT 'pending'
    CHECK (payment_status IN ('pending', 'paid', 'failed', 'refunded')),
  order_status VARCHAR(25) NOT NULL DEFAULT 'pending'
    CHECK (order_status IN ('pending', 'confirmed', 'preparing', 'delivering', 'ready_pickup', 'completed', 'cancelled')),
  pos_sync_status VARCHAR(20) NOT NULL DEFAULT 'standalone'
    CHECK (pos_sync_status IN ('standalone', 'synced', 'failed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT orders_delivery_requires_address
    CHECK (fulfillment_type = 'pickup' OR (delivery_address IS NOT NULL AND length(btrim(delivery_address)) > 0)),
  CONSTRAINT orders_kasir_requires_pickup
    CHECK (payment_method <> 'KASIR' OR fulfillment_type = 'pickup')
);

CREATE TABLE order_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES products(id),
  qty INT NOT NULL CHECK (qty > 0),
  unit_price DECIMAL(12, 2) NOT NULL CHECK (unit_price >= 0),
  notes VARCHAR(255)
);

CREATE TABLE point_ledgers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id),
  order_id UUID REFERENCES orders(id),
  source VARCHAR(30) NOT NULL
    CHECK (source IN ('online_order', 'offline_pos_scan', 'redemption', 'refund')),
  delta_points INT NOT NULL,
  balance_after INT NOT NULL CHECK (balance_after >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX branches_region_idx ON branches (region_id);
CREATE INDEX users_assigned_branch_idx ON users (assigned_branch_id);
CREATE INDEX branch_inventories_branch_idx ON branch_inventories (branch_id);
CREATE INDEX orders_user_created_idx ON orders (user_id, created_at DESC);
CREATE INDEX orders_branch_created_idx ON orders (branch_id, created_at DESC);
CREATE INDEX order_items_order_idx ON order_items (order_id);
CREATE INDEX point_ledgers_user_created_idx ON point_ledgers (user_id, created_at DESC);
