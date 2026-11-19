# DESIGN.md — Fresh Group Design System

> Status: **satu-satunya dokumen desain kanonik** untuk aplikasi Fresh Group.
> Terakhir diperbarui: 20 November 2026.
> Menggantikan `stitch_task_execution_engine/fresh_group_e_grocery/DESIGN.md` dan `docs/02_ui_ux_design_system.md` (keduanya digabungkan ke sini).
> Aset logo: `src/assets/images/logo fresh.jpg`.

---

## 1. Identitas Brand

**Fresh Swalayan Group** adalah jaringan swalayan modern asal **Jambi** yang berekspansi ke **Palembang** dan **Tangerang** (Fresh Jatiuwung). Identitas ini sudah diverifikasi dari kanal publik resmi, bukan perusahaan lain yang kebetulan memakai nama "Fresh":

- Instagram resmi: [@fresh_swalayan_ig](https://www.instagram.com/fresh_swalayan_ig/), akun cabang [@fresh_swalayan_tgr](https://www.instagram.com/fresh_swalayan_tgr/), TikTok `@fresh_swalayan_tiktok`.
- Nomor WhatsApp resmi yang tercantum di konten grand opening Palembang: **0852-8368-5588** — sama dengan data cabang Palembang di seed aplikasi.
- Ekspansi Jambi → Tangerang dan pembukaan cabang Palembang dikonfirmasi lewat konten resmi mereka.

**Atribut brand:** segar, hemat, dekat, tepercaya, kekeluargaan. Nada visual adalah ritel swalayan Indonesia yang padat informasi dan berorientasi harga, bukan SaaS korporat.

**Anatomi logo:** cincin apel dua warna (merah + oranye) sebagai simbol buah dan energi, tunas hijau sebagai kesegaran dan pertumbuhan, wordmark **FRESH** oranye.

**Aturan pemakaian logo:**

- Ruang kosong minimal setinggi huruf "F" di semua sisi.
- Ukuran minimum 24 px (mark) / 96 px (lockup penuh).
- Jangan mengubah warna, memutar, menambah bayangan/efek, atau menaruh di atas latar ramai tanpa bidang putih.
- Untuk produksi, minta tim brand menyediakan versi SVG/PNG transparan. File JPG saat ini hanya untuk prototipe.

### 1.1 Filosofi desain (Indonesian high-density e-grocery)

Aplikasi ritel swalayan Indonesia seperti **Alfagift** dan **Astro** berbeda dari web SaaS Barat:

- **Kepadatan informasi terstruktur:** foto produk, nama, berat/satuan, harga coret, harga promo, dan tombol `Tambah` terlihat dalam satu pandangan tanpa whitespace berlebihan.
- **Kontras harga (price anchoring):** harga promo adalah elemen paling menonjol di kartu produk, didampingi badge persentase diskon yang tegas.
- **Thumb-zone ergonomics:** navigasi utama dan floating cart bar berada di area jangkauan ibu jari bagian bawah layar.

---

## 2. Palet Warna

Warna diturunkan langsung dari piksel logo (merah `#ED0505`, oranye `#FE9A05`, hijau daun `#45A52B`), lalu digelapkan seperlunya agar teks putih di atas brand lolos WCAG AA. Aksen dibatasi **tiga keluarga** — hijau, oranye, merah — di atas netral hangat `stone`. Tidak ada aksen tambahan seperti emas, rose, atau biru.

### 2.1 Skala brand

| Token Tailwind | Hex | Peran |
| :--- | :--- | :--- |
| `fresh-50` | `#F2FAEE` | Latar tint: tile kategori aktif, CTA `Tambah`, segmented control, stepper, banner garansi |
| `fresh-100` | `#E2F4D8` | Hover tint, badge lembut |
| `fresh-200` | `#C6E9B2` | Border lembut state aktif |
| `fresh-300` | `#9DDA7D` | Border chip aktif, aksen hover |
| `fresh-400` | `#6EC44B` | Ikon dekoratif di latar gelap |
| `fresh-500` | `#4CAF2C` | Aksen daun, CTA di atas latar gelap |
| `fresh-600` | `#2E7D1E` | **CTA primer**, tombol solid, indikator aktif (teks putih 5.16:1) |
| `fresh-700` | `#26661A` | Teks hijau di atas putih (7.00:1), hover tombol |
| `fresh-800` | `#215318` | Teks di atas `fresh-50`, pressed |
| `fresh-900` | `#1D4517` | Angka qty pada stepper |
| `brand-50` | `#FFF7EB` | Surface aksen brand / ikon poin / Tebus Murah |
| `brand-200` | `#FFD48A` | Border surface brand |
| `brand-500` | `#F5820B` | Wordmark besar, aksen brand non-teks |
| `brand-600` | `#D96A00` | Wordmark ≥18.66 px bold (3.49:1, lolos teks besar) |
| `brand-700` | `#B35400` | Teks oranye kecil (5.02:1), ikon & teks poin, Tebus Murah |
| `brand-800` | `#8F4300` | Teks di atas `brand-50` |
| `promo-50` | `#FEF1F2` | Latar peringatan ringan |
| `promo-600` | `#D7192D` | **Badge diskon, harga promo, error** (putih 5.16:1) |
| `promo-700` | `#B31122` | Hover/tekan aksi destruktif |

### 2.2 Netral hangat & loyalitas

| Token | Hex | Peran |
| :--- | :--- | :--- |
| `stone-50` | `#FAFAF9` | Kanvas halaman |
| `stone-100` | `#F5F5F4` | Placeholder, latar foto, kontrol nonaktif |
| `stone-200` | `#E7E5E4` | Border 1 px, pemisah |
| `stone-300` | `#D6D3D1` | Border input |
| `stone-400` | `#A8A29E` | Harga coret, placeholder, ikon pasif |
| `stone-500` | `#78716C` | Teks sekunder (4.80:1) |
| `stone-600` | `#57534E` | Teks sekunder kuat (7.4:1) |
| `stone-900` | `#1C1917` | Teks utama, bar keranjang, tombol owner |
| `brand-700` | `#B35400` | Teks poin & label loyalitas (5.02:1) |

Netral wajib **warm** (`stone`), bukan `slate` yang kebiruan. Poin, voucher, dan Tebus Murah memakai `brand-*` agar total aksen tetap tiga keluarga.

### 2.3 Aturan pakai

1. **Hijau = aksi & kesegaran.** Semua CTA transaksional memakai `fresh-600`; hover `fresh-700`.
2. **Oranye = identitas & loyalitas.** Dipakai hemat: wordmark, aksen brand, poin, voucher, dan program Tebus Murah. Jangan jadikan oranye warna tombol utama.
3. **Merah = urgensi komersial.** Hanya untuk diskon, harga promo, error, dan risiko. Jangan untuk dekorasi atau status netral.
4. **Netral = hangat.** Selalu `stone-*`; jangan memakai `slate`, `zinc`, atau abu kebiruan yang membuat UI terasa dingin.
5. Jangan pernah memakai teks putih di atas `fresh-500`, `brand-500`, atau `brand-600` untuk teks kecil — kontras tidak cukup.
6. Jangan menambah warna aksen baru tanpa memperbarui dokumen ini.

---

## 3. Tipografi

Hanya **dua keluarga font**:

| Peran | Font | Ukuran/Berat | Catatan |
| :--- | :--- | :--- | :--- |
| Wordmark & display | **Plus Jakarta Sans** | 20–30 px, 700 | Hanya wordmark, judul hero, angka besar |
| UI & body | **Plus Jakarta Sans** | 12–16 px, 400–600 | Default seluruh antarmuka |
| Kode & nomor dokumen | **JetBrains Mono** | 11–14 px, 400–600 | Kode member, invoice, OTP, barcode |

- Skala: 11 / 12 / 14 / 16 / 18 / 20 / 24 / 30 px.
- Bobot: body 400, label sekunder 500, label/tombol/judul bagian 600, dan **700 hanya untuk judul hero serta total pembayaran**. Jangan memakai 800/900.
- Judul memakai sentence case; uppercase hanya untuk wordmark dan badge pendek.
- **Wajib** `tabular-nums` pada semua Rupiah, qty, poin, kode, tanggal, dan nomor invoice agar tidak bergeser.
- Line-height 1.4–1.6 untuk paragraf; 1.15–1.25 untuk judul.

---

## 4. Layout, Spasi, Bentuk

- **Mode pelanggan (web):** responsif penuh, kontainer `max-w-7xl` (1280 px), padding `16 px` mobile / `24 px` desktop. Grid produk **2 → 3 → 4 kolom**. Ini layout web nyata, bukan bingkai ponsel 412 px.
- **Mode owner:** kontainer sama (`max-w-7xl`); tabel boleh menggulir horizontal, jangan memaksa kolom sempit.
- **Spasi:** basis 4 px. Jarak antar-section 24 px; padding kartu 14–24 px; gap grid produk 14 px mobile / 20 px desktop.
- **Radius:** kontrol 8–12 px (`rounded-lg`/`rounded-xl`), kartu & modal 16 px (`rounded-2xl`), badge 6 px, pil penuh.
- **Elevasi:** border `1 px` + bayangan sangat tipis. Kartu diam tanpa bayangan; hover `shadow-md`; bar keranjang & toast `shadow-lg`. Hindari drop-shadow tebal/glow.
- **Area aman:** `viewport-fit=cover`; bottom nav dan footer drawer wajib menghormati `env(safe-area-inset-bottom)`; konten mobile menyisakan `pb-32` saat bar keranjang dapat muncul.
- **Target sentuh:** minimum 40 px, aksi utama 44–48 px.

### 4.1 Aturan anti-AI-slop

1. **NO EMOJIS:** dilarang memakai emoji di elemen antarmuka mana pun. Gunakan ikon `lucide-react` (`strokeWidth={1.75}`) dan foto produk nyata.
2. **NO HEAVY SHADOWS:** hindari drop-shadow tebal. Gunakan border `1 px solid #E7E5E4` dan elevasi halus `0 1px 2px rgba(28, 25, 23, 0.05)`.
3. **Bukan bingkai ponsel:** mode pelanggan memakai layout web responsif penuh `max-w-7xl`, bukan mockup 412 px. Mode owner/admin juga melebar; tabel antrean boleh menggulir horizontal.
4. **Safe area:** hormati `env(safe-area-inset-bottom)` pada navigasi bawah dan footer drawer (`viewport-fit=cover`).

---

## 5. Komponen Kunci

### 5.1 Header aplikasi
Latar putih `95%` + blur, border bawah 1 px, tinggi 56/64 px. **Tanpa wordmark teks** — branding hadir lewat palet, kartu member, dan logo di kartu QR. Kiri: **pemilih cabang compact** (ikon lokasi, `wilayah · jarak · Buka`, nama cabang + chevron) yang membuka modal cabang lintas kota. Mode owner menampilkan label `Owner HQ / Semua Cabang`. Tengah (desktop): nav dengan garis bawah `fresh-600` saat aktif. Kanan: tombol keranjang `fresh-600` dengan jumlah `tabular-nums`, atau tombol ekspor CSV di mode owner.

### 5.2 Lokasi & metode pemenuhan
Informasi cabang tidak lagi memakai kartu terpisah — nama cabang aktif beserta wilayah, jarak, dan status buka berada di header. Metode pemenuhan berupa bar **segmented compact** (tinggi 48 px) di atas hero: full-width di mobile, rata kanan di desktop, dengan surface `fresh-50` + border `fresh-100`; pilihan aktif berupa pil putih teks `fresh-700`. Pemilih cabang berupa **tab kota + daftar kartu cabang** (alamat, jam, WhatsApp, gratis ongkir) — tanpa peta interaktif.

### 5.3 Hero promo & dompet loyalitas
Dompet member berupa **bar putih full-width di atas hero** (bukan kartu samping): identitas member di kiri, lalu **3 kolom** Poin (ikon dalam lingkaran `brand-50`, angka besar, nilai rupiah), Voucher (jumlah + tautan riwayat), dan tombol **QR Kasir** solid `fresh-600` teks putih. Di mobile: identitas di atas, Poin & Voucher dua kolom, tombol QR Kasir **full-width** di bawahnya; mulai `md` QR kembali sejajar di kanan. Bar selalu di atas hero. Hero memakai foto nyata dengan scrim gelap, chip `Spesial {wilayah}` oranye `brand-500`, kicker `fresh-300`, judul putih, CTA `fresh-500` dengan teks `stone-950`. Tidak ada hitung mundur palsu.

### 5.4 Pencarian, scan, dan grid kategori
Input putih radius 12 px; fokus border `fresh-600` + ring `fresh-600/15`. Tombol Scan berdampingan. Kategori berupa **grid ikon** 4 kolom di mobile / 6 kolom di desktop: tile putih + border `stone-200`, ikon lucide `fresh-700` (kecuali Promo JSM `promo-600`), label 11 px; aktif = surface `fresh-50` + border `fresh-300`; tile **Promo JSM** membawa badge `HOT` `promo-600`. Judul bagian disertai tautan `Lihat Promo`.

### 5.5 Kartu produk
- Foto rasio **1:1**, `object-cover`, latar `stone-100`.
- Badge diskon di kiri atas: `promo-600`, teks putih, isi `-22%`.
- Meta satuan 12 px; nama maksimal 2 baris (`line-clamp-2`) dengan tinggi minimum 2.5 rem.
- Harga coret `stone-400`; harga aktif **`promo-600` saat promo**, `stone-900` saat normal.
- Poin `brand-700` dengan format `+35 Poin`.
- Stok habis: tombol disabled `stone-100`/`stone-500`.
- CTA `Tambah` surface `fresh-50` + teks `fresh-700`, hover solid `fresh-600` + teks putih, tinggi 40 px; setelah masuk keranjang berubah menjadi stepper pada surface `fresh-50` + border `fresh-200` dengan tombol `fresh-700`/`fresh-600`.
- Di bawah grid produk tampil **banner garansi** surface `fresh-50` + border `fresh-100`, ikon perisai dalam lingkaran `fresh-600`.
- Catatan item memakai input inline, bukan modal baru.

### 5.6 Bar keranjang melayang (mobile)
Muncul hanya bila keranjang berisi; `md:hidden`, melayang 12 px di atas bottom nav. Latar `stone-900`, bubble jumlah `promo-600` teks putih, subtotal `tabular-nums`, tombol **Lanjut Bayar** `fresh-500` + ikon chevron. Klik membuka drawer keranjang.

### 5.7 Navigasi bawah (mobile)
4 item, tinggi minimum 56 px + safe area, latar putih blur, border atas. Aktif `fresh-700` dan tebal; nonaktif `stone-500`.

### 5.8 Drawer keranjang & checkout
Panel kanan `max-w-lg` dengan scrim **60%** + blur. Dua langkah: `1. Keranjang` dan `2. Checkout`. Footer lengket berisi total dan CTA `fresh-600` tinggi 48 px, menghormati safe area. Voucher terpilih memakai border `fresh-600` + latar `fresh-50`; toggle poin memakai `brand-50`/`brand-200`/`brand-700`.

### 5.9 Modal & kartu member
Modal `max-w-md`, scrim 60%, tutup dengan ESC/klik latar. Tepi atas kartu memakai strip gradien `fresh-600 → fresh-500 → brand-500`. Kartu member menampilkan **logo Fresh**, QR, barcode 1D, kode `font-mono-code`, saldo poin `brand-700`, dan mode layar terang.

### 5.10 Ganti peran
Toggle peran bersifat **melayang di semua breakpoint** karena hanya untuk demo/prototipe. Bentuk pil penuh (`rounded-full`) dengan titik oranye dan label `Mode: Owner` / `Mode: Pembeli` di mobile (desktop memakai teks aksi lengkap). Posisi kanan bawah, otomatis naik saat bar keranjang tampil agar tidak bertumpuk. Saat mode owner, pil memakai `fresh-600`. Jumlah antrean `brand-300`. Aksi khusus owner (ekspor CSV) tetap `stone-900`, bukan hijau, agar tidak bersaing dengan CTA belanja.

---

## 6. State & Umpan Balik

- **Kosong:** kartu putih, judul tegas + penjelasan singkat + tombol reset (`fresh-600`).
- **Error:** teks `promo-600` + pesan spesifik; jangan hanya ikon.
- **Offline:** pil `brand-700` dengan teks putih, menjelaskan data yang ditampilkan.
- **Toast:** `stone-900` di atas tengah, `role="status"`, hilang otomatis ±3.5 detik.
- **Disabled:** `stone-100` + teks `stone-500`, kursor not-allowed.
- **Loading:** placeholder netral `stone-100`; jangan animasi berlebihan.
- **Tanpa timer palsu:** countdown hanya boleh tampil jika benar-benar terhubung ke tenggat promo nyata.

---

## 7. Ikon & Gerak

- Ikon: `lucide-react`, `strokeWidth={1.75}`, ukuran 16/20/24 px. Tanpa emoji di UI.
- Transisi 150–200 ms, easing standar; hover kartu boleh naik 2 px + `shadow-md`.
- Hormati `prefers-reduced-motion` (sudah diterapkan di `src/index.css`).
- Tanpa parallax, confetti, atau animasi dekoratif yang mengganggu.

---

## 8. Aksesibilitas

- Kontras teks minimal WCAG AA: `fresh-600` 5.16:1, `fresh-700` 7.00:1, `promo-600` 5.16:1, `brand-700` 5.02:1, `stone-500` 4.80:1.
- Focus ring global: 2 px `fresh-700`, offset 2 px.
- Semua tombol ikon punya `aria-label`; modal memakai `role="dialog"`, `aria-modal`, dan judul terhubung.
- Status tidak boleh dibedakan hanya dari warna: diskon disertai teks `-22%`, stok habis disertai label.
- Target sentuh ≥40 px; jangan menaruh aksi utama di area terpotong safe-area.

---

## 9. Do / Don't

| Do | Don't |
| :--- | :--- |
| Pakai hijau brand untuk aksi utama | Memakai oranye untuk semua tombol |
| Tampilkan harga promo merah + badge persen | Menyembunyikan besaran diskon |
| Pertahankan border tipis & bayangan halus | Drop-shadow tebal, glow, glassmorphism berlebihan |
| Foto produk 1:1 dengan latar bersih | Foto rasio campur atau ilustrasi pengganti |
| Angka `tabular-nums` di semua nominal | Angka proporsional yang bergeser saat berubah |
| Netral hangat `stone` dan maksimal tiga aksen | Abu kebiruan, emas, rose, atau aksen baru |
| Bobot maksimum 700, hanya untuk hero & total | `font-extrabold`/`font-black` di banyak elemen |
| Bahasa Indonesia singkat dan konkret | Emoji, jargon, atau copy puitis |

---

## 10. Pemetaan Implementasi

| Konsep | Implementasi |
| :--- | :--- |
| Token warna | `@theme` di `src/index.css` (`fresh-*`, `brand-*`, `promo-*`) + netral bawaan `stone-*` |
| Header & wordmark | `src/components/TopBar.tsx` |
| Beranda, katalog, dompet | `src/components/CustomerHome.tsx` |
| Bar keranjang mobile | `src/components/MobileCartBar.tsx` |
| Navigasi bawah + safe area | `src/components/MobileBottomNav.tsx` |
| Drawer keranjang/checkout | `src/components/CartCheckoutDrawer.tsx` |
| Kartu QR member + logo | `src/components/MemberQrModal.tsx` |
| Tema PWA & status bar | `vite.config.ts`, `index.html` (`#2e7d1e`) |

Setiap perubahan token harus memperbarui dokumen ini.

---

## 11. Sumber Verifikasi Identitas

- Instagram resmi Fresh Swalayan: <https://www.instagram.com/fresh_swalayan_ig/>
- Ekspansi Jambi → Tangerang: <https://www.instagram.com/p/DaFj1Nfk7Ob/>
- Grand opening Palembang + WhatsApp resmi: <https://www.instagram.com/p/DfEVGNUTVtA/>
- Soft opening Fresh Jatiuwung: <https://www.instagram.com/p/Da2X6AMkyut/>

Sumber publik ini dipakai untuk memastikan brand yang dirujuk adalah Fresh Swalayan Group (Jambi–Palembang–Tangerang), bukan entitas lain bernama "Fresh". Untuk produksi, konfirmasi ulang aset dan pedoman brand langsung ke pemilik brand.
