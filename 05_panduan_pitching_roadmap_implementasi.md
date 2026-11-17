# Panduan Pitching & Roadmap Implementasi
**Target Pengambil Keputusan:** Owner / Direksi Fresh Group Jambi  
**Saluran Pengajuan:** Jalur Internal (Kontak Person)

---

## 1. Persiapan Sebelum Pitching (Riset Ringan via Orang Dalam)
Manfaatkan kontak internal untuk memperoleh dua data lapangan tanpa perlu menanyakan hal teknis yang rumit kepada staf IT mereka:
1. **Foto Struk Belanja / Layar Kasir:** Meminta foto contoh struk atau tampilan layar komputer kasir di salah satu cabang untuk mengenali jenis software POS yang digunakan saat ini.
2. **Alur Stok Antar Cabang:** Menanyakan apakah stok barang di masing-masing cabang Jambi sudah terhubung secara *online* atau masih dicatat terpisah per toko.

---

## 2. Skenario Demo 60 Detik untuk Bos
Sertakan panduan singkat ini saat kontak internal mengirimkan tautan prototipe ke WhatsApp bos:

1. **Detik 0–15 (Kesan Pertama & Retensi Member):**  
   Bos membuka tautan di ponselnya dan langsung melihat aplikasi bermerek **Fresh Group Jambi** lengkap dengan kartu member digital, barcode kasir, dan saldo poin aktif.
2. **Detik 15–40 (Simulasi Belanja & Kenaikan Omzet):**  
   Bos memilih cabang Jambi terdekat, memasukkan 2–3 produk ke keranjang, mencoba fitur **Tebus Murah**, memakai voucher potongan harga, lalu menekan **Checkout**.
3. **Detik 40–60 (Momen Penutup — Switch ke Mode Owner):**  
   Bos menekan tombol **`Switch ke Mode Owner`** di pojok layar. Pesanan yang baru saja ia buat langsung muncul di daftar transaksi cabang beserta kenaikan grafik omzet harian—membuktikan bahwa sistem bekerja otomatis tanpa admin rekap manual dari chat WhatsApp.

---

## 3. Poin Penjual Utama (Value Proposition)
* **Tidak Mengganggu Operasional Lama:** Software kasir atau akuntansi yang sudah berjalan tidak perlu diganti; aplikasi ini hadir sebagai jembatan penjualan baru yang menyesuaikan sistem lama.
* **Pelanggan Lama Tidak Kaget:** Tetap memanfaatkan WhatsApp untuk login instan (OTP) dan notifikasi pengiriman otomatis sehingga pelanggan setia mudah beradaptasi.
* **Siap Rilis Android & iOS:** Satu basis teknologi yang dirancang untuk terbit resmi di **Google Play Store** dan **Apple App Store**.

---

## 4. Roadmap Implementasi Bertahap

| Tahap | Fokus Pekerjaan | Estimasi Waktu | Output Utama |
| :--- | :--- | :--- | :--- |
| **Fase 1: Prototipe Pitching** | Pembuatan antarmuka interaktif (*Mobile-First Web / PWA*) dengan data produk asli Fresh Group Jambi & *Owner View*. | 3 – 5 Hari | Tautan demo interaktif siap kirim ke *decision maker*. |
| **Fase 2: Core Backend & Integrasi** | Pembangunan API transaksi, database member/poin, integrasi WhatsApp Gateway, Payment Gateway, serta koneksi ke POS cabang. | 3 – 4 Minggu | Sistem *backend* stabil & Dashboard Kasir/Owner aktif. |
| **Fase 3: Native Build & Store Release** | Kompilasi aplikasi seluler, pengujian lapangan di 1 cabang percontohan (*pilot branch*), dan rilis ke Play Store & App Store. | 2 – 3 Minggu | Aplikasi resmi terbit di Android & iOS, siap *rollout* ke seluruh cabang Jambi. |