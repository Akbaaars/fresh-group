# Product Requirements Document (PRD)
**Nama Proyek:** Fresh Group — Omnichannel Retail Ordering & Loyalty Platform  
**Kantor Pusat (HQ):** Jambi  
**Cakupan Operasional:** Multi-Kota & Multi-Cabang (Jambi, Palembang, Kaliwungu, dan ekspansi cabang lainnya)  
**Target Platform:** Android, iOS (Cross-Platform Native), Mobile Web / PWA, serta Web Dashboard (Cabang & Pusat)  
**Status Dokumen:** v2.0 — Architecture & Prototype Blueprint

---

## 1. Profil Bisnis & Konteks Skala Proyek
**Fresh Group** merupakan jaringan ritel swalayan dengan proposisi nilai **produk kebutuhan harian & produk segar berharga terjangkau** yang berpusat di Kota Jambi (seperti jaringan *Fresh Swalayan*, *Fresh Mart*, dan *Fresh Fit*) serta telah berekspansi ke berbagai kota lain seperti **Palembang** (*Fresh Ulu*, dll.), **Kaliwungu**, dan wilayah sekitarnya.

### Implikasi Teknis & Produk dari Skala Bisnis Fresh Group
1. **Volume Pengguna & Transaksi Tinggi (*High Concurrency*):**  
   Karakter swalayan harga terjangkau memicu frekuensi belanja harian dan bulanan yang sangat tinggi, terutama saat momen promo akhir pekan (JSM), tanggal gajian (*payday*), dan hari besar keagamaan. Sistem harus dirancang tahan lonjakan trafik (*traffic spike*).
2. **Variasi Harga & Stok Lintas Kota (*Multi-City & Multi-Branch*):**  
   Harga jual dan ketersediaan barang antara cabang di **Jambi**, **Palembang**, dan **Kaliwungu** dapat berbeda karena faktor distribusi dan promo lokal. Aplikasi wajib mendukung *regional pricing* dan stok *real-time* per cabang.
3. **Transisi dari WhatsApp Manual ke Sistem Terotomasi:**  
   Pemesanan *online* yang selama ini bertumpu pada chat WhatsApp manual menimbulkan antrean balasan saat jam sibuk, risiko salah hitung/selisih stok, serta ketiadaan database loyalitas pelanggan terpusat antar kota.

---

## 2. Tujuan Strategis Produk
1. **Kemandirian Transaksi Pelanggan (Self-Service Ordering):** Memindahkan alur pemesanan harian dari chat manual ke aplikasi belanja mandiri berkecepatan tinggi (terinspirasi dari kemudahan **Alfagift** dan **Klik Indomaret**).
2. **Ekosistem Loyalitas Lintas Kota (Unified Membership):** Satu akun member Fresh Group berlaku di seluruh cabang—baik belanja lewat aplikasi maupun dipindai di kasir fisik Jambi, Palembang, maupun Kaliwungu.
3. **Peningkatan Nilai Keranjang (Basket Size / AOV):** Memaksimalkan penjualan melalui fitur *Tebus Murah*, paket hemat keluarga, dan penukaran poin/voucher otomatis.
4. **Kontrol Eksekutif Terpusat:** Memberikan visibilitas omzet, margin promo, dan performa operasional seluruh cabang secara *real-time* kepada manajemen pusat di Jambi.

---

## 3. Persona Pengguna
1. **Pelanggan Ritel Harian & Keluarga (End-User):** Konsumen yang mencari belanja hemat, cepat, promo transparan, serta fleksibilitas antara diantar kurir toko (*Delivery*) atau ambil langsung tanpa antre (*Pick-up*).
2. **Kasir & Picker Cabang (Store Operations):** Staf toko yang menerima notifikasi order masuk, menyiapkan barang, memperbarui status pesanan, dan memindai barcode member di kasir fisik.
3. **Kepala Toko / Area Manager:** Pengelola cabang/kota yang memantau ketersediaan stok harian, performa pengiriman cabang, dan aktivasi promo lokal.
4. **Owner & Direksi Pusat (HQ Jambi):** Pengambil keputusan utama yang memantau agregasi omzet seluruh kota, perbandingan performa cabang, dan efektivitas program loyalitas.

---

## 4. Kebutuhan Fungsional (Functional Requirements)

### Modul A: Aplikasi Pelanggan (Android, iOS & PWA)
| ID | Fitur | Deskripsi Fungsional | Prioritas |
| :--- | :--- | :--- | :--- |
| **CUST-01** | **Login Instan WhatsApp OTP** | Registrasi & masuk cukup menggunakan nomor WhatsApp + verifikasi OTP (dilengkapi proteksi *anti-spam*). | Wajib (P0) |
| **CUST-02** | **Deteksi Kota & Cabang Terdekat** | Otomatis mendeteksi lokasi pengguna (Jambi, Palembang, Kaliwungu, dll.) dan menampilkan cabang terdekat beserta jarak & status buka. | Wajib (P0) |
| **CUST-03** | **Kartu Member Omnichannel** | Menampilkan **QR Code & Barcode 1D** member di beranda untuk dipindai di kasir fisik seluruh cabang Fresh Group. | Wajib (P0) |
| **CUST-04** | **Katalog Harga Terjangkau & Catatan** | Pencarian cepat, filter kategori, harga coret promo lokal cabang, serta kolom catatan per item (misal: *"pilih ikan yang sudah dibersihkan"*). | Wajib (P0) |
| **CUST-05** | **Fitur "Tebus Murah" Otomatis** | Rak produk harga super hemat di halaman keranjang yang otomatis terbuka saat belanja mencapai nominal minimum cabang. | Tinggi (P1) |
| **CUST-06** | **Delivery & Pick-up Fleksibel** | Opsi **Antar ke Alamat** (kurir toko/instan dengan pilihan slot jam) atau **Ambil di Toko (Pick-up)** bebas ongkir. | Wajib (P0) |
| **CUST-07** | **Dompet Poin & Voucher Lintas Cabang** | Akumulasi poin dari setiap transaksi (*online* maupun kasir *offline*) yang dapat ditukar menjadi potongan langsung saat *checkout*. | Tinggi (P1) |
| **CUST-08** | **Notifikasi Status via WhatsApp** | Sinkronisasi status order (*Diterima $\rightarrow$ Dikemas $\rightarrow$ Dikirim $\rightarrow$ Selesai*) otomatis ke WhatsApp pelanggan. | Wajib (P0) |

### Modul B: Dashboard Operasional Cabang (Admin / Kasir Toko)
| ID | Fitur | Deskripsi Fungsional | Prioritas |
| :--- | :--- | :--- | :--- |
| **ADM-01** | **Real-Time Order Alert** | Notifikasi suara dan visual di layar kasir/tablet cabang saat pesanan baru masuk. | Wajib (P0) |
| **ADM-02** | **Fulfillment Workflow 1-Klik** | Pembaruan status cepat (`Terima` $\rightarrow$ `Siapkan` $\rightarrow$ `Kirim / Siap Diambil` $\rightarrow$ `Selesai`) yang langsung memperbarui aplikasi pembeli & WA. | Wajib (P0) |
| **ADM-03** | **Kontrol Stok Cepat Cabang** | Tombol nonaktifkan item sementara (*Out of Stock*) khusus di cabang tersebut tanpa memengaruhi cabang kota lain. | Tinggi (P1) |

### Modul C: Executive Control Center (HQ Jambi & Owner View)
| ID | Fitur | Deskripsi Fungsional | Prioritas |
| :--- | :--- | :--- | :--- |
| **HQ-01** | **Multi-City & Branch Analytics** | Pantauan omzet *real-time* yang dapat di-drill-down dari level **Nasional/Grup $\rightarrow$ Kota (Jambi, Palembang, Kaliwungu) $\rightarrow$ Cabang**. | Wajib (P0) |
| **HQ-02** | **Manajemen Promo & Harga Regional** | Pengaturan katalog pusat serta penyesuaian harga/voucher khusus kota tertentu. | Tinggi (P1) |

---

## 5. Metrik Keberhasilan (KPI)
* **Adopsi & Migrasi Order:** Minimal 45% pesanan WhatsApp manual beralih ke aplikasi dalam 90 hari pertama di kota percontohan.
* **Kecepatan Layanan Toko (SLA):** Waktu proses sejak pesanan dibayar hingga siap kirim/ambil rata-rata $\le 15$ menit.
* **Kenaikan Rata-Rata Belanja (AOV):** Peningkatan nilai transaksi sebesar 12–18% melalui mekanisme *Tebus Murah* dan penukaran poin.
* **Stabilitas Sistem:** *Uptime* layanan $\ge 99.9\%$ dan waktu respons API katalog $< 200\text{ ms}$ bahkan saat jam promo puncak.