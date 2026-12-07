# UPGRADE_DESIGN.md — Rencana Upgrade Bento Grid, Efek & Craft UI Pelanggan

> **Acuan Wajib:** Seluruh rencana di dokumen ini 100% patuh pada [`DESIGN.md`](./DESIGN.md) (**Arah A · Clean Commerce**, palet `#2E7D1E` / `#F5820B` / `#D7192D` + *warm stone*, `Plus Jakarta Sans` + `JetBrains Mono`, responsif `390px` mobile & `1280px` desktop kontainer `1200px`).

---

## 1. Strategi Utama: Arsitektur Hybrid "Crisp Bento + Uniform Catalog"

Bento Grid pada aplikasi ritel **tidak boleh** mengorbankan kecepatan pindai harga. Karena itu diterapkan pola **Hybrid**:
- **Area Discovery, Loyalitas, Promo & Akun:** Menggunakan **Crisp Grid Bento** — ubin asimetris berbingkai `1px solid var(--border-hairline)`, radius kecil seragam (`10px–12px`), mayoritas berlatar putih `#FFFFFF`, dengan maksimal 1 ubin sorotan memakai *soft tint* (`--fresh-50` atau `--brand-50`).
- **Area Katalog Produk (`Beranda`, `Belanja`, `Promo`):** Tetap menggunakan **grid seragam** (`2 kolom` di mobile `390px`, `4 kolom` di desktop `1280px`) dengan rasio foto `1:1` dan tinggi judul terkunci `line-clamp-2` agar harga promo dan harga coret berdiri sejajar horizontal.

---

## 2. Blueprint Komposisi Bento Grid per Layar (Mobile 390px & Desktop 1280px)

| Layar | Modul Bento | Grid Mobile (`390px`) | Grid Desktop (`1280px`, `max-w-[1200px]`) | Isi Ubin & Perlakuan Visual |
| :--- | :--- | :--- | :--- | :--- |
| **Beranda (Atas)** | **Loyalty & Quick-Action Bento** | `grid-cols-2 gap-2.5` (kiri `row-span-2`, kanan 2 ubin bertumpuk) | `grid-cols-12 gap-4` (kiri `col-span-6`, kanan 2 ubin `col-span-3` sejajar) | **Ubin Utama:** Saldo `Fresh Poin` (`JetBrains Mono`), status `Priority Gold`, tombol `QR Member`. **Ubin 2:** Jumlah voucher aktif (`brand-50` + `brand-700`). **Ubin 3:** Pintasan 1-tap `Belanja rutin` (`fresh-50`). |
| **Beranda (Tengah)** | **Promo Discovery Bento** | `grid-cols-12 gap-2.5` (kiri `col-span-7 row-span-2`, kanan `col-span-5` 2 ubin) | `grid-cols-12 gap-4` (kiri `col-span-6`, kanan 2 ubin `col-span-3`) | **Ubin Utama:** `Harga super hari ini` + hitung mundur `JetBrains Mono` + foto produk utama. **Ubin 2:** `Tebus murah` (border `brand-200`). **Ubin 3:** `Buah & sayur segar` (tint `fresh-50`). |
| **Beranda (Kategori)** | **7-Category Crisp Strip** | Baris 1: 2 ubin sorotan (`Sembako`, `Buah Segar`) `grid-cols-2`; Baris 2: 5 ubin kompak gulir/grid | 1 baris utuh `grid-cols-7 gap-3` sejajar penuh | Menampilkan tepat **7 kategori resmi** (`Sembako`, `Makanan`, `Susu & Minum`, `Buah Segar`, `Sayuran`, `Perawatan Diri`, `Rumah Tangga`) dengan ikon Phosphor `duotone` di dalam kotak `fresh-50`. |
| **Tab Promo** | **Deal Showcase Bento** | 1 ubin lebar penuh (`16:7`) di atas 2 ubin sejajar (`grid-cols-2`) | `grid-cols-12 gap-4` (`col-span-6` + `col-span-3` + `col-span-3`) | **Ubin 1:** Kampanye utama minggu ini. **Ubin 2:** `Gratis produk`. **Ubin 3:** `Paket hemat`. Mengetuk ubin langsung memfilter grid produk + kartu voucher tiket sobekan di bawahnya. |
| **Detail Produk (PDP)** | **Product Assurance Bento** | `grid-cols-3 gap-2` tepat di bawah blok harga | `grid-cols-3 gap-3` di kolom informasi kanan | **Ubin 1:** Status stok cabang aktif. **Ubin 2:** Estimasi siap (`30–60 menit`). **Ubin 3:** Estimasi perolehan `Fresh Poin`. |
| **Keranjang** | **Smart Conversion Bento** | 1 wadah terpadu `rounded-[12px]` berisi 2 baris | 2 ubin berdampingan di kolom ringkasan kanan | **Blok 1:** Bar progres **Gratis Ongkir** dengan angka selisih `tabular-nums`. **Blok 2:** Ubin **Tebus Murah** (`brand-50`) yang mengembang mulus otomatis saat subtotal memenuhi syarat minimal cabang. |
| **Tab Akun** | **Member Hub Bento** | 1 kartu tier lebar penuh + `grid-cols-2 gap-2.5` (2x2) di bawahnya | `grid-cols-12 gap-4` (kartu tier `col-span-5`, grid 2x2 `col-span-7`) | **Kartu Atas:** `Priority Gold` + `QR Member`. **Grid 2x2:** `Fresh Poin`, `Shopping Mission` (bar progres), `Voucher Aktif`, dan `Struk Belanja Toko (E-Receipt)`. |

---

## 3. Kamus Efek, Material & Motion Craft (60fps, Anti-Slop)

### 3.1 Kedalaman Material
- **Flat Hairline + Inner Highlight:** Semua ubin Bento datar (`elevation: 0`) dengan `1px solid var(--border-hairline)`. Tambahkan *inner top highlight* halus (`inset 0 1px 0 rgba(255,255,255,0.8)`) pada ubin sorotan dan kartu member agar tepi terasa tajam.
- **Selective Glassmorphism:** Terapkan `backdrop-blur-md` (latar `rgba(255,255,255,0.92)`) **hanya** pada *Sticky Scroll Search Header*, *Bottom Navigation*, dan *Floating Cart Bar*.
- **Concentric / Nested Radius:** Wadah Bento `12px` → elemen/ikon di dalam `8px` → tombol aksi `6px`.

### 3.2 Spesifikasi Interaksi Mikro
| Interaksi | Efek | Parameter Teknis |
| :--- | :--- | :--- |
| **Tekan Ubin & Tombol** | *Tactile Micro-Press* | `active:scale-[0.98]`, `120ms`, `cubic-bezier(0.2, 0, 0, 1)` |
| **Tombol `+ Keranjang`** | *In-Place Morphing Stepper* | Berubah di tempat menjadi `[- qty +]` (`180ms`) tanpa menggeser tinggi kartu |
| **Perpindahan Tab / Filter** | *Sliding Active Indicator* | Garis/pil aktif meluncur halus (`stiffness: 420, damping: 34`) |
| **Scroll Header Beranda** | *Progressive Sticky Search* | Header utama tergulir naik; bilah pencarian lengket muncul halus saat `scrollY > 20` (`opacity` + `translateY`, `180ms`) |
| **Perubahan Subtotal & Poin** | *Tabular Rolling Update* | Transisi angka `tabular-nums` (`150ms`) tanpa loncatan lebar kolom |
| **Kartu Member & Tebus Murah** | *One-Shot Sheen* | Sapuan cahaya diagonal halus sekali jalan (`600ms`) saat kartu muncul atau Tebus Murah terbuka — **bukan** animasi berulang |
| **Memuat Data Cabang** | *Bento Shimmer Skeleton* | Kerangka dengan proporsi persis ubin Bento & kartu produk (tanpa teks `Loading...`) |

---

## 4. Checklist Hukum UI/UX Wajib (Di Luar Bento Grid)

Setiap PR/perubahan UI wajib lolos pengecekan berikut:
1. **4px Spatial Grid & Law of Proximity:** Tidak ada nilai ganjil (`11px`, `13px`). Jarak di dalam kartu selalu lebih rapat daripada jarak antar-kartu.
2. **Fitts's Law & Thumb Zone:** Target sentuh minimal `40–44px`, tombol CTA utama tinggi `46–48px`, navigasi utama mobile di sepertiga bawah layar.
3. **Hick's Law:** Maksimal 1 aksi primer + 1 aksi sekunder berdampingan per blok.
4. **Doherty Threshold (< 400ms):** Umpan balik sentuh < `150ms`, *Optimistic UI* untuk `+ Keranjang`, dan *skeleton* granular per bagian.
5. **5 States of UI:** Setiap layar wajib memiliki kondisi *Ideal*, *Loading (Skeleton)*, *Empty (dengan CTA)*, *Error/Retry mandiri*, dan *Edge* (judul panjang `line-clamp-2`, stok habis, jadwal penuh).
6. **GPU-Only & Reduced Motion:** Hanya animasikan `transform` & `opacity`, bungkus `framer-motion` dengan `LazyMotion` (`domAnimation`), dan hormati `prefers-reduced-motion`.

---

## 5. Roadmap Eksekusi Bertahap (5 Fase)

| Fase | Fokus | Deliverable Utama | Definition of Done |
| :--- | :--- | :--- | :--- |
| **Fase 1** | **Kalibrasi Token & Primitif** | Update `web/src/index.css` sesuai §3 `DESIGN.md` + buat primitif `BentoGrid`, `BentoTile`, `MotionSheet`, `BentoSkeleton`. | Nol hex mentah di `.tsx`; nol warna dingin (`#005DA6`, `#059669`, `slate-*`). |
| **Fase 2** | **Beranda & Tab Promo** | Implementasi *Loyalty Bento*, *Promo Discovery Bento*, *7-Category Strip*, *Progressive Sticky Search*, dan *Deal Showcase Bento*. | Responsif presisi di `390px` (2 kolom) dan `1280px` (`max-w-[1200px]`, 4 kolom). |
| **Fase 3** | **PDP, Keranjang & Checkout** | Implementasi *Assurance Bento* (PDP), *Smart Conversion Bento* (Keranjang), dan verifikasi penguncian cabang saat keranjang terisi. | Subtotal, gratis ongkir, Tebus Murah, dan jadwal kirim akurat secara *real-time*. |
| **Fase 4** | **Tab Akun, Pesanan & Motion Polish** | Implementasi *Member Hub Bento* di Akun (dengan header hijau lengket + gradasi memudar), *in-place stepper*, dan *one-shot sheen*. | Semua transisi 60fps, menghormati `prefers-reduced-motion`, nol tombol mati. |
| **Fase 5** | **Audit Anti-Slop & Build Gate** | Audit teks produksi (sapaan `"Anda"`, Sentence case, nol emoji/kata prototipe) dan verifikasi lint/format/build. | `npm run lint:web && npm run lint:code:web && npm run format:check:web && npm run build:web` lulus **0 error, 0 warning**. |