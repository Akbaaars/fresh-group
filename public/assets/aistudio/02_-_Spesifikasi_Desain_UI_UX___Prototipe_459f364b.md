# Spesifikasi Desain UI/UX & Blueprint Prototipe
**Nama Proyek:** Fresh Group (Omnichannel E-Grocery & Loyalty)  
**Benchmark UX:** Alfagift (Loyalty, Tebus Murah, Merchandising) & Klik Indomaret (Multi-City Branch Selector & Fulfillment)  
**Karakter Visual:** Segar, Terjangkau, Cepat Dipindai Mata (*High-Scannability*), & Ramah Pengguna Massal

---

## 1. Strategi Pengalaman Pengguna (UX) untuk Skala Multi-Kota
Karena **Fresh Group** melayani segmen ritel swalayan harga terjangkau dengan volume pembeli besar di Jambi, Palembang, Kaliwungu, dan kota lainnya, antarmuka dirancang untuk **kecepatan transaksi** dan **kejelasan nilai hemat**:

| Pola Antarmuka | Inspirasi Benchmark | Penerapan Spesifik untuk **Fresh Group** |
| :--- | :--- | :--- |
| **Pemilih Kota & Cabang** | Klik Indomaret | Bar lokasi di atas menampilkan kota & cabang aktif (misal: *Jambi — Fresh Swalayan Sentot Ali Basya* atau *Palembang — Fresh Ulu*), lengkap dengan jarak km dan toggle **Antar (Delivery)** vs **Ambil di Toko (Pick-up)**. |
| **Kartu Member Omnichannel** | Alfagift | *Overlapping Loyalty Card* tepat di bawah header hijau: menampilkan **Saldo Fresh Poin**, **Voucher Aktif**, dan tombol **QR Member** (otomatis menerangkan layar HP saat dipindai di kasir toko). |
| **Merchandising Harga Terjangkau** | Alfagift + Ritel Grosir | Label hemat yang tegas (`Hemat Rp 6.500`, `Promo JSM`, `Harga Member`), rak horizontal **Promo Hari Ini** dengan *countdown timer*, dan filter kategori belanja harian. |
| **Keranjang & Tebus Murah** | Alfagift + Klik Indomaret | *Progress bar* syarat **Gratis Ongkir**, tombol **Catatan Produk** per item, dan rak otomatis **Tebus Murah** saat subtotal melewati batas minimal. |
| **Single-Screen Checkout** | Alfagift | Satu layar ringkas: pilih jam pengiriman, pilih voucher, *toggle* 1-klik **"Gunakan Semua Poin"**, pilih metode bayar (`QRIS`, `VA`, `COD`, `Bayar di Kasir`), dan rincian poin yang akan didapat. |
| **Pelacakan + Jembatan WA** | Klik Indomaret | *Stepper* status 4 tahap secara *real-time* disertai lencana konfirmasi bahwa pembaruan status telah dikirim otomatis ke WhatsApp pelanggan. |

---

## 2. Sistem Identitas Visual (Design Tokens)

### A. Palet Warna (Color Tokens)
* **Primary Brand (`Fresh Emerald`):** `#059669` (Hover/Active: `#047857`, Soft Tint: `#ECFDF5`) — Merepresentasikan kesegaran produk dan kepercayaan jaringan Fresh Group.
* **Loyalty & Coin Accent (`Fresh Gold`):** `#F59E0B` (Surface: `#FFFBEB`) — Digunakan khusus untuk ikon **Fresh Poin**, lencana *tier* member, dan indikator progres gratis ongkir.
* **Promo & Harga Hemat (`Vibrant Coral/Red`):** `#EA580C` & `#DC2626` — Digunakan untuk persentase diskon (`-22%`), label **Tebus Murah**, *countdown flash sale*, dan harga coret.
* **Neutral Surfaces:**
  * Page Background: `#F1F5F9`
  * Card Surface: `#FFFFFF` dengan border `#E2E8F0` (`1px`)
  * Text Primary: `#0F172A` | Text Secondary: `#475569` | Text Muted: `#94A3B8`

### B. Tipografi & Penulisan Angka
* **Font Family:** `Plus Jakarta Sans` (bersih, modern, sangat terbaca di layar ponsel kelas menengah maupun *flagship*).
* **Tabular Figures (`tabular-nums`):** Wajib diterapkan pada seluruh nominal harga, diskon, dan saldo poin agar deretan angka sejajar vertikal.

---

## 3. Anatomi Layar Utama (Wireframe Blueprint)

### Layar 1: Beranda (Home Screen)
```
┌──────────────────────────────────────────────────────────┐
│ [BG: #059669 Emerald Header]                             │
│ 📍 Jambi • Fresh Swalayan Sentot Ali Basya (1.2 km) ▼ 🔔 │
│ ┌──────────────────────────┬───────────────────────────┐ │
│ │ 🛵 Antar ke Alamat       │ 🏪 Ambil di Toko (Pick-up)│ │
│ └──────────────────────────┴───────────────────────────┘ │
│ ┌─────────────────────────────────────────────┐  ┌─────┐ │
│ │ 🔍 Cari beras, minyak, sayur, promo...      │  │ [║] │ │ (Scan)
│ └─────────────────────────────────────────────┘  └─────┘ │
├──────────────────────────────────────────────────────────┤
│ ┌──────────────────────────────────────────────────────┐ │
│ │ [Overlapping Loyalty Wallet Card - Putih Elevated]   │ │
│ │ 🪙 12.500 Poin   │  🎟️ 3 Voucher   │  [📱 QR Member]  │ │
│ └──────────────────────────────────────────────────────┘ │
│                                                          │
│ ┌──────────────────────────────────────────────────────┐ │
│ │          [ HERO PROMO CAROUSEL (Rasio 16:6) ]        │ │
│ │     "Belanja Hemat Akhir Pekan — Diskon s.d. 35%"    │ │
│ └──────────────────────────────────────────────────────┘ │
│                                                          │
│ [Grid Kategori 4x2]                                      │
│  🥬 Sayur&Buah   🌾 Sembako    🥩 Daging&Ikan  🥛 Susu   │
│  🏷️ Promo JSM    ⚡ TebusMurah 🧴 Harian       📦 Semua  │
│                                                          │
│ ⚡ Promo Hari Ini   [Berakhir 02:14:35]       Lihat Semua│
│ ┌────────────────────┐ ┌────────────────────┐ ┌────────┐ │
│ │ [-22%]      [Segar]│ │ [-15%]             │ │        │ │
│ │   [Foto Apel Fuji] │ │   [Foto Minyak 2L] │ │  ...   │ │
│ │ Apel Fuji Premium  │ │ Minyak Goreng Sawit│ │        │ │
│ │ 1 Kg               │ │ Pouch 2 Liter      │ │        │ │
│ │ Rp 45.000 (coret)  │ │ Rp 38.000 (coret)  │ │        │ │
│ │ Rp 35.000  +35 Poin│ │ Rp 32.500  +32 Poin│ │        │ │
│ │ [   + Tambah    ]  │ │ [  -   2   +  ]    │ │        │ │
│ └────────────────────┘ └────────────────────┘ └────────┘ │
├──────────────────────────────────────────────────────────┤
│ [Floating Cart Bar — muncul jika keranjang > 0]          │
│ 🛒 3 Item • Est. Rp 100.000              [Lanjut Bayar ▶]│
├──────────────────────────────────────────────────────────┤
│  🏠 Beranda   📂 Kategori   🏷️ Promo   🧾 Pesanan  👤 Akun│
└──────────────────────────────────────────────────────────┘
```

---

## 4. Desain Dual-Mode Prototipe (Customer $\leftrightarrow$ Owner & HQ View)
Untuk keperluan *pitching* kepada jajaran pimpinan **Fresh Group**, prototipe menyertakan tombol mengambang (**Floating Role Switcher**) di pojok layar:

1. **Mode Pembeli (Customer Experience):**  
   Mensimulasikan pengalaman pengguna nyata termasuk **perpindahan kota/cabang** (*Jambi*, *Palembang*, *Kaliwungu*), saldo poin member, klaim *Tebus Murah*, pemakaian voucher, dan pelacakan pesanan.
2. **Mode Owner & Kasir (Executive & Store View):**  
   Saat tombol **`Switch ke Mode Owner`** ditekan:
   * **Filter Kota & Cabang:** Dapat melihat ringkasan omzet gabungan seluruh grup maupun filter per kota (*Jambi*, *Palembang*, *Kaliwungu*).
   * **KPI Cards Real-Time:** Omzet Online Hari Ini, Total Transaksi, Member Aktif, dan Rata-Rata Keranjang (AOV) yang langsung bertambah secara *live* ketika transaksi dilakukan di Mode Pembeli.
   * **Live Cashier Fulfillment Queue:** Menampilkan antrean pesanan masuk pada cabang aktif lengkap dengan tombol aksi 1-klik (`Terima Order` $\rightarrow$ `Siapkan Barang` $\rightarrow$ `Kirim / Siap Diambil` $\rightarrow$ `Selesai`) serta tombol *toggle* ketersediaan stok.