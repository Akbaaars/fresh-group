# Fresh Group Omnichannel Platform

Platform e-grocery omnichannel untuk jaringan **Fresh Group** — pusat di Kota Jambi, dengan cabang di Jambi, Palembang, dan Tangerang. Repositori ini memuat PoC pelanggan berarah **Clean Commerce**, backend API yang sudah berjalan di Azure, legacy app selama migrasi, serta roadmap menuju operasi toko, integrasi POS, dan aplikasi native.

UI pelanggan saat ini dikembangkan di [`web/`](web/) dan dipublikasikan di Azure Static Web Apps. [`legacy/`](legacy/) tetap tersedia sebagai aplikasi lama; backend Fase 2 berada di [`backend/`](backend/) (NestJS + PostgreSQL, tanpa Docker). Status implementasi dan prioritas berikutnya ada di [`docs/07`](docs/07_implementation_status.md) dan [`docs/06`](docs/06_development_roadmap.md).

| Mobile 390 px | Desktop 1280 px |
| :---: | :---: |
| <img src="web/previews/home-mobile.png" alt="Beranda mobile" width="300" /> | <img src="web/previews/home-desktop.png" alt="Beranda desktop" width="640" /> |
| <img src="web/previews/home-search-mobile.png" alt="Pencarian lengket Beranda mobile" width="300" /> | <img src="web/previews/home-search-desktop.png" alt="Pencarian lengket Beranda desktop" width="640" /> |
| <img src="web/previews/belanja-routine-mobile.png" alt="Belanja rutin mobile" width="300" /> | <img src="web/previews/belanja-routine-desktop.png" alt="Belanja rutin desktop" width="640" /> |
| <img src="web/previews/belanja-routine-sheet-mobile.png" alt="Buat daftar belanja mobile" width="300" /> | <img src="web/previews/belanja-routine-sheet-desktop.png" alt="Buat daftar belanja desktop" width="640" /> |
| <img src="web/previews/promo-special-mobile.png" alt="Harga Spesial promo mobile" width="300" /> | <img src="web/previews/promo-special-desktop.png" alt="Harga Spesial promo desktop" width="640" /> |
| <img src="web/previews/promo-voucher-mobile.png" alt="Voucher promo mobile" width="300" /> | <img src="web/previews/promo-tebus-desktop.png" alt="Tebus Murah desktop" width="640" /> |
| <img src="web/previews/orders-app-mobile.png" alt="Pesanan aplikasi mobile" width="300" /> | <img src="web/previews/orders-app-desktop.png" alt="Pesanan aplikasi desktop" width="640" /> |
| <img src="web/previews/orders-store-mobile.png" alt="Transaksi toko mobile" width="300" /> | <img src="web/previews/orders-store-desktop.png" alt="Transaksi toko desktop" width="640" /> |
| <img src="web/previews/account-mobile.png" alt="Akun mobile" width="300" /> | <img src="web/previews/account-desktop.png" alt="Akun desktop" width="640" /> |
| <img src="web/previews/checkout-mobile.png" alt="Checkout mobile" width="300" /> | <img src="web/previews/checkout-desktop.png" alt="Checkout desktop" width="640" /> |
| <img src="web/previews/location-mobile.png" alt="Gerbang pilih lokasi mobile" width="300" /> | <img src="web/previews/location-desktop.png" alt="Gerbang pilih lokasi desktop" width="640" /> |
| <img src="web/previews/admin-mobile.png" alt="Admin cabang mobile" width="300" /> | <img src="web/previews/admin-desktop.png" alt="Admin cabang desktop" width="640" /> |
| <img src="web/previews/owner-mobile.png" alt="Owner HQ mobile" width="300" /> | <img src="web/previews/owner-desktop.png" alt="Owner HQ desktop" width="640" /> |

## Status Proyek

| Area | Status | Lokasi |
| :--- | :--- | :--- |
| PoC UI baru (arah A · Clean Commerce) | Enam layar pelanggan tersedia: Beranda, Belanja, Promo, Pesanan, Akun, dan Checkout. Katalog lokal berisi 52 produk dalam tujuh kategori; nama dan kategori mengikuti master yang diberikan. Login OTP dan pemilihan cabang wajib sebelum katalog; keranjang disimpan di akun (`GET/PUT /v1/cart`). Scan manual dapat mencocokkan SKU karena master tidak menyediakan barcode. Header Akun tetap lengket dan kini memiliki gradasi hijau yang memudar ke konten. Admin dapat mengubah ketersediaan lokal; antrean pesanan belum terhubung ke API admin. Owner bersifat read-only; omzet/SLA belum tersedia. **PDP, keranjang terpisah, struk toko, dan alur operasional penuh belum dibuat.** | [`web/`](web/) |
| Prototipe legacy | PWA + API `/v1` simulasi berjalan: katalog, keranjang, Tebus Murah, checkout, pelacakan, dashboard kasir/owner, sinkronisasi POS. Status rinci: 41 hijau · 16 merah · 20 belum. | [`legacy/`](legacy/) |
| Backend produksi | Fase 2 berjalan tanpa Docker: NestJS 12 ESM, migrasi PostgreSQL 9 tabel inti + `otp_challenges` + `member_cart_items`, `GET /v1/health`, `POST/GET /v1/orders`, OTP PostgreSQL, dan `GET/PUT /v1/cart`. Kode seed memuat 52 produk katalog ditambah 3 SKU Tebus Murah, tetapi endpoint katalog belum ada dan seed katalog baru belum diterapkan ke Azure; nilai stok awal bukan data POS terverifikasi. Redis, endpoint admin/owner, payment gateway, WhatsApp nyata, dan adapter POS belum dibuat. 59 test API lulus pada 3 Desember 2026. | [`backend/`](backend/) |
| Web live | Deployment dipicu otomatis dari push ke `main` lewat workflow Azure Static Web Apps. Versi live diverifikasi melalui status workflow terakhir, bukan dari isi worktree lokal. | [Buka aplikasi](https://ambitious-pebble-058eff000.5.azurestaticapps.net/) · [Riwayat workflow deploy](https://github.com/Akbaaars/fresh-group/actions/workflows/azure-static-web-apps.yml) |
| API live | Health check publik pada 3 Desember 2026 mengembalikan HTTP 200 (`status: ok`, `database: up`). Deploy API terakhir yang tercatat: workflow #21, 27 November 2026; commit web terbaru tidak mengubah backend. | [`/v1/health`](https://freshgroup-gkh0dmbxh3ewehhh.indonesiacentral-01.azurewebsites.net/v1/health) |
| Aplikasi native | Belum dimulai. Target: React Native + Expo (Fase 4). | [`mobile/`](mobile/) |

> `mobile/` masih berisi README target. Kode dibuat saat fasenya dimulai. Backend sudah berisi kode nyata; status rinci ada di [`backend/README.md`](backend/README.md).

## Arsitektur

- **Web baru:** React 19 + TypeScript + Vite, CSS custom properties untuk design token, route dan sheet lazy-loaded. Ini tetap PoC yang berjalan di Azure Static Web Apps; migrasi ke Next.js hanya dilakukan jika disetujui dan direncanakan eksplisit.
- **Backend Fase 2:** NestJS 12 (ESM) + `pg` + Zod 4, PostgreSQL eksternal (target Azure). Transaksi dan idempotensi dijaga di level database; Redis belum dipakai.
- **Legacy:** Express 4 + React 19 + penyimpanan JSON lokal (`.data/`), PWA via Workbox. Menjadi acuan aturan bisnis selama migrasi.
- **Produksi (target):** Next.js, NestJS, PostgreSQL 16, Redis 7, Expo. `docker-compose.yml` tetap tersedia untuk PostgreSQL/Redis lokal, tetapi Fase 2 saat ini memakai connection string Azure di luar repo.
- **Integrasi POS:** adapter `IPosAdapter` non-intrusif — `StandaloneDashboardAdapter` (Fase 2) lalu `CustomPosRestAdapter`/staging table (Fase 3). Sistem POS internal Fresh Group tidak diganti.

## Struktur Repositori

```text
.
├── AGENTS.md                    # Konstitusi kerja agent & developer
├── DESIGN.md                    # Sistem desain kanonik (arah A · Clean Commerce)
├── docker-compose.yml           # PostgreSQL 16 + Redis 7 (opsional; Fase 2 memakai Azure)
├── .agents/skills/              # Skill project: anti-slop, UI/UX, backend-POS, roles
├── .github/workflows/           # CI: deploy Static Web Apps dan App Service API
├── docs/                        # Spesifikasi 00–07
├── design/concepts/             # Konsep arah A/B, preview, arsip eksplorasi Stitch
├── web/                         # PoC UI baru (Vite + React), satu layar per satu
│   ├── src/                     # Shell, layar, komponen, seed, token CSS
│   ├── public/images/           # Foto produk, hero, logo
│   └── previews/                # Screenshot verifikasi 390/1280
├── backend/                     # API NestJS Fase 2 (ESM)
│   ├── db/migrations/           # Skema 9 tabel inti + constraint/index
│   └── src/                     # auth, config, database, orders, health
├── mobile/                      # README target aplikasi Expo (Fase 4)
└── legacy/                      # Prototipe lama yang masih berjalan
    ├── server.ts                # Express: API /v1, webhook POS HMAC, Vite middleware
    ├── src/                     # UI pelanggan, kasir, owner, seed, utilitas
    └── public/                  # Aset PWA
```

## Menjalankan Secara Lokal

**Prasyarat:** Node.js **22.12+** (diuji pada Node 24) dan npm.

```bash
npm install
```

Jika npm melempar `ERESOLVE` terkait peer `esbuild` (Vite 8), gunakan:

```bash
npm install --legacy-peer-deps
```

### PoC UI baru

```bash
npm run dev:web
```

Berjalan di `http://localhost:5180`. Master katalog 52 produk berada di [`web/src/data/product-catalog.ts`](web/src/data/product-catalog.ts), lalu dipetakan ke model UI di [`web/src/data/seed.ts`](web/src/data/seed.ts). Scan manual dapat mencari SKU; barcode tidak tersedia di master. Login OTP, keranjang akun, checkout, dan riwayat memakai API backend: secara default PoC memanggil API Azure yang sudah live, dan `VITE_API_URL` dapat diarahkan ke API lokal (`VITE_API_URL=http://localhost:3001 npm run dev:web` setelah `npm run dev:api`). Tanpa API terjangkau, layar masuk menampilkan pesan "Tidak dapat menghubungi server Fresh Group" — bukan sesi palsu.

### Prototipe legacy

```bash
npm run dev
```

Berjalan di `http://localhost:3000` dan mendengarkan `0.0.0.0`, sehingga bisa dibuka dari perangkat lain di jaringan yang sama. Prototipe ini menyajikan API `/v1` dan UI lama dari `legacy/`.

> `.env` belum dimuat otomatis. Set variabel lewat shell, misalnya `PORT=3000 POS_WEBHOOK_SECRET=... npm run dev`. Nilai di [`.env.example`](.env.example) hanya untuk pengembangan lokal.

### Backend API (Fase 2)

Tidak membutuhkan Docker. Siapkan database PostgreSQL (mis. Azure Flexible Server), lalu:

```bash
cp backend/.env.example backend/.env   # isi DATABASE_URL, DATABASE_SSL=true, JWT_SECRET
npm run db:migrate
npm run db:seed                        # seed demo; jangan dijalankan di produksi
npm run token:dev                      # token JWT untuk member FGJ-2026-8841
npm run dev:api                        # http://localhost:3001/v1/health
```

`backend/.env` tidak di-commit. Migrasi juga dijalankan otomatis saat API boot (advisory lock) sehingga App Service tidak bergantung pada langkah manual. Detail kontrak, contoh `curl` checkout, ID seed, dan daftar yang belum dibuat ada di [`backend/README.md`](backend/README.md).

## Script

| Perintah | Fungsi |
| :--- | :--- |
| `npm run dev:web` | Dev server PoC baru (port 5180) |
| `npm run dev` | Dev server prototipe legacy (port 3000) |
| `npm run lint:web` | Typecheck ketat PoC (`tsc --noEmit`, `strict` + `noUncheckedIndexedAccess`) |
| `npm run lint:code:web` | ESLint `web/` (larangan `any`, `alert`, variabel tak terpakai) |
| `npm run format:web` | Rapikan format `web/` dengan Prettier |
| `npm run format:check:web` | Cek format `web/` tanpa mengubah file |
| `npm run lint` | Typecheck legacy |
| `npm run dev:api` | Dev server backend NestJS (port 3001, butuh `backend/.env`) |
| `npm run lint:api` | Typecheck ketat backend (termasuk test) |
| `npm run lint:code:api` | ESLint `backend/src` |
| `npm run test:api` | Test backend: pricing, Zod, dan integrasi PGlite |
| `npm run verify:api` | Gate backend lengkap: lint + ESLint + format + test + build |
| `npm run db:migrate` | Terapkan migrasi PostgreSQL |
| `npm run db:seed` | Seed demo backend (4 cabang, member, produk, voucher) |
| `npm run token:dev` | Cetak JWT dev untuk member seed |
| `npm run build:api` | Build backend ke `backend/dist` |
| `npm test` | Unit test legacy (order, analytics, HMAC, rate limiter) |
| `npm run build:web` | Build produksi PoC |
| `npm run build` | Build produksi legacy + service worker PWA |
| `npm start` | Jalankan server legacy (set `NODE_ENV=production` setelah build) |
| `npm run preview` | Preview build legacy |
| `npm run clean` | Hapus artefak build |

## Verifikasi

```bash
npm run lint:web && npm run lint:code:web && npm run format:check:web && npm run build:web
npm run lint && npm test && npm run build
npm run verify:api
```

Verifikasi commit web `d1d8354` (3 Desember 2026): `npm run lint:web`, `npm run lint:code:web`, `npm run format:check:web`, dan `npm run build:web` lulus tanpa peringatan build. Login diperiksa di browser pada 390 px dan 1280 px; layar lain belum diaudit ulang secara visual pada perubahan ini. Hasil lengkap backend/legacy terakhir yang tercatat (59 test API, 8 test legacy) ada di [`docs/07`](docs/07_implementation_status.md).

> Tooling `web/` memakai TypeScript 7 untuk `tsc`. Karena typescript-eslint belum mendukung API TS 7, paket `typescript` di-alias ke `@typescript/typescript6` (resmi dari tim TypeScript) dan TS 7 dipasang sebagai `@typescript/native`. `npx tsc` tetap TS 7; `tsc6` tersedia untuk tooling.

## Deploy PoC (Azure Static Web Apps / Vercel)

PoC `web/` dibangun sebagai situs statis. Tidak ada secret yang dibundel; `VITE_API_URL` opsional dan tanpa nilai khusus aplikasi menggunakan origin API Azure bawaan. Dua jalur deploy tersedia; Azure Static Web Apps adalah jalur live saat ini.

### Azure Static Web Apps (disarankan)

Workflow [`.github/workflows/azure-static-web-apps.yml`](.github/workflows/azure-static-web-apps.yml) menjalankan quality gate, build, lalu mengunggah `web/dist` setiap push ke `main`. Konfigurasi SPA ada di [`web/staticwebapp.config.json`](web/staticwebapp.config.json).

1. Buat resource **Static Web App** dengan plan Free, deployment source **Other**, dan region terdekat (mis. Southeast Asia).
2. Salin **deployment token** dari menu *Manage deployment token*, lalu simpan sebagai repository secret `AZURE_STATIC_WEB_APPS_API_TOKEN` (Settings → Secrets and variables → Actions). Jika Azure sudah membuat secret otomatis saat menghubungkan GitHub, workflow juga menerimanya.
3. Push ke `main` atau jalankan workflow secara manual. Tanpa secret, workflow tetap menjalankan quality gate dan melewati deploy dengan peringatan.

**Status live (3 Desember 2026):** [aplikasi Fresh Swalayan](https://ambitious-pebble-058eff000.5.azurestaticapps.net/) menjalankan commit `d1d8354`. Workflow [Deploy PoC run #42](https://github.com/Akbaaars/fresh-group/actions/runs/47088249845) selesai sukses.

Static Web Apps free tier tidak memakai kredit Azure for Students; simpan kredit untuk PostgreSQL/Redis/App Service di Fase 2.

### Vercel (alternatif)

[`vercel.json`](vercel.json) mengatur build dari root repo: `npm install --legacy-peer-deps`, `npm run build:web`, output `web/dist`, dan fallback SPA.

1. Buka [vercel.com/new](https://vercel.com/new) lalu impor repositori `Akbaaars/fresh-group`.
2. Biarkan Root Directory di root repo; framework Vite dan perintah build diambil dari `vercel.json`.
3. Deploy. Tidak ada env yang perlu diisi.

Lewat CLI: `npx vercel login` lalu `npx vercel --prod`. Di Windows, deploy CLI membutuhkan Developer Mode untuk izin symlink; jika muncul `EPERM ... symlink`, gunakan rute dashboard atau aktifkan Developer Mode.

PoC sudah dapat membuat pesanan di backend, tetapi OTP WhatsApp masih simulasi, pembayaran belum terhubung, dan data seed bukan data transaksi operasional POS. Jangan gunakan build ini untuk transaksi toko nyata sebelum pemilik menyetujui pilot dan semua dependensi operasional tersedia.

## Deploy API (Azure App Service)

API Fase 2 dideploy tanpa Docker ke **App Service Linux F1** melalui [`.github/workflows/azure-app-service-api.yml`](.github/workflows/azure-app-service-api.yml). Database tetap di PostgreSQL Flexible Server.

1. Buat Web App: **Code**, **Node 22 LTS**, Linux, plan **Free F1**, region sama dengan database.
2. Isi Application settings: `DATABASE_URL`, `DATABASE_SSL=true`, `JWT_SECRET`, `NODE_ENV=production`, `PORT=8080`, `SCM_DO_BUILD_DURING_DEPLOYMENT=false`.
3. Set Startup Command: `node backend/dist/main.js`.
4. Simpan publish profile App Service sebagai secret GitHub `AZURE_WEBAPP_PUBLISH_PROFILE`; opsional set variable `AZURE_WEBAPP_NAME`.
5. Jalankan workflow **Deploy API (Azure App Service)**.

Detail dan peringatan F1 ada di [`backend/README.md`](backend/README.md). Tanpa startup command, App Service akan menjalankan `npm start` root yang menyalakan prototipe legacy, bukan API baru.

## Data Demo

- **Member:** Beta Tester — `FGJ-2026-8841` — 12.500 poin.
- **Cabang:** Sentot Ali Basya dan One Mayang (Jambi), Ulu (Palembang), Jatiuwung (Tangerang).
- **Voucher:** `FRESHHEMAT10` (potongan Rp 10.000, min. Rp 50.000) dan `ONGKIRGRATIS`.

Jarak, ongkir, dan stok pada data demo adalah estimasi yang wajar, bukan tarikan langsung dari POS. Koordinat cabang juga titik perkiraan untuk saran **lokasi terdekat**; karena itu jarak ditampilkan dengan awalan `±`. Cabang terkunci selama keranjang berisi agar harga dan total tidak tertukar antar cabang.

## API Backend Fase 2

Berjalan di `backend/` (NestJS, prefix `/v1`). Kontrak lengkap dan contoh request ada di [`backend/README.md`](backend/README.md); spesifikasi target tetap di [docs/04](docs/04_database_and_api_spec.md).

| Method | Endpoint | Keterangan |
| :--- | :--- | :--- |
| `GET` | `/v1/health` | Status API dan koneksi PostgreSQL |
| `POST` | `/v1/auth/request-otp` | Kirim OTP (simulasi WhatsApp); rate limit 3/nomor/10 menit + 10/IP/jam di PostgreSQL |
| `POST` | `/v1/auth/verify-otp` | Verifikasi OTP (HMAC, TTL 5 menit), terbitkan JWT pelanggan |
| `POST` | `/v1/orders` | Checkout atomik; Bearer JWT `customer` + `Idempotency-Key` UUID v4 |
| `GET` | `/v1/orders` | Riwayat pesanan pelanggan (`limit` 1–50) |
| `GET` | `/v1/cart` | Isi keranjang akun member |
| `PUT` | `/v1/cart` | Ganti seluruh isi keranjang akun dalam satu transaksi |

Endpoint katalog, admin cabang, owner, dan integrasi POS **belum dibuat** dan tidak disimulasikan di API baru. PoC `web/` masih memakai katalog seed sampai endpoint katalog tersedia.

## API Prototipe Legacy

API ini berjalan di `legacy/server.ts` dan dipakai oleh UI lama. Kontrak produksi yang ditargetkan ada di [docs/04](docs/04_database_and_api_spec.md).

| Method | Endpoint | Keterangan |
| :--- | :--- | :--- |
| `GET` | `/v1/health` | Status server |
| `GET` | `/v1/bootstrap` | Member, wilayah, cabang, voucher, pesanan, audit log |
| `POST` | `/v1/auth/request-otp` | Permintaan OTP (rate limit 3x/10 menit, simulasi) |
| `POST` | `/v1/auth/verify-otp` | Verifikasi OTP dan penerbitan token |
| `GET` | `/v1/regions` | Daftar wilayah |
| `GET` | `/v1/branches` | Cabang, koordinat, jam operasional |
| `GET` | `/v1/branches/:branchId/products` | Katalog dan harga regional |
| `POST` | `/v1/orders` | Buat pesanan (`Idempotency-Key`, kalkulasi server-side) |
| `PATCH` | `/v1/admin/orders/:orderId/status` | Ubah status pesanan |
| `PATCH` | `/v1/admin/branches/:branchId/inventory/:productId` | Ubah stok/ketersediaan cabang |
| `POST` | `/v1/admin/vouchers` | Buat voucher |
| `GET` | `/v1/hq/analytics/summary` | Agregasi omzet dan SLA lintas cabang |
| `POST` | `/v1/integration/pos-sync/inventory` | Webhook stok POS (HMAC-SHA256 + anti-replay) |
| `POST` | `/v1/integration/pos-sync/simulate` | Simulasi sinkronisasi POS |
| `GET` | `/v1/member/export` | Ekspor data member |
| `POST` | `/v1/member/anonymize` | Anonimisasi data member (UU PDP) |

## Dokumentasi

| Dokumen | Isi |
| :--- | :--- |
| [00 — Agents & Context](docs/00_agents_and_context.md) | Konteks bisnis, 3 peran, isolasi cabang, standar kualitas |
| [01 — PRD](docs/01_prd.md) | Persona, fitur, KPI |
| [02 — UI/UX Design System](docs/02_ui_ux_design_system.md) | Pointer ke `DESIGN.md` |
| [03 — Arsitektur & Custom POS](docs/03_architecture_and_custom_pos.md) | Arsitektur target dan strategi integrasi POS |
| [04 — Database & API](docs/04_database_and_api_spec.md) | Skema PostgreSQL dan kontrak REST `/v1` |
| [05 — Security & Compliance](docs/05_security_and_compliance.md) | RBAC, HMAC, Redis lock, UU PDP |
| [06 — Roadmap](docs/06_development_roadmap.md) | Fase 0–4 |
| [07 — Status Implementasi](docs/07_implementation_status.md) | Status terpisah untuk legacy, PoC web, backend, deploy, dan gap menuju produksi |

Aturan kerja agent dan developer ada di [`AGENTS.md`](AGENTS.md); pedoman visual kanonik ada di [`DESIGN.md`](DESIGN.md).

## Arah Desain

Arah **A · Clean Commerce**: kanvas putih, border 1 px, radius kecil, kepadatan ala Alfagift/Klik Indomaret dengan identitas Fresh. Palet brand asli — hijau `#2e7d1e`, oranye `#f5820b`, merah `#d7192d`, netral warm stone. Tipografi Plus Jakarta Sans + JetBrains Mono. Responsif nyata 390 px → 1280 px, tanpa bingkai ponsel 412 px.

## Roadmap Ringkas

1. **Fase 1 — PoC web.** Enam layar pelanggan dan mode peran dasar tersedia; live di Azure Static Web Apps. PDP, keranjang terpisah, struk toko dan proses pesanan admin masih gap.
2. **Fase 2 — Backend & pilot.** API NestJS/PostgreSQL live; berikutnya disarankan katalog per cabang, API admin dengan isolasi cabang, lalu data analitik owner. WhatsApp nyata dan payment gateway belum ada.
3. **Fase 3 — Integrasi Custom POS.** Workshop dengan tim IT, adapter yang disepakati, sinkronisasi stok/harga, injeksi order dan earn poin offline.
4. **Fase 4 — Native Android/iOS.** Expo, kamera scan, push notification, rilis store setelah alur web/API stabil.

Urutan berikutnya adalah usulan teknis, bukan komitmen tanggal; pemilik repo menentukan prioritas dan sign-off.

## Keamanan & Kepatuhan

- Webhook POS memakai HMAC-SHA256 + timestamp anti-replay; checkout memakai `Idempotency-Key` yang dijamin unique constraint database.
- Target RBAC memisahkan `customer`, `branch_admin`, dan `owner`, dengan isolasi `branch_id` yang ketat. Endpoint backend saat ini baru menerima `customer`.
- UU PDP: ekspor dan anonimisasi data member tersedia di prototipe legacy.
- Tidak ada secret produksi di repositori. `DATABASE_URL` Azure dan `JWT_SECRET` hanya ada di `backend/.env` lokal; secret default di prototipe hanya untuk pengembangan dan wajib diganti di produksi.

## Konvensi Kontribusi

Baca [`AGENTS.md`](AGENTS.md) sebelum mengubah kode. Ringkasnya: desain dulu dan bangun satu layar per satu, tanpa TODO/stub/alert palsu, tanpa emoji di UI, verifikasi di layar nyata, dan commit hanya untuk file yang relevan.
