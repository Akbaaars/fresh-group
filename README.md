# Fresh Group Omnichannel Platform

Platform e-grocery omnichannel untuk jaringan **Fresh Group** (pusat di Kota Jambi, dengan gerai di Jambi, Palembang, dan Tangerang). Repositori ini adalah **PoC pengajuan resmi** yang mencakup aplikasi pelanggan web responsif berarah **Clean Commerce**, panel operasional **Admin Cabang**, **Kurir (dengan Bukti Pengantaran / POD)**, serta **HQ / CMS** yang terhubung langsung ke API backend di Azure.

Karena masih berada pada tahap **PoC pengajuan ke pemilik Fresh Group**, alur pembayaran berjalan dalam mode **simulasi PoC (`simulate-pay`)**, pengiriman OTP WhatsApp disimulasikan di backend, dan stok awal menggunakan data seed. Integrasi payment gateway (QRIS/VA nyata), WhatsApp Business API, Redis 7, dan adapter **Custom POS (`IPosAdapter`)** disiapkan untuk tahap implementasi setelah persetujuan (_sign-off_).

|                                              Mobile 390 px                                               |                                              Desktop 1280 px                                               |
| :------------------------------------------------------------------------------------------------------: | :--------------------------------------------------------------------------------------------------------: |
|               <img src="web/previews/home-mobile.png" alt="Beranda mobile" width="300" />                |               <img src="web/previews/home-desktop.png" alt="Beranda desktop" width="640" />                |
|   <img src="web/previews/home-search-mobile.png" alt="Pencarian lengket Beranda mobile" width="300" />   |   <img src="web/previews/home-search-desktop.png" alt="Pencarian lengket Beranda desktop" width="640" />   |
|       <img src="web/previews/belanja-routine-mobile.png" alt="Belanja rutin mobile" width="300" />       |       <img src="web/previews/belanja-routine-desktop.png" alt="Belanja rutin desktop" width="640" />       |
| <img src="web/previews/belanja-routine-sheet-mobile.png" alt="Buat daftar belanja mobile" width="300" /> | <img src="web/previews/belanja-routine-sheet-desktop.png" alt="Buat daftar belanja desktop" width="640" /> |
|     <img src="web/previews/promo-special-mobile.png" alt="Harga Spesial promo mobile" width="300" />     |     <img src="web/previews/promo-special-desktop.png" alt="Harga Spesial promo desktop" width="640" />     |
|        <img src="web/previews/promo-voucher-mobile.png" alt="Voucher promo mobile" width="300" />        |          <img src="web/previews/promo-tebus-desktop.png" alt="Tebus Murah desktop" width="640" />          |
|        <img src="web/previews/orders-app-mobile.png" alt="Pesanan aplikasi mobile" width="300" />        |        <img src="web/previews/orders-app-desktop.png" alt="Pesanan aplikasi desktop" width="640" />        |
|        <img src="web/previews/orders-store-mobile.png" alt="Transaksi toko mobile" width="300" />        |        <img src="web/previews/orders-store-desktop.png" alt="Transaksi toko desktop" width="640" />        |
|               <img src="web/previews/account-mobile.png" alt="Akun mobile" width="300" />                |               <img src="web/previews/account-desktop.png" alt="Akun desktop" width="640" />                |
|             <img src="web/previews/checkout-mobile.png" alt="Checkout mobile" width="300" />             |             <img src="web/previews/checkout-desktop.png" alt="Checkout desktop" width="640" />             |
|       <img src="web/previews/location-mobile.png" alt="Gerbang pilih lokasi mobile" width="300" />       |       <img src="web/previews/location-desktop.png" alt="Gerbang pilih lokasi desktop" width="640" />       |
|            <img src="web/previews/admin-mobile.png" alt="Admin cabang mobile" width="300" />             |            <img src="web/previews/admin-desktop.png" alt="Admin cabang desktop" width="640" />             |
|              <img src="web/previews/owner-mobile.png" alt="Owner HQ mobile" width="300" />               |              <img src="web/previews/owner-desktop.png" alt="Owner HQ desktop" width="640" />               |

## Ringkasan Kemampuan PoC (13 Desember 2026)

| Area                                 | Status & Cakupan Fitur                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | Lokasi                                                                                                                                                                                                    |
| :----------------------------------- | :---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Aplikasi Pelanggan (`web/`)**      | Arah **Clean Commerce**, responsif `390 px` hingga `1280 px`: Gerbang **Pilih Lokasi** (9 cabang lintas 3 kota, saran cabang terdekat berizin, kunci cabang saat keranjang berisi), **Beranda** (4-tab stage melengkung + carousel banner peek + kartu member + 7 kategori resmi), **Belanja** (Daftar Rutin terjadwal & Katalog), **Promo** (_Harga Spesial_ dengan urutan Rekomendasi/Diskon Terbesar/Termurah + filter kategori, _Tebus Murah_, klaim _Voucher_), **Detail Produk (PDP)** (_Promo pada Produk ini_, info gratis ongkir cabang, tombol Bagikan, _Produk Serupa_), **Checkout 4 Tahap** (Keranjang + Tebus Murah progress bar -> _Penawaran Terbatas!_ -> Ringkasan Pesanan dengan estimasi Fresh Poin + harga coret/hemat di bilah bawah -> Pembayaran Simulasi PoC), **Pesanan** (filter status dengan penghitung, tombol 1-klik _Beli Lagi_, lacak + _Bukti Pengantaran Kurir / POD_, pembatalan, ulasan, dan **Struk Thermal E-Receipt Toko** lengkap dengan DPP/PPN & unduh PNG), serta **Akun & Loyalty** dengan deep-link `/akun/...` (Profil, Alamat, Poin, _Detail Keanggotaan_ progres XP kontinu, Misi, Dompet Voucher, Kartu Member QR, Scanner Barcode kamera + suara/getar). | [`web/`](web/)                                                                                                                                                                                            |
| **Panel Operasional Peran (`web/`)** | **Admin Cabang** (`/admin`: antrean pesanan per cabang, ubah status, ketersediaan stok, lihat foto POD kurir), **Kurir** (`/kurir`: daftar pengantaran cabang + unggah foto bukti pengantaran/POD terkompresi), dan **HQ / CMS** (`/cms`: manajemen produk + satuan/kemasan, promo, Tebus Murah, banner, cabang, manajemen staf/kurir, ringkasan analitik, detail order + POD, ekspor CSV).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | [`web/`](web/)                                                                                                                                                                                            |
| **Backend API (`backend/`)**         | NestJS 12 ESM tanpa Docker, PostgreSQL eksternal + validasi Zod + JWT & RBAC (`JwtAuthGuard` + `RolesGuard`), 15 file migrasi SQL otomatis saat boot (advisory lock), dan **85 test API lulus**. Modul aktif: `Health`, `Auth` (password + JWT), `Catalog`, `Cart`, `Orders` (atomik + idempotensi UUID v4 + cancel/review/simulate-pay), `Account`, `Admin` (isolasi `branch_id`), `Courier` (status + POD `delivery_proof_url`), dan `Hq`. **Belum ada (target pasca-approval):** payment gateway nyata, WhatsApp Business API, Redis 7, adapter Custom POS (`IPosAdapter`).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              | [`backend/`](backend/)                                                                                                                                                                                    |
| **Web Live (Azure SWA)**             | Deployment otomatis dari branch `main` ke Azure Static Web Apps (terbaru ter-deploy pada commit `775858a`, ditambah pemolesan UI PoC lokal yang siap di-push saat diminta).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | [Buka aplikasi](https://ambitious-pebble-058eff000.5.azurestaticapps.net/) · [Workflow deploy](https://github.com/Akbaaars/fresh-group/actions/workflows/azure-static-web-apps.yml)                       |
| **API Live (Azure App Service)**     | Backend NestJS aktif melayani PoC melalui Azure App Service Linux + PostgreSQL Flexible Server.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | [`/v1/health`](https://freshgroup-gkh0dmbxh3ewehhh.indonesiacentral-01.azurewebsites.net/v1/health) · [Workflow API](https://github.com/Akbaaars/fresh-group/actions/workflows/azure-app-service-api.yml) |
| **Prototipe Legacy (`legacy/`)**     | Aplikasi prototipe awal (Express + JSON store + PWA) tetap dipertahankan untuk referensi bisnis selama migrasi dan **tidak disentuh**.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | [`legacy/`](legacy/)                                                                                                                                                                                      |
| **Aplikasi Native (`mobile/`)**      | Berisi dokumentasi target React Native + Expo; baru dibangun pada **Fase 4** setelah persetujuan dan stabilisasi Fase 2–3.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  | [`mobile/`](mobile/)                                                                                                                                                                                      |

## Akun Demo & Data Simulasi (Untuk Uji Coba Owner)

PoC telah diisi akun demo untuk **4 peran utama** (seluruhnya menggunakan kata sandi demo **`Fresh12345`**):

| Peran                  | Nomor HP / Login | ID / Kode                                       | Akses / Rute Utama                                                  |
| :--------------------- | :--------------- | :---------------------------------------------- | :------------------------------------------------------------------ |
| **Pelanggan (Member)** | `081274001122`   | `FGJ-2026-8841`                                 | Aplikasi belanja pelanggan (`/`), 12.500 poin awal                  |
| **Admin Cabang**       | `081274002201`   | `FGA-JMB-01`                                    | Panel Admin Cabang One Mayang (`/admin` atau `/cms/login`)          |
| **Kurir Gerai**        | `081274009901`   | `FGC-JMB-01`                                    | Panel Kurir Pengantaran & unggah POD (`/kurir` atau `/kurir/login`) |
| **HQ / Pemilik (CMS)** | `081274000001`   | `FGO-2026-0001` (live) / `FGH-2026-0001` (seed) | Dasbor Pusat & CMS (`/cms` atau `/cms/login`)                       |

- **Cakupan Cabang Demo (9 Gerai Aktif):**
  - **Jambi (4):** Fresh One Mayang, Tugu Juang, Talang Bakung, Selincah.
  - **Palembang (4):** Fresh Ulu, Sekip, Sukabangun, Talang Keramat.
  - **Tangerang (1):** Fresh Jatiuwung.
- **Katalog & Voucher:** 52 SKU inti dalam 7 kategori resmi (_Sembako_, _Makanan_, _Susu & Minum_, _Buah Segar_, _Sayuran_, _Perawatan Diri_, _Rumah Tangga_), voucher **`FRESHHEMAT10`** (potongan Rp 10.000, min. belanja Rp 50.000) dan **`ONGKIRGRATIS`**.
- **Catatan Simulasi:** Harga, stok awal, koordinat jarak (`±`), metode pembayaran (`simulate-pay`), dan struk kasir adalah data simulasi PoC sebelum terhubung dengan sistem POS dan payment gateway resmi Fresh Group.

## Arsitektur & Struktur Repositori

- **Frontend PoC (`web/`):** React 19 + TypeScript + Vite 8 + `framer-motion` + `lucide-react` + CSS tokens Warm Stone & Fresh Green, route/sheet lazy-loaded, tanpa ketergantungan Next.js dulu agar iterasi PoC cepat (migrasi Next.js menjadi opsi jangka panjang bila disetujui).
- **Backend API (`backend/`):** NestJS 12 (ESM) + `pg` + Zod 4, PostgreSQL eksternal (Azure Flexible Server). Transaksi order, voucher, poin, dan idempotensi dijaga atomik di database.
- **Integrasi POS Target:** Adapter `IPosAdapter` non-intrusif di Fase 3 agar sistem POS internal Fresh Group tetap berjalan tanpa diganti.

```text
.
├── AGENTS.md                    # Konstitusi kerja agent & developer
├── DESIGN.md                    # Sistem desain kanonik (arah A · Clean Commerce)
├── docker-compose.yml           # PostgreSQL 16 + Redis 7 (opsional untuk lokal)
├── .agents/skills/              # Skill proyek: anti-slop, UI/UX, backend-POS, roles
├── .github/workflows/           # CI/CD: Azure Static Web Apps & App Service API
├── docs/                        # Spesifikasi teknis 00–07
├── design/concepts/             # Konsep desain & eksplorasi awal
├── web/                         # Aplikasi web 4-peran (Vite + React + TypeScript)
│   ├── src/                     # Layar, fitur, komponen, API client, seed, token CSS
│   ├── public/assets/           # Foto produk, hero, ikon kategori, maskot tier
│   └── previews/                # Screenshot referensi 390 px & 1280 px
├── backend/                     # API NestJS Fase 2 (ESM)
│   ├── db/migrations/           # 15 file migrasi PostgreSQL (001 s.d. 013)
│   └── src/                     # health, auth, catalog, cart, orders, account, admin, courier, hq
├── mobile/                      # README target aplikasi Expo (Fase 4)
└── legacy/                      # Prototipe lama (tetap jalan, tidak disentuh)
```

## Menjalankan Secara Lokal

**Prasyarat:** Node.js **22.12+** (diuji pada Node 24) dan npm.

```bash
npm install
# atau jika menemui konflik peer esbuild di Vite 8:
npm install --legacy-peer-deps
```

### 1. Preview PoC Web (Pelanggan, Admin, Kurir, HQ CMS)

```bash
npm run dev
```

- Berjalan di `http://localhost:3000` dengan `--host 0.0.0.0` (dapat langsung dibuka dari ponsel di jaringan Wi-Fi/LAN yang sama untuk demo).
- Secara default terhubung ke API live Azure, atau arahkan ke API lokal via `VITE_API_URL=http://localhost:3001`.
- Alternatif port Vite default (`5173`/`5180` sesuai konfigurasi): `npm run dev:web`.

### 2. Backend API Lokal (Opsional, Tanpa Docker)

Siapkan PostgreSQL (lokal atau Azure Flexible Server), lalu jalankan:

```bash
cp backend/.env.example backend/.env   # isi DATABASE_URL, DATABASE_SSL=true, JWT_SECRET
npm run db:migrate
npm run db:seed                        # seed demo 9 cabang & 52 SKU (jangan di produksi)
npm run dev:api                        # http://localhost:3001/v1/health
```

> `backend/.env` tidak di-commit ke Git. Migrasi PostgreSQL juga berjalan otomatis saat API boot menggunakan _advisory lock_. Rincian kontrak API tersedia di [`backend/README.md`](backend/README.md).

### 3. Prototipe Legacy

```bash
npm run dev:legacy
```

## Daftar Script

| Perintah                   | Fungsi                                                                        |
| :------------------------- | :---------------------------------------------------------------------------- |
| `npm run dev`              | Menjalankan PoC `web/` di `http://localhost:3000` (akses jaringan LAN aktif)  |
| `npm run dev:web`          | Menjalankan Vite dev server `web/`                                            |
| `npm run build:web`        | Build produksi PoC ke `web/dist`                                              |
| `npm run lint:web`         | Typecheck ketat `web/` (`strict` + `noUncheckedIndexedAccess`)                |
| `npm run lint:code:web`    | ESLint `web/src` dan `web/vite.config.ts`                                     |
| `npm run format:check:web` | Cek format Prettier `web/` tanpa mengubah berkas                              |
| `npm run dev:api`          | Menjalankan NestJS API dalam mode watch (port 3001)                           |
| `npm run verify:api`       | Gate lengkap backend: typecheck + ESLint + Prettier + **85 test API** + build |
| `npm run test:api`         | Menjalankan seluruh unit & integration test backend (PGlite)                  |
| `npm run db:migrate`       | Menerapkan migrasi SQL ke PostgreSQL                                          |
| `npm run db:seed`          | Mengisi data demo 4 peran, 9 cabang, 52 SKU, promo, dan voucher               |
| `npm run build:api`        | Kompilasi backend ke `backend/dist`                                           |
| `npm run start:api`        | Menjalankan API hasil build (`node backend/dist/main.js`)                     |
| `npm run dev:legacy`       | Menjalankan prototipe legacy                                                  |

## Verifikasi Kualitas

```bash
# Kualitas & build web PoC
npm run lint:web && npm run lint:code:web && npm run format:check:web && npm run build:web

# Kualitas, 85 test & build backend
npm run verify:api
```

**Status verifikasi terakhir (13 Desember 2026):**

- **Web PoC:** TypeScript ketat (`tsc6`), ESLint, Prettier, dan `vite build` lulus tanpa error, serta diverifikasi langsung di browser pada ukuran mobile (`390x844`) dan desktop (`1280x800`) dengan 0 console error dan 0 overflow horizontal.
- **Backend API:** `npm run verify:api` lulus (85/85 test API + build NestJS).

> Catatan tooling Windows: pada konfigurasi TS 7 (`@typescript/native`), gunakan `npx tsc6 -p web/tsconfig.json --noEmit` jika wrapper `tsc` lokal tidak memanggil binary Windows.

## Ringkasan API Backend (`/v1`)

Seluruh endpoint aktif di `backend/` dilindungi `JwtAuthGuard` + `RolesGuard` sesuai peran (`customer`, `branch_admin`, `courier`, `hq_admin`):

| Modul        | Endpoint Utama                                                                                                                                                                                                                                                               | Keterangan                                                                 |
| :----------- | :--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :------------------------------------------------------------------------- |
| **Health**   | `GET /v1/health`                                                                                                                                                                                                                                                             | Status API dan koneksi PostgreSQL                                          |
| **Auth**     | `POST /v1/auth/login`, `POST /v1/auth/register`                                                                                                                                                                                                                              | Login nomor HP/kode staf + password, terbitkan JWT                         |
| **Catalog**  | `GET /v1/branches`, `GET /v1/catalog/branches/:branchId/products`, `GET /v1/catalog/banners`, `GET /v1/catalog/promotions`                                                                                                                                                   | Data cabang, katalog cabang, banner & promo aktif                          |
| **Cart**     | `GET /v1/cart`, `PUT /v1/cart`                                                                                                                                                                                                                                               | Keranjang tersinkron akun member di database                               |
| **Orders**   | `POST /v1/orders`, `GET /v1/orders`, `POST /v1/orders/:id/simulate-pay`, `POST /v1/orders/:id/cancel`, `POST /v1/orders/:id/review`                                                                                                                                          | Checkout atomik (`Idempotency-Key`), simulasi bayar PoC, batal, ulasan     |
| **Account**  | `GET/PATCH /v1/account/profile`, `GET/POST/PATCH/DELETE /v1/account/addresses`, `GET /v1/account/vouchers`, `POST /v1/account/vouchers/claim`, `GET /v1/account/points`, `GET /v1/account/missions`, `GET /v1/account/receipts`, `GET/POST/DELETE /v1/account/routine-items` | Manajemen profil, alamat, voucher, poin, misi, struk toko, & belanja rutin |
| **Admin**    | `GET /v1/admin/orders`, `PATCH /v1/admin/orders/:id/status`, `PATCH /v1/admin/inventory/:productId`                                                                                                                                                                          | Operasional admin cabang dengan isolasi ketat `branch_id`                  |
| **Courier**  | `GET /v1/courier/orders`, `PATCH /v1/courier/orders/:id/status`                                                                                                                                                                                                              | Antrean kurir & unggah bukti pengantaran (`delivery_proof_url`)            |
| **HQ / CMS** | `GET/POST/PATCH/DELETE` di `/v1/hq/products`, `/v1/hq/promotions`, `/v1/hq/tebus-murah`, `/v1/hq/banners`, `/v1/hq/branches`, `/v1/hq/staff`, serta `GET /v1/hq/orders`, `GET /v1/hq/analytics`, `GET /v1/hq/reports/export`                                                 | Kontrol CMS terpusat, manajemen staf/kurir, analitik, & laporan CSV        |

## Roadmap Setelah Persetujuan (Sign-Off)

PoC ini sengaja **belum** menyertakan transaksi uang nyata atau pembaruan stok POS agar aman diuji secara bebas oleh pemilik dan tim Fresh Group. Tahapan berikutnya setelah persetujuan proposal:

1. **Fase 2 Lanjutan (Produksi Awal):** Integrasi WhatsApp Business API (OTP & notifikasi status/POD), payment gateway QRIS & Virtual Account nyata menggantikan `simulate-pay`, serta Redis 7 untuk rate-limit & cache.
2. **Fase 3 (Integrasi Custom POS):** Workshop teknis dengan tim IT Fresh Group, implementasi adapter `IPosAdapter` non-intrusif untuk sinkronisasi harga/stok cabang dan pencatatan poin belanja kasir offline secara real-time.
3. **Fase 4 (Aplikasi Mobile Native):** Rilis aplikasi Android/iOS berbasis React Native + Expo (`mobile/`), notifikasi push pesanan, serta pemindai barcode & QR member native.

## Dokumentasi Terkait

| Dokumen                                                                            | Isi                                                               |
| :--------------------------------------------------------------------------------- | :---------------------------------------------------------------- |
| [`AGENTS.md`](AGENTS.md)                                                           | Konstitusi kerja, aturan kualitas, dan batasan proyek             |
| [`DESIGN.md`](DESIGN.md)                                                           | Sistem desain kanonik **Clean Commerce**                          |
| [`docs/00_agents_and_context.md`](docs/00_agents_and_context.md)                   | Konteks bisnis, pemisahan peran, dan isolasi cabang               |
| [`docs/01_prd.md`](docs/01_prd.md)                                                 | Persona, daftar fitur, dan KPI                                    |
| [`docs/03_architecture_and_custom_pos.md`](docs/03_architecture_and_custom_pos.md) | Target arsitektur dan strategi adapter Custom POS                 |
| [`docs/04_database_and_api_spec.md`](docs/04_database_and_api_spec.md)             | Skema PostgreSQL dan kontrak REST `/v1`                           |
| [`docs/05_security_and_compliance.md`](docs/05_security_and_compliance.md)         | RBAC, HMAC webhook, idempotensi, dan kepatuhan UU PDP             |
| [`docs/06_development_roadmap.md`](docs/06_development_roadmap.md)                 | Tahapan pengembangan Fase 0–4                                     |
| [`docs/07_implementation_status.md`](docs/07_implementation_status.md)             | Status implementasi terperinci PoC web, backend, dan gap produksi |
