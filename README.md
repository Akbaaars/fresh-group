# Fresh Group — Omnichannel E-Grocery, Loyalty & Executive Control

Platform belanja swalayan omnichannel untuk jaringan **Fresh Group** (pusat di Kota Jambi, ekspansi ke Palembang dan Tangerang). Repositori ini berisi **prototipe PWA interaktif** untuk pitching: etalase pelanggan, kartu member lintas kota, promo *Tebus Murah*, pemindaian/cek barcode, pemilih cabang lintas kota, antrean kasir, dan dashboard eksekutif. Migrasi UI terbaru dikerjakan sebagai PoC di [`web/`](web/); prototipe lama dipindahkan ke [`legacy/`](legacy/).

Dokumentasi produk dan arsitektur ada di folder [`docs/`](docs/):
[00 — Agents & Context](docs/00_agents_and_context.md) · [01 — PRD](docs/01_prd.md) · [02 — UI/UX Design System](docs/02_ui_ux_design_system.md) · [03 — Arsitektur & Custom POS](docs/03_architecture_and_custom_pos.md) · [04 — Database & API](docs/04_database_and_api_spec.md) · [05 — Security & Compliance](docs/05_security_and_compliance.md) · [06 — Roadmap](docs/06_development_roadmap.md) · [07 — Status Implementasi](docs/07_implementation_status.md)

Pedoman visual kanonik ada di [`DESIGN.md`](DESIGN.md); dokumen [02](docs/02_ui_ux_design_system.md) menjadi pointer ke sana.

---

## Status Implementasi

| Area | Status |
| :--- | :--- |
| Peta status fitur | **41 hijau · 16 merah · 20 belum** — lihat [docs/07](docs/07_implementation_status.md) |
| Prototipe PWA (customer + owner/cashier view) | Berjalan di repo ini (`npm run dev`) |
| PoC UI arah A · Clean Commerce (`web/`) | Berjalan — `npm run dev:web`, pedoman di [DESIGN.md](DESIGN.md) |
| Backend API `/v1` versi prototipe (Express + JSON store) | Berjalan, state disimpan di `.data/freshgroup-db.json` |
| Sinkronisasi POS (webhook HMAC-SHA256 + anti-replay) | Simulasi berjalan dan diuji unit test |
| OTP WhatsApp, pembayaran QRIS/VA, notifikasi WA | **Simulasi** (belum terhubung gateway nyata) |
| Backend produksi (PostgreSQL, Redis, JWT/RBAC, Zod, Custom POS Adapter) | **Roadmap** — lihat [docs/06](docs/06_development_roadmap.md) |
| Aplikasi native Android/iOS | **Roadmap** — saat ini hanya Web PWA |

---

## Fitur

### Mode Pelanggan
- Pemilih cabang lintas kota berupa daftar cabang dengan alamat, jam buka, dan WhatsApp.
- Katalog dengan harga, stok, dan promo per cabang; pencarian dan filter kategori.
- Halaman kampanye Promo JSM terpisah: hero + countdown, ringkasan hemat, filter/urutan, voucher regional, dan rak Tebus Murah.
- Keranjang dengan catatan per item, *Tebus Murah*, voucher, dan poin.
- Checkout *single-screen*: delivery/pick-up, slot waktu, metode bayar, idempoten di server.
- Kartu member digital (QR + barcode) dan modal cek barcode produk (input manual).
- Pelacakan pesanan, akun member, verifikasi OTP simulasi, ekspor dan anonimisasi data.

### Mode Owner / Kasir
- Dashboard KPI omzet lintas kota dan antrean pesanan per cabang.
- Kontrol stok dan harga promo per cabang, pembuatan voucher.
- Simulasi sinkronisasi POS dengan verifikasi HMAC-SHA256 dan proteksi replay.

### Platform
- PWA (manifest + Workbox service worker, instalasi ke perangkat).
- Server-side pricing: total, ongkir, voucher, dan poin dihitung ulang di server.
- Unit test untuk alur order, analitik, HMAC, dan rate limiter OTP.

---

## Teknologi

- **Frontend:** React 19, TypeScript, Vite 8, Tailwind CSS v4, Lucide, Motion
- **Backend:** Express 4 (`server.ts`), persistensi JSON lokal
- **PWA:** `vite-plugin-pwa` (Workbox)
- **Testing:** Node.js built-in test runner (`node:test`) via `tsx`

Stack produksi yang ditargetkan (NestJS/Express + Zod, PostgreSQL 16, Redis 7, React Native/Expo, Next.js) dijelaskan di [docs/03](docs/03_architecture_and_custom_pos.md) dan belum diimplementasikan di repo ini.

---

## Struktur Proyek

```text
├── AGENTS.md                  # Konstitusi kerja AI agent
├── DESIGN.md                  # Sistem desain kanonik (arah A · Clean Commerce)
├── docker-compose.yml         # PostgreSQL 16 + Redis 7 (Fase 2)
├── docs/                      # Dokumen 00–07 (produk, arsitektur, status implementasi)
├── design/concepts/           # Konsep visual & preview arah A/B
├── web/                       # Aplikasi pelanggan baru (PoC Vite), satu layar per satu
├── backend/                   # API NestJS (Fase 2, README target)
├── mobile/                    # Aplikasi Expo (Fase 4, README target)
├── legacy/                    # Prototipe lama: Express API + Vite + PWA
│   ├── server.ts              # Express: API /v1, HMAC POS, middleware Vite
│   ├── vite.config.ts         # Vite + VitePWA
│   ├── index.html             # Entry HTML lama
│   ├── public/                # Ikon PWA & aset statis lama
│   └── src/
│       ├── App.tsx            # State utama, mode Pelanggan / Owner
│       ├── components/        # CustomerHome, OwnerDashboard, BranchSelectorModal, dll.
│       ├── data/              # Seed cabang, produk, member, order
│       ├── hooks/             # Hook PWA install
│       ├── types/             # Tipe domain Fresh Group
│       └── utils/             # commerce.ts, security.ts, unit test
└── .env.example               # Template variabel environment
```

---

## Menjalankan Secara Lokal

### Prasyarat
- **Node.js 22.12+** (diuji pada Node 24). `npm start` menjalankan `server.ts` langsung, sehingga memerlukan Node yang mendukung *type stripping*.
- **npm** (repo ini memakai `npm`; lockfile `bun.lock` masih ada sebagai artefak lama).

### 1. Instalasi
```bash
npm install
```
> Jika npm melempar `ERESOLVE` terkait peer `esbuild` (Vite 8 vs `esbuild ^0.25`), jalankan `npm install --legacy-peer-deps`. Konflik ini akan dirapikan pada fase hardening.

### 2. Development
```bash
npm run dev
```
Perintah ini menjalankan prototipe lama dari `legacy/`. Server berjalan di `http://localhost:3000` dan mendengarkan `0.0.0.0`, sehingga bisa dibuka dari HP di jaringan yang sama (`http://<IP-lokal>:3000`).

### 3. Build & Jalankan Produksi
```bash
npm run build

# Linux/macOS/Git Bash
NODE_ENV=production npm start

# Windows PowerShell
$env:NODE_ENV="production"; npm start
```
`NODE_ENV=production` wajib di-set agar server menyajikan `dist/` (tanpa itu, `server.ts` menjalankan middleware Vite untuk development).

### 4. Verifikasi
```bash
npm run lint
npx tsx --test legacy/src/utils/commerce.test.ts
```

### 5. PoC UI baru (`web/`)
```bash
npm run dev:web      # http://localhost:5180
npm run lint:web     # tsc --noEmit
npm run build:web    # build produksi PoC
```
PoC memakai seed sendiri di `web/src/data/seed.ts` dan mengikuti [DESIGN.md](DESIGN.md). Aplikasi lama tetap berjalan lewat `npm run dev` (dari `legacy/`) dan tidak disentuh selama migrasi layar berlangsung.

### Environment
Server membaca `PORT` (default `3000`) dan `POS_WEBHOOK_SECRET` dari environment proses. Saat ini `.env` **belum** dimuat otomatis; set variabel lewat shell, atau tambahkan `import 'dotenv/config'` di `server.ts` bila ingin memakai `.env`.

---

## Endpoint API yang Tersedia (`/v1`)

| Method | Endpoint | Keterangan |
| :--- | :--- | :--- |
| `GET` | `/v1/health` | Status server |
| `GET` | `/v1/bootstrap` | Data awal member, wilayah, cabang, pesanan, voucher, audit log |
| `POST` | `/v1/auth/request-otp` | Permintaan OTP (rate limit 3x/10 menit, OTP simulasi) |
| `POST` | `/v1/auth/verify-otp` | Verifikasi OTP dan penerbitan access token |
| `GET` | `/v1/regions` | Daftar wilayah |
| `GET` | `/v1/branches` | Daftar cabang beserta koordinat & jam operasional |
| `GET` | `/v1/branches/:branchId/products` | Katalog dan harga regional per cabang |
| `POST` | `/v1/orders` | Buat pesanan (header `Idempotency-Key`, kalkulasi server-side) |
| `PATCH` | `/v1/admin/orders/:orderId/status` | Ubah status pesanan |
| `PATCH` | `/v1/admin/branches/:branchId/inventory/:productId` | Ubah stok/ketersediaan cabang |
| `POST` | `/v1/admin/vouchers` | Buat voucher promo |
| `GET` | `/v1/hq/analytics/summary` | Agregasi analitik lintas kota |
| `POST` | `/v1/integration/pos-sync/inventory` | Webhook stok POS (HMAC-SHA256 + timestamp anti-replay) |
| `POST` | `/v1/integration/pos-sync/simulate` | Simulasi sinkronisasi POS dari dashboard |
| `GET` | `/v1/member/export` | Ekspor data member (JSON) |
| `POST` | `/v1/member/anonymize` | Anonimisasi data member (UU PDP) |

Kontrak target jangka panjang (termasuk nama endpoint POS dan owner analytics versi produksi) ada di [docs/04](docs/04_database_and_api_spec.md).

---

## Catatan Keselarasan Dokumen vs Kode

Dokumen `docs/00`–`06` adalah **target resmi** ke depan; `docs/07` adalah peta status implementasinya. Implementasi prototipe saat ini masih berbeda di beberapa titik dan perlu diselaraskan saat masuk fase berikutnya:

1. **Seed member:** dokumen menetapkan `Budi Santoso` / `081274001122` / `FGJ-2026-8841` / 12.500 poin; seed kode masih `Ibu Sari Wulandari` / `FG-2026-88412`. Seed cabang sudah diselaraskan ke 4 cabang resmi (Jambi, Palembang, Tangerang).
2. **Peran:** dokumen memisahkan `customer` / `branch_admin` / `owner` (owner read-only, tanpa tombol kasir); UI prototipe baru punya 2 mode (Pelanggan dan Owner/Kasir), dan tab antrean kasir masih dapat diakses dari mode owner.
3. **Pindah cabang:** perpindahan cabang belum memvalidasi ulang isi keranjang terhadap stok cabang tujuan.
4. **Kontrak API:** nama endpoint belum seragam dengan docs/04 (`pos-sync/inventory` vs `stock`, `hq/analytics` vs `owner/analytics`), dan `GET /v1/orders`, `GET /v1/admin/orders`, serta `/v1/integration/pos-loyalty/earn` belum ada.
5. **Auth & data:** JWT/RBAC, branch guard, Zod, PostgreSQL/Redis, Payment Gateway, dan WhatsApp Business API masih roadmap; prototipe memakai token simulasi, validasi manual, dan JSON store.
6. **Stok:** safety stock buffer (default 2 unit) belum diterapkan pada katalog maupun validasi checkout.
7. **Custom POS:** baru tersedia webhook stok masuk (HMAC + anti-replay) dan simulasi dashboard; adapter `IPosAdapter`, injeksi pesanan ke POS, sinkronisasi terjadwal, dan point earn kasir fisik belum dibuat.
8. **Scan & promo:** dokumen menargetkan kamera native; implementasi masih input barcode manual. Halaman Promo punya countdown dari periode kampanye seed (`PROMO_CAMPAIGN`), belum dari backend.
9. **Tooling:** `strict` dan `noUncheckedIndexedAccess` belum aktif, ESLint/Prettier belum dikonfigurasi, `npm install` memerlukan penyesuaian peer dependency `esbuild`, dan `.env` belum dimuat otomatis (lihat bagian di atas).

Rincian centang per fitur ada di [docs/07 — Status Implementasi](docs/07_implementation_status.md).
