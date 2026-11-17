# Skema Database Multi-Cabang & Dokumentasi REST API
**Nama Proyek:** Fresh Group  
**Base URL (Production):** `https://api.freshgroup.co.id/v1`  
**Format Payload:** `application/json`  
**Autentikasi:** `Authorization: Bearer <access_token>`

---

## 1. Skema Database Relasional (PostgreSQL 16)

Dirancang untuk mendukung hierarki **Grup Pusat (HQ Jambi) $\rightarrow$ Kota/Wilayah $\rightarrow$ Cabang Toko**, variasi harga regional, stok *real-time*, serta pencatatan mutasi poin yang dapat diaudit (*immutable ledger*).

### Daftar Tabel Inti
1. **`regions` (Kota / Wilayah Operasional):**
   * `id (UUID, PK)`, `code (VARCHAR, UNIQUE — e.g., JBI, PLM, KLW)`, `name (VARCHAR — e.g., Jambi, Palembang, Kaliwungu)`, `province (VARCHAR)`, `is_active (BOOLEAN)`
2. **`branches` (Cabang Swalayan):**
   * `id (UUID, PK)`, `region_id (FK -> regions.id)`, `branch_code (VARCHAR, UNIQUE — e.g., FG-JBI-01, FG-PLM-01, FG-KLW-01)`, `name`, `address`, `latitude (DECIMAL)`, `longitude (DECIMAL)`, `delivery_radius_km (DECIMAL)`, `is_active (BOOLEAN)`, `operational_hours (JSONB)`
3. **`users` (Pelanggan & Staf Internal):**
   * `id (UUID, PK)`, `phone_number (VARCHAR, UNIQUE)`, `full_name`, `member_code (VARCHAR, UNIQUE — e.g., FG-2026-88412)`, `points_balance (INT, DEFAULT 0)`, `role (ENUM: customer, branch_cashier, regional_manager, hq_owner)`, `assigned_branch_id (UUID, NULLABLE)`, `assigned_region_id (UUID, NULLABLE)`, `created_at`
4. **`products` (Master Katalog Produk Pusat):**
   * `id (UUID, PK)`, `sku (VARCHAR, UNIQUE)`, `barcode (VARCHAR, INDEXED)`, `name`, `category`, `unit (e.g., kg, pouch, pcs)`, `image_url`, `is_tebus_murah (BOOLEAN)`, `is_active (BOOLEAN)`
5. **`branch_inventories` (Harga Regional & Stok per Cabang):**
   * `id (UUID, PK)`, `branch_id (FK -> branches.id)`, `product_id (FK -> products.id)`, `base_price (DECIMAL)`, `promo_price (DECIMAL, NULLABLE)`, `stock_qty (INT)`, `is_available (BOOLEAN)`, `updated_at`
   * *Unique Constraint:* `(branch_id, product_id)`
6. **`vouchers` & `voucher_redemptions`:**
   * `vouchers`: `id (UUID, PK)`, `code (VARCHAR, UNIQUE)`, `region_id (UUID, NULLABLE — null berarti berlaku nasional)`, `title`, `discount_type (ENUM: fixed, percentage)`, `discount_value (DECIMAL)`, `max_discount (DECIMAL, NULLABLE)`, `min_purchase (DECIMAL)`, `quota_total (INT)`, `quota_used (INT)`, `valid_until`
   * `voucher_redemptions`: `id (UUID, PK)`, `voucher_id (FK)`, `user_id (FK)`, `order_id (FK)`, `redeemed_at`
7. **`orders` & `order_items`:**
   * `orders`: `id (UUID, PK)`, `order_number (VARCHAR, UNIQUE — e.g., INV-FG-JBI01-20261118-0042)`, `idempotency_key (VARCHAR, UNIQUE)`, `user_id (FK)`, `branch_id (FK)`, `fulfillment_type (ENUM: delivery, pickup)`, `delivery_address (TEXT)`, `subtotal (DECIMAL)`, `discount_amount (DECIMAL)`, `shipping_fee (DECIMAL)`, `grand_total (DECIMAL)`, `points_earned (INT)`, `points_redeemed (INT)`, `payment_method`, `payment_status (ENUM: unpaid, paid, refunded)`, `order_status (ENUM: pending, confirmed, preparing, delivering, ready_pickup, completed, cancelled)`, `created_at`
   * `order_items`: `id (UUID, PK)`, `order_id (FK)`, `product_id (FK)`, `qty (INT)`, `unit_price (DECIMAL)`, `notes (TEXT)`
8. **`point_ledgers` & `audit_logs` (Keamanan & Audit):**
   * `point_ledgers`: `id (UUID, PK)`, `user_id (FK)`, `order_id (UUID, NULLABLE)`, `type (ENUM: earn_online, earn_pos, redeem, adjustment, expired)`, `points_delta (INT)`, `balance_after (INT)`, `created_at`
   * `audit_logs`: `id (UUID, PK)`, `actor_id (UUID)`, `action (VARCHAR)`, `target_entity (VARCHAR)`, `target_id (UUID)`, `metadata (JSONB)`, `ip_address`, `created_at`

---

## 2. Kontrak Endpoint REST API (`/v1`)

### A. Autentikasi (WhatsApp OTP + Security Rate-Limit)
* **`POST /v1/auth/request-otp`**  
  Mengirim kode OTP 6-digit ke WhatsApp pelanggan (dilindungi Redis *rate limiter*).
* **`POST /v1/auth/verify-otp`**  
  Memverifikasi OTP dan menerbitkan `access_token` (JWT 15 menit) serta `refresh_token`.

### B. Wilayah, Cabang & Katalog Produk
* **`GET /v1/regions`**  
  Mengembalikan daftar kota operasional Fresh Group (`Jambi`, `Palembang`, `Kaliwungu`, dll.).
* **`GET /v1/branches?region_code=JBI&lat=-1.6101&lng=103.6131`**  
  Mengembalikan daftar cabang pada kota terpilih, diurutkan berdasarkan jarak terdekat (rumus Haversine) lengkap dengan jam operasional.
* **`GET /v1/branches/{branch_id}/products?category=sembako&search=beras`**  
  Mengembalikan daftar produk dengan harga dan stok khusus cabang tersebut (disajikan dari *Redis Cache* berkecepatan tinggi).

### C. Transaksi & Checkout (Zero-Trust & Idempotent)
* **`POST /v1/orders`** *(Wajib Header `Idempotency-Key: <uuid>`)*
  * **Request Body (Klien hanya mengirim ID & kuantitas, tanpa harga):**
  ```json
  {
    "branch_id": "br-jbi-01",
    "fulfillment_type": "delivery",
    "delivery_address": "Jl. Kolonel Abunjani No. 18, Sipin, Kota Jambi",
    "payment_method": "QRIS",
    "voucher_code": "FRESHHEMAT10",
    "redeem_points": 5000,
    "items": [
      {
        "product_id": "prd-beras-5kg",
        "qty": 2,
        "notes": "Kemasan utuh tidak bocor"
      }
    ]
  }
  ```
  * **Response (`201 Created`):** Mengembalikan rincian kalkulasi resmi dari *server*, nomor invoice, payload pembayaran QRIS/VA, serta status antrean notifikasi WhatsApp.

### D. Operasional Cabang, Analitik Pusat & Sinkronisasi POS
* **`PATCH /v1/admin/orders/{order_id}/status`** *(RBAC: `branch_cashier` pada cabang terkait)*  
  Memperbarui status pesanan (`confirmed`, `preparing`, `delivering`, `ready_pickup`, `completed`) dan memicu notifikasi WhatsApp otomatis ke pembeli.
* **`GET /v1/hq/analytics/summary?period=today&region_code=ALL`** *(RBAC: `hq_owner` / `regional_manager`)*  
  Mengembalikan total omzet, jumlah order, member aktif, dan perbandingan performa antar kota (`Jambi`, `Palembang`, `Kaliwungu`) serta antar cabang secara *real-time*.
* **`POST /v1/integration/pos-sync/inventory`** *(Header: `X-Signature: <HMAC-SHA256>`)*  
  Endpoint sinkronisasi harga dan stok massal dari sistem POS cabang ke database pusat Fresh Group.