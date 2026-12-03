# STATUS IMPLEMENTASI & RENCANA KERJA
## Fresh Group Omnichannel Platform

> Terakhir diperbarui: **3 Desember 2026**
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

> **Catatan 21 November–3 Desember 2026:** PoC UI `web/` (arah A · Clean Commerce, Vite + React + TypeScript) memiliki enam layar pelanggan — Beranda, Belanja (termasuk daftar rutin), Promo, Pesanan, Akun, dan Checkout — serta gerbang **Pilih lokasi** sebelum katalog dan cabang terkunci selama keranjang berisi. Katalog lokal terbaru memuat 52 produk dalam tujuh kategori resmi; nama/kategori mengikuti master yang diberikan, sementara barcode tidak tersedia dan pencarian manual memakai SKU. Header Akun lengket mempertahankan hijau solid; latar di bawahnya kini memudar dengan gradasi hijau seperti Beranda. Mode tiga peran tetap PoC: Admin cabang mengubah ketersediaan lokal tetapi antrean belum tersambung; Owner tanpa tombol kasir dan metrik omzet/SLA belum tersedia. Katalog web dan salinan seed backend belum di-deploy/diterapkan ke Azure. Quality gate `web/` memakai `strict` + `noUncheckedIndexedAccess` + `noUnused*`, ESLint, Prettier, dan Zod pada form. Item bernomor di bawah tetap mengukur legacy; status PoC baru dirujuk dari `README.md` dan `DESIGN.md`.
>
> **Backend Fase 2 juga berjalan tanpa Docker:** NestJS 12 ESM, migrasi PostgreSQL 9 tabel + seed, `GET /v1/health`, order atomik, OTP PostgreSQL, riwayat, dan keranjang akun. Sumber seed memuat 52 produk katalog/7 kategori ditambah 3 SKU Tebus Murah; endpoint katalog belum dibuat dan perubahan seed belum diterapkan ke Azure. Stok awal seed bukan angka POS terverifikasi. 59 test API lulus pada 3 Desember 2026. Statusnya dirinci di §3.5b dan **tidak** dihitung dalam angka 77 item legacy.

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
- [x] 🟢 **Seed backend.** 4 cabang, member Beta Tester 12.500 poin, 52 produk katalog dalam 7 kategori ditambah 3 SKU Tebus Murah, dan 2 voucher. Data produk didefinisikan di `backend/src/database/product-catalog.ts`; seed idempoten untuk metadata. SKU katalog baru memakai stok awal master sebagai baseline per cabang, sementara ID produk lama mempertahankan override stoknya. Nilai tersebut belum diverifikasi POS dan seed katalog terbaru belum dijalankan pada Azure.
- [x] 🟢 **`POST /v1/orders` atomik.** Harga/ongkir/voucher/poin dihitung ulang, stok dikunci `FOR UPDATE`, pengurangan stok, voucher, ledger, dan poin dalam satu transaksi.
- [x] 🟢 **JWT pelanggan + Zod + idempotensi database.** Guard peran `customer`, payload Zod, `Idempotency-Key` UUID v4 dengan replay 200 dan konflik 409.
- [x] 🟢 **Safety stock & poin konsisten.** Stok efektif = `stock_qty - buffer`; mutasi redeem/earn tercatat berurutan dengan `balance_after` yang tidak negatif.
- [x] 🟢 **OTP PostgreSQL + rate limit.** `POST /v1/auth/request-otp` dan `POST /v1/auth/verify-otp` menyimpan kode sebagai HMAC-SHA256, TTL 5 menit, maksimal 3 permintaan per nomor per 10 menit dan 10 per IP per jam, kunci 5 menit setelah 5 percobaan salah. Pengiriman WhatsApp masih simulasi: kode dikembalikan di respons dan dicatat log dengan nomor disamarkan.
- [ ] ⚪ **Redis 7.** Rate limit, cache stok, dan TTL idempotensi 24 jam belum ada; rate limit OTP saat ini memakai hitungan di PostgreSQL dan idempotensi permanen (lebih ketat, tetapi tanpa pembersihan).
- [x] 🟢 **`GET /v1/orders`.** Riwayat pesanan pelanggan dengan nama cabang dan item, `limit` 1–50; endpoint admin/owner (`PATCH` status/stok, analytics read-only) tetap belum ada.
- [x] 🟢 **Keranjang akun `GET`/`PUT /v1/cart`.** Migrasi `003_cart.sql` (`member_cart_items`, PK member+produk, qty 1–99, cascade saat member dihapus). `PUT` mengganti seluruh isi dalam satu transaksi, menolak produk tak dikenal (`PRODUCT_NOT_FOUND`), dan mengembalikan `{ items, updated_at }`; 13 test baru (schema + integrasi PGlite) membuat total 59 test lulus. Migrasi `db/migrations` kini dijalankan otomatis saat API boot (advisory lock, non-fatal bila gagal) dan paket deploy menyertakan `backend/db`, sehingga App Service tidak bergantung pada langkah manual; CLI `npm run db:migrate` tetap tersedia.
- [x] 🟢 **Web wajib masuk + keranjang tanpa localStorage.** Tanpa sesi, `web/` hanya menampilkan gerbang OTP (`LoginGate`) tanpa header/nav/konten. Setelah masuk, `GET /v1/cart` memuat keranjang akun dan setiap perubahan dikirim `PUT /v1/cart` (debounce 600 ms); `localStorage` hanya menyimpan sesi (`fresh-group.session.v1`), tidak pernah isi keranjang. Terverifikasi di 390 px dan 1280 px: tambah produk menulis baris DB, muat ulang/login ulang memuat isi yang sama, keluar mengosongkan tampilan. Semua permintaan API kini berbatas waktu 12 detik (`AbortController`, `TIMEOUT`/`NETWORK_ERROR`), dan splash memunculkan tombol **Muat ulang halaman** setelah 15 detik — diuji dengan server API yang tidak pernah menjawab: splash berhenti sekitar detik ke-13 (12 detik timeout + muat halaman) dengan toast "Keranjang akun belum bisa dimuat dari server.", bukan spinner tanpa akhir.
- [x] 🟢 **Header Beranda + pencarian lengket progresif.** Baris konteks hijau: pemilih cabang (subteks `Antar ke Alamat`/`Ambil di Toko · kota`, desktop menambah `· Buka jam` `tabular-nums`) dan tiga aksi 40 px — ScanBarcode, Favorit, Notifikasi. Pencarian oval putih `rounded-full` selebar kontainer di kaki header (satu-satunya kotak pencarian di puncak halaman; Enter membuka katalog). Saat digulir, bilah `fixed` full-bleed muncul dengan opasitas terhubung scroll (0 di puncak, `pointer-events-none`+`inert`; naik proporsional; penuh saat tepi bawah pencarian utama menyentuh atas layar), berisi pencarian oval tersinkron dua arah dengan state katalog dan tombol keranjang ringkas berbadge `tabular-nums`; `prefers-reduced-motion` memakai snap 0/1. Diuji di 390 px dan 1280 px: opasitas 0/0,59/1, tepi pencarian–kartu member–hero sejajar (16/374 dan 56,5/1208,5), pencarian dari bilah lengket membuka katalog berfilter, dan checkout tetap tanpa overlay.
- [x] 🟢 **Gerbang lokasi sebelum katalog + cabang terkunci selama keranjang berisi.** Setelah masuk, perangkat tanpa pilihan cabang melihat kartu **Pilih lokasi** (`LocationGate`: segmented Antar/Ambil, chip kota, kartu cabang, CTA "Mulai belanja di {cabang}") sebelum harga/stok tampil; pilihan disimpan di `fresh-group.branch.v1` sehingga tidak muncul tiap muat. Jika keranjang akun masih berisi item, CTA diganti konfirmasi **Kosongkan & mulai** agar harga antar cabang tidak tercampur. Saat keranjang > 0, ikon chevron header berganti `Lock`, kartu cabang lain di sheet `disabled`, dan satu-satunya jalan pindah adalah **Kosongkan keranjang & ganti cabang** (konfirmasi dua langkah, `setCart({})` juga mengosongkan keranjang akun); Checkout menampilkan cabang sebagai baris statis berikon `Lock` tanpa aksi ganti. Terverifikasi di 390 px dan 1280 px: gate kosong/berisi, pindah cabang saat kosong, penolakan pindah saat locked, kosongkan + pindah, dan baris checkout terkunci.
- [x] 🟢 **Saran cabang terdekat berizin (geolokasi).** Panel `loc-geo` di gerbang lokasi punya satu tombol **Gunakan lokasi terdekat**; izin browser baru diminta saat tombol ditekan, bukan otomatis. `geo.ts` menghitung jarak haversine dari koordinat perkiraan cabang (`Branch.lat/lng` di seed), mengurutkan cabang, dan memilih yang terdekat — kartu terpilih otomatis, kota ikut pindah, pill **Terdekat**, meta `±x,x km dari lokasi kamu` (id-ID, awalan `±` karena titik perkiraan). Penolakan/tidak didukung/timeout menampilkan catatan di panel, menghapus jarak contoh, dan pemilihan manual tetap jalan; tombol berubah **Perbarui lokasi** (`maximumAge: 0`) agar posisi tidak basi. Tidak ada koordinat yang disimpan atau dikirim ke server. Terverifikasi headless: Jambi → One Mayang ±3,0 km, Palembang → Ulu Palembang ±0,5 km, izin ditolak → catatan + fallback manual.
- [ ] ⚪ **Payment gateway & notifikasi WhatsApp.** Status pembayaran masih `pending`; tidak ada klaim pembayaran berhasil.
- [ ] ⚪ **Adapter POS (`IPosAdapter`).** `StandaloneDashboardAdapter` dan mode adapter belum ada.
- [x] 🟢 **Integrasi PoC `web/` ke API.** Login OTP, checkout dengan `Idempotency-Key`, dan layar Pesanan memakai endpoint backend; sesi JWT disimpan di localStorage dan CORS mengizinkan origin SWA serta `localhost:5173`.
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
