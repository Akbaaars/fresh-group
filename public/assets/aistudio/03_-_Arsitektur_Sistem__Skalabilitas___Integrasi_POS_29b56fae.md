# Arsitektur Sistem, Skalabilitas Tinggi & Integrasi POS
**Nama Proyek:** Fresh Group  
**Target Skala:** Ratusan Ribu Pengguna Aktif & Puluhan Cabang Lintas Kota (Jambi, Palembang, Kaliwungu, dll.)  
**Prinsip Utama:** High-Availability, Low-Latency Caching, Modular Monolith-to-Microservices Ready, & POS-Agnostic

---

## 1. Pemilihan Tech Stack (Teruji untuk Trafik Tinggi & Efisien Biaya)

| Lapisan Sistem | Teknologi Utama | Alasan Arsitektural & Keunggulan |
| :--- | :--- | :--- |
| **Mobile App (Android & iOS)** | **React Native (Expo SDK) + TypeScript** | Satu basis kode menghasilkan aplikasi *native* Android (`.aab`) dan iOS (`.ipa`) dengan performa tinggi, akses kamera *barcode*, *biometric login*, dan *push notification*. |
| **Prototipe & Web App** | **Next.js (App Router) + Tailwind CSS** | Mendukung Progressive Web App (PWA) untuk demo instan tanpa instalasi APK, sekaligus menjadi portal belanja versi web. |
| **Dashboard Cabang & HQ** | **Next.js + TanStack Query + Recharts** | Antarmuka *real-time* untuk layar kasir/picker cabang dan *Executive Dashboard* pusat di Jambi. |
| **Backend Core API** | **Node.js (NestJS) + TypeScript** | Arsitektur modular dengan *dependency injection*, *rate limiting* bawaan, validasi ketat (Zod), dan mudah dipecah menjadi *microservices* saat trafik membesar. |
| **Database Utama** | **PostgreSQL 16 + PgBouncer** | Konsistensi transaksi finansial & saldo poin (*ACID compliance*), dilengkapi *connection pooling* (PgBouncer) agar ribuan koneksi bersamaan tidak membebani database. |
| **In-Memory Cache & Lock** | **Redis 7 (Cluster / Sentinel)** | Menyimpan *cache* katalog & harga per cabang (respons $< 15\text{ ms}$), *rate limiting* OTP, serta *distributed lock* untuk mencegah stok minus saat *flash sale*. |
| **Antrean Pesan (Async Queue)** | **BullMQ (berbasis Redis)** | Menangani pengiriman notifikasi WhatsApp, sinkronisasi transaksi ke POS cabang, dan perhitungan analitik secara *asynchronous* tanpa memperlambat proses *checkout* pelanggan. |
| **CDN & Object Storage** | **Cloudflare CDN + S3-Compatible Storage** | Menyajikan ribuan gambar produk ritel dengan kompresi WebP otomatis sehingga hemat kuota pelanggan dan server tidak terbebani trafik gambar. |

---

## 2. Arsitektur Multi-Kota & Penanganan Lonjakan Trafik (High-Concurrency)

```
                    [ Pelanggan Android / iOS / Web ]
                                   │
                    ┌──────────────┴──────────────┐
                    ▼                             ▼
           [ Cloudflare WAF & CDN ]      [ Push / WA Gateway ]
           (Proteksi DDoS & Gambar)               ▲
                    │                             │
                    ▼                             │
          [ API Gateway / Load Balancer ]         │
                    │                             │
                    ▼                             │
       [ Stateless NestJS App Cluster ] ──► [ BullMQ Worker ]
          │                        │              │
          ▼                        ▼              ▼
  [ Redis 7 Cache ]        [ PgBouncer ]   [ POS Adapter ]
  • Katalog Cabang         │                      │
  • Distributed Lock       ▼            ┌─────────┼─────────┐
  • Idempotency Key   [ PostgreSQL 16 ] ▼         ▼         ▼
                      (Primary + Read) Jambi   Palembang Kaliwungu
```

### Strategi Menangani Pengguna Banyak & Jam Promo Puncak
1. **Pemisahan Data Pusat vs Cabang (`Master Catalog` vs `Branch Ledger`):**  
   Informasi dasar produk (nama, deskripsi, foto, kategori, barcode) disimpan terpusat satu kali, sedangkan **harga jual regional** dan **jumlah stok** diindeks berdasarkan `(city_id, branch_id, product_id)` dan di-*cache* di Redis.
2. **Pencegahan Overselling Saat Stok Rebutan (`Atomic Stock Reservation`):**  
   Saat dua pelanggan membeli barang promo terakhir di cabang yang sama secara bersamaan, sistem menggunakan transaksi atomik database (`UPDATE branch_stocks SET stock_qty = stock_qty - $qty WHERE branch_id = $b AND product_id = $p AND stock_qty >= $qty`) sehingga stok tidak pernah menjadi negatif.
3. **Read/Write Splitting:**  
   Aktivitas *browsing* katalog (yang mencakup $> 85\%$ trafik aplikasi) dilayani dari **Redis Cache** dan **PostgreSQL Read Replica**, sehingga **PostgreSQL Primary** fokus menangani transaksi *checkout* dan mutasi poin secara cepat.

---

## 3. Arsitektur Integrasi POS Lintas Cabang ("POS-Agnostic Adapter")

Pada grup ritel yang memiliki banyak cabang di berbagai kota, sering kali sistem kasir antar cabang atau antar wilayah memiliki versi atau merek software yang berbeda. Karena itu, **Fresh Group** dibangun dengan lapisan **POS-Agnostic Integration Adapter** yang bersifat **non-intrusif** (tidak memaksa pergantian software kasir lama):

* **Jalur 1 — Cloud POS / ERP Webhook Adapter:**  
  Untuk cabang yang sudah memakai POS/ERP modern berbasis *cloud* (Accurate Online, Odoo, Moka, dll.). Sinkronisasi stok dan injeksi faktur penjualan berjalan dua arah lewat API terenkripsi.
* **Jalur 2 — Local Sync Agent (Cabang dengan Server Lokal):**  
  Untuk cabang yang memakai software kasir desktop Windows (seperti iPos, Sid Retail, atau software ritel lokal). *Service* ringan dipasang di komputer server toko untuk membaca pembaruan stok dan menyuntikkan pesanan *online* setiap 60 detik.
* **Jalur 3 — Standalone Branch Web Dashboard (Zero-Dependency):**  
  Untuk cabang baru atau cabang dengan sistem lama yang tertutup total. Staf toko cukup membuka **Dashboard Order Web** di browser komputer kasir atau tablet untuk langsung memproses pesanan *online* sejak hari pertama.