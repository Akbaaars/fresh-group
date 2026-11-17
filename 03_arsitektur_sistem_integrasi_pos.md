# Arsitektur Sistem & Strategi Integrasi POS
**Pendekatan:** Single Codebase Cross-Platform (Android & iOS) + POS-Agnostic Adapter Layer

---

## 1. Rekomendasi Tech Stack

| Lapisan Sistem | Teknologi Utama | Alasan Pemilihan |
| :--- | :--- | :--- |
| **Mobile App (Android & iOS)** | **React Native (Expo)** atau **Flutter** | Satu basis kode menghasilkan aplikasi *native* `.aab` (Google Play Store) dan `.ipa` (Apple App Store) dengan akses kamera *barcode* dan *push notification* penuh. |
| **Prototipe Pitching** | **Progressive Web App (PWA / React)** | Dapat dibuka langsung lewat browser HP dari tautan WhatsApp tanpa instalasi file mentah saat proses *pitching*. |
| **Web Dashboard (Admin & Owner)** | **Next.js (TypeScript) + Tailwind CSS** | Antarmuka responsif untuk PC/tablet kasir cabang maupun pemantauan eksekutif di HP *owner*. |
| **Backend Core API** | **Node.js (NestJS / Express) + TypeScript** | Performa tinggi untuk menangani transaksi konkuren, perhitungan poin/voucher, dan *webhook* pihak ketiga. |
| **Database & Cache** | **PostgreSQL + Redis** | PostgreSQL menjamin integritas data transaksi dan saldo poin (*ACID compliance*); Redis menyimpan *cache* katalog dan stok agar respons cepat. |
| **WhatsApp Gateway** | **Official WhatsApp Business API / Wablas / Fonnte** | Pengiriman OTP login instan serta notifikasi status pesanan otomatis ke WhatsApp pelanggan. |
| **Payment Gateway** | **Midtrans / Xendit** | Mendukung QRIS dinamis, Virtual Account bank nasional, E-Wallet, serta opsi pembayaran di tempat (*COD / Bayar di Kasir*). |

---

## 2. Arsitektur "POS-Agnostic" (Non-Intrusif)
Karena sistem kasir/akuntansi internal yang digunakan Fresh Group Jambi saat ini belum dipetakan sepenuhnya, backend dirancang menggunakan **Integration Adapter Layer**. Perusahaan **tidak perlu mengganti** software lama yang sudah berjalan.

```
┌───────────────────────────────────────────────────────────┐
│         Aplikasi Pelanggan (Android / iOS / PWA)          │
└─────────────────────────────┬─────────────────────────────┘
                              │ REST API / HTTPS
                              ▼
┌───────────────────────────────────────────────────────────┐
│              Core Backend & Order Engine                  │
│   (Auth, Katalog, Keranjang, Poin, Voucher, Pembayaran)   │
└─────────────────────────────┬─────────────────────────────┘
                              │ Internal Event / Queue
                              ▼
┌───────────────────────────────────────────────────────────┐
│             Integration Adapter / Middleware              │
└───┬─────────────────────────┬─────────────────────────┬───┘
    │                         │                         │
    ▼                         ▼                         ▼
[ Jalur 1 ]               [ Jalur 2 ]               [ Jalur 3 ]
Open API / Webhook        Local Sync Agent          Standalone Web
(Cloud POS/ERP)           (Desktop POS Lokal)       Order Dashboard
```

### Penjelasan 3 Jalur Integrasi
1. **Jalur 1 — API / Webhook Langsung:**  
   Diterapkan apabila Fresh Group menggunakan software berbasis *cloud* dengan dokumentasi API terbuka (seperti Accurate Online, Odoo, Moka, atau Olsera). *Middleware* menarik pembaruan stok secara berkala dan mendorong pesanan aplikasi langsung masuk sebagai faktur/order di sistem POS mereka.
2. **Jalur 2 — Local Sync Agent (Windows/Linux Service):**  
   Diterapkan apabila mereka menggunakan software kasir desktop dengan database lokal di server toko/kantor pusat (seperti iPos, Sid Retail, atau aplikasi *custom* lokal). *Agent* ringan dipasang di komputer server untuk menyinkronkan tabel stok dan transaksi setiap 1–2 menit secara aman.
3. **Jalur 3 — Standalone Order Dashboard (Zero-Dependency):**  
   Diterapkan apabila sistem lama terkunci rapat tanpa akses API maupun database. Kasir cabang cukup membuka **Dashboard Order Web** di browser PC kasir atau tablet pendamping untuk menerima dan memproses pesanan *online* sejak hari pertama tanpa menunggu perombakan IT internal.

---

## 3. Keamanan & Reliabilitas
* **Autentikasi:** JWT (*JSON Web Token*) dengan masa berlaku pendek + *Refresh Token* yang disimpan aman di *Secure Storage* perangkat.
* **Idempotency Key:** Mencegah terjadinya pemotongan saldo poin ganda atau pembuatan pesanan ganda apabila koneksi internet pelanggan tidak stabil saat menekan tombol *Checkout*.
* **Webhook Verification:** Validasi tanda tangan digital (*HMAC SHA-256*) untuk seluruh *callback* dari Payment Gateway dan WhatsApp Gateway.