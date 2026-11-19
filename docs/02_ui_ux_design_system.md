# UI/UX DESIGN SYSTEM & VISUAL SPECIFICATION
## Fresh Group Indonesian E-Grocery Design Standard

---

## 1. Filosofi Desain (Indonesian High-Density E-Grocery)
Aplikasi ritel swalayan Indonesia (seperti **Alfagift** dan **Astro**) memiliki karakteristik visual yang sangat berbeda dari aplikasi *Web SaaS* Barat:
* **Kepadatan Informasi Terstruktur:** Pembeli ingin melihat foto produk, nama barang, berat/satuan, harga coret, harga promo, dan tombol `+ Tambah` dalam satu pandangan tanpa ruang kosong (*whitespace*) berlebihan.
* **Kontras Harga (Price Anchoring):** Harga promo harus menjadi elemen paling menonjol di kartu produk, didampingi persentase diskon yang tegas.
* **Thumb-Zone Ergonomics:** Navigasi utama dan *Floating Cart Bar* berada di area jangkauan ibu jari bagian bawah layar.

---

## 2. Design Tokens (Warna, Tipografi & Elevasi)

### A. Palet Warna Baku
| Token Name | Hex Code | Penggunaan UI |
| :--- | :--- | :--- |
| `brand-emerald` | `#059669` | Header utama aplikasi, tombol CTA primer (`Buat Pesanan`, `+ Tambah`), indikator aktif. |
| `brand-emerald-dark` | `#047857` | Status *hover* / *pressed* pada tombol primer. |
| `brand-emerald-soft` | `#ECFDF5` | Latar belakang ikon kategori, badge status aktif, dan sorotan pilihan cabang. |
| `loyalty-gold` | `#F59E0B` | Ikon koin poin, aksen kartu member, dan penanda reward. |
| `loyalty-gold-surface` | `#FFFBEB` | Latar belakang strip poin member dengan teks kontras gelap `#78350F`. |
| `promo-coral` | `#EA580C` | Badge diskon persentase (`-22%`), label `Tebus Murah`, dan *countdown* promo. |
| `alert-crimson` | `#DC2626` | Peringatan stok menipis (`Sisa 2`), status pembatalan, dan pesan galat. |
| `canvas-bg` | `#F1F5F9` | Latar belakang utama kanvas halaman. |
| `surface-card` | `#FFFFFF` | Permukaan kartu produk, kartu wallet, dan modal. |
| `border-crisp` | `#E2E8F0` | Garis batas tajam `1px solid` antar kartu dan pemisah baris. |
| `text-primary` | `#0F172A` | Judul produk, angka harga utama, dan teks judul bagian. |
| `text-secondary` | `#475569` | Deskripsi satuan (`2 Liter`, `1 Kg`), alamat cabang, dan label sekunder. |

### B. Tipografi
* **Font Family:** `Plus Jakarta Sans` (Google Fonts).
* **Aturan Angka (`tabular-nums`):** Wajib menerapkan kelas CSS `tabular-nums` (`font-variant-numeric: tabular-nums`) pada **seluruh nominal Rupiah, harga coret, jumlah stok, saldo poin, dan penghitung mundur** agar angka tidak bergeser saat berubah.

### C. Aturan Anti-AI-Slop Visual
1. **NO EMOJIS:** Dilarang menggunakan emoji (🍎, 🛒, 🔥, dll.) di elemen antarmuka mana pun. Gunakan ikon vektor `lucide-react` (`strokeWidth={1.75}`) dan foto produk nyata.
2. **NO HEAVY SHADOWS:** Hindari *drop-shadow* tebal. Gunakan border tipis `1px solid #E2E8F0` dan elevasi halus `0 1px 2px rgba(15, 23, 42, 0.05)`.
3. **VIEWPORT FRAMING:**
   * **Mode Pelanggan:** Bingkai terpusat `412px` di layar desktop (dengan latar luar `#E2E8F0`), dan `100% full-width` di layar perangkat mobile.
   * **Mode Admin Cabang & Mode Owner:** Layout responsif melebar (`max-w-6xl` / `1200px`) di desktop agar tabel antrean kasir dan grafik perbandingan cabang tampil lega tanpa berdesakan.

---

## 3. Spesifikasi Komponen Kunci

1. **Header Emerald & Branch Switcher:**
   * Baris 1: Nama cabang aktif + jarak km (`Fresh Swalayan - Sentot Ali Basya • 1.2 km`) dengan ikon *chevron* untuk membuka *drawer* pemilih cabang lintas kota.
   * Baris 2: *Segmented Control* (`Antar ke Alamat` vs `Ambil di Toko`).
   * Baris 3: Kolom pencarian (`Cari minyak goreng, beras, telur...`) dengan tombol ikon *Scan Barcode* di sisi kanan.
2. **Overlapping Loyalty Wallet Strip:**
   * Kartu putih mengambang tepat di perbatasan bawah header Emerald (`-mt-4`), memuat 3 kolom sejajar: **Saldo Poin** (`12.500 Poin`), **Voucher** (`3 Tersedia`), dan tombol aksen emas **`QR Member`**.
3. **Kartu Produk E-Grocery (Grid 2 Kolom `gap-2.5`):**
   * Foto produk rasio `1:1` berlatar bersih dengan badge diskon di sudut kiri atas.
   * Nama produk maksimal 2 baris (`line-clamp-2`) + satuan berat (`2000 ml`).
   * Harga coret (`text-xs line-through text-slate-400`) tepat di atas harga promo (`text-sm font-bold text-slate-900`).
   * Tombol `+ Tambah` penuh di bagian bawah kartu yang berubah menjadi *stepper* `[- 1 +]` saat item masuk ke keranjang.
4. **Floating 3-Role Switcher (Khusus Prototipe & Demo):**
   * Tombol pil mengambang di pojok layar yang memungkinkan presenter berpindah seketika antara:
     * **`Pelanggan`**
     * **`Admin Cabang`**
     * **`Owner (HQ)`**
