# Fresh Group — Omnichannel Retail & Loyalty

Platform web full-stack & PWA (*Progressive Web App*) untuk ekosistem belanja swalayan omnichannel **Fresh Group** lintas kota (**Jambi HQ**, **Palembang**, dan **Kaliwungu**).

Aplikasi ini menggabungkan etalase belanja pelanggan dengan sistem loyalitas lintas cabang, penawaran *Tebus Murah* otomatis, pemindai barcode produk, peta distribusi cabang interaktif berbasis **D3**, serta dashboard eksekutif dan sinkronisasi POS (*Point of Sale*) terverifikasi HMAC-SHA256.

---

## Fitur Utama

### 1. Pelanggan (Customer Storefront)
- **Pemilih Cabang & Peta Interaktif D3 (`BranchMapD3`)**:
  - Visualisasi koridor geografis **Sumatera, Bangka, dan Jawa** menggunakan `d3.geoMercator()` + `d3.geoPath()` serta navigasi `d3.zoom()`.
  - Mode **Peta Nasional** (jalur distribusi dari Jambi HQ) dan **Fokus Kota** (*JBI / PLM / KLW*) untuk memilih langsung salah satu dari **7 cabang** di 3 kota.
- **Katalog & Harga Regional Dinamis**: Harga, status promo JSM (*Jumat–Sabtu–Minggu*), dan stok produk otomatis mengikuti cabang aktif.
- **Keranjang, *Tebus Murah*, & Checkout**:
  - Penghitungan *Tebus Murah*, gratis ongkir per ambang cabang, voucher lintas kota/khusus wilayah, dan pemakaian *Fresh Poin* dihitung secara *server-side*.
  - Mendukung pengantaran kurir lokal maupun **Ambil di Toko** (*Click & Collect*), serta pembayaran QRIS, Transfer Bank, atau COD.
- **QR Member Kasir & Pemindai Barcode**: Kartu member digital (`FG-2026-88412`) untuk scan di kasir fisik dan modal pemindai barcode produk (`BarcodeScannerModal`).
- **Keamanan & Privasi (UU PDP)**: Verifikasi OTP dengan *rate limiter*, ekspor data member JSON, serta fitur anonimisasi data member.
- **Dukungan PWA**: Instalasi aplikasi ke perangkat dan *offline caching* via `vite-plugin-pwa`.

### 2. Mode Owner / Kasir & HQ Analytics
- **Antrean Pesanan Cabang**: Pembaruan status pesanan *real-time* (`Menunggu` → `Disiapkan` → `Siap Diambil` / `Dikirim` → `Selesai`) beserta generator pesan notifikasi WhatsApp otomatis.
- **Manajemen Stok & Voucher**: Penyesuaian stok produk per cabang dan pembuatan voucher promo nasional maupun regional.
- **Sinkronisasi POS (`HMAC-SHA256`)**: Simulasi dan endpoint webhook sinkronisasi inventaris POS dengan verifikasi tanda tangan HMAC-SHA256 & proteksi *anti-replay*.
- **Ringkasan Analitik HQ**: Agregasi pendapatan dan statistik performa multi-kota.

---

## Teknologi yang Digunakan

- **Frontend**: React 19, TypeScript, Tailwind CSS v4, Lucide Icons, Motion, D3 (`d3` + `@types/d3`)
- **Backend**: Express.js (`server.ts`) dengan persistensi state lokal JSON (`.data/freshgroup-db.json`)
- **Build & PWA**: Vite 8, `vite-plugin-pwa` (Workbox)
- **Testing**: Node.js built-in test runner (`node:test`) dijalankan via `tsx`
- **Panduan Desain & Anti-Slop**: Lihat [`docs/DESIGN_SYSTEM_AND_ANTI_SLOP.md`](docs/DESIGN_SYSTEM_AND_ANTI_SLOP.md)

---

## Struktur Proyek

```text
├── server.ts                  # Server Express + API /v1/* & middleware Vite
├── vite.config.ts             # Konfigurasi Vite & VitePWA manifest/service worker
├── index.html                 # Entry HTML
├── public/                    # Ikon PWA & aset statis
├── src/
│   ├── App.tsx                # State utama & switching Mode Pelanggan / Owner
│   ├── components/            # Komponen UI (CustomerHome, BranchMapD3, OwnerDashboard, dll.)
│   ├── data/                  # Data awal cabang, wilayah, produk, dan member
│   ├── hooks/                 # Custom hooks (PWA install prompt)
│   ├── types/                 # Definisi TypeScript domain Fresh Group
│   └── utils/                 # Logika bisnis (commerce.ts), keamanan (security.ts), & unit test
└── .env.example               # Template environment variables
```

---

## Cara Menjalankan Secara Lokal

### Prasyarat
- **Node.js** v20+ dan **npm**

### 1. Instalasi Dependensi
```bash
npm install
```

### 2. Konfigurasi Environment (Opsional)
Salin `.env.example` menjadi `.env` dan sesuaikan bila diperlukan:
```bash
cp .env.example .env
```

### 3. Menjalankan Mode Development
Aplikasi berjalan pada port **3000** (`http://localhost:3000`):
```bash
npm run dev
```

### 4. Build Produksi & Menjalankan Server Produksi
```bash
npm run build
npm start
```

### 5. Verifikasi TypeScript & Unit Test
```bash
npm run lint
npx tsx --test src/utils/commerce.test.ts
```

---

## Ringkasan Endpoint API (`/v1/*`)

| Method | Endpoint | Deskripsi |
| :--- | :--- | :--- |
| `GET` | `/v1/health` | Pemeriksaan status server |
| `GET` | `/v1/bootstrap` | Data awal member, wilayah, cabang, pesanan, voucher, & log |
| `GET` | `/v1/regions` | Daftar wilayah layanan |
| `GET` | `/v1/branches` | Daftar seluruh cabang beserta koordinat & jam operasional |
| `GET` | `/v1/branches/:branchId/products` | Katalog produk & harga regional untuk cabang tertentu |
| `POST` | `/v1/orders` | Pembuatan pesanan baru (idempoten, validasi stok & kalkulasi server) |
| `PATCH` | `/v1/admin/orders/:orderId/status` | Pembaruan status pesanan oleh kasir/owner |
| `PATCH` | `/v1/admin/branches/:branchId/inventory/:productId` | Pembaruan stok cabang |
| `POST` | `/v1/admin/vouchers` | Pembuatan voucher promo baru |
| `GET` | `/v1/hq/analytics/summary` | Agregasi analitik lintas kota |
| `POST` | `/v1/auth/request-otp` & `/v1/auth/verify-otp` | Permintaan & verifikasi OTP dengan *rate limiter* |
| `POST` | `/v1/integration/pos-sync/inventory` | Webhook sinkronisasi stok POS bertanda tangan HMAC-SHA256 |
| `POST` | `/v1/integration/pos-sync/simulate` | Simulasi sinkronisasi POS dari dashboard |
| `GET` | `/v1/member/export` & `POST` `/v1/member/anonymize` | Ekspor & anonimisasi data member (UU PDP) |
