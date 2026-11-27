# STATUS IMPLEMENTASI & RENCANA KERJA
## Fresh Group Omnichannel Platform

> Terakhir diperbarui: **21 November 2026**
> Dasar analisis: `docs/00`–`docs/06`, `DESIGN.md`, `README.md`, `legacy/server.ts`, `legacy/src/**`, `backend/**`, dan hasil `npm run lint`, unit test, `npm run test:api`, serta `npm run build`/`build:api`.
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

Kesimpulan singkat: prototipe PWA untuk pitching sudah kuat di alur pelanggan dan dashboard operasional. Backend Fase 2 menyediakan PostgreSQL nyata, validasi Zod, auth OTP, JWT pelanggan, checkout atomik, dan riwayat pesanan; PoC `web/` sudah memakai API tersebut untuk login, checkout, dan riwayat. Yang belum siap produksi adalah pengiriman OTP WhatsApp nyata, RBAC `branch_admin`/`owner`, Redis, integrasi POS dua arah, dan payment gateway.

> **Catatan 21 November 2026:** PoC UI `web/` (arah A · Clean Commerce, Vite + React + TypeScript) telah menyelesaikan enam layar pelanggan — Beranda, Belanja (termasuk daftar rutin), Promo, Pesanan, Akun, dan Checkout — serta terverifikasi pada 390 px dan 1280 px. Mode demo tiga peran menambahkan **Admin cabang** (terisolasi satu cabang, toggle stok yang memengaruhi katalog pelanggan, antrean kosong karena API pesanan belum ada) dan **Owner HQ** (read-only, tanpa tombol kasir, omzet/SLA ditandai belum tersedia). Quality gate `web/` kini ketat: `strict` + `noUncheckedIndexedAccess` + `noUnused*`, ESLint (larangan `any`/`alert`), Prettier, dan Zod pada form daftar rutin; `vercel.json` serta workflow Azure Static Web Apps menyiapkan deploy statis. Item bernomor di bawah tetap mengukur prototipe `legacy/`; status PoC baru dirujuk dari `README.md` dan `DESIGN.md`.
>
> **Backend Fase 2 juga dimulai 21 November 2026 tanpa Docker:** scaffold NestJS 12 ESM, migrasi PostgreSQL 9 tabel + seed, `GET /v1/health`, dan `POST /v1/orders` atomik (JWT `customer`, Zod, `Idempotency-Key` unik di database, safety stock, ledger poin). Per 22 November 2026 ditambah auth OTP PostgreSQL (HMAC, TTL 5 menit, rate limit 3/nomor/10 menit dan 10/IP/jam), `GET /v1/orders`, CORS untuk SWA, serta seed produk yang dipakai katalog `web/`. 59 test lolos (auth, pricing, orders, riwayat, keranjang akun). Statusnya dirinci di §3.5b dan **tidak** dihitung dalam angka 77 item legacy.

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
- [x] 🟢 **Seed resmi backend.** 4 cabang nyata, member Beta Tester 12.500 poin, 11 produk (termasuk gula, ayam, sayur untuk katalog web), 2 voucher; idempoten dan tidak menimpa saldo poin.
- [x] 🟢 **`POST /v1/orders` atomik.** Harga/ongkir/voucher/poin dihitung ulang, stok dikunci `FOR UPDATE`, pengurangan stok, voucher, ledger, dan poin dalam satu transaksi.
- [x] 🟢 **JWT pelanggan + Zod + idempotensi database.** Guard peran `customer`, payload Zod, `Idempotency-Key` UUID v4 dengan replay 200 dan konflik 409.
- [x] 🟢 **Safety stock & poin konsisten.** Stok efektif = `stock_qty - buffer`; mutasi redeem/earn tercatat berurutan dengan `balance_after` yang tidak negatif.
- [x] 🟢 **OTP PostgreSQL + rate limit.** `POST /v1/auth/request-otp` dan `POST /v1/auth/verify-otp` menyimpan kode sebagai HMAC-SHA256, TTL 5 menit, maksimal 3 permintaan per nomor per 10 menit dan 10 per IP per jam, kunci 5 menit setelah 5 percobaan salah. Pengiriman WhatsApp masih simulasi: kode dikembalikan di respons dan dicatat log dengan nomor disamarkan.
- [ ] ⚪ **Redis 7.** Rate limit, cache stok, dan TTL idempotensi 24 jam belum ada; rate limit OTP saat ini memakai hitungan di PostgreSQL dan idempotensi permanen (lebih ketat, tetapi tanpa pembersihan).
- [x] 🟢 **`GET /v1/orders`.** Riwayat pesanan pelanggan dengan nama cabang dan item, `limit` 1–50; endpoint admin/owner (`PATCH` status/stok, analytics read-only) tetap belum ada.
- [x] 🟢 **Keranjang akun `GET`/`PUT /v1/cart`.** Migrasi `003_cart.sql` (`member_cart_items`, PK member+produk, qty 1–99, cascade saat member dihapus). `PUT` mengganti seluruh isi dalam satu transaksi, menolak produk tak dikenal (`PRODUCT_NOT_FOUND`), dan mengembalikan `{ items, updated_at }`; 13 test baru (schema + integrasi PGlite) membuat total 59 test lulus. Migrasi `db/migrations` kini dijalankan otomatis saat API boot (advisory lock, non-fatal bila gagal) dan paket deploy menyertakan `backend/db`, sehingga App Service tidak bergantung pada langkah manual; CLI `npm run db:migrate` tetap tersedia.
- [x] 🟢 **Web wajib masuk + keranjang tanpa localStorage.** Tanpa sesi, `web/` hanya menampilkan gerbang OTP (`LoginGate`) tanpa header/nav/konten. Setelah masuk, `GET /v1/cart` memuat keranjang akun dan setiap perubahan dikirim `PUT /v1/cart` (debounce 600 ms); `localStorage` hanya menyimpan sesi (`fresh-group.session.v1`), tidak pernah isi keranjang. Terverifikasi di 390 px dan 1280 px: tambah produk menulis baris DB, muat ulang/login ulang memuat isi yang sama, keluar mengosongkan tampilan. Semua permintaan API kini berbatas waktu 12 detik (`AbortController`, `TIMEOUT`/`NETWORK_ERROR`), dan splash memunculkan tombol **Muat ulang halaman** setelah 15 detik — diuji dengan server API yang tidak pernah menjawab: splash berhenti sekitar detik ke-13 (12 detik timeout + muat halaman) dengan toast "Keranjang akun belum bisa dimuat dari server.", bukan spinner tanpa akhir.
- [ ] ⚪ **Payment gateway & notifikasi WhatsApp.** Status pembayaran masih `pending`; tidak ada klaim pembayaran berhasil.
- [ ] ⚪ **Adapter POS (`IPosAdapter`).** `StandaloneDashboardAdapter` dan mode adapter belum ada.
- [x] 🟢 **Integrasi PoC `web/` ke API.** Login OTP, checkout dengan `Idempotency-Key`, dan layar Pesanan memakai endpoint backend; sesi JWT disimpan di localStorage dan CORS mengizinkan origin SWA serta `localhost:5173`.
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
2. **Samakan seed dengan dokumen.** Ganti member demo menjadi `Beta Tester` / `081274001122` / `FGJ-2026-8841` / 12.500 poin.
3. **Tutup celah stok.** Implementasikan safety stock buffer dan validasi ulang keranjang saat pindah cabang.
4. **Aktifkan validasi runtime.** Zod untuk semua payload API dan form, lalu nyalakan `strict` + `noUncheckedIndexedAccess`.
5. **Lengkapi kontrak API.** `GET /v1/orders`, `GET /v1/admin/orders`, `/v1/owner/analytics/summary?period`, `/v1/integration/pos-sync/stock`, dan `/v1/integration/pos-loyalty/earn`.
6. **Ganti fondasi data.** PostgreSQL 16 + Redis 7 untuk transaksi atomik, idempotensi 24 jam, rate limit, dan audit poin.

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
