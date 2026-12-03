# 02 — UI/UX Design System (Pointer)

> Dokumen ini adalah penunjuk singkat. **Sumber kanonik sistem desain adalah [`DESIGN.md`](../DESIGN.md).** Dokumen 02 versi lama (benchmark Alfagift/Stitch) sudah tidak berlaku. Status layar dan gap implementasi terkini ada di [`docs/07`](07_implementation_status.md).

---

## Ringkasan Arah

- **Arah terpilih:** A · Clean Commerce. Kanvas putih, border 1px, radius kecil, hierarki lewat ukuran dan jarak. Kepadatan mengacu pada Alfagift/Klik Indomaret, identitas tetap Fresh.
- **Palet brand asli (constraint keras):** hijau `#2e7d1e`, oranye `#f5820b`, merah `#d7192d`, netral warm stone.
- **Tipografi:** Plus Jakarta Sans (UI) + JetBrains Mono (kode member, angka tabular). Bobot maksimum 700.
- **Responsif:** mobile acuan 390 px, desktop 1280 px (kontainer 1200 px, grid 4 kolom, nav atas). Bukan bingkai ponsel 412 px.
- **Shell:** header Beranda ikut tergulir; bilah pencarian muncul lengket secara progresif saat scroll. Layar lain memakai header judul lengket. Header Akun mempertahankan hijau solid saat lengket dan latar kontennya meneruskan gradasi hijau Beranda yang memudar ke bawah. Bottom nav 5 tab (Beranda, Belanja, Promo, Pesanan, Akun).
- **Kategori katalog:** tujuh label resmi — Sembako, Makanan, Susu & Minum, Buah Segar, Sayuran, Perawatan Diri, dan Rumah Tangga.
- **Pemilih cabang:** chip kota + kartu daftar (alamat, jarak, jam buka, gratis ongkir). Tanpa peta interaktif. Lokasi dipilih lewat gerbang penuh sebelum katalog; tombol **Gunakan lokasi terdekat** meminta izin browser eksplisit, dan cabang terkunci selama keranjang berisi.

## Rujukan Per Bagian

| Kebutuhan | Bagian di `DESIGN.md` |
| :--- | :--- |
| Palet & token warna | §3 Palet |
| Tipografi | §4 Tipografi |
| Layout, spasi, shell | §5 Layout & Shell |
| Spesifikasi Beranda | §6 Layar Beranda |
| Belanja, Promo, Pesanan, Akun, Checkout, sheet | §7 Layar Lain |
| Komponen kunci | §8 Komponen Kunci |
| Ikon & gerak | §9 |
| Aksesibilitas | §10 |
| Anti-AI-slop + Do/Don't | §11 |
| Pemetaan ke kode PoC | §12 |

## Implementasi

PoC berjalan di `web/` (Vite + React + TypeScript) dan live di Azure Static Web Apps; aplikasi lama berada di `legacy/`. Aturan kerja agent ada di `AGENTS.md` dan skill `fresh-group-ui-ux`.
