# AGENTS.md — Konstitusi Kerja Fresh Group

Aturan kerja untuk semua AI agent dan developer di repo ini. Dokumen ini sengaja tipis: detail teknis ada di sumber kanonik di bawah.

## Urutan Sumber Kebenaran

1. `docs/00_agents_and_context.md` — konteks bisnis, 3 peran, isolasi cabang, standar kualitas.
2. `DESIGN.md` — sistem desain kanonik (arah A · Clean Commerce).
3. `docs/03`–`docs/05` — target arsitektur, database/API, keamanan. Sebagian sudah diimplementasikan di `backend/` (skema 9 tabel inti + auth OTP + keranjang akun + orders); sisanya tetap target.
4. `docs/06_development_roadmap.md` — tahapan; `docs/07_implementation_status.md` — status terkini.

Jika ada konflik, urutan di atas menang. Dokumen baru tidak boleh membuat sumber kebenaran kedua.

## Fase Saat Ini (2026-11)

- Enam layar pelanggan sudah dimigrasikan ke PoC `web/` (Vite + React + TypeScript): Beranda → Belanja → Promo → Pesanan → Akun → Checkout, terverifikasi pada 390 px dan 1280 px. Sebelum katalog tampil, pelanggan wajib masuk (OTP) lalu memilih lokasi lewat gerbang **Pilih lokasi** (manual atau saran lokasi terdekat berizin); pilihan tersimpan per perangkat di `fresh-group.branch.v1`, dan cabang terkunci selama keranjang berisi.
- Mode demo tiga peran ada di `web/`: **Admin cabang** (satu cabang, toggle stok nyata, antrean kosong sampai API pesanan) dan **Owner HQ** (read-only tanpa tombol kasir; omzet/SLA ditandai belum tersedia). Pengalih peran terpisah dari alur pelanggan.
- Aplikasi lama tetap berjalan di `legacy/` (`npm run dev`) dan **tidak disentuh**; alur pesanan, kasir, dan owner lengkap masih di sana. PoC `web/` memakai API nyata untuk login OTP, keranjang akun (`GET/PUT /v1/cart`), checkout (`Idempotency-Key`), dan riwayat pesanan.
- Fase 2 backend sudah berjalan di `backend/` **tanpa Docker**: NestJS 12 ESM, env & payload Zod, migrasi PostgreSQL 9 tabel inti + `otp_challenges` + `member_cart_items` + seed, `GET /v1/health`, auth OTP PostgreSQL (HMAC, TTL, rate limit per nomor dan per IP), `POST /v1/orders` atomik, `GET /v1/orders`, `GET/PUT /v1/cart`, dan CORS untuk SWA. Database memakai PostgreSQL Azure lewat `DATABASE_URL` di `backend/.env` (di luar repo); API live di App Service `FreshGroup`.
- Fitur backend yang belum ada: Redis, katalog, endpoint admin/owner, payment gateway, pengiriman WhatsApp nyata (kode OTP masih ditampilkan sebagai simulasi), dan adapter POS. Jangan menambah endpoint atau modul tiruan.
- `mobile/` berisi README target saja; kodenya baru dibuat di Fase 4.
- `docker-compose.yml` (PostgreSQL 16 + Redis 7) tetap tersedia untuk lokal, tetapi bukan prasyarat Fase 2 saat ini.
- Langkah berikutnya ditentukan pemilik repo: menyambungkan database Azure, melengkapi endpoint baca/admin/owner, atau menyempurnakan PoC.

## Struktur Repo

- `web/` — aplikasi pelanggan (PoC Vite sekarang; target produksi Next.js saat Fase 2).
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

- Member: Beta Tester — `FGJ-2026-8841` — 12.500 poin.
- 4 cabang nyata: Sentot Ali Basya (Jambi, pusat), One Mayang (Jambi), Ulu (Palembang), Jatiuwung (Tangerang). Cabang fiktif lama (mis. Kaliwungu) tidak dipakai.
- Harga, stok, ongkir, dan promo mengikuti cabang aktif.

## Kualitas & Anti-Slop

- Detail: `.agents/skills/anti-slop-senior-pro/SKILL.md`.
- Ringkas: zero TODO/stub/alert palsu; strict TypeScript tanpa `any`/`@ts-ignore`; validasi Zod pada input form PoC dan batas API (`backend/src/orders/orders.schema.ts`, env, klaim JWT); setiap kontrol interaktif mengubah state atau memanggil API nyata.
- Verifikasi wajib sebelum menyatakan selesai: `npm run lint:web` + `npm run lint:code:web` + `npm run format:check:web` + `npm run build:web` untuk PoC, lalu cek layar nyata di 390 px dan 1280 px. Untuk backend: `npm run verify:api` (lint, ESLint, Prettier, 59 test, build).

## Alur Kerja

- Desain dulu, bangun satu layar per satu; minta sign-off sebelum pindah layar.
- Jangan mengubah file yang memiliki perubahan belum di-commit tanpa izin pemilik repo.
- Commit/push hanya ketika diminta eksplisit. Stage file spesifik, jangan `git add -A`.
