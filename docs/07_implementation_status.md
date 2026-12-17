# STATUS IMPLEMENTASI & RENCANA KERJA
## Fresh Group Omnichannel Platform

> Terakhir diperbarui: **13 Desember 2026**
> Dasar analisis: `docs/00`–`docs/06`, `DESIGN.md`, `README.md`, `legacy/server.ts`, `legacy/src/**`, `web/src/**`, `backend/**`, pemeriksaan visual browser 390/1280 px, serta hasil lint, test, format, dan build yang dicatat per area di bawah.
> Dokumen ini adalah peta status. Target produk tetap mengacu pada PRD dan spesifikasi di dokumen 00–06.

---

## 1. Cara Membaca Status

| Penanda | Arti |
| :--- | :--- |
| `- [x]` 🟢 | **Hijau** — sudah diimplementasikan dan berjalan di prototipe. |
| `- [ ]` 🔴 | **Merah** — sudah ada sebagian, tetapi belum sesuai target, atau ada konflik dengan dokumen. |
| `- [ ]` ⚪ | **Belum dibuat** — belum ada implementasi sama sekali. |

Centang `[x]` hanya boleh dipakai untuk item hijau. Jika sebuah item merah sudah diperbaiki, ubah menjadi `[x]` 🟢 dan perbarui angka ringkasan.

---

## 2. Ringkasan

| Status | Jumlah |
| :--- | ---: |
| 🟢 Hijau (selesai di prototipe) | **41** |
| 🔴 Merah (gap / konflik) | **16** |
| ⚪ Belum dibuat | **20** |
| **Total item** | **77** |

Kesimpulan singkat: prototipe PWA untuk pitching sudah kuat di alur pelanggan dan dashboard operasional. Backend Fase 2 menyediakan PostgreSQL nyata, validasi Zod, auth OTP, JWT pelanggan, checkout atomik, riwayat pesanan, dan keranjang akun; PoC `web/` sudah memakai API tersebut untuk login, keranjang, checkout, dan riwayat. Yang belum siap produksi adalah pengiriman OTP WhatsApp nyata, RBAC `branch_admin`/`owner`, Redis, integrasi POS dua arah, dan payment gateway.

> **Catatan 13 Desember 2026:** `web/` dan `backend/` telah melampaui tahap PoC awal. `backend/` kini memiliki 14 file migrasi SQL (`001`–`012`, termasuk 2 pasang file historis `006_*` dan `007_*`), seed 9 cabang aktif (Jambi ×4, Palembang ×4, Tangerang ×1), global `JwtAuthGuard` + `RolesGuard`, serta modul `Auth` (password + JWT), `Catalog`, `Cart`, `Orders`, `Account`, `Admin`, `Courier`, dan `Hq` (CMS + ekspor CSV). `web/` terhubung ke endpoint katalog, akun/loyalitas, admin cabang, kurir, dan HQ CMS. Yang masih belum diimplementasikan adalah Redis 7, payment gateway nyata, WhatsApp Business API nyata, dan adapter Custom POS (`IPosAdapter`). Item bernomor di §3.1–§3.5 tetap mengukur baseline `legacy/`; status `backend/` & `web/` terbaru dirinci di §3.5b.

---

## 3. Checklist per Area

### 3.1 Fondasi & Dokumentasi (Fase 0)

- [x] 🟢 **Dokumen sumber kebenaran tersedia.** `docs/00`–`docs/06` ada di repo; dokumen 02 digabungkan ke `DESIGN.md` sebagai pedoman desain kanonik.
- [ ] ⚪ **Struktur monorepo sesuai roadmap.** Roadmap meminta `/prototype`, `/backend`, `/frontend-admin`, dan `/mobile`; saat ini masih satu aplikasi Vite dengan `server.ts` di root.

### 3.2 Modul A — Aplikasi Pelanggan (PRD + Fase 1)

- [x] 🟢 **Pemilih cabang lintas kota.** Empat cabang resmi (Jambi ×2, Palembang, Tangerang) dengan tab kota, alamat, jam buka, WhatsApp, jarak, dan ambang gratis ongkir.
- [x] 🟢 **Toggle pemenuhan.** `Antar ke Alamat (Delivery)` dan `Ambil di Toko (Pick-up)` tersedia di beranda dan checkout.
- [x] 🟢 **Katalog per cabang.** Pencarian, filter kategori, harga promo dengan harga coret, badge diskon, stepper kuantitas, dan stok per cabang.
- [x] 🟢 **Cek barcode manual.** Modal barcode mencocokkan `barcode`/`sku` yang diketik dan menambahkan produk ke keranjang.
- [x] 🟢 **Catatan per item keranjang.** Input catatan tersimpan per item dan ikut tampil di ringkasan pesanan.
- [x] 🟢 **Bar progres Gratis Ongkir.** Menampilkan sisa belanja dan status gratis ongkir sesuai ambang cabang.
- [x] 🟢 **Tebus Murah otomatis.** Rak terbuka saat subtotal mencapai ambang cabang (Rp 50.000) dan dibatasi satu unit per produk.
- [x] 🟢 **Halaman kampanye Promo JSM.** Tab Promo kini halaman kampanye tersendiri: hero + countdown, ringkasan (jumlah produk JSM, hemat maksimum, voucher aktif, periode), filter kategori dan urutan hemat/harga, pencarian, voucher regional, serta rak Tebus Murah dengan progres. Kartu produknya dipakai bersama dengan beranda.
- [x] 🟢 **Voucher dan tukar poin.** Voucher regional (`FRESHHEMAT10`, `ONGKIRGRATIS`) serta toggle tukar saldo poin dihitung ulang di server.
- [x] 🟢 **Checkout satu layar.** Slot pengiriman/pengambilan, QRIS, Virtual Account, COD, dan Bayar di Kasir (pick-up).
- [x] 🟢 **Pesanan idempoten di server.** `POST /v1/orders` mewajibkan `Idempotency-Key`, memvalidasi stok, dan menghitung total, voucher, ongkir, serta poin di server.
- [x] 🟢 **Pelacakan empat tahap.** Diterima → Disiapkan → Kurir/Siap Diambil → Selesai, dengan log notifikasi WhatsApp simulasi.
- [x] 🟢 **Loyalty wallet.** Saldo poin, jumlah voucher, dan kartu member berisi QR + barcode 1D.
- [x] 🟢 **Login OTP simulasi.** Permintaan dan verifikasi OTP berjalan dengan rate limit serta pesan galat yang jelas.
- [x] 🟢 **Kontrol data UU PDP.** Ekspor data member (JSON) dan anonimisasi tersedia dari akun pelanggan.
- [x] 🟢 **PWA.** Manifest, ikon, service worker Workbox, instalasi ke perangkat, dan cache API wilayah/cabang.
- [ ] 🔴 **Validasi ulang keranjang saat pindah cabang.** `handleSelectBranch` hanya mengganti cabang dan menampilkan toast; isi keranjang tidak divalidasi ulang terhadap stok cabang tujuan.
- [x] 🟢 **Countdown promo.** Halaman Promo menampilkan hitung mundur sungguhan dari `endsAt` kampanye (`PROMO_CAMPAIGN` di seed) dan berganti ke label periode berakhir saat lewat; periode dari backend belum ada.
- [ ] 🔴 **Seed member belum sesuai dokumen.** Dokumen menetapkan `Beta Tester` / `081274001122` / `FGJ-2026-8841` / 12.500 poin; seed masih `Ibu Sari Wulandari` / `FG-2026-88412`.
- [ ] ⚪ **Scan barcode kamera.** Baru berupa input manual; kamera native baru masuk Fase 4.

### 3.3 Modul B — Admin Cabang (PRD + Fase 1)

- [ ] 🔴 **Peran `branch_admin` terpisah.** UI hanya punya dua mode, `customer` dan `owner`; belum ada layar login/kerja khusus admin cabang.
- [x] 🟢 **Antrean pesanan terfilter per cabang.** Tab kasir hanya menampilkan pesanan milik cabang yang dipilih.
- [x] 🟢 **Progresi status 1-klik.** Tombol status memajukan pesanan dan mencatat pesan WhatsApp simulasi.
- [x] 🟢 **Kontrol stok cepat.** Sakelar tersedia/habis per produk per cabang dan tersimpan ke API.
- [x] 🟢 **Kontrol harga promo per cabang.** Harga promo dapat diubah dari dashboard dan memengaruhi katalog cabang.
- [x] 🟢 **Audio alert pesanan baru.** Chime dapat diaktifkan di antrean kasir.
- [ ] 🔴 **Isolasi cabang ditegakkan server.** Filter cabang saat ini hanya di klien; endpoint `/v1/admin/*` menerima `branchId` bebas dan tidak memeriksa klaim pengguna.

### 3.4 Modul C — Owner / HQ (PRD + Fase 1)

- [x] 🟢 **KPI grup.** Omzet online, total transaksi, member aktif, dan AOV ditampilkan dari agregasi server.
- [x] 🟢 **Komparasi cabang dan kota.** Grafik omzet per kota, tabel performa cabang, jumlah order, dan omzet per cabang.
- [ ] 🔴 **Metrik SLA per cabang.** Belum ada perhitungan rata-rata waktu penyiapan pesanan dalam menit.
- [ ] 🔴 **Early warning system.** Belum ada daftar otomatis cabang dengan stok menipis atau pesanan melewati SLA.
- [x] 🟢 **Audit trail.** Perubahan pesanan, stok, harga, voucher, dan sinkronisasi POS tercatat di `auditLogs`.
- [ ] 🔴 **Owner benar-benar read-only.** Mode `owner` masih memuat tab antrean kasir dengan tombol proses pesanan, bertentangan dengan aturan “NO CASHIER BUTTONS”.

### 3.5 Backend, API & Keamanan (Fase 2)

- [x] 🟢 **API `/v1` prototipe berjalan.** Health, bootstrap, auth OTP, wilayah, cabang, katalog cabang, order, admin status/stok/voucher, analytics, POS sync, ekspor, dan anonimisasi.
- [x] 🟢 **Harga dihitung ulang di server.** Harga klien diabaikan; stok divalidasi dan dikurangi di server.
- [x] 🟢 **Replay idempotensi dasar.** Permintaan dengan `Idempotency-Key` yang sama mengembalikan respons pertama.
- [x] 🟢 **Webhook POS HMAC-SHA256.** Signature, timestamp, dan proteksi replay diuji unit test.
- [x] 🟢 **Proteksi OTP dasar.** Maksimal 3 permintaan per nomor per 10 menit, kunci 5 menit setelah 5 percobaan salah, dan masking nomor.
- [x] 🟢 **Point ledger tercatat.** Mutasi poin online, redeem, dan penyesuaian tercatat dengan saldo setelah transaksi.
- [ ] 🔴 **JWT + RBAC + branch guard.** Token akses masih string HMAC simulasi; belum ada middleware `customer`/`branch_admin`/`owner`, belum ada klaim `assigned_branch_id`, dan belum ada blokir owner pada endpoint mutasi.
- [ ] 🔴 **Validasi runtime Zod.** Belum ada skema Zod pada payload API maupun form; validasi masih manual.
- [ ] 🔴 **Endpoint riwayat pesanan.** `GET /v1/orders` dan `GET /v1/admin/orders` belum ada.
- [ ] 🔴 **Kontrak endpoint belum seragam.** POS memakai `/v1/integration/pos-sync/inventory` (dokumen: `/stock`); analytics owner memakai `/v1/hq/analytics/summary` tanpa parameter `period` (dokumen: `/v1/owner/analytics/summary`).
- [ ] 🔴 **Jarak cabang Haversine.** `/v1/branches` mengurutkan `distanceKm` statis dari seed dan mengabaikan `lat`/`lng` pelanggan.
- [ ] 🔴 **Idempotensi siap produksi.** Cache hanya `Map` di memori, tanpa TTL 24 jam, tanpa persistensi, dan tanpa transaksi atomik.
- [ ] 🔴 **Safety stock buffer.** Buffer default 2 unit belum ada di tipe, katalog, maupun validasi stok.
- [ ] ⚪ **PostgreSQL 16 + 9 tabel inti.** Belum ada migrasi/skema SQL; data masih JSON lokal `.data/freshgroup-db.json`.
- [ ] ⚪ **Redis 7.** Rate limit dan idempotensi masih in-memory.
- [ ] ⚪ **Rate limit per IP.** Batas 10 permintaan OTP per IP per jam belum diterapkan.
- [ ] ⚪ **WhatsApp Business API.** Pengiriman OTP dan notifikasi status masih simulasi/log.
- [ ] ⚪ **Payment gateway QRIS/VA.** Midtrans/Xendit belum terhubung; status pembayaran masih simulasi.
- [ ] ⚪ **Omnichannel Point Earn.** `POST /v1/integration/pos-loyalty/earn` belum ada.

### 3.5b Backend Fase 2 Baru (`backend/`)

Blok ini mengukur aplikasi NestJS baru, terpisah dari 77 item legacy di atas. Database target adalah PostgreSQL Azure; connection string dan `JWT_SECRET` berada di `backend/.env` (di luar repo).

- [x] 🟢 **Scaffold NestJS 12 ESM + gate kualitas.** `strict` + `noUncheckedIndexedAccess`, ESLint, Prettier, `nest build`; env tervalidasi Zod.
- [x] 🟢 **Skema PostgreSQL 9 tabel inti.** Migrasi `backend/db/migrations/001_init.sql` dengan constraint integritas, index, sequence nomor invoice, dan tabel infrastruktur `schema_migrations`.
- [x] 🟢 **Seed backend 9 cabang & 4 peran.** 9 cabang aktif (Jambi ×4, Palembang ×4, Tangerang ×1), 52 produk katalog + 3 SKU Tebus Murah, voucher, promosi, dan 4 akun peran (`customer`, `branch_admin`, `hq_admin`, `courier`) dengan kredensial terpisah (`user_credentials`).
- [x] 🟢 **Global JWT + RBAC (`JwtAuthGuard` + `RolesGuard`).** Autentikasi password + JWT (`POST /v1/auth/check-account`, `register`, `login`) dan pembatasan peran lintas modul `account`, `orders`, `cart`, `admin`, `courier`, dan `hq`. Login pelanggan (`/login`) dikunci khusus **Nomor WhatsApp + Kata Sandi** (tanpa input Kode Member `FG-...`, plus konfirmasi kata sandi pada pendaftaran baru); login staf (`/cms/login`) menerima **ID Staf** (`FGH-...`/`FGA-...`/`FGC-...`) atau Nomor WhatsApp.
- [x] 🟢 **Modul Katalog & Storefront (`CatalogModule`).** Endpoint publik `/v1/branches`, `/v1/banners`, `/v1/storefront-settings`, `/v1/branches/:branchId/products`, `/v1/branches/:branchId/promotions`, `/v1/catalog`, `/v1/products/:slug`, dan `/v1/promotions`.
- [x] 🟢 **Modul Akun & Loyalitas (`AccountModule`).** Profil (`/v1/me`), ubah sandi, CRUD alamat, voucher member, poin & penukaran, klaim misi, struk toko (`/v1/receipts`), dan daftar belanja rutin (`/v1/me/routine-items`).
- [x] 🟢 **Modul Operasional (`AdminModule`, `CourierModule`, `HqModule`).** Antrean & status pesanan admin cabang, inventori cabang, penugasan kurir, status buka/tutup cabang, ekspor CSV harian/omzet, antrean kurir, serta CMS HQ (cabang, produk, banner, promo, tebus murah, voucher, pengaturan storefront).
- [x] 🟢 **Order atomik, idempotensi, & aksi pasca-order.** `POST /v1/orders`, `GET /v1/orders`, `POST /v1/orders/:id/simulate-pay`, `cancel`, dan `review`.
- [ ] ⚪ **Redis 7.** Rate limit, cache stok, dan TTL idempotensi 24 jam belum ada.
- [ ] ⚪ **Payment gateway & notifikasi WhatsApp.** Pembayaran masih `simulate-pay`; pengiriman WhatsApp Business API nyata belum ada.
- [ ] ⚪ **Adapter POS (`IPosAdapter`).** `StandaloneDashboardAdapter` dan `CustomPosRestAdapter` belum ada.
- [x] 🟢 **Integrasi `web/` ke API.** Login WhatsApp + kata sandi (JWT), checkout dengan `Idempotency-Key`, dan layar Pesanan memakai endpoint backend; sesi JWT disimpan di localStorage dan CORS mengizinkan origin SWA serta localhost dev.
- [x] 🟢 **Katalog UI dan nama produk.** `web/src/data/product-catalog.ts` memuat 52 produk dari master dalam tujuh kategori; Beranda, Belanja, Pencarian, dan panel operasional memakai label kategori serta nama produk yang sama. Label ringkas UI: Sembako, Makanan, Susu & Minum, Buah Segar, Sayuran, Perawatan Diri, dan Rumah Tangga. Barcode tidak disediakan; SKU dipakai untuk pencarian kode manual. Nilai stok awal bukan stok POS dan tidak boleh diunggah tanpa verifikasi.
- [x] 🟢 **Tampilan Akun ringkas.** Kartu cabang aktif dihapus dari halaman Akun; pemilihan cabang tetap tersedia lewat header aplikasi. Header Akun tetap di atas saat halaman digulir dengan warna hijau brand; latar bagian atas konten meneruskan gradasi hijau Beranda yang memudar. Diverifikasi pada 390 px dan 1280 px.
- [x] 🟢 **Deploy Azure + migrasi saat boot.** SWA melayani `web/dist` dan App Service F1 `FreshGroup` menjalankan API lewat GitHub Actions; paket deploy menyertakan `backend/db` dan `main.ts` menerapkan migrasi yang belum tercatat sebelum listen, jadi skema baru ikut ter-deploy tanpa akses mesin developer. Health dan endpoint auth/orders/cart dapat diakses publik. Connection string dan `JWT_SECRET` tetap di `backend/.env` dan App settings, di luar repo.

### 3.6 Integrasi Custom POS (Fase 3)

- [ ] ⚪ **Interface `IPosAdapter` + `POS_ADAPTER_MODE`.** Belum ada lapisan adapter yang dapat diganti lewat konfigurasi.
- [ ] ⚪ **`CustomPosRestAdapter` outbound.** Pesanan online belum dikirim ke antrean kasir Custom POS.
- [ ] ⚪ **Sinkronisasi terjadwal 1–5 menit.** Webhook stok baru dipicu manual/simulasi dari dashboard.
- [ ] ⚪ **Opsi staging table.** Tabel perantara `ext_app_stock_feed` dan `ext_app_incoming_orders` belum ada.
- [ ] ⚪ **Point earn dari kasir fisik.** Pemindaian member di POS belum menambah poin ke aplikasi.
- [ ] ⚪ **Switch produksi & rollback adapter.** Belum ada prosedur/konfigurasi per cabang untuk berpindah adapter.

### 3.7 Native & Rollout (Fase 4)

- [ ] ⚪ **Aplikasi React Native / Expo.** Belum ada proyek native; saat ini hanya PWA.
- [ ] ⚪ **Kamera native untuk scan barcode.**
- [ ] ⚪ **Push notification FCM/APNs.**
- [ ] ⚪ **Build `.aab` dan `.ipa`.**
- [ ] ⚪ **Deployment live Vercel/Netlify.** Tidak ada bukti konfigurasi deployment di repo.
- [ ] ⚪ **Pelatihan kasir dan rollout cabang.**

### 3.8 Design System

- [x] 🟢 **Satu dokumen desain kanonik.** `DESIGN.md` menggantikan dokumen 02 dan mockup Stitch.
- [x] 🟢 **Palet terkendali.** Hijau `fresh`, oranye `brand`, merah `promo`, netral hangat `stone`; tidak ada slate/amber/rose/emerald.
- [x] 🟢 **Tipografi terkendali.** Plus Jakarta Sans + JetBrains Mono, bobot maksimal 700 hanya untuk judul hero dan total pembayaran, angka memakai `tabular-nums`.
- [x] 🟢 **Tanpa emoji di UI.** Ikon memakai `lucide-react`.
- [x] 🟢 **Responsif dan aksesibel.** Mobile-first, safe-area, focus ring, dan `prefers-reduced-motion`.
- [x] 🟢 **Token selaras CSS.** Token `@theme` di `legacy/src/index.css` sesuai tabel `DESIGN.md`.
- [ ] 🔴 **Stroke ikon 1.75 konsisten.** Aturan desain meminta `strokeWidth={1.75}`, tetapi baru satu ikon yang eksplisit; mayoritas masih memakai default 2.

### 3.9 Quality Gates

- [x] 🟢 **Type check.** `npm run lint` (`tsc --noEmit`) lulus.
- [x] 🟢 **Unit test.** 8 test lulus: pricing, Tebus Murah, voucher regional, status order, analitik, HMAC/replay, dan rate limit OTP.
- [x] 🟢 **Production build.** `npm run build` menghasilkan `dist/`.
- [ ] 🔴 **Konfigurasi TypeScript ketat.** `web/` sudah memakai `strict` + `noUncheckedIndexedAccess` + `noUnused*`, ESLint (larangan `any`/`alert`), Prettier, dan Zod pada form; `legacy/` masih memakai konfigurasi longgar tanpa lint/format sampai dimigrasikan.

---

## 4. Prioritas Perbaikan (P0)

1. **Pisahkan peran dan tegakkan otorisasi.** Tambahkan `branch_admin`, klaim `assigned_branch_id`, middleware JWT/RBAC, dan blokir owner dari endpoint mutasi.
2. **Samakan seed prototipe legacy dengan dokumen.** PoC `web/` dan backend sudah memakai `Beta Tester` / `FGJ-2026-8841` / 12.500 poin; `legacy/` belum.
3. **Tutup celah stok.** Backend sudah menerapkan safety stock dan PoC `web/` mengunci cabang selama keranjang berisi; validasi ulang stok saat pindah cabang masih perlu disamakan di `legacy/`.
4. **Aktifkan validasi runtime.** Zod dan `strict` sudah aktif di `web/` dan `backend/`; `legacy/` masih memakai validasi manual dan konfigurasi longgar.
5. **Lengkapi kontrak API.** `GET /v1/orders` dan keranjang akun sudah ada; yang belum: `GET /v1/admin/orders`, `/v1/owner/analytics/summary?period`, katalog, `/v1/integration/pos-sync/stock`, dan `/v1/integration/pos-loyalty/earn`.
6. **Ganti fondasi data.** PostgreSQL sudah menggantikan JSON di `backend/`; Redis 7 untuk idempotensi 24 jam, rate limit terpusat, dan cache stok belum ada.

## 5. Prioritas Berikutnya (P1)

- Integrasi WhatsApp Business API dan payment gateway QRIS/VA.
- `IPosAdapter` + `CustomPosRestAdapter` dengan sinkronisasi stok dan injeksi pesanan.
- Metrik SLA, early warning stok kritis, dan tampilan owner yang benar-benar read-only.
- Integrasi kamera native, push notification, dan build toko aplikasi.

---

## 6. Cara Memperbarui Dokumen Ini

1. Ubah checkbox dan penanda hanya setelah diverifikasi di kode atau lewat test.
2. Jalankan `npm run lint`, `npx tsx --test legacy/src/utils/commerce.test.ts`, dan `npm run build`.
3. Perbarui tabel ringkasan pada bagian 2 agar jumlahnya tetap konsisten.
