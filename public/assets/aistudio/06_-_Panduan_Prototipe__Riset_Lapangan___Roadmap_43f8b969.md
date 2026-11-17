# Panduan Pembangunan Prototipe, Riset Lapangan & Roadmap Eksekusi
**Nama Proyek:** Fresh Group  
**Tujuan Fase Awal:** Validasi Konsep & Presentasi Eksekutif (*Decision Maker Pitching*)  

---

## 1. Tujuan Prototipe Fase Awal
Prototipe fase awal dibangun dalam format **Mobile-First Progressive Web App (PWA)** agar dapat langsung dikirimkan melalui tautan WhatsApp dan diuji di ponsel *owner* maupun jajaran direksi **Fresh Group** tanpa hambatan instalasi file mentah (APK/TestFlight).

Prototipe harus membuktikan 4 hal utama dalam waktu kurang dari 60 detik:
1. **Identitas Lintas Kota Fresh Group:** Kemudahan berpindah lokasi cabang antara **Jambi** (pusat), **Palembang**, dan **Kaliwungu** dengan harga serta ketersediaan stok masing-masing.
2. **Pengalaman Belanja Cepat (Ala Alfagift & Klik Indomaret):** Kartu member digital + QR/Barcode kasir, pemilih *Delivery vs. Pick-up*, rak *Tebus Murah*, serta penukaran poin & voucher dalam satu layar *checkout*.
3. **Jembatan Transisi WhatsApp:** Simulasi pengiriman status pesanan otomatis ke WhatsApp pelanggan agar beban admin chat berkurang drastis.
4. **Kontrol Eksekutif Pusat (Dual-Mode Switcher):** Tombol **`Switch ke Mode Owner`** yang memperlihatkan transaksi yang baru dibuat langsung masuk ke antrean kasir cabang dan memperbarui grafik omzet lintas kota secara *real-time*.

---

## 2. Checklist Riset Ringan Sebelum Produksi (Via Kontak Internal)
Sambil mempresentasikan prototipe, kontak internal dapat membantu mengumpulkan 4 informasi lapangan berikut tanpa mengganggu operasional staf IT:
1. **Identifikasi Software POS:** Foto contoh struk belanja atau tampilan layar kasir di cabang Jambi dan luar kota (Palembang/Kaliwungu) untuk menentukan adaptor integrasi POS yang tepat.
2. **Kebijakan Selisih Harga Antar Kota:** Konfirmasi apakah harga barang di Palembang dan Kaliwungu memiliki tier harga berbeda dari Jambi.
3. **Mekanisme Pengiriman Toko:** Apakah pengantaran menggunakan kurir motor internal masing-masing cabang, atau bekerja sama dengan kurir instan pihak ketiga.
4. **Program Member Eksisting:** Apakah Fresh Group sudah memiliki kartu member/poin lama yang datanya perlu dimigrasikan ke aplikasi baru.

---

## 3. Roadmap Implementasi Bertahap

| Fase | Nama Tahapan | Fokus Pekerjaan & Deliverables | Estimasi Waktu |
| :--- | :--- | :--- | :--- |
| **Fase 1** | **Interactive Pitching Prototype** | Membangun PWA *mobile-first* **Fresh Group** dengan simulasi data cabang Jambi, Palembang, dan Kaliwungu, serta fitur *Dual-Mode Switcher* (`Pembeli` $\leftrightarrow$ `Owner`). | 3 – 5 Hari |
| **Fase 2** | **Core Backend, Security & POS Bridge** | Membangun *Core API* (NestJS), PostgreSQL + Redis, lapisan keamanan (JWT, RBAC, HMAC, *Idempotency*), integrasi Payment Gateway & WA API, serta *POS Adapter*. | 3 – 4 Minggu |
| **Fase 3** | **Pilot Rollout (Kota Jambi)** | Rilis resmi aplikasi **Android (Google Play Store)** dan **iOS (Apple App Store)** serta uji coba operasional penuh pada 2–3 cabang utama di Kota Jambi. | 2 – 3 Minggu |
| **Fase 4** | **Multi-City Expansion** | Perluasan bertahap ke seluruh cabang di **Palembang**, **Kaliwungu**, dan kota lainnya lengkap dengan aktivasi *Unified Omnichannel Membership*. | 2 – 4 Minggu |

---

## 4. Skenario Demo 60 Detik untuk Decision Maker
1. **Detik 0–15 (Konteks Multi-Kota & Member):** Buka tautan prototipe di HP, tunjukkan pilihan kota/cabang (**Jambi**, **Palembang**, **Kaliwungu**) dan kartu member digital ber-barcode yang bisa dipindai di kasir fisik.
2. **Detik 15–40 (Simulasi Transaksi Hemat):** Pilih mode *Delivery* atau *Pick-up*, tambahkan produk harian ke keranjang hingga membuka promo **Tebus Murah**, gunakan voucher & saldo **Fresh Poin**, lalu tekan **Buat Pesanan**.
3. **Detik 40–60 (Momen Penutup — Mode Owner):** Tekan tombol **`Switch ke Mode Owner`** di pojok layar untuk menunjukkan pesanan tersebut langsung muncul di dashboard kasir cabang dan menaikkan grafik omzet grup secara *real-time*.