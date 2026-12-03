# PRODUCT REQUIREMENTS DOCUMENT (PRD)
## Fresh Group — Omnichannel E-Grocery, Loyalty & Executive Control Platform

| Atribut Dokumen | Detail |
| :--- | :--- |
| **Versi Dokumen** | v2.0 (Target Produk) |
| **Status** | Target produk; bukan bukti fitur sudah tersedia |
| **Target Platform** | Web PWA (Pitching & Desktop), Android (`.aab`), iOS (`.ipa`) |
| **Benchmark Produk** | Alfagift, Klik Indomaret, Astro |

---

> Dokumen ini menjelaskan kebutuhan tujuan, bukan status rilis. Implementasi saat ini adalah PoC web enam layar dan API Fase 2 yang sebagian sudah live; katalog PoC lokal berisi 52 produk pada tujuh kategori, tetapi endpoint katalog belum tersedia. Antrean admin, metrik owner, WhatsApp nyata, pembayaran, dan integrasi POS masih belum tersedia. Lihat [`docs/07_implementation_status.md`](07_implementation_status.md) untuk status terverifikasi dan [`docs/06_development_roadmap.md`](06_development_roadmap.md) untuk tahapan berikutnya.

## 1. Latar Belakang & Permasalahan Bisnis
Fresh Group memiliki kekuatan jaringan ritel fisik yang tersebar di berbagai kota dengan harga kompetitif. Namun, kanal pemesanan *online* saat ini masih bergantung pada pemesanan manual via WhatsApp yang menimbulkan empat hambatan utama:
1. **Kebocoran Transaksi & Waktu Layanan Lambat:** Admin toko harus mengecek stok fisik dan menghitung total belanja secara manual saat jam sibuk.
2. **Ketidaksinkronan Stok Cabang:** Pelanggan memesan barang yang ternyata habis di rak cabang tersebut, memicu pembatalan sepihak.
3. **Tidak Ada Mesin Retensi (Loyalty):** Riwayat belanja pelanggan (baik *online* maupun belanja langsung di toko fisik) tidak tergabung dalam satu ekosistem poin/voucher.
4. **Visibilitas Terbatas bagi Manajemen Pusat:** Pemilik (*Owner*) kesulitan memantau kontribusi omzet *online* per cabang dan kecepatan layanan (*Service Level Agreement*) secara *real-time*.

---

## 2. Persona Pengguna & Matriks Hak Akses (RBAC)

| Peran (`Role`) | Lingkungan Akses | Ruang Lingkup Data | Tanggung Jawab Utama |
| :--- | :--- | :--- | :--- |
| **Pelanggan (`customer`)** | Android, iOS, Mobile Web PWA (responsif 390→1280) | Terikat pada 1 cabang aktif (`activeBranchId`) | Cek katalog & stok cabang, kumpulkan poin, scan QR Member di kasir fisik, *checkout* (*Delivery* / *Pick-up*), lacak pesanan. |
| **Admin Cabang (`branch_admin`)** | Web Dashboard / Tablet Kasir Toko | **Terisolasi 100% hanya pada `branch_id` miliknya** | Terima & siapkan pesanan masuk, picu notifikasi status WA otomatis, kelola ketersediaan stok harian cabang (*Out of Stock toggle*). |
| **Owner / HQ (`owner`)** | Web Dashboard & Mobile Executive View | Lintas seluruh cabang & kota (**Read-Only Operasional**) | Pantau omzet gabungan grup, komparasi performa antar cabang, SLA pemrosesan order, dan peringatan stok menipis. |

---

## 3. Spesifikasi Fitur Fungsional

### Modul A: Aplikasi Pelanggan (Customer App)
1. **Autentikasi Cepat 1-Langkah:** Login/registrasi menggunakan nomor WhatsApp dan verifikasi kode OTP (tanpa formulir panjang).
2. **Pemilihan Cabang & Mode Pemenuhan:**
   * Deteksi cabang terdekat berdasarkan jarak (km) hanya setelah izin lokasi eksplisit dari pengguna, atau pemilihan manual lintas kota. Lokasi dipilih sebelum katalog tampil; koordinat tidak disimpan/dikirim dan jarak ditampilkan sebagai perkiraan.
   * Segmented toggle jelas di bagian atas: **`Antar ke Alamat (Delivery)`** atau **`Ambil di Toko (Pick-up)`**.
   * Cabang terkunci selama keranjang berisi agar harga tidak tertukar antar cabang; pindah cabang memerlukan pengosongan keranjang dengan konfirmasi.
3. **Omnichannel Loyalty Wallet:**
   * Kartu saldo poin (`1 Poin = Rp 1`) dan jumlah voucher aktif di halaman utama.
   * Modal **`QR Member`** yang menampilkan QR Code dan Barcode 1D (`FGJ-2026-8841`) untuk dipindai oleh *scanner* meja kasir saat pelanggan berbelanja langsung di toko fisik.
4. **Katalog Produk & Konversi Keranjang:**
   * Pencarian instan + simulasi *scan barcode* kemasan produk.
   * Rak promo harian dengan *countdown timer* dan *price anchoring* (harga coret vs harga promo).
   * Input **`Tambah Catatan`** langsung pada tiap item di keranjang (misal: *"pilih buah yang masih mengkal"*).
   * Rak horizontal **`Tebus Murah`** di keranjang yang otomatis terbuka jika subtotal mencapai minimal **Rp 50.000**.
5. **Single-Screen Checkout & WhatsApp Bridge:**
   * Pemilihan slot waktu pengiriman/pengambilan.
   * Penerapan kode voucher (`FRESHHEMAT10`) dan *toggle* 1-klik tukar saldo poin.
   * Metode pembayaran: `QRIS Instan`, `Virtual Account`, `COD (Bayar di Tempat)`, dan `Bayar di Kasir` (khusus mode *Pick-up*).
   * Pelacakan 4 tahap (*Pesanan Diterima $\rightarrow$ Sedang Disiapkan $\rightarrow$ Kurir Menuju Lokasi / Siap Diambil $\rightarrow$ Selesai*) yang terhubung dengan notifikasi otomatis ke WhatsApp pelanggan.

### Modul B: Dashboard Operasional Cabang (Branch Admin)
1. **Antrean Pesanan Real-Time Terisolasi:** Menampilkan hanya pesanan untuk cabang tempat admin tersebut bertugas.
2. **Alur Kerja 1-Klik:** Tombol progresi status (`Terima Order` $\rightarrow$ `Siapkan Barang` $\rightarrow$ `Serahkan Kurir / Siap Diambil` $\rightarrow$ `Selesai`) yang otomatis memicu pembaruan status ke HP pelanggan dan WhatsApp.
3. **Kontrol Ketersediaan Stok Cepat:** Sakelar *toggle* aktif/habis per produk di cabang tersebut untuk mencegah pesanan gagal akibat barang kosong di rak.

### Modul C: Dashboard Eksekutif Pusat (Owner / HQ)
1. **Kartu Metrik Grup Real-Time:** Omzet *online* hari ini, total pesanan selesai, jumlah member aktif, dan rata-rata nilai keranjang (*Average Order Value*).
2. **Komparasi Performa Cabang:** Grafik dan tabel perbandingan omzet, volume transaksi, dan rata-rata waktu penyiapan order (SLA dalam menit) antar cabang di Jambi, Palembang, Tangerang, dll.
3. **Early Warning System:** Daftar otomatis cabang yang memiliki stok produk pokok menipis atau antrean pesanan yang melebihi batas waktu SLA.

---

## 4. Indikator Keberhasilan (KPI)
* **Kecepatan Pemrosesan Toko (SLA):** Rata-rata waktu dari pesanan masuk hingga siap kirim/ambil **< 15 menit**.
* **Kenaikan Nilai Keranjang (AOV):** Peningkatan minimal **18%** melalui fitur *Tebus Murah* dan bar progres *Gratis Ongkir*.
* **Retensi Member (Repeat Order):** Minimal **40%** pelanggan melakukan transaksi kedua dalam 30 hari melalui insentif poin *omnichannel*.
