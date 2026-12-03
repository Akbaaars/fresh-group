---
name: fresh-group-ui-ux
description: Sistem desain Fresh Group arah A · Clean Commerce — palet brand asli, responsif 390/1280, kepadatan ala Alfagift/Klik Indomaret. Gunakan untuk semua pekerjaan UI di web/ maupun layar produksi.
---

# Fresh Group UI/UX — Arah A · Clean Commerce

Sumber kanonik: `DESIGN.md`. Jika skill ini berbeda dengan `DESIGN.md`, `DESIGN.md` menang.

## Arah

Bersih, padat, terpercaya. Putih sebagai kanvas, border 1px, radius kecil, hierarki lewat ukuran dan jarak — bukan bayangan tebal atau efek dekoratif. Kepadatan mengacu pada Alfagift/Klik Indomaret, tetapi identitas tetap Fresh.

## Palet (constraint keras)

| Token | Nilai | Pemakaian |
| :--- | :--- | :--- |
| `--fresh` | `#2e7d1e` | Aksi utama, harga, status aktif |
| `--brand` | `#f5820b` | Aksesori brand, sorotan sekunder |
| `--promo` | `#d7192d` | Diskon, harga promo, urgensi |
| `--stone-*` | netral hangat | Latar, border, teks sekunder |

Dilarang: emerald `#059669`, amber `#F59E0B`, orange `#EA580C`, gradient ungu, glassmorphism.

## Tipografi

- Plus Jakarta Sans (UI), JetBrains Mono (kode member, angka tabular).
- Bobot maksimum 700. Angka harga memakai `font-variant-numeric: tabular-nums`.

## Responsif

- Mobile acuan 390 px; desktop 1280 px. Satu breakpoint: `@media (min-width: 900px)`.
- Desktop: kontainer `max-width: 1200px`, nav atas, grid produk 4 kolom, rail promo menjadi grid 4 kolom.
- Mobile: bottom nav 5 tab, header sticky, grid produk 3 kolom, kartu ke-4 flash disembunyikan.
- Dilarang bingkai ponsel 412 px di desktop.
- Header Akun tetap lengket dan hijau; latar di bawah header memakai gradasi hijau Beranda yang memudar ke konten.
- Kategori resmi: Sembako, Makanan, Susu & Minum, Buah Segar, Sayuran, Perawatan Diri, dan Rumah Tangga.

## Shell

- Header dua tingkat: baris 1 hijau berisi logo, pemilih cabang (nama + kota · mode · jam buka, berganti ikon kunci saat keranjang berisi), dan notifikasi; baris 2 pencarian lengket + tombol Scan dan Favorit.
- Bottom nav: Beranda, Belanja, Promo, Pesanan, Akun.
- Target sentuh minimum 44 px. Fokus keyboard terlihat. `prefers-reduced-motion` dihormati.

## Urutan Beranda

Pencarian + Scan + favorit → strip member → hero → baris kepercayaan → 7 kategori → Harga Super → rail Promo akhir pekan → Penawaran terbaik → garansi.

## Aturan Komponen

- Tombol "+ Tambah" berubah menjadi stepper saat qty > 0. Produk habis: tombol nonaktif bertuliskan "Stok habis".
- Harga promo selalu menampilkan harga asli dicoret dan persentase diskon.
- Pemilih cabang: chip kota + kartu daftar (alamat, jarak, jam, gratis ongkir). Tanpa peta/D3. Gerbang **Pilih lokasi** tampil sebelum katalog; tombol **Gunakan lokasi terdekat** meminta izin browser eksplisit dan jarak ditulis `±`; cabang terkunci selama keranjang berisi.
- Sheet: scrim, tutup dengan ESC, kunci scroll body.
- Jangan menampilkan fitur yang belum berfungsi; gunakan placeholder jujur "tahap PoC".

## Anti-Slop

Tanpa emoji, tanpa badge berlebihan, tanpa kartu bertumpuk bayangan, tanpa animasi dekoratif. Setiap elemen harus punya alasan fungsional.
