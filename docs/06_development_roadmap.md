# DETAILED DEVELOPMENT ROADMAP & EXECUTION PLAN
## Dari Prototipe Pitching hingga Rilis Nasional Android & iOS

---

## FASE 0: Penyiapan Lingkungan & Standar Kualitas (Hari 1)
**Tujuan:** Menyiapkan fondasi repositori, *linter*, aturan *anti-slop*, dan struktur folder agar pengembangan berjalan cepat dan konsisten.
* [x] Struktur monorepo sudah disiapkan: `web/` (PoC UI, target Next.js), `backend/` (API NestJS Fase 2, sudah berisi kode), `mobile/` (README target), `legacy/` (prototipe lama), serta `docker-compose.yml` (PostgreSQL 16 + Redis 7, opsional karena Fase 2 memakai PostgreSQL Azure).
* [ ] Pasang konfigurasi ketat TypeScript (`strict: true`, `noUncheckedIndexedAccess: true`), ESLint (larangan `any` dan variabel tak terpakai), Prettier, dan Zod.
  > **Status 2026-11-21:** sudah aktif untuk `web/` dan `backend/` (`strict` + `noUncheckedIndexedAccess` + `noUnused*`, ESLint flat config, Prettier, Zod pada form dan batas API). `legacy/` masih memakai konfigurasi longgar sampai dimigrasikan.
* [x] Simpan seluruh dokumen spesifikasi (`00` s/d `06`) di folder `/docs` sebagai acuan pengembangan; dokumen 02 kini menjadi pointer ke `DESIGN.md`.

---

## FASE 1: Prototipe Interaktif Pitching — Skenario Demo 60 Detik (Hari 2 – Hari 4)
**Tujuan:** Membangun aplikasi web *mobile-first* interaktif berbasis tautan browser HP untuk diajukan langsung ke pemilik (**Owner**) Fresh Group melalui kontak internal.
* **Yang Harus Di-develop:**
  1. **Customer View (web responsif 390 px → 1280 px, tanpa bingkai ponsel):**
     * Pemilih cabang multi-kota (Sentot Ali Basya &amp; Mayang di Jambi, Ulu di Palembang, Jatiuwung di Tangerang) + *toggle* `Antar ke Alamat` vs `Ambil di Toko`.
     * *Overlapping Loyalty Wallet* (`Beta Tester`, `12.500 Poin`, modal `QR Member` dengan QR + Barcode 1D `FGJ-2026-8841`).
     * Katalog promo harian + *stepper* kuantitas + validasi stok otomatis saat pindah cabang (dengan notifikasi *toast*).
     * Halaman Keranjang dengan input `Tambah Catatan` per item, bar progres *Gratis Ongkir*, dan rak `Tebus Murah` (terbuka otomatis saat subtotal $\ge$ Rp 50.000).
     * *Single-Screen Checkout* dengan voucher `FRESHHEMAT10`, *toggle* 1-klik tukar poin, dan pelacakan 4 tahap + badge konfirmasi otomatis WhatsApp.
  2. **Branch Admin View (Terisolasi Per Cabang):**
     * Dropdown simulasi login cabang (`Simulasi Cabang: Sentot Ali Basya - Jambi`, dll.).
     * Antrean pesanan yang hanya menampilkan pesanan milik cabang terpilih, tombol proses status (`Terima` $\rightarrow$ `Siapkan` $\rightarrow$ `Kirim/Siap Diambil` $\rightarrow$ `Selesai`), dan sakelar *toggle* stok barang cabang.
  3. **Owner HQ View (Executive Read-Only):**
     * Kartu omzet gabungan grup *real-time*, grafik perbandingan performa & SLA antar cabang, serta peringatan stok kritis (tanpa tombol kerja kasir).
  4. **Floating 3-Role Switcher:** Tombol pengalih cepat di sudut layar (`Pelanggan` | `Admin Cabang` | `Owner HQ`).
* **Deliverable:** Tautan aplikasi live (Azure Static Web Apps atau Vercel) yang siap dibuka di HP Owner Fresh Group.
  > **Revisi 2026-11:** fase ini dieksekusi bertahap satu layar per satu di `web/` (Beranda → Belanja → Promo → Pesanan → Akun → Checkout). Tampilan mengikuti `DESIGN.md`, bukan bingkai 412 px. Per 27 November 2026 keenam layar pelanggan selesai dan terverifikasi pada 390 px dan 1280 px, ditambah gerbang **Pilih lokasi** sebelum katalog (manual atau saran lokasi terdekat berizin, tersimpan per perangkat) dan **cabang terkunci** selama keranjang berisi agar harga tidak tertukar di checkout. Mode demo tiga peran juga sudah dimigrasikan ke `web/`: **Admin cabang** (isolasi per cabang, toggle stok yang memengaruhi katalog, antrean kosong sampai API Fase 2) dan **Owner HQ** (read-only, tanpa tombol kasir, KPI omzet/SLA ditandai belum tersedia). Antrean pesanan nyata dan dashboard operasional penuh tetap di `legacy/` sampai backend Fase 2 tersedia.

---

## FASE 2: Core Backend Production & Pilot Go-Live Standalone (Minggu 2 – Minggu 4)
**Tujuan:** Membangun server produksi nyata dan meluncurkan proyek percontohan (*pilot*) di 1–2 cabang utama (misalnya *Fresh Swalayan Sentot Ali Basya, Jambi*) menggunakan mode `StandaloneDashboardAdapter`.
* **Yang Harus Di-develop:**
  1. **Database & Cache:** Setup PostgreSQL 16 (9 tabel inti) dan Redis 7.
  2. **REST API `/v1`:**
     * Autentikasi WhatsApp OTP nyata (integrasi WhatsApp Business API / gateway lokal).
     * Manajemen katalog & inventori per cabang (`branch_inventories`).
     * Mesin pesanan atomik dengan `Idempotency-Key`, perhitungan poin (`point_ledgers`), dan integrasi Payment Gateway (QRIS & Virtual Account Midtrans/Xendit).
  3. **Web Dashboard Operasional Cabang & Owner:**
     * Login terpisah berbasis peran (`branch_admin` otomatis terkunci ke `assigned_branch_id` masing-masing; `owner` membuka pantauan seluruh cabang).
     * Notifikasi suara (*audio alert*) di komputer kasir cabang setiap kali ada pesanan baru masuk.
* **Deliverable:** Sistem siap digunakan transaksi uang nyata di cabang percontohan tanpa mengganggu *Custom POS* lama mereka.
  > **Status 27 November 2026 — berjalan tanpa Docker.** `backend/` sudah memuat scaffold NestJS 12 ESM, migrasi PostgreSQL 9 tabel inti + `otp_challenges` + `member_cart_items` + seed demo, `GET /v1/health`, auth OTP PostgreSQL (HMAC, TTL 5 menit, rate limit per nomor/IP), `POST /v1/orders` atomik (JWT `customer`, Zod, `Idempotency-Key` unik di database, safety stock, ledger poin), `GET /v1/orders`, dan `GET`/`PUT /v1/cart` untuk keranjang akun. Database memakai connection string Azure di `backend/.env` (di luar repo); migrasi juga dijalankan otomatis saat boot. Verifikasi: 59 test (unit + integrasi PGlite), typecheck/ESLint/Prettier bersih, `nest build` berhasil. **Belum:** Redis 7, katalog, endpoint admin/owner, pengiriman OTP WhatsApp nyata, payment gateway, notifikasi WhatsApp, dashboard operasional baru, dan `StandaloneDashboardAdapter`.

---

## FASE 3: Integrasi Penuh dengan Custom POS Fresh Group (Minggu 5 – Minggu 6)
**Tujuan:** Menghubungkan server aplikasi dengan sistem *Custom POS* internal Fresh Group secara otomatis dua arah.
* **Yang Harus Di-develop:**
  1. **Workshop Teknis Bersama Tim IT Fresh Group:** Mengunci metode koneksi (REST API/Webhook atau *Staging Table* database POS).
  2. **Aktivasi `CustomPosRestAdapter`:**
     * Sinkronisasi otomatis harga promo dan jumlah stok dari database POS ke aplikasi setiap 1–5 menit.
     * Pengiriman pesanan *online* dari aplikasi langsung tercetak di antrean kasir *Custom POS* cabang.
  3. **Integrasi Kasir Fisik (Omnichannel Loyalty):**
     * Pemindaian barcode member (`FGJ-XXXX-XXXX`) di kasir toko fisik otomatis menembak `/v1/integration/pos-loyalty/earn` sehingga poin belanja *offline* masuk ke HP pelanggan.
* **Deliverable:** Sinkronisasi stok, pesanan, dan poin *online-offline* berjalan otomatis 100% di seluruh cabang.

---

## FASE 4: Kompilasi Aplikasi Native Android & iOS + Ekspansi Nasional (Minggu 7 – Minggu 8)
**Tujuan:** Merilis aplikasi resmi **Fresh Group** ke Google Play Store dan Apple App Store untuk seluruh pelanggan di Jambi, Palembang, Tangerang, dan cabang baru lainnya.
* **Yang Harus Di-develop:**
  1. **Mobile Client (`React Native / Expo`):**
     * Membungkus seluruh antarmuka pelanggan ke dalam aplikasi *native* berperforma tinggi yang terhubung ke REST API `/v1`.
     * Integrasi kamera *native* untuk fitur *Scan Barcode* produk di lorong toko.
     * Integrasi *Push Notification* (Firebase Cloud Messaging / APNs) untuk status pengiriman dan *broadcast* promo mingguan.
  2. **Store Submission & Rollout:**
     * Kompilasi build produksi `.aab` (Google Play Console) dan `.ipa` (Apple App Store Connect).
     * Pelatihan singkat kepala toko dan kasir di tiap cabang sebelum peluncuran serentak.
* **Deliverable:** Aplikasi **Fresh Group** tersedia resmi di Play Store dan App Store.
