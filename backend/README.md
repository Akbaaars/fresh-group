# backend/ — API NestJS (Fase 2)

Status per **21 November 2026**: Fase 2 dimulai **tanpa Docker**. Yang sudah ada:

- Scaffold **NestJS 12 (ESM) + TypeScript ketat**, validasi environment dan payload dengan **Zod**, pool `pg`.
- Migrasi **PostgreSQL 9 tabel inti** + sequence nomor invoice, runner migrasi, dan seed demo resmi.
- `POST /v1/orders` atomik: JWT pelanggan, `Idempotency-Key` UUID v4, hitung ulang harga/ongkir/voucher/poin di server, safety stock, pengurangan stok, ledger poin immutable, dan replay idempoten.
- `GET /v1/health` yang melaporkan status database.
- 31 test: 20 unit (pricing + Zod) dan 11 integrasi yang menjalankan **PostgreSQL sungguhan via PGlite** (WASM, tanpa Docker).

Database target memakai **Azure Database for PostgreSQL**. Connection string disimpan di `backend/.env` (di luar git); repo ini tidak memuat kredensial. Redis, OTP WhatsApp, endpoint admin/owner, payment gateway, dan adapter POS **belum dibuat**.

## Stack

| Lapisan | Pilihan |
| :--- | :--- |
| Runtime | Node.js 22.12+ (diuji Node 24), ESM |
| Framework | NestJS 12 + Express |
| Database | PostgreSQL 16 (skema kompatibel; diuji pada PGlite/PostgreSQL 17 WASM) |
| Query | `pg` Pool + transaksi manual (`BEGIN`/`COMMIT`) |
| Validasi | Zod 4 pada env, payload API, dan seed/test |
| Auth | JWT HS256 (`jsonwebtoken`), guard peran pelanggan |

## Struktur

```text
backend/
├── db/migrations/001_init.sql     # 9 tabel inti, constraint, index, sequence invoice
├── src/
│   ├── auth/                      # JWT klaim, guard pelanggan, CLI token dev
│   ├── common/                    # ZodValidationPipe
│   ├── config/env.ts              # env tervalidasi Zod + muat backend/.env
│   ├── database/                  # Pool, transaksi, migrasi, seed, tipe query
│   ├── orders/                    # schema, pricing murni, service atomik, controller, test
│   ├── app.module.ts
│   ├── health.controller.ts
│   └── main.ts
├── .env.example
├── nest-cli.json
├── package.json
└── tsconfig.json
```

## Menyiapkan Database (Azure PostgreSQL)

1. Buat **Azure Database for PostgreSQL – Flexible Server**, database `fresh_group`, lalu izinkan IP mesin Anda pada firewall server.
2. Salin contoh env dan isi kredensial:

   ```bash
   cp backend/.env.example backend/.env
   ```

   | Variabel | Keterangan |
   | :--- | :--- |
   | `DATABASE_URL` | Connection string dari portal Azure, mis. `postgresql://user:pass@server.postgres.database.azure.com:5432/fresh_group` |
   | `DATABASE_SSL` | `true` untuk Azure (TLS wajib), `false` hanya untuk PostgreSQL lokal |
   | `JWT_SECRET` | Minimal 32 karakter acak; jangan commit |
   | `JWT_TTL_HOURS` | Masa berlaku token dev, default `24` |
   | `PORT` | Default `3001` |
   | `NODE_ENV` | `development` / `test` / `production` |

3. Install dependency dari root repo (sekali untuk web, legacy, dan backend):

   ```bash
   npm install --legacy-peer-deps
   ```

   `--legacy-peer-deps` dipakai karena peer `esbuild` Vite 8 belum cocok dengan pin `esbuild` repo.

4. Jalankan migrasi lalu seed demo (seed **hanya** untuk demo/pitching):

   ```bash
   npm run db:migrate
   npm run db:seed
   ```

   Migrasi memakai advisory lock + tabel infrastruktur `schema_migrations`; 9 tabel domain tetap sesuai [docs/04](../docs/04_database_and_api_spec.md).

5. Buat token dev untuk member seed, lalu jalankan API:

   ```bash
   npm run token:dev            # default: FGJ-2026-8841
   npm run dev:api              # http://localhost:3001/v1/health
   ```

## Endpoint yang Sudah Ada

| Method | Endpoint | Auth | Keterangan |
| :--- | :--- | :--- | :--- |
| `GET` | `/v1/health` | — | `200` jika PostgreSQL terjangkau, `503` jika tidak |
| `POST` | `/v1/orders` | Bearer JWT `customer` | Checkout atomik wajib `Idempotency-Key` UUID v4 |

Endpoint lain di [docs/04](../docs/04_database_and_api_spec.md) (OTP, katalog, riwayat, admin, owner, integrasi POS) belum diimplementasikan. Jangan menambah stub yang mengembalikan data palsu.

### Contoh `POST /v1/orders`

Gunakan UUID seed dari tabel di bawah. Contoh pickup dengan pembayaran kasir:

```bash
curl -X POST http://localhost:3001/v1/orders \
  -H "Authorization: Bearer $TOKEN" \
  -H "Idempotency-Key: 9f1c1b2a-7d3e-4b5a-9c8d-0e1f2a3b4c5d" \
  -H "Content-Type: application/json" \
  -d '{
    "branch_id": "22222222-2222-4222-8222-222222222201",
    "fulfillment_type": "pickup",
    "delivery_slot": "Ambil sore ini",
    "payment_method": "KASIR",
    "voucher_code": "FRESHHEMAT10",
    "use_points": true,
    "items": [
      { "product_id": "44444444-4444-4444-8444-444444444401", "qty": 1, "notes": "pilih yang masih utuh" }
    ]
  }'
```

Contoh respons (nilai mengikuti seed):

```json
{
  "order": {
    "order_number": "INV-FGJMB01-20261121-0001",
    "fulfillment_type": "pickup",
    "subtotal": 67900,
    "discount_amount": 10000,
    "points_redeemed": 12500,
    "shipping_fee": 0,
    "grand_total": 45400,
    "points_earned": 45,
    "payment_method": "KASIR",
    "payment_status": "pending",
    "order_status": "pending",
    "items": [{ "name": "Beras Pulen Wangi Keluarga", "qty": 1, "unit_price": 67900 }]
  },
  "member": { "points_balance": 45 }
}
```

Mengulang request dengan `Idempotency-Key` yang sama mengembalikan pesanan yang sama dengan HTTP `200` dan `"idempotent_replay": true`; stok dan poin tidak berubah lagi.

### ID seed demo

| Entitas | ID |
| :--- | :--- |
| Member Budi Santoso | `33333333-3333-4333-8333-333333333301` |
| Cabang Sentot Ali Basya | `22222222-2222-4222-8222-222222222201` |
| Cabang One Mayang | `22222222-2222-4222-8222-222222222202` |
| Cabang Ulu | `22222222-2222-4222-8222-222222222203` |
| Cabang Jatiuwung | `22222222-2222-4222-8222-222222222204` |
| Beras Pulen 5 Kg | `44444444-4444-4444-8444-444444444401` |
| Minyak Goreng 2 L | `44444444-4444-4444-8444-444444444402` |
| Apel & Jeruk 1 Kg | `44444444-4444-4444-8444-444444444403` |
| Susu UHT 1 L | `44444444-4444-4444-8444-444444444404` |
| Telur (habis) | `44444444-4444-4444-8444-444444444405` |
| Tebus Murah minyak | `44444444-4444-4444-8444-444444444406` |
| Tebus Murah gula | `44444444-4444-4444-8444-444444444407` |
| Tebus Murah susu | `44444444-4444-4444-8444-444444444408` |

## Aturan Server-Side

- **Harga klien diabaikan.** Harga efektif = `promo_price` bila ada, jika tidak `base_price` dari `branch_inventories` cabang aktif.
- **Stok efektif** = `stock_qty - safety_stock_buffer` (default 2). Item yang `is_available = false` atau stok efektif kurang dari qty ditolak `409 STOCK_UNAVAILABLE`.
- **Gratis ongkir** untuk pickup, atau delivery saat subtotal mencapai `free_shipping_min`. Selain itu `delivery_fee` cabang dikenakan.
- **Voucher** divalidasi aktif, belum kedaluwarsa, kuota > 0, dan minimum belanja. Voucher tidak valid menghasilkan `400`, bukan diabaikan diam-diam. Kuota berkurang satu per pesanan sah.
- **Tebus Murah** hanya sah jika subtotal produk non-Tebus mencapai `products.tebus_murah_min_spend` (seed: Rp 50.000). Jika belum, pesanan ditolak `400 TEBUS_MURAH_MIN_SPEND`. Ambang ini per produk mengikuti docs/04; PoC `web/` masih memakai ambang per cabang dan akan diselaraskan saat integrasi.
- **Poin** bernilai 1 poin = Rp 1. Penukaran dibatasi sampai tagihan setelah voucher/ongkir; poin baru = `floor(grand_total / 1000)`. Mutasi redeem dan earn ditulis ke `point_ledgers` dengan `balance_after` berurutan di transaksi yang sama.
- **Idempotensi** dijaga unique constraint `orders.idempotency_key`. Ini lebih ketat dari jendela Redis 24 jam yang ditargetkan, dan tetap aman saat request paralel. Redis belum tersedia sehingga rate limit OTP belum ada.
- **Nomor invoice** memakai sequence PostgreSQL: `INV-<kode cabang tanpa dash>-<YYYYMMDD WIB>-<urut>`, unik walau request bersamaan.
- **Pembayaran** dicatat `pending`; `KASIR` hanya untuk pickup. Payment gateway belum terhubung, jadi tidak ada status `paid` palsu.
- **Branch admin & owner** belum punya endpoint. `POST /v1/orders` hanya menerima peran `customer` dan memeriksa ulang peran dari database.

## Verifikasi

```bash
npm run lint:api          # tsc6 strict: src + test
npm run lint:code:api     # ESLint backend/src
npm run format:check:api  # Prettier
npm run test:api          # 20 unit + 11 integrasi PGlite
npm run build:api         # nest build -> backend/dist
```

Hasil terakhir 21 November 2026: 31/31 test lolos, typecheck dan ESLint bersih, `nest build` berhasil. Smoke test dijalankan tanpa database hidup: `POST /v1/orders` tanpa token → `401`, body kosong dengan token → `400 VALIDATION_ERROR`, `GET /v1/health` → `503 database down` (bukan crash). Uji integrasi memakai PGlite sehingga transaksi, constraint, dan trigger SQL nyata dieksekusi tanpa Docker.

## Deploy API ke Azure App Service

Workflow [`.github/workflows/azure-app-service-api.yml`](../.github/workflows/azure-app-service-api.yml) membangun, menguji, dan mengemas API ke App Service Linux. Workflow sengaja tidak memakai build default App Service karena `npm start` di root repo menjalankan prototipe `legacy/`, bukan API ini.

### 1. Buat Web App

| Field | Nilai |
| :--- | :--- |
| Publish | **Code** |
| Runtime | **Node 22 LTS**, Linux |
| Pricing plan | **Free F1** (demo) |
| Region | Sama dengan PostgreSQL |

### 2. Application settings

| Nama | Nilai |
| :--- | :--- |
| `DATABASE_URL` | Connection string Azure PostgreSQL |
| `DATABASE_SSL` | `true` |
| `JWT_SECRET` | String acak 32+ karakter, berbeda dari `.env` lokal |
| `NODE_ENV` | `production` |
| `PORT` | `8080` |
| `SCM_DO_BUILD_DURING_DEPLOYMENT` | `false` |

### 3. Startup Command

Di **Configuration → General settings → Startup Command**:

```bash
node backend/dist/main.js
```

Jangan biarkan kosong. Tanpa startup command, App Service menjalankan `npm start` root yang menyalakan aplikasi legacy.

### 4. Sambungkan GitHub

1. Di App Service → **Overview → Get publish profile** / **Download publish profile**.
2. Di repo GitHub → **Settings → Secrets and variables → Actions**:
   - Secret `AZURE_WEBAPP_PUBLISH_PROFILE` = isi file publish profile.
   - Variable `AZURE_WEBAPP_NAME` = nama Web App (opsional; default workflow `fresh-group-api`).
3. Jalankan workflow **Deploy API (Azure App Service)** secara manual atau push perubahan ke `backend/`.

### 5. Verifikasi

```bash
curl https://NAMA-APP.azurewebsites.net/v1/health
```

Harus `200` dengan `"database": "up"`. Request pertama bisa lambat karena F1 tidak mendukung Always On.

F1 dibatasi 60 CPU menit/hari, 1 GB storage, dan tanpa custom domain. Untuk pilot dengan pemakaian nyata, naikkan plan setelah anggaran dan kebutuhan SLA disepakati.

## Belum Dibuat (Fase 2 lanjutan)

1. Auth OTP WhatsApp + rate limit (butuh Redis 7 atau penyimpanan sementara tervalidasi).
2. `GET /v1/orders`, `GET /v1/admin/orders`, `PATCH` status & stok, guard isolasi `assigned_branch_id`, dan blokir mutasi untuk `owner`.
3. `GET /v1/owner/analytics/summary?period=`.
4. Payment gateway QRIS/VA dan notifikasi WhatsApp.
5. `IPosAdapter` + `POS_ADAPTER_MODE` (`StandaloneDashboardAdapter` lebih dulu).
6. Integrasi PoC `web/` ke API ini (ganti seed lokal dengan fetch nyata) setelah endpoint baca tersedia; CORS backend belum diaktifkan, jadi browser dari domain Static Web Apps belum bisa memanggil API sampai konfigurasi itu ditambahkan.
