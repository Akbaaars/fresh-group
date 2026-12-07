# DESIGN.md — Sistem Desain Kanonik Fresh Swalayan (Arah A · Clean Commerce)

> **Status:** Sumber Kebenaran Kanonik (Single Source of Truth) untuk seluruh antarmuka web pelanggan (`web/`).  
> **Arah Visual:** **A · Clean Commerce** — Kanvas putih bersih, garis tepi `1px` warm stone, radius kecil yang presisi, dan hierarki yang dibangun lewat ukuran serta jarak (bukan bayangan berat atau blok warna pekat).

---

## §1 Prinsip Inti & Arah Karakter

1. **Product:** Aplikasi belanja kebutuhan harian omnichannel dan kartu member digital untuk jaringan **Fresh Swalayan** (9 cabang lintas Palembang, Jambi, dan Tangerang).
2. **Character:** Tegas, bersih, membumi, dan hangat khas swalayan modern (*crisp, grounded, everyday-warm*).
3. **Kepadatan Ritel:** Mengacu pada efisiensi pindai harga ritel Indonesia (sekelas Alfagift / Klik Indomaret), dengan identitas penuh milik Fresh Swalayan.
4. **Disiplin Kanvas:** Foto produk dan kemasan adalah sumber warna utama di layar. Elemen antarmuka (krom) tetap tenang agar pembeli cepat membandingkan harga dan menekan tombol beli.

---

## §2 Batasan Keras (Hard Constraints)

Seluruh komponen di `web/src/` wajib mematuhi batasan berikut tanpa pengecualian:
- **Palet Brand Asli:** Hijau `#2E7D1E`, Oranye `#F5820B`, Merah `#D7192D`, dan tangga netral *warm stone*.
- **Tipografi:** `Plus Jakarta Sans` (UI) + `JetBrains Mono` (kode member, kode voucher, jam operasional, dan angka tabular). **Bobot maksimum `700`**.
- **Responsif Penuh:** Mobile acuan `390px`, desktop `1280px` dengan kontainer maksimal `1200px`, grid katalog `4 kolom`, dan navigasi atas. **Dilarang** membungkus tampilan desktop ke dalam bingkai ponsel palsu `412px`.
- **Kategori Resmi (7 Label Baku):** `Sembako`, `Makanan`, `Susu & Minum`, `Buah Segar`, `Sayuran`, `Perawatan Diri`, dan `Rumah Tangga`.
- **Pemilih Cabang:** Chip kota + kartu daftar (alamat, jarak, jam buka, info gratis ongkir). Tanpa peta interaktif. Lokasi dipilih lewat gerbang penuh sebelum masuk katalog; tombol **Gunakan lokasi terdekat** meminta izin browser eksplisit; cabang terkunci selama keranjang berisi barang.

---

## §3 Palet & Token Warna (Kalibrasi Color Grading 82–12–4–2)

Masalah umum saat memakai `#2E7D1E` (hijau daun ber-*lightness* ~30%), `#F5820B` (oranye jenuh), dan `#D7192D` (merah jenuh) secara mentah adalah tampilan menjadi berat, gelap, dan bentrok kontras. Solusinya adalah mengunci **proporsi layar 82–12–4–2** dan menggunakan **tangga nada (*tonal ramp*)** dari *hue* asli merek.

### 3.1 Proporsi Pemakaian Warna
- **~82% Kanvas & Netral Warm Stone:** Putih `#FFFFFF` sebagai latar utama dan kartu, `#FAFAF9` / `#F5F5F4` untuk permukaan sekunder, `#E7E5E4` untuk garis tepi `1px`.
- **~12% Hijau Brand (`#2E7D1E` & turunannya):** CTA utama, tab aktif, jangkar header, dan gradasi memudar halus di puncak Beranda & Akun.
- **~4% Oranye Loyalitas (`#F5820B` & turunannya):** Poin, tier member, voucher, dan rak Tebus Murah.
- **~2% Merah Promo (`#D7192D` & turunannya):** Pill persentase diskon, harga promo/flash sale, dan status stok habis.

### 3.2 Tabel Token CSS Kanonik (`web/src/index.css`)

```css
:root {
  /* === NETRAL WARM STONE (Zero Pure Black, Zero Cold Slate/Zinc) === */
  --surface-canvas: #ffffff;
  --surface-subtle: #fafaf9;      /* stone-50 */
  --surface-muted: #f5f5f4;       /* stone-100 */
  --border-hairline: #e7e5e4;     /* stone-200 */
  --border-strong: #d6d3d1;       /* stone-300 */
  --text-primary: #1c1917;        /* stone-900 */
  --text-secondary: #57534e;      /* stone-600 */
  --text-muted: #78716c;          /* stone-500 */

  /* === HIJAU BRAND (#2E7D1E Tonal Ramp) === */
  --fresh-50: #f1f8ee;            /* Latar chip aktif, tint bento, ekor gradasi */
  --fresh-100: #dcf0d7;           /* Border soft tint, pill kategori halus */
  --fresh-600: #2e7d1e;           /* Brand utama, CTA primer, tab aktif */
  --fresh-700: #26661a;           /* Hover CTA, teks link "Lihat semua" */
  --fresh-800: #1b4d12;           /* Active/pressed state */

  /* === ORANYE LOYALITAS (#F5820B Tonal Ramp — WCAG Safe) === */
  --brand-50: #fff7eb;            /* Latar kotak poin, voucher, Tebus Murah */
  --brand-200: #ffd48a;           /* Border kotak loyalitas */
  --brand-500: #f5820b;           /* Ikon, aksen garis, dot indikator (bukan latar teks putih) */
  --brand-700: #b35400;           /* Teks kontras tinggi di atas brand-50 (> 5.1:1) */

  /* === MERAH PROMO & URGENSI (#D7192D Tonal Ramp) === */
  --promo-50: #fff1f2;            /* Latar alert stok habis / error ringan */
  --promo-200: #fecdd3;           /* Border alert error */
  --promo-600: #d7192d;           /* Pill diskon, badge flash sale, harga coret urgensi */
  --promo-700: #b01223;           /* Hover/pressed state destruktif */
}
```

### 3.3 Aturan Keras Warna (Anti-Kusam & Anti-Tabrakan)
1. **Dilarang Menulis Teks Putih di Atas `#F5820B`:** Rasio kontras `#FFFFFF` di atas `#F5820B` hanya ~`2.5:1` (gagal WCAG `4.5:1`). Untuk label/tombol bernuansa oranye, wajib gunakan kombinasi `bg-[var(--brand-50)] border border-[var(--brand-200)] text-[var(--brand-700)]`, atau gunakan `#F5820B` khusus untuk ikon/aksen non-teks.
2. **Dilarang Warna Ber-Undertone Dingin:** Hapus seluruh sisa warna biru (`#005DA6`), emerald kebiruan (`#059669` / `#1B7A43`), dan abu dingin (`slate-*` / `zinc-*`). Tautan seperti `Lihat semua` atau `Ganti` wajib menggunakan `--fresh-700` (`#26661A`).
3. **Ringankan Elemen Kecil:** Pita kategori di kartu produk (`Sembako`, `Sayuran`, dst.) **tidak boleh** memakai blok `#2E7D1E` solid yang menekan foto. Gunakan *soft pill* (`--fresh-50` + border `--fresh-100` + teks `--fresh-700`) atau teks metadata `11px` yang bersih.
4. **Gradasi Memudar Cepat:** Pada Beranda dan Akun, gradasi puncak `#2E7D1E` harus memudar cepat ke `#F1F8EE` lalu `#FFFFFF` di belakang blok atas agar tidak membentuk blok hijau gelap yang menjepit layar.

---

## §4 Tipografi

- **Font UI:** `Plus Jakarta Sans` — hanya bobot `400` (Regular), `500` (Medium), `600` (SemiBold), dan `700` (Bold). Dilarang `300`, `800`, atau `900`.
- **Font Data & Kode:** `JetBrains Mono` — wajib untuk kode member (`FGJ-2026-8841`), kode voucher (`FRESHHEMAT10`), nomor pesanan, jam operasional, dan hitung mundur promo.
- **Tabular Figures:** Wajib menerapkan `font-variant-numeric: tabular-nums` pada seluruh harga Rupiah, persentase diskon, jarak km, jumlah stok, dan saldo poin.
- **Sentence Case:** Gunakan kapitalisasi normal (`Harga super hari ini`, `Priority Gold`, `Belanja rutin`). Dilarang `ALL CAPS` dengan *letter-spacing* lebar.

| Peran Tipografi | Ukuran | Bobot | Font & Catatan |
| :--- | :--- | :--- | :--- |
| Pill diskon & harga coret mini | `10px–11px` | `600` / `400` | `Plus Jakarta Sans`, `tabular-nums` |
| Label tab bawah & metadata kartu | `11px–12px` | `500` / `600` | 1 baris, tidak terpotong |
| Input cari, alamat 1 baris, tautan | `13px` | `400` / `600` | `Plus Jakarta Sans` |
| Judul produk di kartu katalog | `14px` | `500` | Wajib `line-clamp-2` agar harga sejajar |
| Harga promo kartu & judul bagian | `16px` | `700` | `tabular-nums` |
| Judul *toolbar* layar fokus | `18px` | `600` | `Plus Jakarta Sans` |
| Harga utama Detail Produk (PDP) | `22px` | `700` | `tabular-nums` |
| Saldo poin utama & tanggal Time Slot | `28px–32px` | `700` | `JetBrains Mono` / `tabular-nums` |

---

## §5 Layout, Spasi, Radius & Shell

- **Grid Spasi 4px:** Seluruh `padding`, `margin`, dan `gap` wajib kelipatan `4px` (`4, 8, 12, 16, 20, 24, 32`).
- **Radius Kecil & Bersarang (Nested Radius):**
  - Kartu / ubin luar: `10px` (`rounded-[10px]`) atau `12px` (`rounded-xl`) untuk wadah besar.
  - Elemen di dalam kartu (foto, sub-kotak): `6px–8px`.
  - Tombol, input, chip: `6px–8px` (hindari `rounded-full` berlebihan kecuali kolom cari oval atau badge hitungan kecil).
- **Breakpoint Responsif:**
  - **Mobile (`390px`):** Padding halaman `16px`, grid produk `2 kolom` (`gap-2.5` / `10px`), navigasi bawah `5 tab` (`Beranda`, `Belanja`, `Promo`, `Pesanan`, `Akun`).
  - **Desktop (`1280px`):** Kontainer terpusat `max-w-[1200px] px-6`, navigasi atas (*top nav*), grid produk `4 kolom` (`gap-4`), bottom nav disembunyikan.
- **Perilaku Shell:**
  - **Beranda:** Header ikut tergulir; bilah pencarian muncul lengket secara progresif saat *scroll* (`scrollY > 20`).
  - **Layar Lain (`Belanja`, `Promo`, `Pesanan`, `Keranjang`, `PDP`):** Memakai header judul lengket.
  - **Akun:** Mempertahankan header hijau `#2E7D1E` solid saat lengket, dan latar kontennya meneruskan gradasi hijau Beranda yang memudar ke bawah.
- **Hierarki Z-Index:** `z-10` (konten utama, `overflow-x-clip`) → `z-15` (kartu tumpang tindih) → `z-20` (sticky search header) → `z-30` (bottom nav / top nav) → `z-35` (floating cart bar) → `z-50` (bottom sheet & modal).

---

## §6 Spesifikasi Layar Beranda & §7 Layar Lain

1. **Gerbang Lokasi (Sebelum Katalog):** Tampil penuh saat cabang belum dipilih. Memuat tombol **Gunakan lokasi terdekat** (meminta izin browser eksplisit), chip kota (`Semua`, `Palembang`, `Jambi`, `Tangerang`), dan kartu daftar cabang (alamat, jarak km, jam buka, minimal gratis ongkir). Tanpa peta interaktif.
2. **Beranda:** Header cabang aktif + kolom cari → Modul **Crisp Bento** (Dompet Member & Promo Sorotan) → Grid 7 kategori resmi → Rak **Harga super hari ini** (grid seragam 2 kolom mobile / 4 kolom desktop).
3. **Belanja:** Filter 7 kategori resmi + sub-tab `Belanja rutin` & `Belanja favorit` dengan tombol `Tambah semua`.
4. **Promo:** Modul Bento sorotan promo + kartu voucher gaya tiket sobekan (garis putus-putus, kode `JetBrains Mono`) + grid produk diskon.
5. **Detail Produk (PDP):** Toolbar putih bergaris bawah `1px`, foto `1:1`, blok harga + assurance 3 ubin, deskripsi lengkap, bilah lengket `[- qty +]` + `Tambah ke keranjang`.
6. **Keranjang & Checkout:** Bar progres Gratis Ongkir, rak `Tebus Murah` (terbuka otomatis saat syarat minimal cabang terpenuhi), catatan per item, pemilih layanan (`Pesan antar` vs `Ambil di toko`) di puncak Checkout, pemilih jadwal, voucher, dan sakelar 1-klik tukar poin. Cabang terkunci selama keranjang berisi item.
7. **Pesanan:** Sub-tab `Transaksi di aplikasi` (pelacakan 4 tahap) dan `Transaksi di toko` (arsip struk digital / *e-receipt*).
8. **Akun:** Header hijau lengket + gradasi memudar, kartu `Priority Gold` + `QR Member`, dasbor Bento 2x2 (Poin, Misi, Voucher, Struk Toko), dan menu pengaturan.

---

## §8 Komponen Kunci, §9 Ikon & Gerak, §10 Aksesibilitas, §11 Anti-Slop

- **Ikonografi:** **Nol emoji** di seluruh UI. Gunakan `lucide-react` (`strokeWidth={1.75}`) untuk utilitas dan `@phosphor-icons/react` (`regular` → `fill` untuk tab aktif, `duotone` untuk 7 kategori).
- **Gerak (Motion):** Kurva tunggal `cubic-bezier(0.2, 0, 0, 1)`, durasi `120–150ms` untuk sentuhan dan `220–280ms` untuk sheet/modal. Animasikan hanya `transform` dan `opacity`. Wajib hormati `prefers-reduced-motion`.
- **Aksesibilitas:** Kontras teks minimal `4.5:1`, target sentuh minimal `40–44px`, ring `focus-visible` menggunakan `--fresh-600`, dan label `aria-label` pada seluruh tombol ikon.
- **Anti-AI-Slop (Do / Don't):**
  - **DO:** Gunakan kartu datar `1px solid var(--border-hairline)`, bahasa Indonesia ritel siap baca dengan sapaan `"Anda"`, dan 5 kondisi UI lengkap (*Ideal, Loading Shimmer, Empty, Error/Retry, Edge*).
  - **DON'T:** Dilarang `animate-pulse` dekoratif, `animate-ping`, teks bergradien, *glow* neon, *colored shadow*, `transition-all`, tombol mati, atau teks prototipe (`demo`, `mock`, `dummy`, `SKU`, `sync`, `Loading...`).