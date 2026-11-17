# Fresh Group — Design System, UI/UX Pro Max & Anti-Slop Standards

Dokumen ini menjadi panduan desain dan rekayasa antarmuka utama untuk aplikasi **Fresh Group**. Standar ini memadukan prinsip dari:

- **Anti-Slop (`miqdadbadjuber/anti-slop`)** — Menghindari klise AI pada UI, copywriting, tata letak responsif, dan data palsu.
- **UI/UX Pro Max (`nextlevelbuilder/ui-ux-pro-max-skill`)** — Aksesibilitas WCAG 2.2 AA, disiplin target sentuh, performa web, dan kesesuaian gaya ritel.
- **Frontend Engineering (`MiniMax-AI/skills/frontend-dev`)** — Hierarki visual yang terukur, animasi *compositor-only* (`<= 200ms`), dan organisasi aset yang bersih.

---

## 1. Identitas Visual & Palet 60-30-10

| Peran Warna | Token / Nilai | Penggunaan |
| :--- | :--- | :--- |
| **Canvas Dominan (60%)** | `#F8FAFC` (`bg-slate-50`) & `#FFFFFF` | Latar halaman dan permukaan kartu utama (kontras bersih, *flat design*) |
| **Struktur & Teks (30%)** | `#0F172A` (`slate-900`), `#475569` (`slate-600`), `#E2E8F0` (`slate-200`) | Tipografi utama, teks sekunder, dan garis pembatas *hairline* `1px` |
| **Aksen Utama (10%)** | `#059669` (`emerald-600`) & `#D97706` (`amber-600` / `orange-600`) | Tombol aksi utama (*Tambah*, *Checkout*, *Aktif*), poin loyalitas, & promo JSM |
| **Status Semantik** | `#059669` (Sukses), `#D97706` (Perhatian), `#DC2626` (Galat/Habis) | Selalu dipasangkan dengan teks/ikon eksplisit (tidak pernah warna saja) |

---

## 2. Tipografi (Aturan 2+1 Font)

1. **Display / Judul & Brand (`.font-display`)**: **`Outfit`** (`600`–`800`) untuk judul utama, nama halaman, dan wordmark **Fresh Group**.
2. **Body & Kontrol UI**: **`Plus Jakarta Sans`** (`400`–`700`) untuk teks produk, deskripsi, navigasi, dan form (`14px`–`16px`, *line-height* `1.5`–`1.65`).
3. **Monospace Data & Kode (`.font-mono-code`)**: **`JetBrains Mono`** khusus untuk kode cabang (`FG-JBI-01`), kode member (`FG-2026-88412`), SKU, barcode, dan kode voucher.
4. **Tabular Numerals (`tabular-nums`)**: Wajib pada semua harga Rupiah, jarak `km`, stok, dan metrik analitik agar kolom angka sejajar vertikal.

---

## 3. Aturan Anti-Slop yang Diterapkan

### A. Tata Letak & Kedalaman Tunggal
- **Tanpa *Cards Within Cards***: Hindari membungkus kartu berbingkai di dalam kartu berbingkai lain. Gunakan pembatas *hairline* (`divide-y divide-slate-100`) atau perbedaan nada permukaan halus (`bg-slate-50`) tanpa border ganda.
- **Tanpa *Thick Left Accent Borders***: Tidak menggunakan garis vertikal tebal (`border-l-4`) sebagai dekorasi klise.
- **Top Bar 3 Zona (`TopBar.tsx`)**: Hanya `[Wordmark 1 baris] — [4 tautan navigasi 1 baris] — [1 CTA utama]`.

### B. Larangan Klise E-Commerce & Copywriting
- **Tanpa Timer Hitung Mundur Palsu**: Tidak menggunakan jam *flash sale* berulang (`02:14:35` yang reset terus-menerus). Tampilkan informasi promo dan jam buka cabang yang jujur.
- **Metadata Tanpa Kapsul (*Zero-Pill Metadata*)**: Kategori, satuan, jarak, dan status buka ditampilkan sebagai teks bersih dengan pemisah tipografis (`·`), bukan kumpulan badge warna-warni.
- **Bahasa Indonesia Konsisten**: Hindari sisipan istilah teknis/Inggris yang tidak perlu pada label pelanggan maupun kasir.
- **Keadaan Kosong, Memuat, & Galat yang Jujur**: Setiap state kosong menjelaskan penyebab dan satu aksi lanjutan yang jelas.

---

## 4. Aksesibilitas, Sentuhan & Performa (UI/UX Pro Max)

- **Ukuran Target Sentuh (`>= 40px` / `>= 44px` mobile)**: Semua tombol aksi, kontrol zoom peta D3, tombol stepper `+`/`-`, dan tombol prev/next hero memiliki area klik minimal `40×40px` (`min-h-[44px]` pada aksi utama mobile).
- **Navigasi Keyboard & Modal**: Semua modal dan drawer (`BranchSelectorModal`, `MemberQrModal`, `BarcodeScannerModal`, `CartCheckoutDrawer`) mendukung penutupan dengan tombol `Escape` dan fokus terlihat (`:focus-visible`).
- **Media & LCP/CLS**:
  - Gambar hero menggunakan `fetchPriority="high"` serta dimensi eksplisit (`width`/`height` atau `aspect-ratio`) untuk mencegah pergeseran tata letak (*CLS*).
  - Gambar produk di bawah lipatan (*below-the-fold*) menggunakan `loading="lazy"` dan `decoding="async"` serta fallback visual bila gagal dimuat.
- **Reduced Motion**: Menghormati preferensi sistem `@media (prefers-reduced-motion: reduce)` dan hanya menganimasikan properti compositor (`transform`, `opacity`) dalam batas `<= 200ms`.

---

## 5. Daftar Periksa Pra-Rilis (Pre-Delivery Checklist)

- [ ] Tidak ada timer hitung mundur palsu, badge bertumpuk, atau ikon emoji dekoratif di kontrol UI.
- [ ] Tidak ada kartu berbingkai di dalam kartu berbingkai (*single-elevation depth*).
- [ ] Semua tombol interaktif memiliki handler nyata dan target sentuh `>= 40px`.
- [ ] Semua modal/drawer dapat ditutup dengan `Escape` dan memiliki `aria-labelledby`.
- [ ] Kontras teks memenuhi rasio minimal `4.5:1` dan seluruh angka memakai `tabular-nums`.
- [ ] Lolos `npm run lint`, `npm run build`, unit test (`tsx --test`), serta verifikasi visual Playwright pada viewport desktop (`1440×900`) dan mobile (`390×844`).
