# ROADMAP PENGEMBANGAN & RENCANA EKSEKUSI
## Dari PoC web menuju operasi omnichannel dan aplikasi native

> **Pembaruan 3 Desember 2026:** Fase 1 menghasilkan PoC web enam layar; build live yang diketahui masih commit `d1d8354`. Perubahan katalog 52 produk/7 kategori dan header Akun bergradasi masih lokal, belum ter-deploy. Fase 2 backend NestJS/PostgreSQL terhubung untuk OTP simulasi, keranjang akun, checkout, dan riwayat. Katalog API, antrean/admin, analytics owner, WhatsApp nyata, pembayaran, dan POS belum tersedia. Status terverifikasi ada di [`docs/07_implementation_status.md`](07_implementation_status.md).

---

## FASE 0: Penyiapan Lingkungan & Standar Kualitas (Hari 1)
**Tujuan:** Menyiapkan fondasi repositori, *linter*, aturan *anti-slop*, dan struktur folder agar pengembangan berjalan cepat dan konsisten.
* [x] Struktur monorepo sudah disiapkan: `web/` (PoC UI, target Next.js), `backend/` (API NestJS Fase 2, sudah berisi kode), `mobile/` (README target), `legacy/` (prototipe lama), serta `docker-compose.yml` (PostgreSQL 16 + Redis 7, opsional karena Fase 2 memakai PostgreSQL Azure).
* [x] Pasang konfigurasi ketat TypeScript (`strict: true`, `noUncheckedIndexedAccess: true`), ESLint (larangan `any` dan variabel tak terpakai), Prettier, dan Zod.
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
  > **Status 3 Desember 2026:** enam layar pelanggan, gerbang OTP/lokasi, pemilihan cabang terkunci, pencarian, belanja rutin, promo, pesanan, akun, dan checkout tersedia di `web/`. UI live di [Azure Static Web Apps](https://ambitious-pebble-058eff000.5.azurestaticapps.net/) pada commit `d1d8354` (workflow deploy #42 sukses); katalog terbaru 52 produk/7 kategori dan header Akun bergradasi belum ikut ter-deploy. Admin cabang hanya mengubah state ketersediaan PoC; antrean dan alur status belum terhubung. Owner tetap read-only dengan omzet/SLA tidak tersedia. PDP dan keranjang terpisah juga belum dibuat. Pemeriksaan lint, format, dan build web lulus. Jangan menyebut PoC sebagai operasi toko produksi.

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
  > **Status 3 Desember 2026 — berjalan tanpa Docker.** `backend/` menjalankan NestJS 12 ESM, PostgreSQL 9 tabel inti + tabel OTP/keranjang, auth OTP HMAC, order atomik, riwayat, dan keranjang akun. API aktif di Azure App Service; health check publik pada 3 Desember mengembalikan HTTP 200 dan database `up`. Deploy API terakhir yang tercatat sukses 27 November. Seed sumber kini memuat 52 produk/7 kategori, tetapi seed tersebut belum diterapkan ke Azure; stoknya baseline, bukan data POS terverifikasi. 59 test API lulus pada 3 Desember. **Belum:** Redis 7, katalog API, endpoint admin/owner, OTP/notifikasi WhatsApp nyata, payment gateway, dan adapter POS.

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

---

## Usulan Prioritas Berikutnya (belum dijadwalkan)

Urutan ini mengikuti dependensi teknis; pemilik repo tetap menentukan prioritas dan memberi sign-off sebelum fase baru dimulai.

1. **Katalog API per cabang:** sediakan produk, harga, stok dan ketersediaan nyata, lalu ganti katalog seed `web/` dengan data API.
2. **Operasional cabang:** endpoint daftar/perubahan status pesanan dan stok dengan guard `branch_admin` serta isolasi `branch_id`; sambungkan UI admin.
3. **Analytics Owner:** agregasi penjualan/transaksi dan peringatan stok yang bersumber dari data nyata, tetap tanpa aksi kasir.
4. **Lengkapi alur pelanggan:** PDP, keranjang belanja terpisah, Tebus Murah dan jadwal checkout sesuai kebutuhan produk yang disetujui.
5. **Integrasi eksternal:** WhatsApp nyata, payment gateway, lalu workshop POS untuk memilih adapter dan kontrak integrasi.
6. **Hardening dan native:** Redis bila kebutuhan kapasitas/idempotensi disepakati; aplikasi Expo setelah alur web/API stabil.

Tidak ada tanggal rilis yang dijanjikan. Payment, WhatsApp, POS dan metrik owner tidak boleh ditampilkan seolah aktif sebelum integrasi dan verifikasinya selesai.
