# AGENTS.md — Konstitusi Kerja Fresh Group

Aturan kerja untuk semua AI agent dan developer di repo ini. Dokumen ini sengaja tipis: detail teknis ada di sumber kanonik di bawah.

## Urutan Sumber Kebenaran

1. `docs/00_agents_and_context.md` — konteks bisnis, 3 peran, isolasi cabang, standar kualitas.
2. `DESIGN.md` — sistem desain kanonik (arah A · Clean Commerce).
3. `docs/03`–`docs/05` — target arsitektur, database/API, keamanan (belum diimplementasikan).
4. `docs/06_development_roadmap.md` — tahapan; `docs/07_implementation_status.md` — status terkini.

Jika ada konflik, urutan di atas menang. Dokumen baru tidak boleh membuat sumber kebenaran kedua.

## Fase Saat Ini (2026-11)

- Enam layar pelanggan sudah dimigrasikan ke PoC `web/` (Vite + React + TypeScript): Beranda → Belanja → Promo → Pesanan → Akun → Checkout, terverifikasi pada 390 px dan 1280 px.
- Mode demo tiga peran ada di `web/`: **Admin cabang** (satu cabang, toggle stok nyata, antrean kosong sampai API pesanan) dan **Owner HQ** (read-only tanpa tombol kasir; omzet/SLA ditandai belum tersedia). Pengalih peran terpisah dari alur pelanggan.
- Aplikasi lama tetap berjalan di `legacy/` (`npm run dev`) dan **tidak disentuh**; alur pesanan, kasir, dan owner lengkap masih di sana. PoC `web/` belum membuat pesanan nyata.
- `backend/` dan `mobile/` berisi README target saja; kodenya baru dibuat di Fase 2 dan Fase 4. Jangan menambah modul tiruan, folder kosong, atau infrastruktur prematur.
- `docker-compose.yml` (PostgreSQL 16 + Redis 7) disiapkan untuk Fase 2 dan belum dipakai PoC.
- Langkah berikutnya ditentukan pemilik repo: mulai Fase 2 backend atau lanjutkan penyempurnaan PoC.

## Struktur Repo

- `web/` — aplikasi pelanggan (PoC Vite sekarang; target produksi Next.js saat Fase 2).
- `backend/` — API NestJS (Fase 2, README saja).
- `mobile/` — aplikasi Expo (Fase 4, README saja).
- `legacy/` — prototipe lama (Vite + Express + JSON store) yang masih berjalan selama migrasi.
- `docs/`, `design/concepts/`, `DESIGN.md`, `AGENTS.md`, `.agents/skills/`.

## Constraint Keras

- Palet brand asli: hijau `#2e7d1e`, oranye `#f5820b`, merah `#d7192d`, netral warm stone. Dilarang emerald/gold, gradient ungu, atau glassmorphism.
- Web responsif nyata: acuan mobile 390 px, desktop 1280 px (kontainer 1200 px, grid 4 kolom). Bukan bingkai ponsel 412 px.
- Pemilih cabang tetap chip kota + kartu daftar. Tanpa peta interaktif atau D3 kecuali diminta eksplisit.
- Bahasa UI Indonesia, harga format `Rp` lokal, tanpa emoji di UI. Ikon `lucide-react` dengan `strokeWidth={1.75}`.
- Tidak ada pesanan palsu, hitung mundur rekaan, gamifikasi, atau klaim fitur yang belum berfungsi.
- Fitur bersama tidak boleh diturunkan menjadi lokal-only/offline. Konfigurasi Supabase/Vercel berada di luar repo.

## Seed Baku

- Member: Budi Santoso — `FGJ-2026-8841` — 12.500 poin.
- 4 cabang nyata: Sentot Ali Basya (Jambi, pusat), One Mayang (Jambi), Ulu (Palembang), Jatiuwung (Tangerang). Cabang fiktif lama (mis. Kaliwungu) tidak dipakai.
- Harga, stok, ongkir, dan promo mengikuti cabang aktif.

## Kualitas & Anti-Slop

- Detail: `.agents/skills/anti-slop-senior-pro/SKILL.md`.
- Ringkas: zero TODO/stub/alert palsu; strict TypeScript tanpa `any`/`@ts-ignore`; validasi Zod pada input form PoC dan batas API saat backend ada; setiap kontrol interaktif mengubah state atau memanggil API nyata.
- Verifikasi wajib sebelum menyatakan selesai: `npm run lint:web` + `npm run lint:code:web` + `npm run format:check:web` + `npm run build:web` untuk PoC, lalu cek layar nyata di 390 px dan 1280 px.

## Alur Kerja

- Desain dulu, bangun satu layar per satu; minta sign-off sebelum pindah layar.
- Jangan mengubah file yang memiliki perubahan belum di-commit tanpa izin pemilik repo.
- Commit/push hanya ketika diminta eksplisit. Stage file spesifik, jangan `git add -A`.
