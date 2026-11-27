-- Keranjang pelanggan disimpan per akun member agar bisa dilanjutkan di perangkat lain.
-- Satu baris per (member, produk); qty dibatasi 1..99 mengikuti batas API.
-- PRIMARY KEY (member_id, product_id) sudah melayani pencarian per member, jadi indeks tambahan tidak dibuat.

CREATE TABLE member_cart_items (
  member_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES products(id),
  qty SMALLINT NOT NULL CHECK (qty BETWEEN 1 AND 99),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (member_id, product_id)
);
