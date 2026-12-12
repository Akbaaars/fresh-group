-- Migrasi idempoten untuk memastikan seluruh kolom dan tabel CMS HQ (dari 009)
-- benar-benar tersedia di database produksi meskipun migrasi sebelumnya sempat terlewati.

ALTER TABLE users
  DROP CONSTRAINT IF EXISTS users_role_check;

UPDATE users
SET role = 'hq_admin', assigned_branch_id = NULL
WHERE role = 'owner';

UPDATE users
SET assigned_branch_id = NULL
WHERE role IN ('customer', 'hq_admin') AND assigned_branch_id IS NOT NULL;

ALTER TABLE users
  ADD CONSTRAINT users_role_check
    CHECK (role IN ('customer', 'branch_admin', 'hq_admin', 'courier')) NOT VALID;

ALTER TABLE users
  DROP CONSTRAINT IF EXISTS users_branch_staff_requires_branch;

ALTER TABLE users
  DROP CONSTRAINT IF EXISTS users_non_branch_staff_null_branch;

ALTER TABLE users
  ADD CONSTRAINT users_branch_staff_requires_branch
    CHECK (role NOT IN ('branch_admin', 'courier') OR assigned_branch_id IS NOT NULL) NOT VALID;

ALTER TABLE users
  ADD CONSTRAINT users_non_branch_staff_null_branch
    CHECK (role NOT IN ('customer', 'hq_admin') OR assigned_branch_id IS NULL) NOT VALID;

CREATE TABLE IF NOT EXISTS user_routine_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  default_qty INT NOT NULL DEFAULT 1 CHECK (default_qty > 0),
  notes TEXT,
  is_favorite BOOLEAN NOT NULL DEFAULT FALSE,
  order_count INT NOT NULL DEFAULT 1 CHECK (order_count >= 0),
  last_ordered_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, product_id)
);

CREATE INDEX IF NOT EXISTS user_routine_items_user_idx
  ON user_routine_items (user_id, is_favorite, last_ordered_at DESC);

ALTER TABLE branches
  ADD COLUMN IF NOT EXISTS is_online_open BOOLEAN NOT NULL DEFAULT TRUE;

ALTER TABLE vouchers
  ADD COLUMN IF NOT EXISTS points_cost INT CHECK (points_cost IS NULL OR points_cost >= 0);

CREATE TABLE IF NOT EXISTS hero_banners (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title VARCHAR(150) NOT NULL,
  subtitle VARCHAR(240) NOT NULL DEFAULT '',
  badge VARCHAR(60) NOT NULL DEFAULT '',
  image_url TEXT NOT NULL DEFAULT '',
  target_path VARCHAR(200) NOT NULL DEFAULT '/promo',
  starts_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  ends_at TIMESTAMPTZ NOT NULL,
  sort_order INT NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS hero_banners_active_idx
  ON hero_banners (is_active, sort_order ASC, starts_at ASC);
