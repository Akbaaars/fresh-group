# AGENTS & PROJECT CONSTITUTION: FRESH GROUP OMNICHANNEL

> **MANDATORY INSTRUCTION FOR ALL AI AGENTS & DEVELOPERS:**
> Baca dan patuhi seluruh aturan di dalam dokumen ini sebelum menulis satu baris kode pun. Dokumen ini adalah sumber kebenaran tunggal (*Single Source of Truth*) untuk konteks bisnis, arsitektur, desain, dan standar kualitas kode proyek **Fresh Group**.

---

## 1. Konteks Bisnis & Fakta Lapangan (Domain Knowledge)
* **Nama Proyek:** Fresh Group Omnichannel Platform (E-Grocery, Loyalty & Executive Control).
* **Profil Perusahaan:** **Fresh Group** adalah jaringan ritel swalayan harga terjangkau yang berpusat di **Kota Jambi** dengan ekspansi cabang lintas kota/provinsi (antara lain **Kota Jambi, Kota Palembang, Kota Tangerang**, dan area pengembangan lainnya).
* **Kondisi Sistem Eksisting (CRITICAL FACT):**
  1. **Pemesanan Online Saat Ini:** Masih dilakukan secara manual melalui chat WhatsApp cabang (rawan salah hitung, selisih stok, admin kewalahan, dan data perilaku pelanggan tidak terekam).
  2. **Sistem Kasir (POS) Eksisting:** Fresh Group menggunakan **sistem POS buatan sendiri (*In-House / Custom POS*)**. Mereka memiliki kendali penuh atas database dan pengembangan internalnya, namun **tidak boleh diganggu atau diganti** saat tahap awal implementasi.
* **Tujuan Strategis:** Membangun aplikasi pemesanan pelanggan lintas platform (**Android, iOS, dan Web PWA**) ala **Alfagift** dan **Klik Indomaret** yang terhubung mulus ke operasional cabang dan *Custom POS* mereka.

---

## 2. Aturan Arsitektur 3 Peran & Isolasi Data Ketat
Setiap antarmuka dan *endpoint* API **wajib** mematuhi pemisahan 3 peran berikut:

1. **Pelanggan (`customer`) — Web Responsif Mobile-First (acuan 390 px, desktop 1280 px):**
   * Terikat pada satu cabang aktif (`activeBranchId`). Katalog, harga regional, stok, dan syarat gratis ongkir mengikuti cabang terpilih.
   * Lokasi belanja dipilih **sebelum** katalog tampil, manual (chip kota + kartu cabang) atau lewat saran **lokasi terdekat** yang hanya meminta izin browser saat pengguna menekan tombol; koordinat perangkat tidak disimpan atau dikirim ke server, dan jarak ditampilkan sebagai perkiraan (`±`).
   * Selama keranjang berisi, cabang **terkunci** agar harga yang dilihat saat memilih barang tidak tertukar di checkout. Pindah cabang hanya lewat **Kosongkan keranjang & ganti cabang** dengan konfirmasi eksplisit; checkout menampilkan cabang sebagai baris statis tanpa aksi ganti.
2. **Admin Cabang / Kepala Toko (`branch_admin`) — Terisolasi 100% Per Cabang:**
   * Layar kerja operasional harian toko.
   * **STRICT BRANCH ISOLATION:** Admin cabang **hanya** dapat melihat dan memproses pesanan serta stok milik cabangnya sendiri (`branch_id`). Pesanan cabang Palembang **dilarang keras** muncul di layar admin cabang Jambi.
3. **Owner / Direksi Pusat (`owner`) — Executive View (Read-Only Operasional):**
   * Layar pantauan strategis pemilik perusahaan.
   * **NO CASHIER BUTTONS:** Dilarang keras menaruh tombol pemrosesan order kasir (*"Terima Order"*, *"Siapkan Barang"*) di layar Owner. Owner hanya memantau omzet gabungan, perbandingan performa cabang, SLA layanan, dan peringatan stok kritis lintas cabang.

---

## 3. Standar Kualitas Kode & Anti-Slop Engineering Guardrails
1. **Zero Placeholder / Zero Stub:** Dilarang menulis komentar `// TODO`, `// implement later`, fungsi kosong, atau *alert* palsu. Setiap elemen interaktif wajib menjalankan perubahan *state* atau panggilan API nyata.
2. **Strict TypeScript:** Dilarang menggunakan `as any`, `@ts-ignore`, atau tipe implisit. Aktifkan `strict: true` dan `noUncheckedIndexedAccess: true`.
3. **Runtime Schema Validation:** Seluruh *payload* masuk pada API dan form wajib divalidasi menggunakan **Zod**.
4. **No Emojis in UI:** Dilarang menggunakan karakter emoji di antarmuka pengguna mana pun. Gunakan ikon vektor `lucide-react` (`strokeWidth={1.75}`) dan foto produk nyata.
5. **Context Focus Rule:** Saat membangun antarmuka (*frontend*) di *builder* visual, jangan masukkan skema SQL/backend ke dalam *prompt* agar model fokus 100% pada kepadatan visual ritel Indonesia.

---

## 4. Seed Data Baku untuk Simulasi & Pitching
Gunakan data realistis berikut agar demonstrasi di hadapan pemilik Fresh Group terasa autentik:
* **Akun Member Demo:** Nama `Beta Tester` | WhatsApp `081274001122` | Kode Member `FGJ-2026-8841` | Saldo `12.500 Poin`.
* **Daftar Cabang Simulasi:**
  1. `FG-JMB-01` — `Fresh Swalayan - Sentot Ali Basya` (Kota Jambi — Pusat)
  2. `FG-JMB-02` — `Fresh One Mayang` (Kota Jambi)
  3. `FG-PLG-01` — `Fresh Ulu Palembang` (Kota Palembang, Sumsel)
  4. `FG-TNG-01` — `Fresh Jatiuwung` (Kota Tangerang, Banten)
* **Voucher Demo:** `FRESHHEMAT10` (Potongan Rp 10.000, min. belanja Rp 50.000) dan `ONGKIRGRATIS` (Gratis ongkir).

Data tersebut adalah seed untuk demonstrasi dan pengujian, bukan bukti stok, saldo, transaksi, atau performa operasional POS saat ini. Status fitur aktual dan prioritas kerja dipelihara di [`docs/07_implementation_status.md`](07_implementation_status.md) dan [`docs/06_development_roadmap.md`](06_development_roadmap.md).

**Katalog master terkini:** 52 SKU dalam tujuh kategori: Sembako, Makanan, Susu & Minum, Buah Segar, Sayuran, Perawatan Diri, dan Rumah Tangga. Data UI berada di `web/src/data/product-catalog.ts` dan dicerminkan pada seed backend di `backend/src/database/product-catalog.ts`; ini belum menjadi endpoint katalog atau bukti data telah dimuat ke Azure. Master tidak menyediakan barcode. Angka stok hanya baseline seed dan wajib dicocokkan dengan POS sebelum dipakai operasional.
