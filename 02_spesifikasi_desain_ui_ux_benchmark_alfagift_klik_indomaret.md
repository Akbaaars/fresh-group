# Spesifikasi Desain UI/UX & Blueprint Antarmuka
**Klien:** Fresh Group Jambi (Fresh Swalayan / Fresh Well / Fresh Tungkal)  
**Benchmark Utama:** Alfagift (Omnichannel Loyalty & Merchandising) & Klik Indomaret (Fulfillment & Store Selection)  
**Pendekatan:** Mobile-First E-Grocery Retail, Low-Friction Checkout, & Dual-Mode Pitching Prototype

---

## 1. Hasil Reverse Engineering: Alfagift vs. Klik Indomaret

Desain aplikasi **Fresh Group Jambi** menggabungkan kekuatan utama dari dua pemimpin pasar ritel modern Indonesia sekaligus memperbaiki kelemahan UX yang ditemukan dari studi kasus pengguna:

| Elemen UX | Pola yang Diadopsi dari **Alfagift** | Pola yang Diadopsi dari **Klik Indomaret** | Penyempurnaan UX untuk **Fresh Group Jambi** |
| :--- | :--- | :--- | :--- |
| **Header & Konteks Toko** | Pencarian cepat + ikon **Scan Barcode Produk** untuk cek harga/stok. | Pemilih mode belanja eksplisit di bagian atas: **Antar (Delivery)** vs **Ambil di Toko (Pick-up)** beserta jarak cabang terdekat. | Menampilkan cabang nyata di Jambi (misal: *Fresh Swalayan Sentot Ali Basya — 1.2 km*) dengan status buka/tutup *real-time*. |
| **Kartu Member & Loyalty** | *Overlapping Loyalty Strip* tepat di bawah header berisi saldo **Poin**, **Voucher**, dan tombol **Barcode Member** untuk kasir. | Riwayat poin dan promo khusus member terintegrasi di halaman akun & checkout. | Modal **Kode Member** otomatis menaikkan kecerahan layar (*screen brightness*) dengan QR + Barcode 1D agar mudah dipindai scanner kasir. |
| **Hierarki Beranda (Home)** | Rak horizontal **Promo Hari Ini / Flash Sale** dengan *countdown timer* dan bar sisa stok. | Grid kategori produk yang rapi dan mudah dipindai mata (*scannable*). | **Anti-Banner Clutter:** Membatasi *hero banner* maksimal 1 carousel utama (`16:6`) agar katalog produk langsung terlihat tanpa *scroll* berlebihan. |
| **Mekanisme Keranjang & AOV** | Fitur ikonik **Tebus Murah** (produk harga spesial jika belanja melewati nominal tertentu). | *Progress bar* syarat **Gratis Ongkir** di bagian atas keranjang. | Menggabungkan keduanya dalam satu halaman keranjang + tombol **Catatan Item** (*"pilih buah yang masih segar"*). |
| **Checkout & Pembayaran** | Toggle 1-klik **"Gunakan Semua Poin"** dan pemilih voucher langsung di ringkasan pesanan. | Pilihan slot waktu pengiriman (*Kirim Sekarang* atau *Jadwalkan Jam*) & opsi *Bayar di Kasir*. | Satu layar checkout ringkas (*single-screen checkout*) dengan kalkulasi diskon poin dan voucher secara *real-time*. |
| **Pasca-Transaksi (Tracking)** | Status pesanan bertahap di tab **Pesanan** + tombol **Beli Lagi (Reorder)** 1-klik. | Tombol **Chat Toko / Kurir** dan pembatalan mandiri sebelum pesanan diproses toko. | **Transparansi Penuh:** Pelacakan visual 4 tahap + estimasi waktu tiba (ETA) + sinkronisasi notifikasi otomatis ke **WhatsApp** pelanggan. |

---

## 2. Sistem Identitas Visual (Design Tokens)

Mengusung palet warna segar dan bersih yang membedakan Fresh Group Jambi dari warna merah/biru kompetitor nasional, namun tetap mempertahankan kontras tinggi khas aplikasi ritel:

### A. Palet Warna (Color Tokens)
* **Primary Brand (`Fresh Emerald`):** `#059669` (Hover/Active: `#047857`, Tint/Surface: `#ECFDF5`) — Digunakan untuk *top header*, tab aktif, dan tombol aksi utama (`+ Tambah`, `Checkout`).
* **Loyalty & Coin Accent (`Fresh Gold`):** `#F59E0B` (Surface: `#FFFBEB`) — Digunakan khusus untuk ikon **Fresh Poin**, status *tier* member, dan *progress bar* gratis ongkir.
* **Promo & Urgency (`Vibrant Coral/Orange`):** `#EA580C` / `#DC2626` — Digunakan untuk *badge* persentase diskon (`-20%`), label **Tebus Murah**, *countdown flash sale*, dan harga coret.
* **Neutral Surfaces:**
  * Page Background: `#F1F5F9` (Abu-abu lembut agar kartu produk putih terlihat kontras).
  * Card Surface: `#FFFFFF` dengan border halus `#E2E8F0` (`1px`).
  * Text Primary: `#0F172A` | Text Secondary: `#475569` | Text Muted: `#94A3B8`.

### B. Tipografi & Skala Angka
* **Font Family:** `Plus Jakarta Sans` (UI & Judul) + `tabular-nums` pada seluruh nominal harga agar deretan angka sejajar rapi saat dibandingkan.
* **Hierarki Ukuran:**
  * Nama Cabang / Header Title: `14px` SemiBold
  * Judul Section (*Promo Hari Ini, Tebus Murah*): `16px` Bold
  * Nama Produk di Kartu: `13px` Medium (maksimal 2 baris, *line-clamp-2*)
  * Harga Coret: `11px` Regular (`line-through`, `#94A3B8`)
  * Harga Utama: `15px` Bold (`#0F172A` atau `#DC2626` saat promo)

---

## 3. Anatomi Layar Utama (Wireframe Blueprint)

### Layar 1: Beranda (Home Screen — Gabungan Alfagift & Klik Indomaret)
```
┌──────────────────────────────────────────────────────────┐
│ [BG: #059669 Emerald Header]                             │
│ 📍 Fresh Swalayan - Sentot Ali Basya (1.2 km) ▼     🔔   │
│ ┌──────────────────────────┬───────────────────────────┐ │
│ │ 🛵 Antar ke Alamat       │ 🏪 Ambil di Toko (Pick-up)│ │
│ └──────────────────────────┴───────────────────────────┘ │
│ ┌─────────────────────────────────────────────┐  ┌─────┐ │
│ │ 🔍 Cari beras, minyak, buah segar...        │  │ [║] │ │ (Scan)
│ └─────────────────────────────────────────────┘  └─────┘ │
├──────────────────────────────────────────────────────────┤
│ ┌──────────────────────────────────────────────────────┐ │
│ │ [Overlapping Loyalty Wallet Card - Putih Elevated]   │ │
│ │ 🪙 12.500 Poin   │  🎟️ 3 Voucher   │  [📱 QR Member]  │ │
│ └──────────────────────────────────────────────────────┘ │
│                                                          │
│ ┌──────────────────────────────────────────────────────┐ │
│ │          [ HERO PROMO CAROUSEL (Rasio 16:6) ]        │ │
│ │     "Panen Segar Akhir Pekan — Diskon s.d. 35%"      │ │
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

### Layar 2: Keranjang & Mekanisme "Tebus Murah" (Cart Screen)
1. **Fulfillment Summary Banner:** Menampilkan mode aktif (*Antar ke Perum Villa Kenali* atau *Ambil di Fresh Swalayan Sentot Ali Basya*) beserta tombol `Ubah`.
2. **Free Shipping Progress Bar (Klik Indomaret Pattern):**  
   Bar visual progres belanja menuju gratis ongkir (misal: *"Belanja Rp 15.000 lagi untuk Gratis Ongkir Kurir Toko!"*).
3. **Daftar Item Belanja:**
   * Thumbnail produk, nama, harga satuan, stepper `[- qty +]`, dan tombol ikon pensil `📝 Tambah Catatan` (contoh: *"Pilih ikan yang sudah dibersihkan"*).
4. **Rak Horizontal "Tebus Murah" (Alfagift Signature):**  
   * Muncul otomatis saat subtotal $\ge \text{Rp } 50.000$.
   * Menampilkan 3–4 produk pilihan dengan harga tebus khusus (misal: *Gula Pasir 1 Kg hanya Rp 10.000*) lengkap dengan tombol `+ Tebus`.

### Layar 3: Checkout & Penukaran Poin (Single-Screen Checkout)
1. **Jadwal Pengiriman / Pengambilan:** Chip pilihan `Secepatnya (30–45 mnt)` atau `Pilih Jam Pengantaran`.
2. **Kartu Promo & Poin (Alfagift Mechanic):**
   * **Gunakan Voucher:** Baris klik untuk memilih voucher aktif (menampilkan potensi hemat, misal: *Hemat Rp 10.000 terpilih*).
   * **Tukar Fresh Poin:** *Toggle switch* langsung di kartu checkout:  
     `Gunakan 12.500 Fresh Poin (Potongan Rp 12.500)` `[ON/OFF]`.
3. **Metode Pembayaran:** `QRIS Instan`, `Virtual Account (BCA/Mandiri/BRI)`, `Bayar di Tempat (COD)`, atau `Bayar di Kasir (Khusus Pick-up)`.
4. **Rincian Pembayaran & Sticky Bottom CTA:** Subtotal, Ongkos Kirim, Diskon Voucher, Potongan Poin, **Total Bayar**, + estimasi **Poin yang Akan Didapat** (`+850 Poin`), dan tombol `Buat Pesanan`.

### Layar 4: Pelacakan Pesanan & Jembatan WhatsApp (Order Tracking)
Dirancang untuk mengatasi kecemasan pelanggan setelah membayar:
1. **Header Status & Live ETA:** *"Pesanan Sedang Disiapkan Toko • Estimasi Tiba 19:50 WIB"*.
2. **Stepper Visual 4 Tahap:**
   * `1. Pesanan Diterima` $\rightarrow$ `2. Sedang Dikemas` $\rightarrow$ `3. Kurir Menuju Lokasi` $\rightarrow$ `4. Pesanan Selesai`.
3. **WhatsApp Auto-Sync Indicator:** Lencana status hijau *"Notifikasi status otomatis terkirim ke WhatsApp 0812-XXXX-XXXX"*.
4. **Action Bar Transparan:** Tombol `Chat Toko / Kurir`, tombol `Bantuan / Komplain`, dan tombol `Batalkan Pesanan` (aktif selama status belum masuk tahap pengemasan).

---

## 4. Desain Dual-Mode Prototipe Pitching (Customer $\leftrightarrow$ Owner)

Untuk keperluan presentasi lewat tautan HP kepada bos Fresh Group Jambi, prototipe menyertakan **Floating Role Switcher** di pojok layar yang menghubungkan tampilan pelanggan dengan dashboard pemilik secara *real-time*:

* **Mode 1 — Pembeli (Customer App):**  
  Simulasi penuh pengalaman belanja ala Alfagift/Klik Indomaret di atas menggunakan akun demo (*Budi Santoso — 12.500 Poin*) dan daftar cabang asli Fresh Group Jambi (*Fresh Swalayan Sentot Ali Basya*, *Fresh Well Mendalo*, *Fresh Tungkal*).
* **Mode 2 — Kasir & Owner (Executive View):**  
  Saat tombol **`Switch ke Owner`** ditekan:
  1. **KPI Cards Real-Time:** Total Omzet Online Hari Ini, Jumlah Pesanan Masuk, dan Rata-rata Nilai Keranjang (AOV) yang otomatis bertambah sesuai transaksi yang baru saja di-checkout bos di Mode Pembeli.
  2. **Perbandingan Performa Cabang Jambi:** Grafik batang ringkas membandingkan omzet harian antar cabang (*Sentot Ali Basya vs. Mendalo vs. Tungkal*).
  3. **Live Order Queue (Tampilan Kasir):** Kartu pesanan masuk paling atas menampilkan pesanan simulasi bos lengkap dengan tombol aksi cepat **`Terima Order` $\rightarrow$ `Siap Kirim` $\rightarrow$ `Selesai`** yang memperbarui status di Mode Pembeli secara langsung.