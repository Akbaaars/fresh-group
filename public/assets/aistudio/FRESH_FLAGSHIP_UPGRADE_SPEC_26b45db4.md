# FRESH_FLAGSHIP_UPGRADE_SPEC.md
**Spesifikasi Kanonik Upgrade Visual Flagship, Arsitektur Dynamic Stage, Sistem Aset 3D/2.5D Tervalidasi (14 Aset), dan Panduan Eksekusi UI — Fresh Swalayan**

> **Versi Dokumen:** 2.0 (Final — Seluruh 14 Aset 3D/2.5D Tervalidasi)  
> **Arah Desain:** A · Clean Commerce + Dynamic Hero Stage (Kepadatan ritel setara Alfagift & Klik Indomaret, identitas 100% Fresh Swalayan)  
> **Target Platform:** Web PWA Responsif (`web/` — Vite + React + TypeScript + Tailwind CSS) & Pemetaan 1-ke-1 ke APK Native (`React Native / Expo` Android & iOS)  
> **Batasan Non-AI (Wajib):** Aplikasi ini adalah platform belanja ritel swalayan murni. **Dilarang keras** mengimpor `@google/genai`, `@google/generative-ai`, memanggil `GEMINI_API_KEY`, atau menambahkan fitur chatbot AI, rekomendasi AI, maupun lencana "Powered by AI" di mana pun.

---

## Daftar Isi
1. [§1. Filosofi Desain, Identitas Brand & Kalibrasi Warna 82–12–4–2](#1-filosofi-desain-identitas-brand--kalibrasi-warna-821242)
2. [§2. Tipografi, Copywriting Produksi & Kategori Katalog Resmi](#2-tipografi-copywriting-produksi--kategori-katalog-resmi)
3. [§3. Sistem Aset Dual-Tier & Manifest Lengkap 14 Aset Tervalidasi](#3-sistem-aset-dual-tier--manifest-lengkap-14-aset-tervalidasi)
4. [§4. Arsitektur 4-Layer Header & Dynamic Campaign Stage Beranda](#4-arsitektur-4-layer-header--dynamic-campaign-stage-beranda)
5. [§5. Blueprint Detail Layar per Layar (10 Layar Kunci Pelanggan)](#5-blueprint-detail-layar-per-layar-10-layar-kunci-pelanggan)
6. [§6. Kode Fondasi Siap Pakai (CSS Token, Masking Tiket, Motion 60fps & Z-Index)](#6-kode-fondasi-siap-pakai-css-token-masking-tiket-motion-60fps--z-index)
7. [§7. Arsitektur State Tunggal & Standar 5 States of UI](#7-arsitektur-state-tunggal--standar-5-states-of-ui)
8. [§8. Pemetaan Stack Web PWA (web/) ke APK Native (React Native / Expo)](#8-pemetaan-stack-web-pwa-web-ke-apk-native-react-native--expo)
9. [§9. Master Prompt Eksekusi Siap Salin (AI Studio & Local Coding Agent)](#9-master-prompt-eksekusi-siap-salin-ai-studio--local-coding-agent)
10. [§10. Checklist Audit QA Final (Anti-Slop & Verification Gate)](#10-checklist-audit-qa-final-anti-slop--verification-gate)

---

## §1. Filosofi Desain, Identitas Brand & Kalibrasi Warna 82–12–4–2

### 1.1 Arah Kreatif (Creative Direction)
* **Produk:** Aplikasi belanja kebutuhan harian omnichannel, promo gerai per cabang, serta kartu member & struk digital untuk jaringan swalayan **Fresh Swalayan**.
* **Karakter Visual:** Ringkas, tajam, segar, dan hangat membumi (*crisp, grounded, everyday-warm*).
* **Prinsip 80/20 Flagship Retail (Rahasia Tampilan "Wah" Tanpa Terlihat Berantakan):**
  * Pertahankan **80%+ permukaan utilitas** (katalog produk, keranjang, checkout, daftar menu akun) dalam kanvas putih datar `#FFFFFF` berbingkai tipis `1px solid #E7E5E4` (*quiet chrome*) agar pembeli cepat memindai harga dan stok.
  * Pusatkan seluruh daya tarik visual (**20%**) di **Panggung Atas Beranda (*Dynamic Hero Stage*)**, **Header 4-Lapis Loyalitas** (`Membership`, `Fresh Poin`, `Voucher Saya`, `Misi Belanja`), dan **Momen Kartu Member Digital**.
* **Larangan "Pastel Slop" & "Double-Boxed Layout":**
  * Dilarang mewarnai seluruh kotak/ubin di satu layar dengan warna latar pastel berbeda-beda (hijau muda, krem, merah muda bertumpuk).
  * Maksimal **1 blok sorotan berwarna lembut** per bagian layar; seluruh ubin lain tetap putih solid `#FFFFFF` dengan border `1px`.
  * Dilarang membungkus satu halaman penuh (khususnya tab Akun) di dalam satu kartu putih besar yang di dalamnya berisi kartu-kartu lagi (*anti double-boxed*).

### 1.2 Palet Warna Brand (Hard Constraints + Tangga Nada Resmi)
Warna inti merek (`#2E7D1E`, `#F5820B`, `#D7192D`, dan Warm Stone) merupakan **constraint keras** dari `DESIGN.md` yang tidak boleh diganti *hue*-nya, melainkan dikalibrasi melalui **proporsi 82–12–4–2** dan tangga nada (*tonal ramp*) berikut:

| Peran & Porsi Layar | Token CSS | Kode Hex | Aturan Pemakaian Baku |
| :--- | :--- | :--- | :--- |
| **Kanvas & Netral (~82%)** *(Warm Stone + Putih)* | `--bg-canvas` | `#FFFFFF` | Latar utama layar, kartu produk, kartu menu utilitas, toolbar layar fokus. |
| | `--bg-subtle` | `#FAFAF9` | Latar halaman sekunder & permukaan pengelompokan halus. |
| | `--bg-gutter` | `#F5F5F4` | Celah pemisah grup `8px` pada daftar menu Akun & antarseksi halaman. |
| | `--border-hairline` | `#E7E5E4` | Garis tepi tajam `1px` untuk seluruh kartu datar, input, dan pemisah putus-putus. |
| | `--text-primary` | `#1C1917` | Judul, nama produk, harga normal. **Dilarang memakai pure black `#000000`.** |
| | `--text-secondary` | `#57534E` | Metadata kemasan, deskripsi produk, alamat cabang, label sekunder. |
| | `--text-muted` | `#78716C` | Harga coret, label nonaktif, timestamp, keterangan status redup. |
| **Hijau Brand (~12%)** *(Turunan `#2E7D1E`)* | `--fresh-50` | `#F1F8EE` | Soft tint chip aktif, ekor gradasi header, maksimal 1 ubin sorotan per bagian. |
| | `--fresh-100` | `#DCF0D7` | Border lembut untuk blok permukaan `--fresh-50`. |
| | `--fresh-600` | `#2E7D1E` | **Warna inti merek:** Header Beranda & Akun, tombol `+ Keranjang`, tombol `Checkout`, tab aktif, FAB keranjang. |
| | `--fresh-700` | `#26661A` | Status *hover/pressed* tombol hijau & teks tautan interaktif (`Lihat semua`, `Ubah`, `Ganti`). |
| | `--fresh-800` | `#1B4D12` | Dasar gradasi panggung hijau tua & teks gelap kontras tinggi di atas `--fresh-50`. |
| **Oranye Loyalitas (~4%)** *(Turunan `#F5820B`)* | `--loyalty-50` | `#FFF7EB` | Latar blok info poin, strip kaki kartu penukaran poin, banner `Tebus Murah`. |
| | `--loyalty-200` | `#FFD48A` | Border kartu loyalitas, tepi kartu Tebus Murah, aksen emas tipis. |
| | `--loyalty-500` | `#F5820B` | **Warna inti loyalitas:** Ikon aksen, *status dot*, badge jumlah keranjang di atas FAB hijau. |
| | `--loyalty-700` | `#B35400` | Teks kontras tinggi di atas `--loyalty-50` (lolos WCAG AA `>= 4.5:1`). **DILARANG** meletakkan teks putih di atas `#F5820B` (rasio kontras hanya `2.5:1`). |
| **Merah Diskon (~2%)** *(Turunan `#D7192D`)* | `--promo-50` | `#FFF1F2` | Latar lembut pesan kesalahan, peringatan stok habis, atau ekor gradasi tab `Harga Super`. |
| | `--promo-600` | `#D7192D` | **Khusus** *pill* persentase diskon (`-15%`), pita promo `Harga Super`, tombol `Keluar`, dan status stok habis. |
| **Kontras Panggung & Ticker** | `--ticker-dark` | `#0F2942` | Khusus *Sticky Promo Ticker* bawah agar FAB Keranjang hijau `#2E7D1E` di atasnya mencuat tajam (menghilangkan efek layar terjepit hijau atas-bawah). |
| | `--stage-vip-dark` | `#0D3B2A` | Dasar panggung tema `Brand Pilihan` (tirai beludru emerald-emas). |
| | `--stage-sky-top` | `#4BA3E3` | Dasar panggung tema `Segar Hari Ini` (langit pagi cerah). |

### 1.3 Disiplin Pembersihan Warna
* **Nol Hex Mentah di Komponen:** Seluruh file `.tsx` wajib merujuk CSS custom properties (`var(--fresh-600)`) atau kelas token Tailwind terkonfigurasi.
* **Sapu Bersih Warna Dingin Lama:** Hapus total sisa warna dingin dari spesifikasi lama (`#005DA6`, `#059669`, `#1B7A43`, `slate-*`, `zinc-*`, `gray-*`) kecuali `--ticker-dark` (`#0F2942`) yang khusus dipakai pada *Sticky Promo Ticker* bawah.

---

## §2. Tipografi, Copywriting Produksi & Kategori Katalog Resmi

### 2.1 Sistem Tipografi & Disiplin Angka
* **Font Antarmuka (UI):** `Plus Jakarta Sans` — batasi hanya pada **3 bobot**: `400 Regular`, `500 Medium`, dan `600/700 SemiBold/Bold` (bobot maksimum **700**; dilarang `300 Light` maupun `800/900 ExtraBold/Black`).
* **Font Mono & Tabular:** `JetBrains Mono` dengan `font-variant-numeric: tabular-nums` wajib dipakai untuk:
  * Kode identitas member (`FGJ-2026-8841` / `FS-8824-9102`)
  * Kode voucher (`FRESHHEMAT10`, `ONGKIRGRATIS`)
  * Jam operasional gerai (`08.00–21.00 WIB`)
  * Hitung mundur promo (`04:12:55`)
  * Seluruh nominal Rupiah (`Rp 34.900`), saldo poin (`12.500 Poin`), dan jumlah stok agar digit berdiri lurus vertikal dan tidak bergetar saat berubah.
* **Skala Ukuran Baku:**
  * `10px–11px` (`font-semibold`): Pill diskon merah, label tab navigasi bawah, metadata kemasan 1 baris (`Sembako · 5 kg`).
  * `12px` (`font-medium`): Label kategori, subteks bantuan, status jam buka, tombol pill kecil.
  * `13.5px–14px` (`font-medium`, `leading-[19px]`): Judul nama produk di kartu katalog (terkunci `line-clamp-2 min-h-[38px]`).
  * `15px–16px` (`font-bold tabular-nums`): Harga aktif pada kartu produk, judul seksi, tombol konversi utama (`h-10` s.d. `h-12`).
  * `18px` (`font-bold`): Judul *Sticky Toolbar* halaman (`Keranjang`, `Pesanan`, `Akun`, `Profil Saya`).
  * `22px` (`font-bold tabular-nums`): Harga utama pada halaman **Detail Produk (PDP)**.
  * `28px–32px` (`font-bold tabular-nums`): Saldo hero `Fresh Poin`, jumlah `Voucher`, dan angka tanggal besar pada pemilih `Time Slot`.

### 2.2 Aturan Copywriting Pelanggan Siap Rilis
* **Sapaan & Nada:** Bahasa Indonesia ritel natural dengan sapaan konsisten **`"Anda"`** (bukan `"Kamu"` atau campuran).
* **Kapitalisasi:** Wajib **Sentence case** di seluruh label dan judul (`Harga super hari ini`, `Priority Gold`, `Lihat semua`, `Misi belanja`). Hindari `ALL CAPS` ber-tracking lebar.
* **Tanda Baca:** Dilarang menaruh tanda seru berlebihan (`!`) dan dilarang menaruh tanda titik (`.`) di akhir judul, subjudul pendek, label, maupun tombol (tanda titik hanya untuk paragraf deskripsi multi-kalimat).
* **Daftar Kata Terlarang di UI Pelanggan:** `JSM`, `SKU`, `PoC`, `sync`, `mock`, `demo`, `dummy`, `seed`, `prototype`, `beta`, `database`, `API`, `Loading...`, `undefined`, atau pemisah titik yatim (`.`) saat data opsional kosong.

### 2.3 Responsif Asli & 7 Kategori Katalog Resmi
* **Mobile Acuan (`390px`):** Penuh selebar layar (*full-bleed responsive*), navigasi bawah 5 tab (`Beranda`, `Belanja`, `Promo`, `Pesanan`, `Akun`), grid produk **wajib 2 kolom (`grid-cols-2 gap-2.5`)**. Bukan bingkai ponsel statis `412px`.
* **Desktop Acuan (`1280px`):** Kontainer terpusat `max-w-[1200px] mx-auto`, navigasi atas terpadu, grid produk **4 kolom (`lg:grid-cols-4 gap-4`)**.
* **7 Kategori Katalog Resmi (Urutan & Label Baku — Jangan Ubah atau Tambah):**
  1. `Sembako`
  2. `Makanan`
  3. `Susu & Minum`
  4. `Buah Segar`
  5. `Sayuran`
  6. `Perawatan Diri`
  7. `Rumah Tangga`

---

## §3. Sistem Aset Dual-Tier & Manifest Lengkap 14 Aset Tervalidasi

### 3.1 Prinsip Dual-Tier Visuals
1. **Tingkat 1 — Quiet Utility Icons (`lucide-react`):** Seragam `strokeWidth={1.75}`, ukuran `18px–20px` untuk bottom navigation, pencarian, tombol kembali, chevron, keranjang, dan seluruh daftar menu Akun. **Nol emoji sistem** di seluruh aplikasi.
2. **Tingkat 2 — Glossy 3D/2.5D Brand Assets (`.webp`):** 14 aset studio 3D bergaya Pixar-like glossy yang telah dibuat dan lolos validasi kualitas visual satu per satu agar konsisten dari sisi pencahayaan, bevel, palet merek Fresh, serta ruang aman tipografi.

### 3.2 Manifest Lengkap 14 Aset Visual Tervalidasi (`/public/assets/`)

| Kode | Path Target | Rasio & Dimensi | Deskripsi Visual Tervalidasi | Penempatan Layar | Target Berat | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **`AST-01`** | `/assets/stages/stage-segar-hari-ini.webp` | `16:9` (`1200×675`) | Langit pagi `#4BA3E3` memudar mulus ke dasar terang + awan 3D lembut + keranjang anyaman berisi apel hijau, jeruk, brokoli & selada di sepertiga kanan; 60% kiri-atas bersih. | Beranda — Panggung tab `Segar Hari Ini` | `< 110 KB` | **LOLOS (10/10)** |
| **`AST-02`** | `/assets/stages/stage-brand-pilihan.webp` | `16:9` (`1200×675`) | Tirai beludru *deep emerald* (`#0D3B2A`–`#14532D`) berikat tali emas di tepi kiri-kanan + sorot lampu panggung emas hangat; tengah 70% lapang. | Beranda — Panggung tab `Brand Pilihan` | `< 110 KB` | **LOLOS (10/10)** |
| **`AST-03`** | `/assets/tiers/tier-starter.webp` | `1:1` (`256×256` transparan) | Maskot `Fresh Starter`: apel hijau muda glossy tersenyum ramah dengan 2 daun segar di atas cincin dasar hijau *frosted*. | `Membership Detail` (Tier 1 · `0 XP`) | `< 28 KB` | **LOLOS (10/10)** |
| **`AST-04`** | `/assets/tiers/tier-regular.webp` | `1:1` (`256×256` transparan) | Maskot `Fresh Regular`: jeruk segar glossy bertekstur halus tersenyum ramah dengan 2 daun hijau di atas cincin dasar oranye *frosted*. | `Membership Detail` (Tier 2 · `3.000 XP`) | `< 28 KB` | **LOLOS (10/10)** |
| **`AST-05`** | `/assets/tiers/tier-silver.webp` | `1:1` (`256×256` transparan) | Maskot `Fresh Silver`: keranjang logam perak mengilap tersenyum berisi apel hijau & jeruk segar di atas cincin dasar perak *frosted*. | `Membership Detail` (Tier 3 · `7.500 XP`) | `< 32 KB` | **LOLOS (10/10)** |
| **`AST-06`** | `/assets/tiers/tier-gold.webp` | `1:1` (`256×256` transparan) | Maskot `Priority Gold`: apel emas metalik bermahkota kerajaan emas kecil & 2 daun zamrud di atas cincin dasar emas-amber *frosted*. | `Membership Detail` (Tier 4 · `10.500 XP`), Beranda Glass Bar & Kartu Tier Akun | `< 32 KB` | **LOLOS (10/10)** |
| **`AST-07`** | `/assets/headers/coins-fresh-poin.webp` | `4:3` (`480×360` transparan) | 5 koin emas metalik 3D (`#FFD54F`→`#F5820B`) bertepi bevel melayang dinamis dengan embos huruf **`F`** bersih + daun hijau `#2E7D1E` & kilau 4-titik. | Header 4-Lapis `Fresh Poin` (kanan atas) | `< 45 KB` | **LOLOS (10/10)** |
| **`AST-08`** | `/assets/headers/tickets-voucher.webp` | `4:3` (`480×360` transparan) | 3 tiket karcis diskon 3D kuning-oranye tersusun kipas dengan lekukan sobekan, garis putus-putus putih, simbol **`%`** 3D + daun hijau & kilau 4-titik. | Header 4-Lapis `Voucher Saya` (kanan atas) | `< 45 KB` | **LOLOS (10/10)** |
| **`AST-09`** | `/assets/subtabs/tab-untukmu.webp` | `1:1` (`128×128` transparan) | Ikon 2.5D sub-tab `Untukmu`: keranjang belanja hijau `#2E7D1E` bergagang emas + kilau hati emas kecil. | Beranda — Sub-tab 1 (`Untukmu`) | `< 16 KB` | **LOLOS (10/10)** |
| **`AST-10`** | `/assets/subtabs/tab-harga-super.webp` | `1:1` (`128×128` transparan) | Ikon 2.5D sub-tab `Harga Super`: nyala api merah-oranye (`#D7192D`–`#F5820B`) memeluk lencana emas ber-`%` putih (sudah dibersihkan dari ikon hati nyasar). | Beranda — Sub-tab 2 (`Harga Super`) | `< 16 KB` | **LOLOS (10/10)** |
| **`AST-11`** | `/assets/subtabs/tab-brand-pilihan.webp` | `1:1` (`128×128` transparan) | Ikon 2.5D sub-tab `Brand Pilihan`: mahkota emas solid bertahtakan permata zamrud hijau berfaset + kilau bintang emas. | Beranda — Sub-tab 3 (`Brand Pilihan`) | `< 16 KB` | **LOLOS (10/10)** |
| **`AST-12`** | `/assets/subtabs/tab-segar.webp` | `1:1` (`128×128` transparan) | Ikon 2.5D sub-tab `Segar Hari Ini`: apel hijau segar berembun air + 2 daun & irisan jeruk di sudut kanan bawah. | Beranda — Sub-tab 4 (`Segar Hari Ini`) | `< 16 KB` | **LOLOS (10/10)** |
| **`AST-13`** | `/assets/empty/staff-fresh-empty.webp` | `4:3` (`640×480` vignette putih) | Ilustrasi *Branded Empty State*: staf ramah berseragam polo hijau Fresh duduk di bantal kuning memegang ponsel, gelembung checklist, keranjang hijau-emas & koin `F` di depan rak swalayan terblur halus. | *Empty State* `Misi Belanja`, `Pesanan`, `Pencarian Nihil`, `Belanja Favorit` | `< 68 KB` | **LOLOS (9.5/10)** |
| **`AST-14`** | `/assets/banners/mission-banner-bg.webp` | `16:9` (`1200×675`) | Banner gamifikasi `Misi Belanja`: gradasi hijau `#2E7D1E` ke emas-oranye `#F5820B` dengan rak swalayan blur di tepi kiri, koin `F` & tiket `%` membingkai sisi luar kiri-kanan; tengah 60% bersih lapang. | Header halaman `Misi Belanja Detail` & blok `Misi Belanja` tab Akun | `< 95 KB` | **LOLOS (10/10)** |

### 3.3 Pipeline Optimasi File Sebelum Masuk ke `/public/assets/`
1. **Penghapusan Latar (Untuk `AST-03`–`AST-12`):** Konversi latar putih ke alpha transparan murni menggunakan `rembg` / Photoshop / Photopea, lalu lakukan *auto-trim* dengan sisa *padding* seragam `8%` agar seluruh maskot dan ikon sub-tab berdiri pada skala optis yang sama.
2. **Konversi WebP:** Kompres ke `.webp` (`quality=84–88`, `method=6`). Untuk `AST-01`, `AST-02`, `AST-13`, dan `AST-14`, tidak perlu menghapus latar karena dirancang sebagai latar penuh/vignette putih yang menyatu mulus dengan `#FFFFFF`.
3. **Strategi Loading:** Pasang `loading="eager" fetchPriority="high"` untuk aset *above-the-fold* (`AST-01`, `AST-02`, `AST-06`, `AST-09`–`AST-12`) dan `loading="lazy" decoding="async"` untuk layar sekunder (`AST-03`–`AST-05`, `AST-07`, `AST-08`, `AST-13`, `AST-14`).

---

## §4. Arsitektur 4-Layer Header & Dynamic Campaign Stage Beranda

### 4.1 Rumus Header 4 Lapis (Multi-Layer Art Direction)
Setiap header bertema (`Beranda`, `Membership`, `Fresh Poin`, `Voucher Saya`, `Akun`, `Misi Belanja`) dibangun dari tepat 4 lapisan:
1. **Lapis 0 (`z-0`):** Gradasi vertikal 3–4 titik yang memudar halus ke `#FFFFFF` di dasar (atau ilustrasi panggung `16:9` `AST-01`, `AST-02`, `AST-14`).
2. **Lapis 1 (`z-1`):** Tekstur pola SVG tipis (`.stage-wave-texture` atau pola `+`) beropasitas `0.08–0.12`, `pointer-events-none`.
3. **Lapis 2 (`z-2`):** Aset 3D melayang (`AST-07` / `AST-08`) diposisikan di sudut kanan atas dengan `pointer-events-none` dan bayangan halus, sambil mengunci lebar teks kiri maksimal `62%` agar tidak pernah bertabrakan.
4. **Lapis 3 (`z-3`):** Tipografi tajam, tombol pill kaca tipis (`bg-white/15 border border-white/45 backdrop-blur-sm`), serta kartu konten putih yang menumpuk batas ekor gradasi (`-mt-6` hingga `-mt-8`).

### 4.2 Konfigurasi Dynamic Stage Beranda (`web/src/config/homeStages.ts`)
```ts
export type HomeStageId =
  | 'untukmu'
  | 'harga-super'
  | 'brand-pilihan'
  | 'segar-hari-ini';

export interface HomeStageTheme {
  id: HomeStageId;
  label: string;
  iconSrc: string;
  stageGradient: string;
  stageBgImage?: string;
  isLightStage: boolean;
  ribbonBgClass: string;
  headline: string;
  subheadline: string;
}

export const HOME_STAGE_THEMES: Record<HomeStageId, HomeStageTheme> = {
  'untukmu': {
    id: 'untukmu',
    label: 'Untukmu',
    iconSrc: '/assets/subtabs/tab-untukmu.webp',
    stageGradient:
      'linear-gradient(180deg, #2E7D1E 0%, #26661A 56%, #F1F8EE 90%, #FFFFFF 100%)',
    isLightStage: false,
    ribbonBgClass: 'bg-[var(--fresh-600)] text-white',
    headline: 'Pilihan hemat hari ini',
    subheadline: 'Stok segar langsung dari gerai terdekat Anda',
  },
  'harga-super': {
    id: 'harga-super',
    label: 'Harga Super',
    iconSrc: '/assets/subtabs/tab-harga-super.webp',
    stageGradient:
      'linear-gradient(180deg, #B91C1C 0%, #D7192D 52%, #FFF1F2 90%, #FFFFFF 100%)',
    isLightStage: false,
    ribbonBgClass: 'bg-[var(--promo-600)] text-white',
    headline: 'Harga super minggu ini',
    subheadline: 'Hemat hingga 35% untuk kebutuhan pokok pilihan',
  },
  'brand-pilihan': {
    id: 'brand-pilihan',
    label: 'Brand Pilihan',
    iconSrc: '/assets/subtabs/tab-brand-pilihan.webp',
    stageGradient:
      'linear-gradient(180deg, #0D3B2A 0%, #14532D 68%, #FFFFFF 100%)',
    stageBgImage: '/assets/stages/stage-brand-pilihan.webp',
    isLightStage: false,
    ribbonBgClass: 'bg-[#14532D] text-[#FFD48A]',
    headline: 'Brand pilihan eksklusif',
    subheadline: 'Bonus poin dan potongan khusus merek favorit',
  },
  'segar-hari-ini': {
    id: 'segar-hari-ini',
    label: 'Segar Hari Ini',
    iconSrc: '/assets/subtabs/tab-segar.webp',
    stageGradient:
      'linear-gradient(180deg, #4BA3E3 0%, #93D2F8 62%, #FFFFFF 100%)',
    stageBgImage: '/assets/stages/stage-segar-hari-ini.webp',
    isLightStage: true,
    ribbonBgClass: 'bg-[var(--fresh-600)] text-white',
    headline: 'Panen segar pagi ini',
    subheadline: 'Buah, sayur, dan protein dipilih tiap pagi',
  },
};
```

### 4.3 Anatomi Above-the-Fold Beranda (`390×844` Mobile)
Tanpa melakukan *scroll*, pengguna wajib langsung melihat urutan padat namun lapang berikut:
1. **Top Location Bar:** Pin lokasi + nama gerai aktif (`Fresh Sekip`) + jam buka tabular (`Buka · 08.00–21.00`) + chevron `BranchSelectorSheet`. *(Toggle `Pesan Antar`/`Ambil di Toko` diletakkan di Checkout agar header tetap ringkas).*
2. **Oval Search Bar (`rounded-full`) + Rotating Placeholder:** Tinggi `40px`, latar putih `#FFFFFF`, teks `#1C1917`, *placeholder* berganti vertikal tiap `3,2` detik (`"Cari beras Topi Koki 5 kg"`, `"Cari minyak goreng 2 liter"`, `"Cari buah segar pagi ini"`, `"Cari susu UHT keluarga"`). Tidak ada tombol ikon mati di sampingnya. Saat `scrollY > 12px`, bilah cari ini menjadi lengket (`z-20`) berlatar serasi tema aktif + `backdrop-blur-md`.
3. **Compact Glass Loyalty Strip (Menggantikan 6 Kotak Pastel):**
   * **Bar Atas (Kaca Gelap Adaptif `.glass-wallet-header`):** Kiri `Hai, Budi Santoso`, kanan maskot mini `AST-06` + `Priority Gold` + chevron menuju `Membership Detail`. Karena memakai `rgba(0,0,0,0.26)` + `backdrop-blur-md`, bar ini otomatis harmonis di atas seluruh 4 tema panggung.
   * **Strip Metrik Bawah (Putih 1 Baris Sejajar):** 4 pintasan cepat sejajar (`12.500 Poin` → Fresh Poin | `3 Voucher` → Voucher Saya | `4/4 Misi` → Misi Belanja | `QR Member` → Modal QR Kasir) dengan indikator gulir mini bila melebihi lebar layar.
4. **Concave Folder-Tab Bar (4 Sub-Tab Tematik):** 4 tab sejajar (`Untukmu`, `Harga Super`, `Brand Pilihan`, `Segar Hari Ini`) menggunakan `AST-09`–`AST-12` (`24×24px`) di atas label `11px`. Tab aktif menyatu ke blok panggung di bawahnya. Saat `isLightStage === true` (`Segar Hari Ini`), teks tab aktif otomatis gelap `#1C1917` di atas kaca terang `bg-white/80`.
5. **4 Mini Promo Cutout Cards:** 4 kartu putih (`rounded-[10px]`) menampilkan foto produk bersih + pita promo bawah mengikuti `ribbonBgClass` tema aktif (`Hemat 25%`, `Tebus Rp 5.000`, `Beli 2 Hemat`, `Panen Pagi`).
6. **Puncak Hero Banner & Kategori:** Tepat di bagian bawah layar pertama, puncak Hero Banner / 7 Kategori langsung mengintip untuk mengundang guliran alami.

---

## §5. Blueprint Detail Layar per Layar (10 Layar Kunci Pelanggan)

### 5.1 Beranda (`HomePage`) — Konten di Bawah Panggung Utama
* **Hero Banner Carousel (`21:9`):** 1–3 banner kampanye visual berfoto produk nyata dengan indikator titik minimal.
* **7 Kategori Resmi (Anti Ikon Naik-Turun & Anti Orphan Words):**
  * **Baris 1 (2 Kartu Spotlight `grid-cols-2 gap-2.5`):** `Sembako` (`Beras, minyak, gula`) dan `Buah Segar` (`Segar setiap pagi`) — subteks dikunci maksimal 1 baris agar tinggi kedua kartu 100% identik.
  * **Baris 2 (5 Kategori Kompak — Gulir Horizontal / Grid Seragam):** `Makanan`, `Susu & Minum`, `Sayuran`, `Perawatan Diri`, `Rumah Tangga`. **Wajib `items-start`** dengan wadah ikon terkunci `w-11 h-11` sehingga seluruh 5 ikon berdiri pada satu garis horizontal lurus sempurna meskipun label teksnya 1 atau 2 baris.
* **Rak Katalog Produk (`Harga super hari ini`, `Kebutuhan pokok pilihan`, `Segar setiap pagi`):**
  * **Grid Wajib:** `grid-cols-2 gap-2.5` pada mobile `390px` (dilarang 3 kolom di layar HP); `lg:grid-cols-4 gap-4` pada desktop `1280px`.
  * **Anatomi Kartu Produk (Anti Zig-Zag Harga):**
    * Foto `aspect-square` (`1:1`) bersih + *pill* diskon merah `-15%` di kiri atas (hanya bila diskon > 0; hapus label `JSM`).
    * Metadata 1 baris `truncate` (`Sembako · 5 kg`, `11px`, `#78716C`).
    * Judul produk terkunci **`line-clamp-2 min-h-[38px]`** (`13.5px`, `leading-[19px]`, `#1C1917`).
    * Blok harga terkunci **`min-h-[42px] flex flex-col justify-end`**: harga coret `11px line-through #78716C` di atas harga aktif `15px font-bold tabular-nums #1C1917`.
    * Tombol aksi (`h-9` atau `h-10`, lebar penuh): `+ Keranjang` hijau solid `#2E7D1E` teks putih; saat diklik bermetamorfosis di tempat (*in-place morph*) menjadi stepper `[- qty +]` berbingkai `#2E7D1E`.

### 5.2 Membership Detail (`MembershipPage`)
* **Header 4-Lapis:** Gradasi `#2E7D1E` → `#26661A` → `#F1F8EE` → `#FFFFFF` + tekstur lengkung SVG `.stage-wave-texture`.
* **4 Kartu Tier (`grid-cols-4 gap-2`):** Memakai `AST-03` (`Fresh Starter` · `0 XP`), `AST-04` (`Fresh Regular` · `3.000 XP`), `AST-05` (`Fresh Silver` · `7.500 XP`), `AST-06` (`Priority Gold` · `10.500 XP`).
* **Kondisi Aktif vs Nonaktif:**
  * Nonaktif: kaca buram `bg-white/25 border border-white/50 text-white`.
  * Aktif: putih solid `bg-white text-[#1C1917] shadow-md` dengan pill gelap kecil `"Grade Anda"` menempel di tepi atas (`-top-2.5`).
* **Animated Speech-Bubble Pointer:** Di atas panel putih `"Keuntungan grade ini"`, pasang segitiga `w-3.5 h-3.5 rotate-45 bg-white` yang meluncur dengan pegas (`spring`) mengikuti pusat kartu tier terpilih: `left: calc((activeIndex * 25%) + 12.5% - 7px)`.
* **Daftar Benefit:** 6–7 baris benefit jelas (Gratis Ongkir Prioritas, Bonus Fresh Poin 2x, Akses Tebus Murah, Voucher Ulang Tahun, Jalur Kasir Member, Promo Akhir Pekan) dengan status aktif/terkunci sesuai tier yang diketuk.

### 5.3 Fresh Poin (`PointsPage`)
* **Header 4-Lapis:** Hijau `#2E7D1E` memudar ke putih + `.stage-wave-texture` + aset **`AST-07`** (koin emas `F`) melayang di kanan atas.
* **Blok Saldo (Kiri maks 62%):** Label `Saldo Fresh Poin Anda`, angka hero `12.500 Poin` (`30px–32px font-bold tabular-num`), info nilai tukar (`Setara Rp 12.500`), dan tombol pill kaca `Riwayat poin`.
* **Overlapping Reward Carousel (`-mt-6`):** Kartu banner `"Program reward menarik untuk Anda"` menumpuk rapi tepat di ekor gradasi.
* **Katalog Tukar Poin (`grid-cols-2 lg:grid-cols-4 gap-2.5`):** Kartu putih datar `1px solid #E7E5E4` dengan **strip kaki hangat (`bg-[var(--loyalty-50)] border-t border-[var(--loyalty-200)]`)** menampilkan biaya poin berwarna `--loyalty-700` (`#B35400`) + tombol `Detail` & `Tukar`.

### 5.4 Voucher Saya (`VouchersPage`)
* **Header 4-Lapis:** Hijau `#2E7D1E` memudar ke putih + `.stage-wave-texture` + aset **`AST-08`** (3 tiket kuning `%`) di kanan atas + 2 tombol pill kaca (`Tukar Poin`, `Masukkan Kode`).
* **Tab Pemisah:** `Voucher Aplikasi` | `Voucher Kasir Toko` (indikator meluncur `layoutId`).
* **Kartu Karcis Bergerigi Nyata (`.voucher-ticket-edge`):**
  * Panel kiri bergelombang hijau `--fresh-600` (aplikasi) atau `--loyalty-50` berteks `--loyalty-700` (kasir toko) berisi nominal potongan (`Rp 15.000` / `10%`).
  * Tengah: judul voucher, syarat minimal belanja, masa berlaku (`tabular-num`), dan tombol `Pakai` / `Salin Kode`.
  * Tepi kanan: gerigi sobekan setengah lingkaran murni CSS `mask-image`.

### 5.5 Tab Akun (`AccountPage`), Profil Saya (`ProfilePage`) & Misi Belanja (`MissionPage`)
* **Shell Akun (Anti Double-Boxed):** Header judul `Akun` tetap hijau solid `--fresh-600` saat lengket; latar konten meneruskan gradasi hijau memudar ke putih tanpa kartu putih pembungkus raksasa.
* **Kartu Profil & Tier Melayang:**
  * Nama member tampil **1 kali saja** (`Budi Santoso` + nomor HP `0812-7400-1122`; sembunyikan baris nomor jika kosong tanpa menyisakan titik `.`).
  * Kartu tier `Priority Gold` di dalamnya memakai gradasi hijau-emas tipis + `.stage-wave-texture` + maskot **`AST-06`** + tombol cepat `QR Member`.
  * Strip 4 metrik di bawahnya (`12.500 Poin`, `3 Voucher`, `4/4 Misi`, `8 Struk`) membaca **100% dari store tunggal yang sama** dengan Beranda.
* **Blok Gamifikasi `Misi Belanja`:** Menggunakan latar **`AST-14`** (dengan overlay gelap halus di kiri untuk kontras teks putih), menampilkan bar progres stempel (`4 dari 4 stempel`) dan tombol aktif **`Klaim Hadiah`** saat stempel penuh.
* **Daftar Menu Pengaturan Bergrup (*Quiet Utility Chrome*):** 3 kelompok dipisah celah `--bg-gutter` (`h-2`):
  1. *Belanja & Alamat:* `Alamat Pengiriman`, `Daftar Cabang Fresh`, `Struk Belanja Toko (E-Receipt)`, `Belanja Rutin`.
  2. *Bantuan & Informasi:* `Pusat Bantuan`, `Syarat & Ketentuan`, `Kebijakan Privasi`.
  3. *Sesi:* Tombol `Keluar` terpisah (teks `--promo-600`, latar putih).
* **Profil Saya (`ProfilePage`):** Avatar bulat menumpuk batas bawah header hijau + tombol ubah kamera; daftar atribut memakai pola *Read-Only Clean Split* (label kiri `--text-muted`, nilai rata kanan `--text-primary`, garis pemisah `border-b border-dashed border-[var(--border-hairline)]`, aksi `Ubah` warna `--fresh-700`).
* **Misi Belanja Detail (`MissionPage`):** Header banner **`AST-14`** + tombol kembali bulat kaca gelap + 3 tab (`Berlangsung`, `Klaim Hadiah`, `Riwayat`) + *Branded Empty State* memakai **`AST-13`** jika daftar kosong.

### 5.6 Pemilih Cabang (`BranchSelectorSheet`)
* Chip filter kota (`Semua`, `Jambi`, `Palembang`, `Tangerang`) + daftar kartu cabang (nama gerai, alamat lengkap, jarak km, jam buka `tabular-num`, status gratis ongkir). **Tanpa peta interaktif.**
* Tombol **`Gunakan lokasi terdekat`** meminta izin geolokasi browser secara eksplisit.
* **Aturan Penguncian Cabang:** Jika keranjang berisi minimal 1 produk, tampilkan banner informasi jelas bahwa cabang terkunci selama keranjang berisi, dengan opsi eksplisit bagi pengguna bila ingin mengosongkan keranjang untuk pindah cabang.

### 5.7 Detail Produk (`ProductDetailSheet / Page`)
* *Toolbar* putih bersih (`#FFFFFF` + border bawah `1px`), foto `1:1` penuh, harga `22px Bold tabular-nums` + harga coret + pill diskon merah.
* **Product Assurance Bento (3 Ubin Sejajar `grid-cols-3 gap-2`):** Ubin 1 `Tersedia di gerai`, Ubin 2 `Estimasi 30–60 menit`, Ubin 3 `+150 Fresh Poin` (semua berlatar putih `1px solid #E7E5E4`).
* Bilah bawah lengket penuh: stepper `[- qty +]` + tombol `Tambah ke Keranjang` (`h-12`).

### 5.8 Keranjang (`CartPage`) & Floating Cart Bar
* **Floating Cart Bar (Pengganti FAB Bulat Penabrak Teks):** Melayang ramping di `bottom-[72px]` (`z-35`) saat keranjang terisi: kiri menampilkan `7 barang · Rp 369.100` (`tabular-num`), kanan tombol `Lihat Keranjang →`. Seluruh konten utama diberi `pb-36` agar tidak pernah tertutup.
* **Smart Conversion Bento (Di Dalam Keranjang):**
  * Baris atas: Bar progres **Gratis Ongkir** animatif dengan angka selisih `tabular-num`.
  * Baris bawah: Blok **Tebus Murah** berlatar `--loyalty-50` + border `--loyalty-200` + teks `--loyalty-700` yang mengembang halus saat subtotal mencapai batas minimal (`Rp 50.000`).
* Setiap baris item keranjang menyediakan checkbox, stepper `[- qty +]`, tombol hapus `Trash2`, dan kolom `Tambah catatan untuk petugas toko`.

### 5.9 Single-Screen Checkout (6 Blok Terstruktur)
1. **Blok 1 — Metode Layanan & Tujuan:** *Segmented toggle* **`Pesan Antar`** vs **`Ambil di Toko`**. Saat `Ambil di Toko` dipilih, tampilkan lokasi pengambilan cabang aktif dan otomatis ubah ongkir menjadi `Rp 0 (Gratis)`.
2. **Blok 2 — Jadwal Pengantaran / Pengambilan:** Strip tanggal horizontal (`32px Bold` angka tanggal) + daftar slot jam ber-radio button (`Secepatnya 30–60 Menit`, `09.00–11.00`, `13.00–15.00`, `16.00–18.00`) lengkap dengan penanda `Jadwal Penuh`.
3. **Blok 3 — Daftar Belanjaan (Bisa Edit & Hapus):** Stepper `[- qty +]` dan tombol hapus langsung di tiap baris item dengan rekalkulasi subtotal, voucher, dan ongkir secara *real-time*.
4. **Blok 4 — Voucher & Tukar Fresh Poin:** Pemilih voucher aktif (`FRESHHEMAT10`, `ONGKIRGRATIS`) + sakelar 1-klik `Gunakan Fresh Poin` (`1 Poin = Rp 1`).
5. **Blok 5 — Metode Pembayaran:** `QRIS`, `Transfer Virtual Account`, `Bayar di Tempat (COD)` *(khusus Pesan Antar)*, `Bayar di Kasir Toko` *(khusus Ambil di Toko)*.
6. **Blok 6 — Rincian Biaya & Sticky Footer:** Rincian biaya rata kanan `tabular-num` + estimasi perolehan poin + tombol utama `Buat Pesanan Sekarang`.

### 5.10 Tab Pesanan (`OrdersPage`) & Modal QR Member (`QRMemberModal`)
* **Tab Pesanan:** Dipisah menjadi 2 sub-tab: `Transaksi di Aplikasi` (stepper lacak 4 tahap + info notifikasi otomatis ke WhatsApp) dan `Transaksi di Toko` (arsip *E-Receipt* struk kasir fisik). Jika kosong, tampilkan *Branded Empty State* memakai **`AST-13`**.
* **Modal QR Member (`z-50`):** Bottom-sheet berlatar putih kontras tinggi berisi QR Code + Barcode 1D (`FGJ-2026-8841`), tombol salin kode member, maskot tier **`AST-06`**, dan keterangan kecerahan layar siap pindai kasir.

---

## §6. Kode Fondasi Siap Pakai (CSS Token, Masking Tiket, Motion 60fps & Z-Index)

### 6.1 Token CSS & Utilitas Efek (`web/src/index.css`)
```css
:root {
  /* Neutrals — Warm Stone (82%) */
  --bg-canvas: #ffffff;
  --bg-subtle: #fafaf9;
  --bg-gutter: #f5f5f4;
  --border-hairline: #e7e5e4;
  --text-primary: #1c1917;
  --text-secondary: #57534e;
  --text-muted: #78716c;

  /* Fresh Brand Green (12%) */
  --fresh-50: #f1f8ee;
  --fresh-100: #dcf0d7;
  --fresh-600: #2e7d1e;
  --fresh-700: #26661a;
  --fresh-800: #1b4d12;

  /* Loyalty Orange (4%) */
  --loyalty-50: #fff7eb;
  --loyalty-200: #ffd48a;
  --loyalty-500: #f5820b;
  --loyalty-700: #b35400;

  /* Promo Red (2%) */
  --promo-50: #fff1f2;
  --promo-600: #d7192d;

  /* Complementary Stage & Ticker */
  --ticker-dark: #0f2942;
  --stage-vip-dark: #0d3b2a;
  --stage-sky-top: #4ba3e3;

  /* Nested Radii */
  --radius-sheet: 20px;
  --radius-card: 12px;
  --radius-inner: 8px;
  --radius-btn: 8px;
  --radius-pill: 9999px;

  /* Motion Curves */
  --ease-standard: cubic-bezier(0.2, 0, 0, 1);
  --dur-press: 120ms;
  --dur-ui: 220ms;
}

/* Angka tabular & kode mono wajib */
.tabular-num {
  font-family: 'JetBrains Mono', ui-monospace, monospace;
  font-variant-numeric: tabular-nums;
}

/* Gerigi sobekan nyata sisi kanan kartu voucher */
.voucher-ticket-edge {
  -webkit-mask-image: radial-gradient(circle at 100% 10px, transparent 5px, #000 5.5px);
  -webkit-mask-size: 100% 16px;
  -webkit-mask-repeat: repeat-y;
  mask-image: radial-gradient(circle at 100% 10px, transparent 5px, #000 5.5px);
  mask-size: 100% 16px;
  mask-repeat: repeat-y;
}

/* Bar dompet kaca gelap adaptif di atas semua warna panggung */
.glass-wallet-header {
  background: rgba(0, 0, 0, 0.26);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
}

/* Tekstur pola kontur gelombang tipis untuk header 4-lapis & kartu tier */
.stage-wave-texture {
  background-image:
    radial-gradient(circle at 85% 20%, rgba(255, 255, 255, 0.14) 0%, transparent 45%),
    repeating-radial-gradient(
      circle at 100% 0%,
      rgba(255, 255, 255, 0.08) 0px,
      rgba(255, 255, 255, 0.08) 1px,
      transparent 1px,
      transparent 18px
    );
}

/* Sembunyikan scrollbar pada strip horizontal */
.no-scrollbar::-webkit-scrollbar {
  display: none;
}
.no-scrollbar {
  -ms-overflow-style: none;
  scrollbar-width: none;
}
```

### 6.2 Skala Z-Index & Kunci Anti-Clip
* Gunakan `overflow-x: clip` pada pembungkus halaman (dilarang `overflow-hidden` yang mematahkan `position: sticky`).
* Skala `z-index` baku:
  * `z-10`: Konten gulir utama (`pb-36` di mobile agar bebas dari bilah bawah).
  * `z-15`: Kartu profil / dompet / carousel yang menumpuk batas ekor gradasi header.
  * `z-20`: Sticky Search Header (Beranda) / Sticky Title Header (layar lain).
  * `z-30`: Bottom Navigation 5 Tab (`h-16 bg-white/95 backdrop-blur-md border-t border-[var(--border-hairline)]`).
  * `z-35`: Sticky Promo Ticker (`--ticker-dark`) & Floating Cart Bar.
  * `z-50`: Bottom Sheet & Modal (`BranchSelectorSheet`, `QRMemberModal`, `ProductDetailSheet`) dengan backdrop `bg-black/45 backdrop-blur-xs` dan `overscroll-contain`.

### 6.3 Standar Gerak 60fps (GPU-Only)
* Bungkus root aplikasi dengan `<LazyMotion features={domAnimation}>` dan wajib menghormati `prefers-reduced-motion`.
* Hanya animasikan `transform` dan `opacity`. Dilarang `transition-all`, `animate-pulse`, `animate-ping`, teks bergradien, cahaya glow neon, atau *hover* melompat berlebihan.
* Parameter baku:
  * **Tactile Micro-Press:** `whileTap={{ scale: 0.97 }}`, `transition={{ duration: 0.12 }}`.
  * **Stage Crossfade:** `AnimatePresence mode="wait"`, durasi `220ms` saat berpindah 4 sub-tab Beranda.
  * **Bottom Sheet & Speech-Bubble Tier Pointer:** `type: "spring", stiffness: 380, damping: 32`.
  * **In-Place Morphing Stepper:** transisi `layout` mulus `180ms` dari tombol `+ Keranjang` menjadi `[- qty +]`.

---

## §7. Arsitektur State Tunggal & Standar 5 States of UI

### 7.1 Single Source of Truth (Anti Data Bentrok)
Seluruh layar pelanggan wajib membaca dari **satu store terpusat** (`MemberStore` / `AppStateContext`):
* `user`: `{ fullName: 'Budi Santoso', phone: '0812-7400-1122', memberCode: 'FGJ-2026-8841', tierId: 'priority-gold', xp: 12400, joinedAt: '02 Mar 2026' }`
* `pointsBalance`: `12500`
* `vouchers`: daftar 3 voucher aktif (`FRESHHEMAT10`, `ONGKIRGRATIS`, `SEGAR5RB`) — dipakai bersama oleh Beranda, Tab Akun, `Voucher Saya`, dan `Checkout`.
* `missions`: `{ completedStamps: 4, totalStamps: 4, claimableCount: 1 }` — sinkron di Glass Strip Beranda, Tab Akun, dan `Misi Belanja Detail`.
* `selectedBranch`, `fulfillmentMode`, `cartItems`, dan `orders` / `storeReceipts` (`8` struk toko).

### 7.2 Kelengkapan 5 States of UI
Setiap halaman dan rak data wajib menyediakan 5 kondisi lengkap:
1. **Ideal State:** Data realistis penuh dan konsisten lintas layar.
2. **Loading State:** *Shimmer skeleton* seukuran konten asli (dilarang teks `Loading...` polos).
3. **Empty State:** Menggunakan ilustrasi **`AST-13`** + judul singkat + CTA lanjutan (`Mulai Belanja`, `Lihat Promo`).
4. **Error / Retry State:** Kartu error inline mandiri dengan tombol `Muat ulang` tanpa merusak bagian layar lain.
5. **Edge / Partial State:** Judul produk panjang terpotong rapi `line-clamp-2`, stok habis diredupkan berlabel `Stok habis di cabang ini`, field profil kosong menyembunyikan baris/pemisah tanpa artefak `.`.

---

## §8. Pemetaan Stack Web PWA (`web/`) ke APK Native (`React Native / Expo`)

| Fitur / Efek Visual | Implementasi Web (`web/` Vite + React) | Padanan APK Native (`React Native / Expo`) |
| :--- | :--- | :--- |
| **Dynamic Stage Theme Switch** | `framer-motion` + CSS Custom Properties (`HOME_STAGE_THEMES`) | `react-native-reanimated` (`interpolateColor`) + `expo-linear-gradient` + `StatusBar` dinamis |
| **4-Layer Header & Floating 3D** | CSS Gradient + `.stage-wave-texture` + `.webp` (`AST-07`, `AST-08`) | `expo-linear-gradient` + `react-native-svg` + `expo-image` |
| **Concave Folder-Tab** | `layoutId` + pseudo-element cekung SVG | `react-native-svg` custom tab path |
| **Gerigi Sobekan Kartu Voucher** | CSS `.voucher-ticket-edge` (`mask-image`) | `react-native-svg` `ClipPath` lingkaran berulang |
| **Speech-Bubble Tier Pointer** | `motion.div` `spring` pada `left` | `Reanimated` `withSpring` pada `translateX` |
| **Rotating Search Placeholder** | `AnimatePresence mode="wait"` vertikal | `Reanimated` vertical ticker |
| **Interactive Bottom Sheet** | `vaul` / Framer Motion Sheet + `overscroll-contain` | `@gorhom/bottom-sheet` + `expo-blur` |

---

## §9. Master Prompt Eksekusi Siap Salin (AI Studio & Local Coding Agent)

Salin blok prompt di bawah ini beserta lampiran file **`FRESH_FLAGSHIP_UPGRADE_SPEC.md`** ini saat meminta *coding agent* atau Google AI Studio Build Apps membangun/memperbarui tampilan:

```text
Bertindaklah sebagai Principal Product Designer dan Senior Frontend Architect untuk aplikasi ritel omnichannel **Fresh Swalayan**.
Tugasmu adalah mengimplementasikan **100% spesifikasi di `FRESH_FLAGSHIP_UPGRADE_SPEC.md`** pada antarmuka pelanggan (`web/src/`).

ATURAN KERAS:
1. DILARANG menggunakan Gemini API (`@google/genai`, `GEMINI_API_KEY`) atau fitur AI apa pun. Hapus jika ada di template proyek.
2. Gunakan 100% token CSS pada §6.1 (proporsi 82-12-4-2: Warm Stone/Putih, #2E7D1E, #F5820B berteks #B35400 pada latar #FFF7EB, #D7192D khusus diskon/stok habis, dan #0F2942 khusus Sticky Promo Ticker). Nol hex mentah di file `.tsx`, nol warna dingin nyasar, nol emoji.
3. Pasang seluruh 14 aset 3D/2.5D dari manifest §3.2 (`/assets/stages/`, `/assets/tiers/`, `/assets/headers/`, `/assets/subtabs/`, `/assets/empty/`, `/assets/banners/`) pada Header 4-Lapis, Dynamic Stage Beranda, Membership Detail, Fresh Poin, Voucher Saya, Misi Belanja, dan Branded Empty States.
4. Perbaiki total masalah sebelumnya:
   - Pangkas 6 kotak pastel di Beranda menjadi Compact Glass Loyalty Strip + Concave Folder-Tab 4 Tema + 4 Mini Promo Cutout Cards agar produk & promo langsung tampil above-the-fold di 390px.
   - Kunci katalog produk mobile 2 kolom (`grid-cols-2 gap-2.5`, 4 kolom desktop `lg:grid-cols-4`), `line-clamp-2 min-h-[38px]` agar seluruh harga sejajar rata, tombol `+ Keranjang` hijau solid `h-9/h-10` bermetamorfosis di tempat menjadi `[- qty +]`, dan hapus label `JSM`.
   - Ratakan ikon 7 kategori resmi dengan `items-start` dan subteks 1 baris tanpa orphan words.
   - Ganti FAB bulat penabrak teks dengan Floating Cart Bar ramping di atas Bottom Nav + `pb-36`.
   - Gunakan satu store state tunggal (`Budi Santoso`, `12.500 Poin`, `3 Voucher`, `4/4 Misi`, `8 Struk`) agar tidak ada data bentrok, hapus kotak pembungkus ganda di Akun, hapus duplikasi nama & titik nyasar `.`, serta lengkapi daftar menu Akun + tombol `Klaim Hadiah`.
5. Bangun lengkap halaman Membership Detail (animated speech-bubble pointer), Fresh Poin, Voucher Saya (`.voucher-ticket-edge`), Misi Belanja, Profil Saya, PDP (Assurance Bento), Keranjang (Smart Conversion Bento), Single-Screen Checkout 6 blok, dan Pesanan (Online & E-Receipt).
6. Verifikasi akhir: pastikan 0 error TypeScript, 0 warning lint, dan build sukses (`npm run lint && npx tsc --noEmit && npm run build`).
```

---

## §10. Checklist Audit QA Final (Anti-Slop & Verification Gate)

- [ ] **Nol Gemini API:** Tidak ada `@google/genai`, `GEMINI_API_KEY`, atau komponen AI di seluruh repositori.
- [ ] **Seluruh 14 Aset Terpasang Benar:** `AST-01` s.d. `AST-14` tampil tajam, proporsional, tidak memotong teks kiri, dan memakai `.webp` terkompresi.
- [ ] **Above-the-Fold Beranda (`390×844`):** Lokasi, search oval, glass wallet strip, 4 sub-tab tematik, dan 4 kartu promo berfoto produk langsung terlihat tanpa scroll.
- [ ] **Dynamic Stage Berfungsi:** Berpindah antara `Untukmu`, `Harga Super`, `Brand Pilihan`, dan `Segar Hari Ini` mengubah panggung secara mulus (`220ms`) dan tab `Segar Hari Ini` otomatis memakai teks kontras gelap.
- [ ] **Anti Pastel Slop & Anti Double-Boxed:** 80%+ kartu utilitas berlatar putih `#FFFFFF` + border `1px #E7E5E4`; halaman Akun bebas pembungkus kotak ganda.
- [ ] **Sejajar Presisi:** Katalog mobile 2 kolom (`grid-cols-2`), harga sejajar horizontal di setiap baris, ikon kategori rata atas (`items-start`), dan nol kata menggantung (*orphan words*).
- [ ] **Data 100% Sinkron:** Saldo `12.500 Poin`, `3 Voucher`, dan `4/4 Misi` konsisten di Beranda, Akun, Fresh Poin, Voucher, dan Checkout; nol duplikasi nama & nol titik nyasar `.`.
- [ ] **Kontras WCAG AA & Target Sentuh:** Nol teks putih di atas `#F5820B`; semua tombol utama memiliki tinggi `>= 36–44px`; Floating Cart Bar tidak menabrak tautan mana pun.
- [ ] **Build & Kualitas Kode:** `npm run lint`, `tsc --noEmit`, dan `npm run build` lulus dengan **0 error dan 0 warning**.
