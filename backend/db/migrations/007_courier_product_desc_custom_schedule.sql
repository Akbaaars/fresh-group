-- Tambah deskripsi produk, peran kurir cabang, penugasan kurir pada pesanan,
-- serta tipe dan waktu jadwal pengantaran kustom.

ALTER TABLE products
  ADD COLUMN IF NOT EXISTS description TEXT NOT NULL DEFAULT '';

ALTER TABLE users
  DROP CONSTRAINT IF EXISTS users_role_check;

ALTER TABLE users
  ADD CONSTRAINT users_role_check
    CHECK (role IN ('customer', 'branch_admin', 'courier', 'owner'));

ALTER TABLE users
  DROP CONSTRAINT IF EXISTS users_branch_admin_requires_branch;

ALTER TABLE users
  DROP CONSTRAINT IF EXISTS users_branch_staff_requires_branch;

ALTER TABLE users
  ADD CONSTRAINT users_branch_staff_requires_branch
    CHECK (role NOT IN ('branch_admin', 'courier') OR assigned_branch_id IS NOT NULL);

ALTER TABLE orders
  ADD COLUMN IF NOT EXISTS courier_id UUID REFERENCES users(id),
  ADD COLUMN IF NOT EXISTS delivery_schedule_type VARCHAR(20) NOT NULL DEFAULT 'instant',
  ADD COLUMN IF NOT EXISTS delivery_custom_time VARCHAR(120);

ALTER TABLE orders
  ALTER COLUMN delivery_slot TYPE VARCHAR(160);

ALTER TABLE orders
  DROP CONSTRAINT IF EXISTS orders_delivery_schedule_type_check;

ALTER TABLE orders
  ADD CONSTRAINT orders_delivery_schedule_type_check
    CHECK (delivery_schedule_type IN ('instant', 'slot', 'custom'));

CREATE INDEX IF NOT EXISTS orders_branch_delivery_status_idx
  ON orders (branch_id, fulfillment_type, order_status, created_at DESC);

CREATE INDEX IF NOT EXISTS orders_courier_idx
  ON orders (courier_id, created_at DESC);
