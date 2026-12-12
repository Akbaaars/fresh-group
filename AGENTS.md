# AGENTS.md — Konstitusi Kerja Fresh Group

Aturan kerja untuk semua AI agent dan developer di repo ini. Dokumen ini sengaja tipis: detail teknis ada di sumber kanonik di bawah.

## Urutan Sumber Kebenaran

1. `docs/00_agents_and_context.md` — konteks bisnis, 3 peran, isolasi cabang, standar kualitas.
2. `DESIGN.md` — sistem desain kanonik (arah A · Clean Commerce).
3. `docs/03`–`docs/05` — target arsitektur, database/API, keamanan. Sebagian sudah diimplementasikan di `backend/` (skema 9 tabel inti + auth OTP + keranjang akun + orders); sisanya tetap target.
4. `docs/06_development_roadmap.md` — tahapan; `docs/07_implementation_status.md` — status terkini.

Jika ada konflik, urutan di atas menang. Dokumen baru tidak boleh membuat sumber kebenaran kedua.

## Fase Saat Ini (2026-12-13)

- Aplikasi pelanggan `web/` (Vite + React + TypeScript) mencakup alur lengkap: Beranda (4-tab stage), Belanja (termasuk daftar rutin), Promo, Pesanan (online & struk toko), Akun (profil, alamat, poin, misi, voucher, kartu member & scanner), Checkout, serta gerbang **Pilih lokasi** (manual atau saran lokasi terdekat berizin; pilihan tersimpan di `fresh-group.branch.v1`, cabang terkunci selama keranjang berisi).
- Panel operasional peran di `web/` sudah terhubung ke API nyata: **Admin cabang** (`AdminScreen`), **Kurir** (`CourierScreen`), dan **HQ / CMS** (`HqScreen` + `CmsLoginScreen`).
- Katalog & pengaturan storefront dilayani dari API `backend/` (`CatalogModule`, `HqModule`), dengan fallback seed lokal di `web/src/data/product-catalog.ts` dan `backend/src/database/product-catalog.ts`. Master produk memuat 52 SKU inti dalam tujuh kategori resmi; barcode opsional dan stok seed bukan stok POS terverifikasi.
- Aplikasi lama tetap berjalan di `legacy/` (`npm run dev:legacy`) dan **tidak disentuh**.
- Backend `backend/` berjalan **tanpa Docker**: NestJS 12 ESM, validasi env & payload Zod, global `JwtAuthGuard` + `RolesGuard`, 14 file migrasi PostgreSQL (`001_init.sql` s.d. `012_ensure_hq_cms_columns.sql`, diterapkan otomatis saat boot lewat advisory lock — catatan: `006_*` dan `007_*` memiliki dua file historis, jangan ubah nama migrasi yang sudah diterapkan dan pastikan penomoran unik mulai `013_` ke depan). Modul aktif: `Health`, `Auth` (password + JWT), `Catalog`, `Cart`, `Orders` (atomik + idempotensi + cancel/review/simulate-pay), `Account` (profil, alamat, voucher, poin, misi, struk, routine-items), `Admin`, `Courier`, dan `Hq` (CMS & laporan CSV).
- PoC web live di Azure Static Web Apps (<https://ambitious-pebble-058eff000.5.azurestaticapps.net/>) dan API di Azure App Service melalui GitHub Actions. Status implementasi terkini tercatat di `docs/07_implementation_status.md`.
- Fitur backend yang belum ada: Redis 7, payment gateway nyata (pembayaran masih `simulate-pay`), pengiriman WhatsApp Business API nyata, dan adapter Custom POS (`IPosAdapter`). Jangan menambah endpoint atau modul tiruan.
- `mobile/` berisi README target saja; kodenya baru dibuat di Fase 4.
- `docker-compose.yml` (PostgreSQL 16 + Redis 7) tetap tersedia untuk lokal, tetapi bukan prasyarat saat ini.
- Prioritas teknis berikutnya: integrasi WhatsApp Business API nyata, payment gateway QRIS/VA, Redis 7 untuk rate limit/cache/TTL idempotensi, dan keputusan integrasi Custom POS. Pemilik repo memilih prioritas dan memberi sign-off sebelum implementasi.

## Struktur Repo

- `web/` — aplikasi pelanggan (PoC React + Vite, live di Azure Static Web Apps; migrasi Next.js tetap target jangka panjang yang memerlukan keputusan eksplisit).
- `backend/` — API NestJS Fase 2 (ESM): `src/`, `db/migrations/`, seed dan test.
- `mobile/` — aplikasi Expo (Fase 4, README saja).
- `legacy/` — prototipe lama (Vite + Express + JSON store) yang masih berjalan selama migrasi.
- `docs/`, `design/concepts/`, `DESIGN.md`, `AGENTS.md`, `.agents/skills/`.

## Constraint Keras

- Palet brand asli: hijau `#2e7d1e`, oranye `#f5820b`, merah `#d7192d`, netral warm stone. Dilarang emerald/gold, gradient ungu, atau glassmorphism.
- Web responsif nyata: acuan mobile 390 px, desktop 1280 px (kontainer 1200 px, grid 4 kolom). Bukan bingkai ponsel 412 px.
- Pemilih cabang tetap chip kota + kartu daftar. Tanpa peta interaktif atau D3 kecuali diminta eksplisit. Lokasi dipilih lewat gerbang sebelum katalog; saran **lokasi terdekat** hanya setelah izin browser eksplisit (koordinat tidak disimpan/dikirim), dan cabang terkunci selama keranjang berisi.
- Bahasa UI Indonesia, harga format `Rp` lokal, tanpa emoji di UI. Ikon `lucide-react` dengan `strokeWidth={1.75}`.
- Tidak ada pesanan palsu, hitung mundur rekaan, gamifikasi, atau klaim fitur yang belum berfungsi.
- Fitur bersama tidak boleh diturunkan menjadi lokal-only/offline. Konfigurasi Supabase/Vercel, connection string Azure, dan `JWT_SECRET` berada di luar repo (`backend/.env`).

## Seed Baku

- Akun seed di `backend/src/database/seed-data.ts` & `migrations.ts`: member utama (12.500 poin), admin cabang (`FGA-JMB-01` / `branch_admin`), admin pusat (`FGH-2026-0001` / `hq_admin`), dan kurir (`FGC-JMB-01` / `courier`).
- 9 cabang aktif pada seed backend (4 Jambi: One Mayang, Tugu Juang, Talang Bakung, Selincah; 4 Palembang: Ulu, Sekip, Sukabangun, Talang Keramat; 1 Tangerang: Jatiuwung). Cabang fiktif lama (mis. Kaliwungu) tidak dipakai.
- Katalog master berisi 52 SKU dalam kategori Sembako, Makanan, Susu & Minum, Buah Segar, Sayuran, Perawatan Diri, dan Rumah Tangga. Jangan mengarang barcode atau menganggap stok seed sebagai stok POS aktual.
- Harga, stok, ongkir, dan promo mengikuti cabang aktif.

## Kualitas & Anti-Slop

- Detail: `.agents/skills/anti-slop-senior-pro/SKILL.md`.
- Ringkas: zero TODO/stub/alert palsu; strict TypeScript tanpa `any`/`@ts-ignore`; validasi Zod pada input form PoC dan batas API (`backend/src/orders/orders.schema.ts`, env, klaim JWT); setiap kontrol interaktif mengubah state atau memanggil API nyata.
- Verifikasi wajib sebelum menyatakan selesai: `npm run lint:web` + `npm run lint:code:web` + `npm run format:check:web` + `npm run build:web` untuk PoC, lalu cek layar nyata di 390 px dan 1280 px. Untuk backend: `npm run verify:api` (lint, ESLint, Prettier, 59 test, build).

## Alur Kerja

- Desain dulu, bangun satu layar per satu; minta sign-off sebelum pindah layar.
- Jangan mengubah file yang memiliki perubahan belum di-commit tanpa izin pemilik repo.
- Commit/push hanya ketika diminta eksplisit. Stage file spesifik, jangan `git add -A`.

<!-- antislop:start -->
## antislop
For UI, copy, people, mobile layout, code comments, or a pixel clone from a reference, read these installed skill files directly (use these paths even if a same-named global skill exists):
- Core filter, UI, copy, or code comments: `antislop`: `.agents/skills/antislop/SKILL.md`
- UI / visual: `antislop-ui`: `.agents/skills/antislop-ui/SKILL.md`
- Copy & text: `antislop-copywriting`: `.agents/skills/antislop-copywriting/SKILL.md`
- People: `antislop-human`: `.agents/skills/antislop-human/SKILL.md`
- Mobile / responsive: `antislop-layoutmobile`: `.agents/skills/antislop-layoutmobile/SKILL.md`
- Code comments: `antislop-code`: `.agents/skills/antislop-code/SKILL.md`
- Pixel clone or measured design spec: `antislop-pixel`: `.agents/skills/antislop-pixel/SKILL.md`
Before starting UI, web, copy, or code comment work, follow the core's "Two Usage Modes" section in strict order: explicit session instruction first, then global preference, then ask. A session instruction always wins. For a resolved mode, say `antislop active: <mode> (session override).` or `antislop active: <mode> (global preference).` once before presenting findings or making edits, using the actual mode and source. Acknowledging the user's request without naming the source does not replace this notice. For a task with no UI, copy, interface, or comment surface, do not load or apply antislop and do not ask the mode question.
Only an explicit choice of antislop during or after selects a session mode. A request to review, audit, or avoid file edits does not select a mode; read the global preference in that case. Another skill's mode does not select antislop's mode.
If the mode is unresolved, ask during/after and end the response; wait for the answer before any UI review, planning, or concept. For read-only tasks, put the active-mode notice only at the start of the final answer, never in progress messages. For editing tasks, announce before the first edit and omit it from the final answer.
To update antislop later: `npx antislop-ai --update`, or run `npx antislop-ai` and pick Overwrite them.
<!-- antislop:end -->
