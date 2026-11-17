# Arsitektur Keamanan Aplikasi, Infrastruktur & Anti-Fraud Ritel
**Nama Proyek:** Fresh Group  
**Standar Acuan:** OWASP Top 10, OWASP Mobile Top 10, & UU Pelindungan Data Pribadi (UU PDP No. 27 Tahun 2022)  
**Fokus Utama:** Melindungi Jutaan Transaksi, Saldo Poin Member, Integritas Harga, & Data Cabang Lintas Kota

---

## 1. Matriks Ancaman Ritel & Mitigasi Teknis

Aplikasi ritel berskala besar dengan program poin dan promo harga terjangkau merupakan target utama penyalahgunaan (*promo abuse*), manipulasi harga, dan serangan otomatis (*bot*). Berikut rancangan pertahanan berlapis yang diterapkan:

| Area Risiko | Potensi Serangan / Celah | Mekanisme Pertahanan Sistem |
| :--- | :--- | :--- |
| **Autentikasi & OTP** | *OTP Bombing / SMS & WA Pumping* (menguras saldo gateway WA) serta *Account Takeover*. | • **Multi-Layer Rate Limiting (Redis):** Maksimal 3 permintaan OTP per nomor HP dalam 10 menit, dan batas ketat per IP & *Device Fingerprint*.<br>• **CAPTCHA / Turnstile Challenge:** Aktif otomatis jika terdeteksi pola permintaan mencurigakan.<br>• **Short-Lived OTP + Attempt Lock:** Kode OTP berlaku 3 menit dan terkunci otomatis setelah 5 kali salah input. |
| **Sesi & Token** | Pencurian token sesi di perangkat pengguna (*Token Hijacking*). | • **Short-Lived Access Token (15 menit)** + **Refresh Token Rotation** (sekali pakai).<br>• **Reuse Detection:** Jika *refresh token* lama digunakan ulang, seluruh sesi akun langsung dicabut (*revoked*) otomatis.<br>• Token disimpan di **iOS Keychain** & **Android EncryptedSharedPreferences / Keystore**. |
| **Integritas Harga & Keranjang** | Manipulasi payload HTTP (*parameter tampering*) mengubah harga barang menjadi Rp 1 atau memalsukan diskon. | • **Zero-Trust Client Payload:** Aplikasi *mobile* **tidak pernah** diizinkan mengirim harga satuan, ongkir, atau nominal diskon. Klien hanya mengirim `branch_id`, `product_id`, `qty`, dan `voucher_code`.<br>• Seluruh kalkulasi harga, syarat minimum belanja, ongkir, dan konversi poin dihitung ulang 100% di *backend*. |
| **Saldo Poin & Voucher** | *Race Condition* (menekan tombol *Checkout* berkali-kali secara paralel agar 1 saldo poin/voucher terpakai ganda) atau pembuatan akun tuyul (*multi-account farming*). | • **Mandatory `Idempotency-Key`:** Setiap permintaan `POST /orders` wajib menyertakan UUID unik; permintaan duplikat mengembalikan hasil transaksi pertama.<br>• **Database Row-Level Locking (`FOR UPDATE`):** Saldo poin member dan kuota voucher dikunci secara atomik selama transaksi berlangsung.<br>• **Device & Phone Binding:** Batas klaim voucher pengguna baru per nomor HP terverifikasi dan per identitas perangkat. |
| **Isolasi Data Cabang (RBAC)** | Admin kasir cabang A melihat atau mengubah stok/omzet cabang B atau kota lain. | • **Strict Multi-Branch RBAC:** Setiap token staf toko terikat pada `branch_id` spesifik dan divalidasi di level *middleware* dan *query database* (`WHERE branch_id = user.assigned_branch_id`).<br>• Hanya peran `regional_manager` (per kota) dan `hq_owner` (pusat Jambi) yang memiliki akses lintas cabang. |
| **Komunikasi Eksternal (Webhook & POS)** | Pemalsuan notifikasi pembayaran lunas (*fake payment callback*) atau injeksi data stok palsu. | • **HMAC SHA-256 Signature Verification:** Seluruh *webhook* dari Payment Gateway (Midtrans/Xendit), WhatsApp Gateway, dan *Local Sync Agent* cabang wajib lolos verifikasi tanda tangan kriptografi dan toleransi waktu (*timestamp replay protection* $\le 5$ menit). |

---

## 2. Keamanan Infrastruktur & Jaringan
1. **Web Application Firewall (WAF) & DDoS Protection:**  
   Seluruh trafik publik melewati **Cloudflare WAF** untuk menyaring *SQL Injection*, *Cross-Site Scripting (XSS)*, *credential stuffing*, dan *bot scraper* yang mencoba menyedot daftar harga kompetitor secara massal.
2. **Enkripsi End-to-End:**  
   * **In-Transit:** Wajib menggunakan **HTTPS / TLS 1.3** dengan HSTS aktif serta *Certificate Pinning* pada aplikasi *native* Android/iOS untuk mencegah serangan *Man-in-the-Middle (MitM)* di Wi-Fi publik.
   * **At-Rest:** Database terenkripsi (*AES-256 volume encryption*), serta kolom sensitif (token API, kunci webhook, hash OTP) dienkripsi terpisah di level aplikasi.
3. **Secret Management:**  
   Zero *hardcoded credentials* di dalam repositori kode; seluruh kunci rahasia disimpan menggunakan *Secret Manager* (Vault / Cloud Secrets) dengan rotasi berkala.

---

## 3. Kepatuhan UU Perlindungan Data Pribadi (UU PDP) & Audit Trail
* **Minimisasi Data & Masking:** Sistem hanya mengumpulkan data yang relevan untuk pengiriman dan loyalitas (nama, nomor WA, alamat kirim). Nomor telepon dan alamat disamarkan (*masked*) pada *log* aplikasi.
* **Immutable Point & Stock Ledger:** Saldo poin pelanggan dan perubahan stok tidak boleh diubah secara langsung tanpa jejak; setiap penambahan/pengurangan dicatat sebagai baris transaksi baru pada tabel `point_ledgers` dan `audit_logs` lengkap dengan identitas aktor, waktu, dan alasan perubahan.
* **Hak Hapus & Ekspor Data:** Menyediakan fitur penghapusan akun dan anonimisasi data pribadi di menu pengaturan profil sesuai ketentuan UU PDP Indonesia.