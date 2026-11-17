# Spesifikasi Teknis & Matriks Rute Navigasi Antar Layar
**Aplikasi:** Fresh Group E-Grocery Mobile App (Omnichannel Retail)  
**Klien / Entitas Bisnis:** Fresh Group Jambi (Fresh Swalayan Sentot Ali Basya, Fresh Well Mendalo, Fresh Swalayan Kuala Tungkal)  
**Versi Dokumen:** 2.0 (Final Handover & Pitching Export Specification)  
**Design System Token:** `{{DATA:DESIGN_SYSTEM:DESIGN_SYSTEM_1}}`  
**Target Form Factor:** Mobile App (390px viewport width / iOS & Android Flutter/React Native Target)

---

## 1. Arsitektur Informasi & Ringkasan 15 Layar Definitif

Sistem antarmuka terbagi menjadi 4 kuadran persona: **Customer (Pelanggan Retail)**, **Kurir / Rider Toko**, **Kasir Toko (Store Operations)**, dan **Executive Owner (Pemilik Modal)**.

| No | Kode Layar | Nama Layar & Artefak Canvas | Peran / Tipe Shell | Deskripsi & Fungsi Utama |
|---|---|---|---|---|
| **01** | `SCR-01` | **01 - Beranda Retail E-Grocery (Fresh)** | Mobile Tab (`SHELL_31`) | Katalog beranda, store switcher, status buka/tutup cabang, loyalty wallet strip, promo carousel, flash sale JSM, & floating cart bar. |
| **02** | `SCR-02` | **02 - Keranjang & Tebus Murah (Fresh)** | Mobile Stack (`SHELL_29`) | Daftar belanja dengan stepper kuantitas, catatan item picker, progress bar gratis ongkir, dan rak horizontal "Tebus Murah" (syarat min. belanja). |
| **03** | `SCR-03` | **03 - Checkout & Tukar Poin (Fresh)** | Mobile Stack (`SHELL_27`) | Single-screen checkout: slot waktu kurir toko, toggle penukaran 12.500 poin instan, input kupon diskon, opsi bayar QRIS / Kasir POS, & breakdown biaya. |
| **04** | `SCR-04` | **04 - Pelacakan Pesanan & WA Bridge (Fresh)** | Mobile Tab (`SHELL_25`) | Pelacakan progres visual 4 tahap, ETA kedatangan kurir, sinkronisasi notifikasi otomatis ke WhatsApp pelanggan, tombol Call/WA Toko, & Reorder 1-Klik. |
| **05** | `SCR-05` | **05 - Owner Executive KPI & Omzet Cabang (Fresh)** | Mobile Tab (`SHELL_23`) | Dashboard pemilik modal: omzet gabungan real-time, live gross margin, perbandingan omzet 3 cabang Jambi, dan monitor transaksi masuk. |
| **06** | `SCR-06` | **06 - Live Order Queue & Kasir Fulfillment (Fresh)** | Mobile Tab (`SHELL_19`) | Layar operasional kasir & picker gerai Sentot Ali Basya: daftar pesanan online masuk, lokasi nomor rak barang (B-02, G-14), timbang ulang, cetak struk POS. |
| **07** | `SCR-07` | **07 - QR & Barcode Member Kasir (Fresh)** | Mobile Stack (`SHELL_21`) | Mode layar kecerahan penuh (100% peak brightness) untuk dipindai scanner kasir toko fisik. Berisi QR Code dinamis (refresh 60s) dan Barcode Code 128. |
| **08** | `SCR-08` | **08 - Katalog Kategori & Filter Cabang (PLP)** | Mobile Tab (`SHELL_15`) | Product Listing Page untuk 8 departemen supermarket, filter stok spesifik per cabang (Sentot Ali Basya), sorting harga/promo, & stepper cart cepat. |
| **09** | `SCR-09` | **09 - Detail Produk Segar & Jaminan Timbang (PDP)** | Mobile Stack (`SHELL_13`) | Product Detail Page khusus fresh produce: pemilih gramatur (500g, 1kg, 2kg), garansi timbangan digital terkalibrasi ganti 100%, input instruksi kematangan apel, & bundling cross-sell. |
| **10** | `SCR-10` | **10 - Pusat Member, Dompet Poin & Tukar Voucher** | Mobile Tab (`SHELL_17`) | Rewards hub: kartu identitas Silver Member, progress bar naik ke Gold, gamifikasi misi belanja toko fisik (+5.000 Poin), dan katalog tukar poin mandiri. |
| **11** | `SCR-11` | **11 - Riwayat Transaksi & E-Struk Kasir POS** | Mobile Stack (`SHELL_11`) | Tab arsip transaksi Online vs Offline Kasir, render visual e-struk kasir POS thermal dengan barcode verifikasi, tombol cetak PDF, kirim ke WhatsApp, & klaim komplain. |
| **12** | `SCR-12` | **12 - Mode Kurir Toko & Antar Cepat (Fresh Rider)** | Mobile Stack (`SHELL_9`) | Aplikasi kerja kurir internal Fresh Group: rute peta jalanan Jambi (Sentot ke Selincah), instruksi gerbang/meja teras pelanggan, segel tas pendingin, & upload foto bukti serah terima (POD). |
| **13** | `SCR-13` | **13 - Pusat Promo JSM & Tebus Murah Mingguan** | Mobile Tab (`SHELL_5`) | Halaman promo khusus Jumat-Sabtu-Minggu: countdown timer, e-leaflet koran PDF interaktif, kuota sisa paket minyak sawit 2L & sembako, serta cashback perbankan lokal (Bank 9 Jambi, BRI, Mandiri). |
| **14** | `SCR-14` | **14 - Pencarian Cerdas & Scanner Barcode Toko** | Mobile Stack (`SHELL_7`) | Fitur omnichannel in-store: viewfinder scanner kamera barcode rak toko fisik, deteksi EAN otomatis untuk verifikasi kesamaan harga kasir, riwayat pencarian, & keyword trending warga Jambi. |
| **15** | `SCR-15` | **15 - Pusat Akun, Multi-Alamat & Cabang Toko** | Mobile Tab (`SHELL_3`) | Pusat akun pelanggan: multi-alamat pengiriman (Rumah vs Kantor Gubernur), switcher toko langganan utama (Sentot vs Mendalo vs Tungkal), toggle notifikasi kurir via WA, dan hotline CS cabang. |

---

## 2. Matriks Rute Navigasi & Alur Interaksi (Screen-to-Screen Navigation Matrix)

```
[01 - Beranda Retail] 
  │─── Tap Search / Ikon Barcode Rak ───────────► [14 - Pencarian Cerdas & Scanner Toko]
  │─── Tap Kategori Produk (Sayur, Sembako, dll) ─► [08 - Katalog Kategori (PLP)]
  │─── Tap Banner Promo / Menu JSM ─────────────► [13 - Promo JSM Mingguan]
  │─── Tap Kartu Produk Apel Fuji ──────────────► [09 - Detail Produk Segar (PDP)]
  │─── Tap Kartu Loyalty Strip / Saldo Poin ────► [10 - Pusat Member & Dompet Poin]
  │─── Tap Tombol "QR Member" Kasir ─────────────► [07 - QR & Barcode Kasir]
  │─── Tap Floating Cart Bar / Keranjang ───────► [02 - Keranjang Belanja]
  └─── Tap Floating Switcher "Toko/Kasir" ──────► [06 - Kasir Fulfillment] / [05 - Owner KPI]

[02 - Keranjang Belanja]
  │─── Tap Tombol "Tambah Item Tebus Murah" ────► Update State Keranjang (Subtotal + Tebus Item)
  │─── Tap Tombol "Lanjut ke Pembayaran" ────────► [03 - Checkout & Tukar Poin]
  └─── Tap Tombol Kembali (Back) ────────────────► [01 - Beranda Retail]

[03 - Checkout & Tukar Poin]
  │─── Toggle "Gunakan 12.500 Poin" ─────────────► Real-time Diskon -Rp 12.500 di Rincian
  │─── Pilih Metode "Bayar Kasir / QRIS" ────────► Status Terverifikasi
  │─── Tap Tombol "Bayar Sekarang / Buat Pesanan" ─► [04 - Pelacakan Pesanan & WA Bridge]
  └─── Tap Tombol Kembali (Back) ────────────────► [02 - Keranjang Belanja]

[04 - Pelacakan Pesanan & WA Bridge]
  │─── Trigger Background Simultan ─────────────► Muncul di [06 - Kasir Fulfillment Queue]
  │─── Tap "Lihat Rincian E-Struk" ─────────────► [11 - E-Struk Kasir POS]
  │─── Tap "Beli Lagi (Reorder 1-Klik)" ─────────► [02 - Keranjang Belanja]
  └─── Tap Tab Bottom Nav "Beranda" ─────────────► [01 - Beranda Retail]

[08 - Katalog Kategori (PLP)]
  │─── Tap Item Produk Segar ───────────────────► [09 - Detail Produk Segar (PDP)]
  │─── Tap Stepper [+ Tambah] ───────────────────► Update badge Floating Cart Bar
  └─── Tap Tab Bottom Nav "Beranda" ─────────────► [01 - Beranda Retail]

[09 - Detail Produk Segar (PDP)]
  │─── Pilih Gramatur (500g / 1kg / 2kg) ────────► Update Harga & Estimasi Poin
  │─── Tap "+ Masuk Keranjang" ──────────────────► [02 - Keranjang Belanja]
  └─── Tap Tombol Kembali (Back) ────────────────► [08 - PLP] atau [01 - Beranda]

[10 - Pusat Member, Dompet Poin & Voucher]
  │─── Tap "Tampilkan Barcode Kasir" ────────────► [07 - QR & Barcode Member Kasir]
  │─── Tap "Tukar Voucher" ──────────────────────► Dialog Konfirmasi Saldo Poin Berkurang
  └─── Tap "Riwayat Transaksi" ──────────────────► [11 - Riwayat Transaksi & E-Struk]

[11 - Riwayat Transaksi & E-Struk POS]
  │─── Switch Tab "Online" vs "Kasir POS" ───────► Re-render Kartu Struk
  │─── Tap "Kirim ke WhatsApp" ──────────────────► Trigger deep-link wa.me payload e-struk
  └─── Tap "Beli Lagi Semua Item" ───────────────► Isi Keranjang & Redirect ke [02]

[12 - Mode Kurir Toko (Fresh Rider)]
  │─── Tap "WhatsApp Pembeli" ───────────────────► Redirect ke WhatsApp Budi Santoso
  │─── Tap "Ambil Foto Serah Terima" ────────────► Trigger Native Camera (Watermark GPS)
  └─── Tap "Selesaikan Pengantaran" ─────────────► Update Status Order [04] menjadi "Selesai"

[13 - Pusat Promo JSM]
  │─── Tap "+ Keranjang" pada Penawaran JSM ────► Validasi Kuota Sisa & Masuk Keranjang
  └─── Tap "E-Koran JSM (PDF)" ──────────────────► Modal Pratinjau Leaflet Digital

[14 - Pencarian Cerdas & Scanner Toko]
  │─── Kamera Deteksi Barcode Fisik Rak ────────► Muncul Floating Card Hasil Scan Apel Fuji
  │─── Tap "+ Keranjang" dari Hasil Scan ────────► Masuk Keranjang Langsung
  └─── Tap Tag Tren Populer (Minyak Sania, dll) ──► Filter Hasil ke [08 - PLP]

[15 - Pusat Akun & Cabang Toko]
  │─── Tap Cabang "Fresh Well Mendalo" ──────────► Ubah State Default Toko di Seluruh App
  │─── Tap Ubah Alamat Pengiriman ──────────────► Modal Edit Titik GPS & Alamat
  └─── Tap "Keluar / Ganti Akun" ────────────────► Halaman Autentikasi Nomor WhatsApp
```

---

## 3. Matriks Navigasi Bottom Navigation Bar (5 Tab Konsisten)

Pada seluruh layar bertipe **Mobile Tab (`SHELL`)**, Bottom Bar memiliki mapping tujuan rute yang terstandarisasi:

| Indeks Tab | Label Tab | Ikon | Rute Tujuan Utama | State Badge Indikator |
|:---:|:---:|:---:|:---:|:---:|
| 1 | **Beranda** | `home` | `SCR-01` (01 - Beranda Retail E-Grocery) | Netral |
| 2 | **Kategori** | `grid_view` | `SCR-08` (08 - Katalog Kategori / PLP) | Netral |
| 3 | **Promo** | `local_offer` | `SCR-13` (13 - Pusat Promo JSM Mingguan) | Titik Kuning (Promo Aktif) |
| 4 | **Pesanan** | `receipt_long` | `SCR-04` (Tracking) / `SCR-11` (Riwayat) | Badge Merah `1` (Pesanan Sedang Dikirim) |
| 5 | **Akun** | `person` | `SCR-15` (Pusat Akun & Cabang) | Netral / Indikator Member Tier |

> **Floating Action Button Khusus Pitching:**  
> Seluruh layar dilengkapi komponen melayang **"Mode Kasir / Owner Switcher"** (`z-index: 50`) di kanan bawah untuk berpindah instan ke `SCR-05` (Executive Owner KPI) atau `SCR-06` (Kasir Fulfillment) saat sesi demo ke direksi.

---

## 4. Design Tokens & Aturan Styling (System Tokens Reference)

* **Font Utama:** `Plus Jakarta Sans`, sans-serif (Google Fonts)
* **Angka Finansial & Timbangan:** Selalu menerapkan CSS class `tabular-nums` atau `font-variant-numeric: tabular-nums` agar harga, gramatur, dan jam tidak bergeser saat nilai berubah.
* **Palette Warna Utama:**
  * **Brand Primary (Emerald Green):** `#059669` (Darker hover: `#047857`, Surface tint: `#ecfdf5`)
  * **Loyalty Gold (Points & VIP Tiers):** `#f59e0b` (Light surface: `#fffbeb`)
  * **Discount / Urgent (Coral Red):** `#dc2626` / `#ea580c`
  * **Surface Neutral:** `#f6fafe` (Page Canvas), `#ffffff` (Card Container Lowest), `#f0f4f8` (Container Low)
  * **Border Token:** `#e2e8f0` (1px solid border pada kartu produk)
  * **Corner Roundness:** `ROUND_EIGHT` (`rounded-xl` / `rounded-2xl` untuk kartu, `rounded-full` untuk badge dan chip).

---

## 5. Model Data Objek & State Global (State Dictionary)

Untuk memfasilitasi prototipe yang kohesif antar layar, berikut variabel *mock data* yang terhubung lintas layar:

```json
{
  "user_profile": {
    "name": "Budi Santoso",
    "phone": "+62 812-7412-XXXX",
    "tier": "Silver Member (Progress 70% to Gold)",
    "fresh_points": 12500,
    "points_rupiah_value": 12500,
    "available_coupons": 3,
    "selected_branch": {
      "id": "BR-01",
      "name": "Fresh Swalayan - Sentot Ali Basya",
      "distance": "1.2 km",
      "operating_hours": "07:00 - 22:00 WIB",
      "address": "Jl. Sentot Ali Basya No. 12, Payo Selincah, Kota Jambi"
    },
    "delivery_address": {
      "tag": "Rumah (Utama)",
      "receiver": "Budi Santoso",
      "detail": "Perumahan Villa Kenali 3, Blok C14, RT 18, Payo Selincah, Kota Jambi",
      "picker_notes": "Pagar warna hitam, titip di meja teras. Bawa tas pendingin untuk apel!"
    }
  },
  "active_cart": {
    "items_count": 3,
    "subtotal": 100000,
    "free_shipping_threshold": 100000,
    "is_free_shipping_unlocked": true,
    "items": [
      { "id": "APL-01", "name": "Apel Fuji Super Manis", "weight": "1.05 kg", "price": 36750 },
      { "id": "MYK-02", "name": "Minyak Goreng Sawit 2L", "qty": 2, "price": 65000 },
      { "id": "TBS-03", "name": "Gula Pasir 1 Kg (Tebus Murah)", "qty": 1, "price": 10000 }
    ]
  },
  "active_order_tracking": {
    "order_id": "#FGJ-20250524-0891",
    "status": "Sedang Dikirim Kurir (Out for Delivery)",
    "eta": "19:50 WIB (12 Menit tersisa)",
    "rider_name": "Hendra Wijaya #04",
    "delivery_hub": "Fresh Sentot Ali Basya Express"
  },
  "owner_kpi_live": {
    "today_omzet": 14850000,
    "today_orders": 142,
    "average_order_value": 104500,
    "branch_breakdown": {
      "sentot_ali_basya": 8200000,
      "fresh_well_mendalo": 4150000,
      "fresh_kuala_tungkal": 2500000
    }
  }
}
```

---

## 6. Panduan Ekspor Aset (Export Instructions)

1. **Ekspor Presentasi (Slide Deck / Board Meeting):**
   - Layar dikelompokkan sesuai urutan bab di Bagian 1:
     - **Bab 1:** Retail Journey Pelanggan (`SCR-01` $\rightarrow$ `SCR-08` $\rightarrow$ `SCR-09` $\rightarrow$ `SCR-02` $\rightarrow$ `SCR-03` $\rightarrow$ `SCR-04`)
     - **Bab 2:** Omnichannel Loyalty & Promo JSM (`SCR-10` $\rightarrow$ `SCR-07` $\rightarrow$ `SCR-11` $\rightarrow$ `SCR-13` $\rightarrow$ `SCR-14`)
     - **Bab 3:** Operasional Kurir & Toko (`SCR-12` $\rightarrow$ `SCR-06`)
     - **Bab 4:** Dashboard Monitoring Pemilik (`SCR-05` $\rightarrow$ `SCR-15`)
2. **Ekspor Desain ke Developer (Figma / Flutter Codebase):**
   - Perhatikan bahwa seluruh layout menggunakan sistem grid responsif berbasis Tailwind CSS dengan rasio *safe-area* atas (`pt-10`) dan bawah (`pb-20` untuk mengakomodasi bottom navigation).
   - Seluruh baris harga diwajibkan menggunakan styling `font-variant-numeric: tabular-nums` demi presisi visual.
