# SYSTEM ARCHITECTURE & CUSTOM POS INTEGRATION STRATEGY
## Fresh Group Omnichannel Hub

---

> **Status 3 Desember 2026:** diagram dan pola adapter di bawah adalah arsitektur target, bukan gambaran seluruh sistem yang sudah dibangun. Implementasi aktif adalah PoC React/Vite di Azure Static Web Apps dan API NestJS di Azure App Service dengan PostgreSQL. PoC memakai seed katalog lokal 52 produk; seed backend juga telah disiapkan, tetapi endpoint katalog belum ada dan data seed baru belum diterapkan ke Azure. Redis, endpoint admin/owner, dan adapter POS belum ada. Lihat [`docs/07_implementation_status.md`](07_implementation_status.md).

## 1. Arsitektur Tingkat Tinggi (High-Level Architecture)
Untuk mendukung operasional multi-cabang lintas kota dengan trafik tinggi (terutama saat promo gajian atau hari raya), sistem dipisahkan menjadi empat lapisan independen:

```text
+-----------------------------------------------------------------------+
|                        CLIENT PRESENTATION LAYER                      |
|  [Mobile App: React Native Expo]     [Web PWA & Dashboards: Next.js]  |
+-----------------------------------+-----------------------------------+
                                    | HTTPS / REST API v1 (JSON + JWT)
+-----------------------------------v-----------------------------------+
|                     API GATEWAY & APPLICATION LAYER                  |
|        Node.js + TypeScript + NestJS / Express + Zod Validation       |
|  [Auth & RBAC]  [Order Engine]  [Loyalty Ledger]  [Executive BI]      |
+-----------------+-----------------------------------+-----------------+
                  |                                   |
        +---------v---------+               +---------v---------+
        |   Redis 7 Cache   |               |  PostgreSQL 16 +  |
        | - OTP Rate Limit  |               |   PgBouncer Pool  |
        | - Idempotency Key |               | - Master & Orders |
        | - Stock Cache     |               | - Point Ledgers   |
        +-------------------+               +---------+---------+
                                                      |
+-----------------------------------------------------v-----------------+
|                POS-AGNOSTIC INTEGRATION BRIDGE (IPosAdapter)          |
|  [Phase 2: StandaloneDashboard]   [Phase 3: CustomPosRest / Staging]  |
+-----------------------------------+-----------------------------------+
                                    | Secure Webhook / Internal Sync
+-----------------------------------v-----------------------------------+
|               FRESH GROUP IN-HOUSE / CUSTOM POS SYSTEM                |
|        (Database & Aplikasi Kasir Internal Eksisting Per Cabang)      |
+-----------------------------------------------------------------------+
```

---

## 2. Strategi Integrasi Khusus Custom POS Fresh Group
Karena Fresh Group mengembangkan sistem kasirnya sendiri (**In-House / Custom POS**), strategi integrasi dirancang **non-intrusif** (tidak membongkar software kasir yang sudah dipakai karyawan toko) melalui pola **Adapter Pattern (`IPosAdapter`)** dalam 2 tahap evolusi:

### Tahap 1 (Hari Pertama Go-Live): `StandaloneDashboardAdapter`
* **Tujuan:** Aplikasi pelanggan dapat langsung diluncurkan ke publik dan menerima pesanan nyata **tanpa menunggu** tim IT internal Fresh Group selesai memodifikasi kode POS mereka.
* **Alur Operasional:**
  1. Pelanggan *checkout* melalui aplikasi HP.
  2. Pesanan masuk secara *real-time* ke layar **Mode Admin Cabang** yang dibuka kasir di browser PC kasir atau tablet toko.
  3. Kasir menyiapkan barang, menekan tombol perubahan status di dashboard, dan menginput transaksi penjualan ke mesin *Custom POS* mereka seperti biasa.

### Tahap 2 (Integrasi Otomatis Penuh): `CustomPosRestAdapter` atau `StagingTableAdapter`
Setelah tim IT Fresh Group membuka koneksi ke sistem *Custom POS* mereka, *backend* cukup mengganti variabel konfigurasi `POS_ADAPTER_MODE` tanpa mengubah satu baris pun kode aplikasi pelanggan:

* **Opsi A — REST API / Webhook (Direkomendasikan jika POS sudah terpusat):**
  * **Sinkronisasi Stok & Harga (`POS -> App`):** Sistem POS mendorong pembaruan stok dan harga per cabang ke `POST /v1/integration/pos-sync/stock` setiap 1–5 menit (atau saat terjadi perubahan stok).
  * **Injeksi Pesanan Online (`App -> POS`):** Saat pesanan dibayar/dikonfirmasi, server kita mengirimkan *payload* pesanan ke *endpoint* internal POS cabang agar langsung muncul di antrean kasir.
  * **Omnichannel Point Earn (`POS -> App`):** Saat kasir memindai barcode member (`FGJ-2026-8841`) pada transaksi toko fisik, POS memanggil `POST /v1/integration/pos-loyalty/earn` untuk menambahkan poin ke aplikasi pelanggan.
* **Opsi B — Shared Staging Tables (Jika POS langsung mengakses database lokal/pusat tanpa API):**
  * Tim IT Fresh Group cukup menambahkan 2 tabel perantara di database mereka (`ext_app_stock_feed` dan `ext_app_incoming_orders`) sehingga struktur tabel inti akuntansi/kasir lama mereka tetap 100% aman.

---

## 3. Mekanisme Perlindungan Stok (Safety Stock Buffer)
Untuk mencegah bentrokan antara pembeli yang sedang mengantre di lorong toko fisik dan pembeli *online* di aplikasi:
* Sistem menerapkan **Safety Stock Buffer** (default: `2 unit`). Jika stok di POS tercatat tinggal `2`, aplikasi pelanggan menampilkan status **"Stok Habis"** untuk produk tersebut agar kasir tidak kehabisan barang saat mengambilnya dari rak.
