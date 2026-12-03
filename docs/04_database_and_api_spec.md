# RELATIONAL DATABASE SCHEMA & REST API CONTRACT
## Fresh Group Omnichannel Platform (`/v1`)

---

## 1. Skema Database PostgreSQL (9 Tabel Inti)

```sql
-- 1. Wilayah / Kota Operasional
CREATE TABLE regions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(100) NOT NULL, -- contoh: 'Jambi', 'Palembang', 'Kendal'
  province VARCHAR(100) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Master Cabang Swalayan
CREATE TABLE branches (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  region_id UUID NOT NULL REFERENCES regions(id),
  branch_code VARCHAR(32) UNIQUE NOT NULL, -- contoh: 'FG-JMB-01'
  name VARCHAR(150) NOT NULL,
  address TEXT NOT NULL,
  latitude DECIMAL(10, 7) NOT NULL,
  longitude DECIMAL(10, 7) NOT NULL,
  free_shipping_min DECIMAL(12, 2) NOT NULL DEFAULT 100000,
  delivery_fee DECIMAL(12, 2) NOT NULL DEFAULT 10000,
  safety_stock_buffer INT NOT NULL DEFAULT 2,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  operational_hours JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Pengguna (Pelanggan, Admin Cabang, Owner HQ)
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  phone_number VARCHAR(20) UNIQUE NOT NULL,
  full_name VARCHAR(150) NOT NULL,
  member_code VARCHAR(32) UNIQUE NOT NULL, -- contoh: 'FGJ-2026-8841'
  role VARCHAR(20) NOT NULL CHECK (role IN ('customer', 'branch_admin', 'owner')),
  assigned_branch_id UUID REFERENCES branches(id), -- WAJIB terisi jika role = 'branch_admin'
  points_balance INT NOT NULL DEFAULT 0 CHECK (points_balance >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Master Produk Global (Kunci Pencocokan POS via Barcode / SKU)
CREATE TABLE products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sku VARCHAR(64) UNIQUE NOT NULL,
  barcode VARCHAR(64) UNIQUE,
  name VARCHAR(200) NOT NULL,
  category VARCHAR(80) NOT NULL,
  unit VARCHAR(40) NOT NULL, -- contoh: '2 Liter', '5 Kg', '1 Tray'
  image_url TEXT NOT NULL,
  is_tebus_murah BOOLEAN NOT NULL DEFAULT FALSE,
  tebus_murah_min_spend DECIMAL(12, 2) DEFAULT 50000,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Barcode boleh NULL: master katalog terbaru berisi SKU, tetapi tidak memberikan barcode.
-- Pencarian/scan manual dapat memakai SKU; jangan membuat nilai barcode rekaan.

-- 5. Harga & Stok Terisolasi Per Cabang
CREATE TABLE branch_inventories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  branch_id UUID NOT NULL REFERENCES branches(id),
  product_id UUID NOT NULL REFERENCES products(id),
  base_price DECIMAL(12, 2) NOT NULL,
  promo_price DECIMAL(12, 2),
  stock_qty INT NOT NULL DEFAULT 0 CHECK (stock_qty >= 0),
  is_available BOOLEAN NOT NULL DEFAULT TRUE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(branch_id, product_id)
);

-- 6. Master Voucher Promo
CREATE TABLE vouchers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code VARCHAR(40) UNIQUE NOT NULL,
  title VARCHAR(150) NOT NULL,
  discount_type VARCHAR(20) NOT NULL CHECK (discount_type IN ('fixed', 'percentage', 'free_shipping')),
  discount_value DECIMAL(12, 2) NOT NULL,
  min_purchase DECIMAL(12, 2) NOT NULL DEFAULT 0,
  quota INT NOT NULL DEFAULT 1000,
  valid_until TIMESTAMPTZ NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE
);

-- 7. Header Pesanan
CREATE TABLE orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_number VARCHAR(40) UNIQUE NOT NULL, -- format: 'INV-FGJ-20261119-0001'
  idempotency_key VARCHAR(100) UNIQUE NOT NULL,
  user_id UUID NOT NULL REFERENCES users(id),
  branch_id UUID NOT NULL REFERENCES branches(id),
  fulfillment_type VARCHAR(20) NOT NULL CHECK (fulfillment_type IN ('delivery', 'pickup')),
  delivery_address TEXT,
  delivery_slot VARCHAR(60) NOT NULL,
  subtotal DECIMAL(12, 2) NOT NULL,
  discount_amount DECIMAL(12, 2) NOT NULL DEFAULT 0,
  points_redeemed INT NOT NULL DEFAULT 0,
  shipping_fee DECIMAL(12, 2) NOT NULL DEFAULT 0,
  grand_total DECIMAL(12, 2) NOT NULL,
  points_earned INT NOT NULL DEFAULT 0,
  payment_method VARCHAR(30) NOT NULL,
  payment_status VARCHAR(20) NOT NULL DEFAULT 'pending',
  order_status VARCHAR(25) NOT NULL DEFAULT 'pending',
  pos_sync_status VARCHAR(20) NOT NULL DEFAULT 'standalone',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 8. Detail Item Pesanan (Termasuk Catatan Per Item)
CREATE TABLE order_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES products(id),
  qty INT NOT NULL CHECK (qty > 0),
  unit_price DECIMAL(12, 2) NOT NULL,
  notes VARCHAR(255)
);

-- 9. Buku Besar Mutasi Poin (Audit Trail Anti-Kecurangan)
CREATE TABLE point_ledgers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id),
  order_id UUID REFERENCES orders(id),
  source VARCHAR(30) NOT NULL, -- 'online_order', 'offline_pos_scan', 'redemption', 'refund'
  delta_points INT NOT NULL, -- positif untuk tambah, negatif untuk potong
  balance_after INT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

> **Status implementasi Fase 2 (3 Desember 2026).** Skema dijalankan oleh `backend/db/migrations/001_init.sql`, `002_auth_otp.sql`, `003_cart.sql`, dan `004_product_barcodes_optional.sql`. Implementasi menambahkan kolom `delivery_fee` pada `branches`, sequence `order_number_seq`, constraint integritas (mis. `KASIR` hanya untuk pickup, delivery wajib alamat, stok/poin non-negatif), index query, kolom barcode opsional, serta tabel infrastruktur `schema_migrations`, `otp_challenges`, dan `member_cart_items` — di luar 9 tabel domain. Endpoint yang sudah tersedia/live: `GET /v1/health`, `POST /v1/auth/request-otp`, `POST /v1/auth/verify-otp`, `POST /v1/orders`, `GET /v1/orders`, dan `GET`/`PUT /v1/cart`; health check publik pada 3 Desember mengembalikan HTTP 200 dengan database `up`. Endpoint lain pada bagian 2 tetap target. OTP WhatsApp masih simulasi dan API admin, katalog, owner, pembayaran, serta POS belum tersedia.

---

## 2. Kontrak REST API Utama (`/v1`)

### A. Autentikasi & Cabang
* `POST /v1/auth/request-otp` — Meminta kode OTP; implementasi sekarang mengembalikan kode simulasi dan belum mengirim WhatsApp.
* `POST /v1/auth/verify-otp` — Memverifikasi OTP, mengembalikan `access_token` (JWT) dan profil member.
* `GET /v1/branches?lat={lat}&lng={lng}` — Mengembalikan daftar cabang diurutkan berdasarkan jarak terdekat (rumus Haversine).
* `GET /v1/branches/{branch_id}/products?category={cat}&search={q}` — Katalog produk cabang beserta stok efektif (`stock_qty - safety_stock_buffer`).

### B. Transaksi Pelanggan
* `GET /v1/cart` — Isi keranjang akun member (`{ items, updated_at }`), terikat pada akun sehingga tetap sama lintas perangkat.
* `PUT /v1/cart` — Mengganti seluruh isi keranjang dalam satu transaksi (qty 1–99, produk tak dikenal ditolak). Keranjang tidak menyimpan harga; total dihitung ulang saat checkout.
* `POST /v1/orders` *(Header wajib: `Idempotency-Key`)*
  * Menjalankan transaksi database atomik: validasi stok cabang, validasi voucher & saldo poin, pengurangan stok, penulisan `point_ledgers`, dan pembuatan nomor invoice. Notifikasi WhatsApp otomatis adalah target lanjutan, belum menjadi efek endpoint saat ini.
* `GET /v1/orders` — Riwayat dan status pelacakan pesanan milik pelanggan.

### C. Operasional Admin Cabang (Terisolasi Per `branch_id`)
* `GET /v1/admin/orders` — Mengambil daftar pesanan **hanya** untuk `assigned_branch_id` milik admin yang login.
* `PATCH /v1/admin/orders/{order_id}/status` — Memperbarui status pesanan (`confirmed` $\rightarrow$ `preparing` $\rightarrow$ `delivering` / `ready_pickup` $\rightarrow$ `completed`) dan mengirim update otomatis ke WhatsApp pelanggan.
* `PATCH /v1/admin/inventories/{product_id}` — Mengubah status `is_available` atau jumlah stok manual cabang.

### D. Executive Analytics (Owner HQ — Read-Only)
* `GET /v1/owner/analytics/summary?period={today|week|month}` — Mengembalikan agregasi omzet total grup, total transaksi, komparasi omzet & SLA per cabang, serta daftar cabang dengan stok menipis.

### E. Kontrak Integrasi Custom POS Fresh Group
* `POST /v1/integration/pos-sync/stock` *(Header wajib: `X-POS-Signature` HMAC SHA-256)*
  ```json
  {
    "branch_code": "FG-JMB-01",
    "synced_at": "2026-11-19T16:00:00+07:00",
    "items": [
      {
        "barcode": null,
        "sku": "FG-SMB-001",
        "base_price": 38500,
        "promo_price": 34900,
        "stock_qty": 48,
        "is_available": true
      }
    ]
  }
  ```
* `POST /v1/integration/pos-loyalty/earn` — Dipanggil oleh *Custom POS* kasir fisik saat memindai barcode member `FGJ-2026-8841` untuk menambahkan poin belanja *offline*.
