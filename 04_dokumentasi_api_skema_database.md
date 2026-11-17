# Dokumentasi API & Skema Database Inti
**Base URL (Production):** `https://api.freshgroupjambi.co.id/v1`  
**Format Data:** `application/json`  
**Autentikasi:** `Authorization: Bearer <access_token>`

---

## 1. Skema Database Inti (Relational / PostgreSQL)

### Tabel Utama
* **`users`**: `id (UUID)`, `phone_number (VARCHAR, UNIQUE)`, `full_name`, `member_code (VARCHAR, UNIQUE)`, `points_balance (INT)`, `role (ENUM: customer, branch_admin, owner)`, `created_at`
* **`branches`**: `id (UUID)`, `name`, `address`, `city`, `latitude`, `longitude`, `is_active (BOOLEAN)`, `operational_hours (JSONB)`
* **`products`**: `id (UUID)`, `sku (VARCHAR, UNIQUE)`, `name`, `category`, `unit (e.g., kg, pack, pcs)`, `base_price (DECIMAL)`, `promo_price (DECIMAL)`, `image_url`, `is_tebus_murah (BOOLEAN)`
* **`branch_stocks`**: `id (UUID)`, `branch_id (FK)`, `product_id (FK)`, `stock_qty (INT)`, `is_available (BOOLEAN)`, `updated_at`
* **`vouchers`**: `id (UUID)`, `code (VARCHAR, UNIQUE)`, `title`, `discount_type (ENUM: fixed, percentage)`, `discount_value (DECIMAL)`, `min_purchase (DECIMAL)`, `valid_until`
* **`orders`**: `id (UUID)`, `order_number (VARCHAR, UNIQUE)`, `user_id (FK)`, `branch_id (FK)`, `fulfillment_type (ENUM: delivery, pickup)`, `delivery_address (TEXT)`, `subtotal (DECIMAL)`, `discount_amount (DECIMAL)`, `shipping_fee (DECIMAL)`, `grand_total (DECIMAL)`, `points_earned (INT)`, `points_redeemed (INT)`, `payment_method`, `payment_status`, `order_status (ENUM: pending, confirmed, preparing, delivering, ready_pickup, completed, cancelled)`, `created_at`
* **`order_items`**: `id (UUID)`, `order_id (FK)`, `product_id (FK)`, `qty (INT)`, `unit_price (DECIMAL)`, `notes (TEXT)`

---

## 2. Spesifikasi Endpoint API Utama

### A. Autentikasi (WhatsApp OTP)
#### 1. Minta Kode OTP
* **Endpoint:** `POST /auth/request-otp`
* **Request Body:**
```json
{
  "phone_number": "081274001122"
}
```
* **Response (`200 OK`):**
```json
{
  "status": "success",
  "message": "Kode OTP telah dikirim ke WhatsApp Anda",
  "expires_in_seconds": 180
}
```

#### 2. Verifikasi OTP & Login
* **Endpoint:** `POST /auth/verify-otp`
* **Request Body:**
```json
{
  "phone_number": "081274001122",
  "otp_code": "482910"
}
```
* **Response (`200 OK`):**
```json
{
  "status": "success",
  "access_token": "eyJhbGciOiJIUzI1NiIs...",
  "user": {
    "id": "usr-991",
    "full_name": "Budi Santoso",
    "member_code": "FGJ-2026-8841",
    "points_balance": 12500,
    "role": "customer"
  }
}
```

---

### B. Cabang & Katalog Produk
#### 1. Daftar Cabang Terdekat
* **Endpoint:** `GET /branches?lat=-1.6101&lng=103.6131`
* **Response (`200 OK`):**
```json
{
  "status": "success",
  "data": [
    {
      "id": "br-jbi-01",
      "name": "Fresh Group Sipin Jambi",
      "address": "Jl. Sumantri Brojonegoro, Sipin, Kota Jambi",
      "distance_km": 1.4,
      "is_open": true
    }
  ]
}
```

#### 2. Katalog Produk per Cabang
* **Endpoint:** `GET /branches/{branch_id}/products?category=segar&search=apel`
* **Response (`200 OK`):**
```json
{
  "status": "success",
  "data": [
    {
      "id": "prd-101",
      "sku": "FR-APL-01",
      "name": "Apel Fuji Premium (1 Kg)",
      "base_price": 45000,
      "promo_price": 38500,
      "stock_qty": 24,
      "is_available": true,
      "is_tebus_murah": false
    }
  ]
}
```

---

### C. Transaksi & Checkout
#### Buat Pesanan Baru
* **Endpoint:** `POST /orders`
* **Request Body:**
```json
{
  "branch_id": "br-jbi-01",
  "fulfillment_type": "delivery",
  "delivery_address": "Perum Villa Kenali Permai Blok C No. 12, Jambi",
  "payment_method": "QRIS",
  "voucher_code": "FRESHHEMAT10",
  "redeem_points": 5000,
  "items": [
    {
      "product_id": "prd-101",
      "qty": 2,
      "notes": "Pilih yang ukurannya seragam"
    }
  ]
}
```
* **Response (`201 Created`):**
```json
{
  "status": "success",
  "data": {
    "order_id": "ord-7782",
    "order_number": "INV-FGJ-20261117-0042",
    "grand_total": 62000,
    "points_earned": 620,
    "order_status": "pending",
    "whatsapp_notif_sent": true
  }
}
```

---

### D. Operasional Cabang & Executive View
#### 1. Pembaruan Status Pesanan oleh Kasir (Memicu Notif WA Otomatis)
* **Endpoint:** `PATCH /admin/orders/{order_id}/status`
* **Request Body:**
```json
{
  "order_status": "delivering",
  "courier_note": "Kurir toko menuju alamat (Estimasi 20 menit)"
}
```

#### 2. Ringkasan Omzet Owner (Real-Time)
* **Endpoint:** `GET /owner/analytics/summary?period=today`
* **Response (`200 OK`):**
```json
{
  "status": "success",
  "data": {
    "total_revenue": 18450000,
    "total_orders": 142,
    "active_members": 3890,
    "branch_breakdown": [
      { "branch_name": "Fresh Group Sipin", "revenue": 7850000, "orders": 61 },
      { "branch_name": "Fresh Group Jelutung", "revenue": 6100000, "orders": 48 },
      { "branch_name": "Fresh Group Paal Merah", "revenue": 4500000, "orders": 33 }
    ]
  }
}
```

---

### E. Adapter Sinkronisasi POS (Webhook Internal)
* **Endpoint:** `POST /integration/pos-sync/stock`
* **Deskripsi:** Dipanggil oleh *Local Sync Agent* atau *Cloud POS Webhook* untuk memperbarui stok aplikasi secara massal.
* **Request Body:**
```json
{
  "branch_code": "JBI-01",
  "items": [
    { "sku": "FR-APL-01", "stock_qty": 22 },
    { "sku": "FR-MYK-02", "stock_qty": 0 }
  ]
}
```