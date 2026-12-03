# SECURITY, ANTI-FRAUD & COMPLIANCE SPECIFICATION
## Fresh Group Omnichannel Platform

---

> Dokumen ini adalah target kontrol keamanan, bukan pernyataan bahwa semua kontrol sudah aktif. Per 3 Desember 2026, backend yang berjalan menerapkan JWT pelanggan, validasi Zod, OTP HMAC dan rate limit PostgreSQL, serta transaksi order/idempotensi database. Redis, guard admin/owner, signature integrasi POS/payment, dan alur persetujuan/pengelolaan data sesuai UU PDP masih perlu diimplementasikan atau diverifikasi. Rincian ada di [`docs/07_implementation_status.md`](07_implementation_status.md).

## 1. Isolasi Akses & Otorisasi (RBAC + Tenant/Branch Guard)
* **Strict Branch-Level Authorization:** Setiap *endpoint* di bawah `/v1/admin/*` wajib memeriksa klaim `assigned_branch_id` dari JWT token pengguna. Admin cabang tidak diizinkan mengirimkan parameter `branch_id` bebas untuk mengintip atau mengubah data cabang lain.
* **Owner Read-Only Guard:** Token dengan peran `owner` diblokir pada tingkat *middleware* untuk mengakses *endpoint* mutasi operasional kasir (`PATCH /v1/admin/orders/*`).

---

## 2. Proteksi Integritas Transaksi, Stok & Poin
1. **Idempotency-Key Enforcement:**
   * *Endpoint* `POST /v1/orders` mewajibkan header `Idempotency-Key` (UUID v4 yang dibuat klien saat menekan tombol `Buat Pesanan`).
   * Jika jaringan pelanggan terputus dan aplikasi mengirim ulang permintaan yang sama dalam jendela 24 jam, Redis mengembalikan respons pesanan pertama tanpa memotong poin atau stok dua kali.
2. **Server-Side Price & Discount Recalculation:**
   * Server **mengabaikan** harga atau total diskon yang dikirim oleh klien. Seluruh harga produk, promo cabang, potongan voucher, biaya ongkir, dan konversi poin dihitung ulang langsung dari database PostgreSQL di dalam satu transaksi atomik (`SELECT ... FOR UPDATE` pada baris `branch_inventories` dan `users`).
3. **Immutable Point Ledger (`point_ledgers`):**
   * Saldo poin tidak pernah diubah secara langsung tanpa mencatat baris mutasi di `point_ledgers` untuk mencegah manipulasi saldo dan memudahkan audit keuangan.

---

## 3. Keamanan Autentikasi & Integrasi Eksternal
* **Proteksi OTP Bombing:** Pembatasan permintaan OTP WhatsApp berbasis Redis (*Rate Limiting*): maksimal **3 permintaan per nomor HP per 10 menit** dan maksimal **10 permintaan per alamat IP per jam**.
* **Verifikasi Signature Webhook (HMAC SHA-256):**
  * Seluruh komunikasi dari *Payment Gateway* (QRIS/VA) dan *Custom POS* Fresh Group wajib menyertakan header tanda tangan kriptografis `HMAC-SHA256(payload, SHARED_SECRET)` untuk mencegah pemalsuan status pembayaran atau injeksi stok palsu.
* **Kepatuhan Perlindungan Data Pribadi (UU PDP Indonesia):**
  * Nomor WhatsApp dan alamat pengiriman pelanggan disimpan terenkripsi saat transit (TLS 1.3), disamarkan (*masking*, contoh: `0812-****-1122`) pada tampilan publik/log sistem, dan dilengkapi persetujuan syarat layanan saat pendaftaran pertama.
