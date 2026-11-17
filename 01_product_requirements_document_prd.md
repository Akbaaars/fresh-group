# Product Requirements Document (PRD)
**Nama Proyek:** Aplikasi Omnichannel Ordering & Loyalty — Fresh Group Jambi  
**Target Platform:** Android, iOS (Cross-Platform), dan Web Dashboard (Admin & Owner)  
**Status Dokumen:** Draft v1.0 (Pre-Pitching)

---

## 1. Latar Belakang & Tujuan Bisnis
### Masalah Saat Ini
Proses pemesanan *online* Fresh Group Jambi yang masih mengandalkan chat WhatsApp manual menimbulkan beberapa hambatan operasional:
* **Bottleneck Layanan:** Admin kewalahan membalas pesan saat jam sibuk, meningkatkan risiko pelanggan membatalkan pesanan.
* **Risiko Kesalahan Manusia (Human Error):** Salah hitung total belanja, salah input alamat pengiriman, hingga selisih stok fisik dengan stok yang ditawarkan ke pembeli.
* **Ketiadaan Data Retensi:** Riwayat transaksi pelanggan tidak tercatat secara terstruktur sehingga sulit menjalankan program loyalitas (*membership*), promo personal, maupun pengingat *repeat order*.

### Tujuan Produk
1. **Digitalisasi Alur Pemesanan:** Memindahkan transaksi dari chat manual ke katalog mandiri berbasis aplikasi seluler (ala Alfagift).
2. **Peningkatan Nilai Transaksi (AOV):** Mendorong belanja tambahan melalui fitur *Tebus Murah* dan penukaran poin/voucher otomatis.
3. **Transparansi & Kontrol Eksekutif:** Memberikan visibilitas omzet dan performa seluruh cabang secara *real-time* kepada *owner*.

---

## 2. Persona Pengguna
1. **Pelanggan Ritel (End-User):** Ibu rumah tangga, pekerja, dan pelanggan harian di Jambi yang menginginkan belanja produk segar/harian dengan cepat, promo jelas, serta opsi antar ke rumah atau ambil di toko tanpa antre.
2. **Kasir / Admin Cabang:** Staf toko yang bertugas menerima notifikasi pesanan masuk, menyiapkan barang, memperbarui status order, dan memindai barcode member saat pelanggan belanja *offline*.
3. **Owner / Manajemen Eksekutif:** Pemilik Fresh Group Jambi yang membutuhkan ringkasan omzet harian, perbandingan performa antar cabang, dan laporan produk terlaris langsung dari ponselnya.

---

## 3. Kebutuhan Fungsional (Functional Requirements)

### Modul A: Aplikasi Pelanggan (Android & iOS)
| ID | Fitur | Deskripsi Fungsional | Prioritas |
| :--- | :--- | :--- | :--- |
| **CUST-01** | **Login WhatsApp OTP** | Registrasi dan masuk cukup menggunakan nomor WA dan verifikasi kode OTP tanpa *password*. | Wajib (P0) |
| **CUST-02** | **Kartu Member Omnichannel** | Menampilkan QR/Barcode unik member di layar utama untuk dipindai kasir saat belanja langsung di toko fisik. | Wajib (P0) |
| **CUST-03** | **Pemilihan Cabang Jambi** | Deteksi cabang terdekat via GPS atau pilih manual; harga promo dan ketersediaan stok menyesuaikan cabang aktif. | Wajib (P0) |
| **CUST-04** | **Katalog & Catatan Produk** | Pencarian produk, filter kategori (Produk Segar, Kebutuhan Harian, Promo), dan kolom catatan khusus per item (misal: *"pilih yang masih mengkal"*). | Wajib (P0) |
| **CUST-05** | **Fitur "Tebus Murah"** | Rekomendasi produk harga spesial di halaman keranjang saat total belanja mencapai nominal tertentu. | Tinggi (P1) |
| **CUST-06** | **Delivery & Pick-up** | Pilihan pengiriman via kurir toko/instan dengan pelacakan status, atau opsi *Ambil di Toko (Pick-up)* tanpa antre kasir. | Wajib (P0) |
| **CUST-07** | **Poin & Voucher Digital** | Akumulasi poin otomatis dari transaksi *online/offline* yang dapat ditukar menjadi potongan harga saat *checkout*. | Tinggi (P1) |
| **CUST-08** | **Notifikasi Status via WA** | Pengiriman pembaruan status pesanan otomatis ke WhatsApp pelanggan agar transisi dari kebiasaan lama terasa mulus. | Wajib (P0) |

### Modul B: Dashboard Operasional Cabang (Admin Toko)
| ID | Fitur | Deskripsi Fungsional | Prioritas |
| :--- | :--- | :--- | :--- |
| **ADM-01** | **Alert Pesanan Masuk** | Notifikasi visual dan suara pada layar PC/tablet toko setiap ada pesanan baru. | Wajib (P0) |
| **ADM-02** | **Update Status 1-Klik** | Tombol alur cepat: `Terima Order` $\rightarrow$ `Siapkan Barang` $\rightarrow$ `Dikirim / Siap Diambil` $\rightarrow$ `Selesai`. | Wajib (P0) |
| **ADM-03** | **Toggle Stok Cepat** | Kasir dapat menandai produk kosong sementara (*out of stock*) di cabangnya dalam sekali klik. | Tinggi (P1) |

### Modul C: Executive Dashboard (Owner View)
| ID | Fitur | Deskripsi Fungsional | Prioritas |
| :--- | :--- | :--- | :--- |
| **OWN-01** | **Omzet Real-Time** | Laporan penjualan harian, mingguan, dan bulanan yang dapat difilter per cabang maupun gabungan grup. | Wajib (P0) |
| **OWN-02** | **Analitik Produk & Member** | Daftar 10 produk terlaris, jam tersibuk, jumlah member baru, dan tingkat penggunaan voucher. | Tinggi (P1) |

---

## 4. Metrik Keberhasilan (KPI)
* **Tingkat Migrasi Order:** Minimal 40% pesanan WhatsApp manual beralih ke aplikasi dalam 2 bulan pertama peluncuran.
* **Kecepatan Proses Cabang:** Rata-rata waktu dari pesanan masuk hingga siap kirim/ambil di bawah 15 menit.
* **Kenaikan Basket Size:** Peningkatan nilai transaksi rata-rata sebesar 10–15% melalui fitur *Tebus Murah* dan penukaran voucher.