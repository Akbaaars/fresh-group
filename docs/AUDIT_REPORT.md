# Laporan Audit UI/UX & Navigasi — Fresh Swalayan

Dokumen ini mencatat seluruh temuan audit statis, kepatuhan spesifikasi, navigasi, alur autentikasi/cara belanja, serta pengujian pemesanan end-to-end (E2E) lintas peran untuk proyek Fresh Group.

## Ringkasan Metadata Audit

- **Tanggal Mulai:** 2026-12-17
- **Cakupan:** `web/`, `backend/`, dokumen kanonik (`AGENTS.md`, `DESIGN.md`, `docs/`)
- **Status:** Fase 1 selesai (persiapan tooling & dokumen laporan); menunggu eksekusi Fase 2.

---

## (A) Audit Statis & Kepatuhan Markdown

Pemeriksaan kepatuhan kode terhadap `AGENTS.md`, `DESIGN.md`, token palet brand, responsivitas (390 px / 1280 px), aksesibilitas, strict TypeScript, serta kualitas anti-slop.

| ID | Prioritas (P0/P1/P2) | Fase | Layar/Alur | Lokasi (file:line atau URL) | Masalah & Bukti | Rekomendasi Perbaikan | Status |
| --- | --- | --- | --- | --- | --- | --- | --- |
| _Belum ada temuan_ | - | - | - | - | - | - | - |

---

## (B) Audit Auth & Cara Belanja

Pemeriksaan alur gerbang pilih lokasi/cabang, login/registrasi/tamu, penguncian cabang saat keranjang berisi, dan halaman panduan Cara Belanja pada viewport **Mobile `390×844`** dan **Desktop `1280×800`** (server lokal `http://localhost:3000/` dengan proxy `/v1` ke API staging Azure yang aktif).

**Ringkasan Kondisi Lingkungan & Kesehatan Runtime:**
- **Console JS:** 0 uncaught error & 0 warning pada seluruh alur normal (hanya 1 error network `401` yang memang diharapkan saat uji kata sandi salah pada `POST /v1/auth/login`).
- **Horizontal Overflow (`scrollWidth > innerWidth`):** `false` (lolos) di seluruh layar yang diuji pada `390×844` dan `1280×800`.
- **Alur Positif Terverifikasi:** Validasi nomor kosong/tidak valid, dialog `"Nomor Anda belum terdaftar"`, pendaftaran member baru (`081299887766` → `FGJ-2026-0014`, saldo awal `0` poin, tier `Fresh Silver`), proteksi tombol Back browser setelah logout (`/login` tidak membocorkan `/akun`), login member existing (`081274001122`), ketahanan sesi saat hard reload (`F5`, tidak kedip ke `/login`), gerbang otomatis `+ Keranjang` → `Cara Belanja` pada sesi baru (`shoppingMethodConfirmed === false`), pencarian gerai (`Jatiuwung`), filter kota (`Palembang`), serta auto-add produk tertunda ke keranjang (`1 barang`, `GET /v1/branches/:branchId/products` & `PUT /v1/cart` `200 OK`).

**Path Screenshot Bukti (direktori `.playwright-mcp/`):**
- `fase3-01-login-mobile-empty.png` — Validasi nomor kosong di `/login` (`390×844`)
- `fase3-02-unregistered-dialog.png` — Dialog `"Nomor Anda belum terdaftar"` (`390×844`)
- `fase3-03-register-form.png` — Form `"Pendaftaran Member"` (`390×844`)
- `fase3-04-beranda-after-register-mobile.png` — Beranda & `WelcomeGuideSheet` pasca registrasi (`390×844`)
- `fase3-05-akun-new-member.png` — Tab `Akun` member baru `FGJ-2026-0014` (`390×844`)
- `fase3-06-after-hard-reload.png` — Beranda member existing pasca hard reload (`390×844`)
- `fase3-07-branch-switch-with-cart.png` — `Cara Belanja` dibuka saat keranjang berisi 5 barang (`390×844`)
- `fase3-08-cara-belanja-ambil-di-toko.png` — Tab `Ambil di Toko` menampilkan 9 gerai aktif (`390×844`)
- `fase3-09-branch-conflict-dialog.png` — Pindah cabang dari `Fresh One Mayang` ke `Fresh Sekip` tanpa dialog konflik saat keranjang berisi 5 barang (`390×844`)
- `fase3-10-cara-belanja-gate-pending.png` — Gerbang `Cara Belanja` otomatis saat klik `+ Keranjang` sesi baru (`390×844`)
- `fase3-11-after-branch-confirm-autoadd.png` — Beranda pasca konfirmasi gerai (`Fresh Ulu Palembang`) dengan produk tertunda otomatis masuk keranjang (`1 barang`) (`390×844`)
- `fase3-12-beranda-desktop.png`, `fase3-13-cara-belanja-desktop.png`, `fase3-14-login-desktop.png` — Verifikasi viewport Desktop `1280×800`

| ID | Prioritas (P0/P1/P2) | Fase | Layar/Alur | Lokasi (file:line atau URL) | Masalah & Bukti | Rekomendasi Perbaikan | Status |
| --- | --- | --- | --- | --- | --- | --- | --- |
| B-01 | P0 | Fase 3 | Pindah Gerai (`CaraBelanjaScreen`) saat keranjang berisi | `web/src/App.tsx:1416-1435`, `web/src/App.tsx:2066`, `web/src/features/branch-selector/CaraBelanjaScreen.tsx:541` | Saat akun `081274001122` memiliki **5 barang** di keranjang (`Fresh One Mayang`, Jambi) dan header menyatakan `"cabang terkunci selama keranjang berisi"`, klik `"Pilih langsung gerai Fresh Sekip"` (Palembang) **langsung mengganti cabang aktif tanpa menampilkan `BranchSwitchConflictDialog`** (bukti: `fase3-09-branch-conflict-dialog.png`, `fresh-group.branch.v1` berubah ke `22222222-2222-4222-8222-222222222207` dan memicu `PUT /v1/cart => 200`). Penyebab: `confirmCaraBelanja` hanya membuka dialog jika `validation.hasConflicts === true`, padahal aturan bisnis mengunci cabang selama keranjang berisi (dan harga/ongkir antar kota berbeda: Rp 75.000 vs Rp 85.000). | Selalu tampilkan konfirmasi/blokir perpindahan cabang saat `cartCount > 0` dan `next.id !== selectedBranch.id` (atau kunci tombol pindah cabang + tampilkan banner peringatan sebelum mengosongkan/menyesuaikan keranjang), sesuai `AGENTS.md` dan `aria-label` header. | FIXED |
| B-02 | P1 | Fase 3 | Alur Daftar & Login (`/login`) | `backend/src/auth/auth.controller.ts:27-58`, `http://localhost:3000/login` | Skenario uji/ekspektasi alur member mencakup **OTP 6 digit via WhatsApp (`[OtpService]`)** dan **login dengan Kode Member (`FGJ-2026-8841`)**, namun implementasi aktif memakai **kata sandi + JWT** (`/v1/auth/check-account`, `/v1/auth/register`, `/v1/auth/login`) dan menolak input `FGJ-2026-8841` dengan error `"Masukkan nomor WhatsApp yang valid"`. | Selaraskan spesifikasi produk & UI: jika auth memang dikunci ke password + JWT (seperti tercatat di `AGENTS.md`), tambahkan dukungan login menggunakan Kode Member di `check-account`/`login` atau dokumentasikan secara eksplisit bahwa login khusus nomor WhatsApp. | FIXED (Keputusan 1A — Spec Disinkronkan) |
| B-03 | P1 | Fase 3 | Alur Keluar (Logout) di `/akun` | `http://localhost:3000/akun` (region `Sesi akun` → tombol `Keluar`) | Mengetuk tombol `"Keluar"` langsung menghapus `auth_token` dan mengarahkan ke `/login` **tanpa dialog konfirmasi**. Risiko pengguna keluar tidak sengaja (berbeda dengan tombol `"Ganti nomor"` di `/login` yang sudah memiliki modal konfirmasi `"Ganti nomor WhatsApp"`). | Tambahkan dialog konfirmasi sebelum menjalankan logout agar konsisten dengan pola konfirmasi destruktif lain di aplikasi. | FIXED |
| B-04 | P1 | Fase 3 | Deteksi Lokasi di `CaraBelanjaScreen` | `web/src/features/branch-selector/CaraBelanjaScreen.tsx`, `http://localhost:3000/` (dialog `Cara Belanja`) | Di dalam layar penuh `Cara Belanja` (tab `Ambil di Toko`), **tidak tersedia tombol deteksi lokasi (GPS/lokasi terdekat)** maupun peta interaktif (catatan: ketiadaan peta interaktif sesuai constraint `AGENTS.md`, namun tombol saran lokasi terdekat berizin belum tersedia di `CaraBelanjaScreen`). | Tambahkan tombol opsional `"Gunakan lokasi terdekat"` berizin browser eksplisit di tab `Ambil di Toko` agar pengguna tidak perlu menyaring 9 gerai secara manual. | FIXED |
| B-05 | P2 | Fase 3 | Hydrate & Request API Duplikat pasca Login/Register | `http://localhost:3000/` (Network log req #74–#91, #98–#99, #127–#128, #249–#266, #404–#421) | Setelah login/register atau hard reload, seluruh endpoint awal (`/v1/branches`, `/v1/me`, `/v1/me/addresses`, `/v1/me/vouchers`, `/v1/me/points`, `/v1/orders`, `/v1/receipts`, `/v1/cart`, `/v1/storefront-settings`, `/v1/banners`) dipanggil **2 kali identik berturut-turut** (diduga efek `StrictMode` dev atau inisialisasi ganda di `MemberStore`). | Evaluasi deduplikasi fetch (in-flight cache / abort controller / TanStack Query atau guard inisialisasi di `MemberStore`) agar beban API produksi tidak berlipat ganda. | Ditutup (Normal Dev StrictMode) |
| B-06 | P2 | Fase 3 | UX & Copy di `CaraBelanjaScreen` (`Ambil di Toko` & `Pesan Antar` kosong) | `web/src/features/branch-selector/CaraBelanjaScreen.tsx:268`, `web/src/features/branch-selector/CaraBelanjaScreen.tsx:519-545` | (1) Pada tab `Ambil di Toko`, setiap kartu gerai masih menampilkan teks `"Gratis ongkir mulai Rp 75.000/85.000"` yang tidak relevan dengan mode ambil sendiri di toko. (2) Kartu gerai yang sudah berstatus `Aktif` (`Fresh One Mayang`) masih menampilkan tombol berlabel `"Pilih"` alih-alih `"Terpilih"`. (3) Pada tab `Pesan Antar` saat daftar alamat masih kosong, accordion `"Lihat benefit pesan antar"` disembunyikan. | Sembunyikan info gratis ongkir saat mode `Ambil di Toko` (ganti dengan estimasi siap ambil), bedakan label tombol gerai aktif (`"Terpilih"`), dan tetap tampilkan accordion benefit `Pesan Antar` meski alamat belum ada. | FIXED |
| B-07 | P2 | Fase 3 | Privasi `localStorage` pasca Logout & Konfirmasi Sandi Registrasi | `http://localhost:3000/login` (`localStorage.fresh_last_member`, form `Pendaftaran Member`) | (1) Setelah logout, `localStorage.fresh_last_member` masih menyimpan nomor WhatsApp lengkap tidak tersamar pada field `"identifier"` di samping `"maskedIdentifier"`. (2) Form pendaftaran member hanya memiliki satu kolom `"Buat kata sandi"` tanpa kolom konfirmasi sandi sehingga rawan salah ketik. | Pertimbangkan menyimpan nomor penuh hanya jika pengguna memilih "Ingat saya" (atau bersihkan pada perangkat bersama), serta tambahkan opsi verifikasi/konfirmasi sandi pada form pendaftaran. | FIXED (Keputusan 3 — Konfirmasi Sandi Ditambahkan) |

---

## (C) Audit Navigasi & Seluruh Halaman

Pemeriksaan tautan, rute, bottom navigation, transisi antar layar, state kosong/error, overlay, serta tata letak seluruh halaman di viewport **Mobile `390×844`** dan **Desktop `1280×800`** (akun `081274001122`, `Fresh One Mayang`).

**Ringkasan Verifikasi Lolos:**
- **Dynamic Stage Beranda (`/`):** Perpindahan 4 sub-tab (`Untukmu`, `Harga Super`, `Brand Pilihan`, `Segar Hari Ini`) berjalan mulus dengan tinggi panggung konsisten `346px` (**0 CLS**).
- **Aset & Gambar:** `0` gambar pecah (`brokenImgs: 0`) di semua halaman yang diuji (`Beranda`, `Belanja`, `Promo`, `Pesanan`, `Akun`, `Search`, `PDP`, `Tier`, `Fresh Poin`); seluruh 55 aset `.webp` di `web/public/assets/` (termasuk 4 maskot tier dan `staff-fresh-empty.webp`) hadir & termuat.
- **Alur Positif Terverifikasi:** Pencarian (`/search`) dengan 7 kategori resmi + Branded Empty State (`staff-fresh-empty.webp`), Scan Barcode (`/scan`) dengan pintasan kode produk & hasil cek harga/stok, PDP (`/product/raja-ultima-beras-pandan-wangi-5-kg`) dengan foto 1:1 (`375×374`), Overlay `Kartu Member` (QR + Barcode 1D + salin kode + tutup via `Esc`), `/notifikasi` (`Pesanan & Akun`, `Promo & Voucher`, `Tandai semua dibaca`, lompat langsung ke `/promo`), serta seluruh 7 sub-halaman `Akun` tanpa loop tombol Kembali dan `overflowX: false` di `390×844` maupun `1280×800`.

**Path Screenshot Bukti (direktori `.playwright-mcp/`):**
- `fase4-01-beranda-bottom-mobile.png` — Posisi scroll paling bawah Beranda (`390×844`)
- `fase4-02-pdp-mobile.png` — Halaman Detail Produk `/product/raja-ultima-beras-pandan-wangi-5-kg` (`390×844`)
- `fase4-03-search-empty-state.png` — Branded Empty State `/search` (`staff-fresh-empty.webp`) (`390×844`)
- `fase4-04-barcode-modal.png` — Layar Scan Barcode `/scan` (`390×844`)
- `fase4-05-promo-mobile.png` — Tab Promo `/promo` (`390×844`)
- `fase4-06-qr-member-modal.png` — Modal Kartu Member QR & Barcode (`390×844`)
- `fase4-07-notifikasi-mobile.png` — Layar Notifikasi `/notifikasi` (`390×844`)
- `fase4-08-membership-detail.png`, `fase4-09-fresh-poin.png`, `fase4-10-misi-belanja.png` — Sub-halaman Akun (`390×844`)

| ID | Prioritas (P0/P1/P2) | Fase | Layar/Alur | Lokasi (file:line atau URL) | Masalah & Bukti | Rekomendasi Perbaikan | Status |
| --- | --- | --- | --- | --- | --- | --- | --- |
| C-01 | P0 | Fase 4 | `Misi Belanja` — Klaim Hadiah +500 Poin | `web/src/features/loyalty-points/MissionPage.tsx:71-73`, `web/src/state/MemberStore.tsx:158-161`, `web/src/App.tsx:1203-1205` (`/akun/misi`) | Saat tombol `"Klaim Hadiah +500 Poin"` diklik, API `POST /v1/me/missions/claim` mengembalikan **`409 Conflict`** (tercatat 1 console error) dan saldo poin tetap **`13.178`** (tidak bertambah). Namun `MissionPage` memanggil `store.claimMissionReward()` secara *fire-and-forget* lalu langsung menampilkan toast sukses palsu `"Hadiah misi berhasil diklaim. +500 Fresh Poin masuk ke akun Anda."` serta mengubah status UI menjadi sudah diklaim. Selain itu, sebelum diklik UI menampilkan `"Siap diklaim"` padahal server menolak dengan `409`. | Ubah `claimMissionReward` menjadi `async` yang menunggu hasil `POST /v1/me/missions/claim`; tampilkan toast sukses hanya saat `200/201` (serta sinkronkan saldo poin), tampilkan pesan informatif saat `409 Conflict`, dan sinkronkan status `claimed` awal dari respons `/v1/me` atau `/v1/me/points`. | FIXED |
| C-02 | P1 | Fase 4 | Target Sentuh Mobile `< 44×44px` di Beranda | `http://localhost:3000/` (Header, Search Bar, Carousel Dots, `Lihat semua`, tombol Simpan kartu produk) | Pengukuran computed rect di viewport `390×844` menemukan **70 elemen interaktif** berukuran `< 44×44px`, termasuk tombol ikon header `Notifikasi` (`40×40px` / sticky `38×38px`), `Pindai barcode produk` (`38×38px`), `Buka produk disimpan` (`38×38px`), search bar (`255×40px` / sticky `297×38px`), tombol Simpan pada kartu produk (`40×40px`), tautan `"Lihat semua"` (`83×27px`), dan indikator slide carousel (`14×20px`). | Perbesar hit area (minimal `min-width: 44px; min-height: 44px` via padding atau pseudo-element) pada seluruh tombol ikon, CTA sekunder, dan indikator carousel mobile agar memenuhi standar aksesibilitas sentuh `>= 44×44px`. | FIXED |
| C-03 | P2 | Fase 4 | Overlap `FloatingCartFab` & Bar Tracker di Scroll Terbawah Beranda | `http://localhost:3000/` (scroll maksimal `scrollY: 2706`, `390×844`, bukti: `fase4-01-beranda-bottom-mobile.png`) | Pada posisi scroll paling bawah, `FloatingCartFab` (`top: 670, bottom: 722`) tumpang tindih **18px** dengan bagian bawah kartu `"Jaminan mutu"` (`bottom: 688`), dan bar tracker pesanan aktif (`bottom: 780`) tumpang tindih **5px** dengan tepi atas `Navigasi bawah` (`top: 775`). | Tambahkan `padding-bottom` pada kontainer `<main>` Beranda saat `FloatingCartFab` + bar tracker aktif agar konten terbawah tetap bersih, serta rapikan offset `bottom` bar tracker terhadap tinggi `BottomNav`. | FIXED |
| C-04 | P2 | Fase 4 | Sinkronisasi URL Sub-Halaman `Akun` (`Daftar Alamat` & `Gerai Terdekat`) | `http://localhost:3000/akun/pengaturan` → `Daftar Alamat`; `http://localhost:3000/akun` → `Gerai terdekat` | Membuka `Daftar Alamat` dari dalam `Pengaturan Akun` mempertahankan URL `/akun/pengaturan` (tidak berubah ke `/akun/alamat`), dan membuka `Gerai terdekat` dari `Akun` mempertahankan URL `/akun` (tidak memiliki slug URL tersendiri seperti `/akun/gerai`), sehingga deep-link / refresh browser tidak mengembalikan layar overlay yang sama. | Sinkronkan URL browser (`pushState`/route) saat membuka `Daftar Alamat` dan `Gerai Terdekat` seperti pola yang sudah diterapkan pada `/akun/tier`, `/akun/poin`, `/akun/voucher`, `/akun/misi`, dan `/akun/bantuan`. | FIXED (Keputusan 4A) |
| C-05 | P2 | Fase 4 | Konsistensi Struktur Tab & Kapitalisasi di `/belanja`, `/promo`, `/akun/voucher` | `http://localhost:3000/belanja`, `http://localhost:3000/promo`, `http://localhost:3000/akun/voucher` | (1) Di `/belanja`, tombol aksi massal memiliki inkonsistensi kapitalisasi: `"Tambah Semua"` (Title Case) berdampingan dengan `"Tambah semua"` (Sentence case), dan tab `"Favorit"` berada di ikon hati header Beranda (bukan tab di `/belanja`). (2) Di `/promo`, 3 sub-tab berlabel `Harga Spesial`, `Tebus Murah`, `Voucher` (tidak ada tab `Gratis Produk`/`Paket`). (3) Di `/akun/voucher`, belum tersedia tab/filter voucher kadaluwarsa (`Voucher Aplikasi` & `Voucher Kasir Toko` saja). | Seragamkan kapitalisasi tombol menjadi Sentence case (`"Tambah semua"`), serta evaluasi penambahan filter status `"Kadaluwarsa"` di `Voucher Saya` jika riwayat voucher tidak aktif dibutuhkan pelanggan. | FIXED (Copy) |

---

## (D) Audit Pemesanan E2E & Multi-Peran

Pemeriksaan alur pemesanan penuh dari Keranjang/Checkout (`Pesan Antar` & `Ambil di Toko`), Struk Toko (`E-Receipt`), Detail Pesanan, hingga sinkronisasi Admin Cabang (`FGA-JMB-01`) dan rute HQ/Owner (`/hq`, `/owner`) di viewport **Mobile `390×844`** dan **Desktop `1280×800`**.

**Ringkasan Verifikasi E2E Lolos:**
- **Keranjang & Tebus Murah:** Checkbox `Pilih Semua` / per-item, stepper, catatan item (`"Pilih apel yang manis ya"`), syarat Tebus Murah (`< Rp 50.000` menampilkan sisa kekurangan akurat, `>= Rp 50.000` otomatis terbuka), serta progres Gratis Ongkir cabang (`Rp 75.000` Jambi) akurat 100%.
- **Checkout Skenario 1 (`Pesan Antar`):** `INV-FGJMB01-20261217-0008` (`POST /v1/orders => 201 Created`) dengan header `Idempotency-Key: 41e39143-5c01-474e-be0c-e21f9f393fda`. Kalkulasi pembayaran akurat: `Subtotal Rp 102.900 + Ongkir Rp 0 − Voucher FRESHHEMAT10 Rp 10.000 − Fresh Poin Rp 13.178 (1:1) = Total Rp 79.722` (Total Hemat `Rp 32.678`). Guardrail peringatan beda kota (`Palembang` vs `Fresh One Mayang (Jambi)`) tampil jelas.
- **Checkout Skenario 2 (`Ambil di Toko`):** `INV-FGJMB01-20261217-0009` (`POST /v1/orders => 201 Created`). Ongkir otomatis `Rp 0`, metode bayar otomatis menyesuaikan ke `Bayar di Kasir Toko`, lokasi gerai ambil tampil jelas.
- **Tab Pesanan & E-Receipt:** Kedua pesanan baru tampil teratas di `Transaksi di Aplikasi`, detail pesanan memuat 4 tahap pelacakan + catatan item + rincian harga. Sub-tab `Transaksi di Toko` memuat `STR-PLG01-20261128-0001` lengkap dengan format struk thermal, DPP, PPN 11%, `+129 Fresh Poin`, serta tombol `Beli Lagi`/`Bagikan`/`Unduh Struk`.
- **Admin Cabang (`FGA-JMB-01`):** Isolasi cabang ketat (`Terkunci ke FG-JMB-01`: menampilkan `INV-FGJMB01-20261217-0008` & `0009`, tidak menampilkan pesanan cabang Palembang `INV-FGPLG03`), nomor telepon pelanggan disamarkan (`0812-****-1122`), transisi status penuh `Menunggu → Disiapkan → Siap Ambil → Selesai` untuk `INV-FGJMB01-20261217-0009` berhasil dan langsung sinkron ke tab `Pesanan` pelanggan (memunculkan `"Beri Ulasan"` & `"Beli Lagi"`). Panel `Stok Rak Lokal` menampilkan 55 SKU dengan kontrol stok & sakelar aktif.
- **Catatan Uji HQ (`FGH-2026-0001`):** Akun HQ di server staging Azure memakai kata sandi non-default (tidak menggunakan `Fresh12345`), sehingga audit internal `/hq` membutuhkan kredensial staging HQ dari pemilik repo.

**Path Screenshot Bukti (direktori `.playwright-mcp/`):**
- `fase5-01-cart-checkout-mobile.png` — Tahap 1/4 Keranjang & Tebus Murah (`390×844`)
- `fase5-02-checkout-breakdown-delivery.png` — Tahap 3/4 Rincian Pembayaran Voucher + Poin (`390×844`)
- `fase5-03-order-delivery-success.png` — Konfirmasi Order `INV-FGJMB01-20261217-0008` (`390×844`)
- `fase5-04-checkout-pickup-payment.png` — Tahap 4/4 Pembayaran `Ambil di Toko` (`390×844`)
- `fase5-05-pesanan-list.png`, `fase5-06-order-detail.png`, `fase5-07-ereceipt-mobile.png` — Daftar Pesanan, Detail 4 Tahap, & E-Receipt Kasir (`390×844`)
- `fase5-08-admin-cabang.png`, `fase5-09-admin-stocks.png` — Panel Admin Cabang `FG-JMB-01` & Stok Rak Lokal (`390×844` / `1280×800`)

| ID | Prioritas (P0/P1/P2) | Fase | Layar/Alur | Lokasi (file:line atau URL) | Masalah & Bukti | Rekomendasi Perbaikan | Status |
| --- | --- | --- | --- | --- | --- | --- | --- |
| D-01 | P1 | Fase 5 | Selisih Estimasi vs Aktual Fresh Poin di Checkout | `http://localhost:3000/checkout` (Tahap 3/4 vs Layar Pesanan Berhasil `INV-FGJMB01-20261217-0008`, bukti: `fase5-02` & `fase5-03`) | Pada Tahap 3/4 (`Ringkasan Pesanan`), UI menjanjikan **`"Reward dari transaksi ini: +797 Fresh Poin"`** (`1%` dari `Rp 79.722`), namun pada layar konfirmasi setelah `POST /v1/orders => 201`, backend mencatat **`"Fresh Poin diperoleh: +79 Fresh Poin"`** (`1 poin per Rp 1.000`, selisih **10×** lebih kecil). | Samakan rumus estimasi poin di frontend checkout dengan aturan perhitungan resmi di backend (`backend/src/orders/pricing.ts`) agar tidak mengecewakan pelanggan. | FIXED |
| D-02 | P1 | Fase 5 | 8 Error `403 Forbidden` saat Login Staf (`branch_admin`) | `http://localhost:3000/admin` (Network log req #1060–#1068, Console: 8 errors) | Setelah login sebagai `FGA-JMB-01` (`branch_admin`), frontend tetap memanggil 4 endpoint khusus `customer` (`/v1/me`, `/v1/me/addresses`, `/v1/me/vouchers`, `/v1/me/points`) masing-masing 2× sehingga menghasilkan **8 error HTTP `403 Forbidden`** di console. | Tambahkan guard `session.role === 'customer'` sebelum menjalankan hydration endpoint `/v1/me*` di `App.tsx` / `MemberStore`. | FIXED |
| D-03 | P1 | Fase 5 | Kata Terlarang `"PoC"` & ALL CAPS `"BAYAR"` di Tahap 4/4 Checkout | `http://localhost:3000/checkout` (Tahap 4/4 `Metode Pembayaran`, bukti: `fase5-04-checkout-pickup-payment.png`) | Label metode bayar pelanggan memuat kata internal terlarang **`"PoC"`**: `"QRIS (Simulasi PoC)"` dan `"Virtual Account (Simulasi PoC) ... untuk uji alur pesanan (belum terhubung payment gateway)"`, serta tombol CTA utama memakai ALL CAPS `"BAYAR"` (bukan Sentence case). | Ganti copy metode pembayaran menjadi bahasa pelanggan yang jujur & alami tanpa jargon `PoC` (mis. `"QRIS (Konfirmasi Manual)"` / `"Transfer Virtual Account"` dengan catatan aktivasi), dan ubah tombol `"BAYAR"` menjadi `"Buat pesanan sekarang"`. | FIXED |
| D-04 | P2 | Fase 5 | Sapaan `"Kamu"` pada Banner Tebus Murah | `http://localhost:3000/checkout` (Tahap 1/4, region `Penawaran Tebus Murah`, bukti: `fase5-01-cart-checkout-mobile.png`) | Teks banner menggunakan sapaan `"Kamu berhak tebus produk spesial mulai Rp 5.000"`, tidak konsisten dengan pedoman copywriting wajib sapaan **`"Anda"`**. | Ubah menjadi `"Anda berhak menebus produk spesial mulai Rp 5.000"`. | FIXED |
| D-05 | P2 | Fase 5 | Redirect Rute Tak Dikenal (`/owner`) & Pesan Error `/cms/login` | `http://localhost:3000/owner`, `http://localhost:3000/cms/login` | (1) Setelah mengunjungi `/owner` lalu login sebagai pelanggan (`081274001122`), browser tetap berada di URL `/owner` sambil merender Beranda pelanggan (bukan redirect ke `/`). (2) Di `/cms/login`, pesan error salah sandi berbunyi `"Nomor WhatsApp atau kata sandi salah"` meski input menerima `"ID Staf atau Nomor WhatsApp"`. | Normalisasi fallback route pelanggan yang tidak dikenal ke `/`, dan perbarui pesan error `/cms/login` menjadi `"ID staf, nomor WhatsApp, atau kata sandi salah"`. | FIXED (Keputusan 4A) |

---

## (E) Ringkasan Perbaikan

Rekapitulasi prioritas, progres perbaikan, serta hasil verifikasi akhir (`lint`, `build`, tes API, dan cek layar nyata 390 px & 1280 px).

| Prioritas | Total Temuan | Selesai | Dalam Proses | Belum Dikerjakan |
| --- | --- | --- | --- | --- |
| P0 (Kritis) | 2 | 2 | 0 | 0 |
| P1 (Tinggi) | 7 | 7 | 0 | 0 |
| P2 (Sedang/Rendah) | 8 | 8 | 0 | 0 |
| **Total** | **17** | **17** | **0** | **0** |

### Top 10 Prioritas Perbaikan (Menunggu Persetujuan Fase 6)

1. **[P0] B-01 — Pindah Gerai Mengabaikan Kunci Keranjang Berisi** (`web/src/App.tsx:1416-1435`, `CaraBelanjaScreen.tsx:541`): Tampilkan dialog konfirmasi/blokir setiap kali `cartCount > 0` dan `next.id !== selectedBranch.id`, tidak hanya saat `validation.hasConflicts === true`.
2. **[P0] C-01 — Toast Sukses Palsu Klaim Misi Belanja (`409 Conflict`)** (`MissionPage.tsx:71-73`, `MemberStore.tsx:158-161`): Await respons `POST /v1/me/missions/claim`, tangani `409` dengan jujur tanpa toast sukses palsu, dan sinkronkan status `claimed` dari server.
3. **[P1] D-01 — Selisih 10× Estimasi vs Aktual Fresh Poin di Checkout** (`+797` vs `+79`): Selaraskan rumus estimasi poin frontend dengan `backend/src/orders/pricing.ts`.
4. **[P1] D-02 — 8 Error `403 Forbidden` pada Hydration Staf (`/admin`)**: Batasi pemanggilan `/v1/me*` hanya saat `session.role === 'customer'`.
5. **[P1] D-03 — Kata Terlarang `"PoC"` & Tombol `"BAYAR"` ALL CAPS di Checkout**: Bersihkan jargon `PoC` dari label QRIS/VA dan gunakan Sentence case (`"Buat pesanan sekarang"`).
6. **[P1] C-02 — 70 Target Sentuh Mobile `< 44×44px` di Beranda**: Perbesar hit area tombol ikon header, search bar, tombol simpan produk, `"Lihat semua"`, dan indikator carousel minimal `44×44px`.
7. **[P1] B-03 — Logout Tanpa Dialog Konfirmasi (`/akun`)**: Tambahkan modal konfirmasi sebelum menghapus sesi login.
8. **[P1] B-04 — Deteksi Lokasi Terdekat di `CaraBelanjaScreen`**: Tambahkan tombol opsional lokasi terdekat berizin browser di tab `Ambil di Toko`.
9. **[P1] B-02 — Selisih Mekanisme Auth & Login Kode Member**: Dokumentasikan atau dukung login menggunakan Kode Member di `/login`.
10. **[P2] B-05 & C-03 — Deduplikasi Hydrate API (2×) & Padding Scroll Bawah Beranda**: Kurangi panggilan API ganda saat login/reload dan perbaiki overlap 18px `FloatingCartFab` di bagian terbawah Beranda.

### Catatan Verifikasi Perbaikan

- **Fase 3 (Auth & Cara Belanja):** 7 temuan (`1 P0`, `3 P1`, `3 P2`).
- **Fase 4 (Navigasi & Seluruh Halaman):** 5 temuan (`1 P0`, `1 P1`, `3 P2`).
- **Fase 5 (Pemesanan E2E & Multi-Peran):** 5 temuan (`0 P0`, `3 P1`, `2 P2`).
- **Fase 6 (Perbaikan & Verifikasi Ulang — Selesai):** 12 temuan diperbaiki dan diverifikasi ulang (`2/2 P0`, `6/7 P1`, `4/8 P2`).
  - **File Diubah:** `web/src/App.tsx`, `web/src/features/branch-selector/BranchSwitchConflictDialog.tsx`, `web/src/features/branch-selector/CaraBelanjaScreen.tsx`, `web/src/features/loyalty-points/MissionPage.tsx`, `web/src/state/MemberStore.tsx`, `web/src/components/CheckoutScreen.tsx`, `web/src/components/AccountScreen.tsx`, `web/src/components/BelanjaScreen.tsx`, `web/src/styles/beranda-wave2.css`.
  - **Verifikasi Gerbang Kualitas:** `npm run lint:web` (0 error), `npm run lint:code:web` (0 error), `npm run format:check:web` (lolos), `npm run build:web` (lolos).
  - **Verifikasi Live Playwright (`390×844` & `1280×800`):** 0 error Console, 0 error `403` di `/admin`, 0 error `409` di `/akun/misi`, `Konfirmasi Pindah Gerai` aktif saat keranjang berisi, `Keluar dari akun?` dialog aktif, `Lokasi terdekat` & `Terpilih` aktif, Checkout `0` jargon `PoC`, tombol `"Buat pesanan sekarang"`, `bell 44×44`, `search 255×44`, `fabOverlapsLastSection: false`.
  - **Tindak Lanjut Keputusan Pemilik Repo (Selesai):** `1A` (`docs/07_implementation_status.md` disinkronkan khusus login WhatsApp + kata sandi), `3` (kolom Konfirmasi kata sandi + validasi Zod di `AuthWelcomeFlow.tsx`; `fresh_last_member` tetap dipakai & dibersihkan saat Reset Login), `4A` (URL `/akun/alamat` & `/akun/gerai`, fallback `/owner` → `/`, error `/cms/login` diperbarui), `5` (`B-05` ditutup sebagai perilaku normal `React.StrictMode` dev), dan `6A` (gradient text Beranda dipertahankan). Seluruh **17/17** temuan audit selesai ditangani.
