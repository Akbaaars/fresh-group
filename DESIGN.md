# DESIGN.md — Fresh Group Design System

> Status: **satu-satunya dokumen desain kanonik** untuk aplikasi Fresh Group.
> Arah visual final: **A · Clean Commerce** (disetujui 21 November 2026 setelah review konsep).
> Terakhir diperbarui: 27 November 2026.
> Referensi konsep: `design/concepts/fresh-phase1-concept.html` · preview: `design/concepts/previews/`.
> Implementasi PoC: `web/` (Vite + React 19 + TypeScript, CSS token di `web/src/index.css`).
> Aplikasi lama di `src/` tidak lagi menjadi acuan visual dan akan digantikan setelah PoC disetujui.

---

## 1. Identitas Brand

**Fresh Swalayan Group** adalah jaringan swalayan modern asal **Jambi** yang berekspansi ke **Palembang** dan **Tangerang** (Fresh Jatiuwung). Identitas ini sudah diverifikasi dari kanal publik resmi, bukan perusahaan lain yang kebetulan memakai nama "Fresh":

- Instagram resmi: [@fresh_swalayan_ig](https://www.instagram.com/fresh_swalayan_ig/), akun cabang [@fresh_swalayan_tgr](https://www.instagram.com/fresh_swalayan_tgr/), TikTok `@fresh_swalayan_tiktok`.
- Nomor WhatsApp resmi yang tercantum di konten grand opening Palembang: **0852-8368-5588**.
- Ekspansi Jambi → Tangerang dan pembukaan cabang Palembang dikonfirmasi lewat konten resmi mereka.

**Atribut brand:** segar, hemat, dekat, tepercaya, kekeluargaan. Nada visual adalah ritel swalayan Indonesia yang padat informasi dan berorientasi harga, bukan SaaS korporat.

**Anatomi logo:** cincin apel dua warna (merah + oranye) sebagai simbol buah dan energi, tunas hijau sebagai kesegaran dan pertumbuhan, wordmark **FRESH** oranye.

**Aturan logo:** ruang kosong minimal setinggi huruf "F"; minimum 24 px (mark) / 96 px (lockup); jangan diubah warna, diputar, atau diberi efek; untuk produksi minta aset SVG/PNG transparan. File JPG saat ini hanya untuk prototipe.

---

## 2. Arah & Prinsip

Arah A **Clean Commerce** menang: kanvas putih, border 1 px, kepadatan terstruktur, harga sebagai fokus. Struktur mengacu pada **Alfagift/Klik Indomaret** (nav bawah 5 tab, band hijau dengan pencarian, kartu member menumpuk, pintasan kategori, shelf Harga Super 2 kolom, daftar belanja rutin, tab Pesanan aplikasi/toko), tetapi **identitas tetap Fresh**: hijau aksi, oranye loyalitas, merah promo, netral hangat `stone`.

Prinsip yang mengikat:

1. **Kepadatan terstruktur.** Foto, nama, satuan, harga coret, harga promo, dan tombol tambah terlihat dalam satu pandangan tanpa whitespace berlebihan.
2. **Harga adalah bintang.** Harga promo merah, harga coret kecil di atasnya, badge persen tegas, poin sebagai metadata.
3. **Thumb zone.** Navigasi utama, tombol tambah, dan aksi checkout berada di jangkauan ibu jari bagian bawah.
4. **Web responsif nyata.** 390 px mobile → 1280 px desktop (kontainer 1200 px, grid 4 kolom, nav atas). Bukan bingkai ponsel 412 px.
5. **Data nyata, tanpa kepalsuan.** Tidak ada countdown palsu, jumlah pembeli fiktif, misi/gamifikasi, atau riwayat pesanan karangan. Hanya seed Fresh yang benar (4 cabang, member Beta Tester, katalog nyata).
6. **Satu layar per satu.** PoC dibangun bertahap; setiap layar disetujui sebelum lanjut.

---

## 3. Palet Warna

Palet adalah **brand asli**, bukan usulan hijau/emas/coral dari brainstorming. Tidak memakai `#059669`, `#F59E0B`, atau `#EA580C`.

### 3.1 Skala brand

| Token       | Hex       | Peran                                                        |
| :---------- | :-------- | :----------------------------------------------------------- |
| `fresh-50`  | `#F2FAEE` | Surface CTA `Tambah`, tile kategori aktif, ringkasan         |
| `fresh-100` | `#E2F4D8` | Hover tint, badge lembut                                     |
| `fresh-200` | `#C6E9B2` | Border lembut stepper/state aktif                            |
| `fresh-300` | `#9DDA7D` | Border chip aktif                                            |
| `fresh-400` | `#6EC44B` | Aksen dekoratif di latar gelap                               |
| `fresh-500` | `#4CAF2C` | Aksen daun                                                   |
| `fresh-600` | `#2E7D1E` | **CTA primer**, tombol solid, indikator aktif (putih 5.16:1) |
| `fresh-700` | `#26661A` | Teks hijau di atas putih (7.00:1), hover                     |
| `fresh-800` | `#215318` | Teks di atas `fresh-50`, pressed                             |
| `fresh-900` | `#1D4517` | Angka qty pada stepper                                       |
| `brand-50`  | `#FFF7EB` | Surface loyalitas, poin, Tebus Murah                         |
| `brand-200` | `#FFD48A` | Border surface brand                                         |
| `brand-500` | `#F5820B` | Wordmark, aksen brand non-teks                               |
| `brand-600` | `#D96A00` | Wordmark besar (≥18.66 px bold)                              |
| `brand-700` | `#B35400` | **Teks poin**, label loyalitas (5.02:1)                      |
| `brand-800` | `#8F4300` | Teks di atas `brand-50`                                      |
| `promo-50`  | `#FEF1F2` | Latar peringatan ringan                                      |
| `promo-600` | `#D7192D` | **Badge diskon, harga promo, error** (putih 5.16:1)          |
| `promo-700` | `#B31122` | Hover/tekan aksi destruktif                                  |

### 3.2 Netral hangat

| Token       | Hex       | Peran                                     |
| :---------- | :-------- | :---------------------------------------- |
| `stone-50`  | `#FAFAF9` | Kanvas halaman                            |
| `stone-100` | `#F5F5F4` | Placeholder, latar foto, kontrol nonaktif |
| `stone-200` | `#E7E5E4` | Border 1 px, pemisah                      |
| `stone-300` | `#D6D3D1` | Border input                              |
| `stone-400` | `#A8A29E` | Harga coret, placeholder, ikon pasif      |
| `stone-500` | `#78716C` | Teks sekunder (4.80:1)                    |
| `stone-600` | `#57534E` | Teks sekunder kuat (7.4:1)                |
| `stone-900` | `#1C1917` | Teks utama, toast                         |

Netral wajib **warm** (`stone`), bukan `slate`/`zinc` yang kebiruan.

### 3.3 Aturan pakai

1. **Hijau = aksi & kesegaran.** Semua CTA transaksional memakai `fresh-600`; hover `fresh-700`.
2. **Oranye = identitas & loyalitas.** Hanya wordmark, aksen brand, poin, voucher, Tebus Murah. Jangan jadikan oranye warna tombol utama.
3. **Merah = urgensi komersial.** Hanya diskon, harga promo, error, risiko. Jangan dekorasi.
4. **Netral hangat.** Selalu `stone-*`.
5. Jangan memakai teks putih kecil di atas `fresh-500`, `brand-500`, atau `brand-600`.
6. Jangan menambah aksen baru tanpa memperbarui dokumen ini.

---

## 4. Tipografi

Hanya **dua keluarga font**:

| Peran              | Font                  | Ukuran/Berat          | Catatan                        |
| :----------------- | :-------------------- | :-------------------- | :----------------------------- |
| Wordmark & display | **Plus Jakarta Sans** | 24–34 px, 700         | Hanya hero, judul layar, total |
| UI & body          | **Plus Jakarta Sans** | 11,5–16 px, 500–600   | Body dasar 15 px / 500         |
| Kode & nomor       | **JetBrains Mono**    | 10,5–13,5 px, 500–600 | Kode member, invoice, OTP      |

- Skala 0,5 px: **8–15 px** untuk UI kecil (label, meta, nav), **16–21 px** untuk judul blok, **24–34 px** untuk display. Tidak ada teks di bawah 7,5 px (badge grosir `.p-tier` di kartu sempit).
- Teks body mewarisi **15 px / 500**; 600 untuk penekanan, label, dan tombol; **700** hanya hero, judul layar, dan total pembayaran. Jangan 800/900.
- Sentence case; uppercase hanya untuk badge pendek.
- **Wajib `tabular-nums`** pada semua Rupiah, qty, poin, kode, tanggal, invoice.
- Line-height 1.4–1.6 paragraf; 1.15–1.25 judul.

---

## 5. Layout, Spasi, Bentuk

- **Mobile:** 390 px acuan, padding kontainer 16 px.
- **Desktop:** breakpoint 900 px, kontainer `max-width: 1200px`, padding 24 px, grid produk 4 kolom, nav atas menggantikan nav bawah.
- Grid produk katalog: **3 → 4 kolom**; shelf Harga Super Beranda **2 → 4 kolom**; kartu flash kompak, bukan grid 3 kolom.
- Spasi basis 4 px. Jarak antar-section 22 px mobile / 28 px desktop. Padding kartu 9–16 px. Gap grid 8–12 px.
- Radius: kontrol 8–10 px, kartu 14 px, hero 16 px, sheet 18 px, pil penuh.
- Elevasi: border 1 px + `0 1px 2px rgba(28,25,23,.05)`; kartu member Beranda memakai `0 12px 26px rgba(28,25,23,.1)` untuk efek menumpuk. Tanpa drop-shadow tebal atau glow.
- Safe area: `viewport-fit=cover`; nav bawah dan footer sheet memakai `env(safe-area-inset-bottom)`.
- Target sentuh minimal 40 px; aksi utama 44–48 px.

### 5.1 Shell aplikasi

- **Header Beranda satu tingkat, ikut tergulir.** Hijau solid `fresh-600` tanpa blur, Plus Jakarta Sans, tanpa emoji. **Baris konteks cabang (±60 px):** kiri = logo 36 px + pemilih cabang (nama 13,5 px 700 + chevron) dengan subteks metode pemenuhan 10,5 px — `Antar ke Alamat` / `Ambil di Toko` + kota; desktop menambahkan `· Buka {jam}` dengan angka `tabular-nums`; tap membuka **sheet cabang** (bukan halaman penuh). **Saat keranjang berisi, chevron berganti ikon `Lock`** dan sheet cabang menolak pindah cabang sampai keranjang dikosongkan. Kanan = tombol **Bell** 44 × 44 px untuk notifikasi. Nav 5 tab hanya muncul di desktop dan duduk setelah pemilih cabang, dipisah garis putih tipis. **Baris kedua:** pencarian putih bersudut 12 px setinggi 46 px (48 px desktop), diikuti tombol **ScanBarcode** dan **Heart** (favorit & belanja rutin) berbingkai transparan, masing-masing 44 × 44 px; pencarian mengisi ruang yang tersisa. Placeholder "Cari kebutuhan harian, sayur, daging..." berkontras `stone-500`; Enter membuka Katalog dengan kata itu. Header ini **tidak lengket** (seluruhnya tergulir); saat digulir, bilah pencarian lengket muncul. Layar selain Beranda dan Akun memakai header satu baris lengket dengan judul.
- **Nav bawah (mobile):** 5 tab — Beranda, Belanja, Promo, Pesanan, Akun; permukaan putih solid tanpa blur, tinggi 68 px + safe area; ikon Phosphor 21 px `regular` → `fill` saat aktif, indikator garis atas selebar tab berwarna `fresh-600`; label 11,5 px 600.
- **Keranjang mengambang:** tombol bulat 52 px hijau `fresh-600` dengan ikon putih dan badge jumlah berada di kanan bawah—12 px di atas nav bawah (mobile) / 24 px dari tepi (desktop). Disembunyikan di Checkout (sudah ada bar total) dan Akun. Konten menyediakan ruang bawah agar dock tidak menutupi kartu. Pencarian tetap lengket saat halaman digulir, tanpa tombol keranjang duplikat di bilah itu.
- **Strip member:** kartu putih kompak selebar kontainer, berjarak 12 px (mobile) / 16 px (desktop) dari kaki header dengan gradien hijau tipis yang memudar di belakang tepi atasnya; padding 8/9 px, avatar inisial 25/28 px, sapaan 11,5/12,5 px, level + kode member 8/8,5 px, tombol **Kartu Kasir** 28/32 px. Pill statistik **Poin / Voucher / Level** (label 8,5 px, nilai 11/12 px) tersusun sebagai rail geser horizontal satu baris—pill `flex: 1 0 auto` selebar isinya, menambah menu baru cukup menambah pill dan rail menggeser ke kiri tanpa memotong teks. Desktop: sapaan kiri, rail dibatasi 62% lebar kartu agar tetap bisa di-scroll.
- **Mode demo:** menu **Mode demo** pada bagian Pengaturan Akun membuka sheet tiga peran. Admin cabang dan Owner memakai header demo sendiri — logo, badge oranye "Mode demo", dan tombol **Keluar** — tanpa nav pelanggan, keranjang, atau chip poin. Berpindah peran tidak mengubah state pelanggan.

### 5.2 Gerbang masuk & keranjang akun

- **Wajib masuk:** tanpa sesi, seluruh aplikasi pelanggan diganti satu layar penuh `.login-gate` — kartu 412/440 px di latar `stone-50`, logo 34 px, judul 23/26 px 800, tiga poin manfaat 17 px, lalu formulir OTP yang sama dengan sheet. Tidak ada header, nav, dock, atau konten toko sebelum masuk; sesi kedaluwarsa mengembalikan layar ini dengan catatan oranye "Sesi kamu berakhir".
- **Gerbang lokasi (setelah masuk, sebelum melihat barang):** jika perangkat belum punya pilihan cabang, seluruh aplikasi diganti kartu **Pilih lokasi** — `loc-card` 460 px berisi logo, judul "Belanja dari cabang mana?", segmented Antar/Ambil, chip kota, kartu cabang, hint ongkir, dan CTA **Mulai belanja di {cabang}**. Harga, stok, dan ongkir baru ditampilkan setelah cabang dipilih. Jika keranjang akun ternyata masih berisi item, CTA diganti panel oranye yang menyatakan keranjang akan dikosongkan agar harga antar cabang tidak tercampur, dengan pilihan **Batal** atau **Kosongkan & mulai**. Pilihan disimpan di `localStorage` `fresh-group.branch.v1` sehingga gerbang tidak muncul tiap muat.
- **Saran lokasi terdekat (izin dulu):** panel `loc-geo` di atas segmented menampilkan satu tombol **Gunakan lokasi terdekat**. Izin browser baru diminta saat tombol ditekan (`navigator.geolocation.getCurrentPosition`, `timeout` 10 dtk, `maximumAge` 0) — tidak ada permintaan otomatis saat kartu dibuka. Saat berhasil, jarak tiap cabang dihitung haversine dari koordinat perkiraan cabang (`Seed Branch.lat/lng`), kartu terdekat otomatis terpilih dengan pill **Terdekat** dan meta `±x,x km dari lokasi kamu`, dan kota ikut berpindah. Jarak ditulis dengan awalan `±` karena titik cabang merupakan perkiraan. Tombol berubah menjadi **Perbarui lokasi**; selama mencari tampil spinner. Penolakan/tidak didukung/timeout menampilkan catatan di panel (mis. "Izin lokasi ditolak. Pilih cabang manual di bawah…"), jarak contoh dihapus, dan pemilihan manual tetap jalan. Tidak ada posisi yang disimpan atau dikirim ke server.
- **Cabang terkunci selama keranjang berisi:** begitu ada item, pemilih cabang menampilkan ikon `Lock`, kartu cabang lain di sheet berstatus `disabled`, dan satu-satunya jalan pindah adalah **Kosongkan keranjang & ganti cabang** (konfirmasi dua langkah). Checkout menampilkan cabang sebagai baris statis bertanda `Lock` — tidak ada tautan ganti cabang — supaya harga yang dilihat saat memilih barang tidak bisa ditukar di akhir.
- **Penyimpanan sesi:** `localStorage` hanya menyimpan token + ringkasan member (`fresh-group.session.v1`) dan pilihan cabang perangkat (`fresh-group.branch.v1`) agar tidak perlu masuk ulang dan memilih lokasi tiap muat. **Keranjang tidak pernah ditulis ke localStorage/sessionStorage.** Setelah masuk, `GET /v1/cart` memuat isi akun; setiap perubahan dikirim `PUT /v1/cart` (replace-all, debounce 600 ms) dan keluar menghentikan sinkronisasi sehingga tampilan kosong sementara isi tetap di akun.
- **Kejujuran status:** selama keranjang akun dimuat tampil skeleton shimmer dan label "Menyiapkan keranjang akun…"; bila endpoint gagal, aplikasi menampilkan error dengan tombol **Coba lagi** tanpa menyamarkan keranjang sebagai kosong. Kegagalan simpan menampilkan pesan dengan aksi retry. Semua permintaan API dibatasi 12 detik (`AbortController`).

---

## 6. Layar Beranda

Urutan tetap dari atas ke bawah:

1. **Pencarian di header + bilah lengket.** Pencarian putih bersudut 12 px di kaki header hijau (lihat §5.1) adalah satu-satunya kotak pencarian pada tampilan awal; Enter membuka Katalog dengan kata itu (pencarian katalog juga mencocokkan SKU/barcode). Saat halaman digulir, bilah **full-bleed** `fixed` di tepi atas muncul dengan opasitas terhubung scroll: 0 tepat di puncak (`pointer-events-none` + `inert`), naik proporsional begitu `scrollY > 0`, dan penuh tepat saat tepi bawah kolom pencarian utama menyentuh tepi atas layar. Permukaannya putih, border bawah 1 px `stone-200`, bayangan tipis; isinya pencarian yang tersinkron dua arah dengan state katalog. Tombol keranjang tetap mengambang di bawah, tidak diduplikasi di bilah ini. `prefers-reduced-motion` membuat opasitas langsung 0/1. Tidak ada dua kotak pencarian yang tampil bersamaan di puncak halaman.
   - **ScanBarcode (tombol header):** membuka sheet **Pindai barcode** — kamera belum aktif di PoC dan dinyatakan apa adanya; pengguna mengetik barcode/SKU (mis. `8992761110012` / `FG-SMB-001`) atau memilih salah satu dari 4 contoh kode seed, hasil cocok menampilkan produk + status stok cabang dan tombol Tambah yang benar-benar menulis keranjang akun.
   - **Heart (tombol header):** membuka sheet **Favorit & belanja rutin** — daftar **Sering dibeli** (frekuensi seed, tombol tambah per produk) dan **Daftar belanja rutin** (tambah semua item) plus tautan ke halaman Belanja Rutin.
2. **Strip member** — kartu putih selebar banner, 12 px (mobile) / 16 px (desktop) di bawah header dan 12 px (mobile) / 18 px (desktop) di atas hero (lihat 5.1). Di desktop tombol QR menampilkan label "Kartu Kasir".
3. **Hero** — foto nyata, tint `fresh-50`, eyebrow "Harga cabang aktif" tanpa tanggal kampanye, judul 20 px mobile / 33,5 px desktop, copy harga cabang aktif, CTA hijau **Mulai belanja** + tautan **Lihat promo**. Mobile: media 16:7 penuh di atas copy; desktop: dua kolom dengan media 300 px di kanan.
4. **Trust row** (desktop) — gratis ongkir, garansi segar, siap diambil.
5. **Pintasan kategori** — grid 6 kolom penuh (bukan rail): Sayur, Sembako, Daging, Sarapan, Semua, Promo. Ikon Phosphor `duotone` 24/26 px dalam wadah radius 14 px `fresh-50`; tile Promo memakai surface `promo-50` + ikon `promo-600`. Desktop menambah border kartu. Setiap tile membuka Katalog dengan filter kategori aktif; tile **Semua** menampilkan seluruh katalog.
6. **Harga Super** — judul dengan bolt merah dan tautan **Semua promo**; tanpa hitung mundur/penanda waktu rekaan; kartu kompak **2 kolom mobile / 4 kolom desktop** (keempat item tampil); foto 1:1, label kategori netral di bawah foto, harga coret + harga promo + tombol keranjang/stepper.
7. **Stok cabang** — grid 3/4 kolom berisi produk lintas kategori dengan badge diskon/JSM, harga cabang, dan state **Stok habis** yang jujur (disabled + alasan).
8. **Garansi segar** — panel `fresh-50` + border `fresh-100`, ikon perisai, copy garansi dari petani lokal cabang aktif.

---

## 7. Layar Lain (spesifikasi lanjutan)

- **Pencarian:** layar penuh yang dibuka dari kolom pencarian header Beranda — header hijau lengket (tombol kembali, kolom input fokus otomatis, tombol keranjang dengan badge jumlah). Kosong: **Terakhir dicari** (chip kata kunci, "Hapus"), **Saran pencarian** (beras, minyak, susu, telur, sayur, buah, gula, ayam), dan **Kategori pilihan** (Sembako, Sayur & Buah, Daging & Ikan, Susu & Sarapan, Semua produk) dengan ikon Phosphor duotone. Mengetik langsung menyaring katalog cabang aktif (nama, kategori, satuan) ke grid kartu produk; tanpa hasil menampilkan empty state jujur. Kata kunci yang dikirim tersimpan sebagai riwayat sesi (maks. 5), bukan klaim tersimpan permanen.
- **Belanja:** tamu mendarat di tab **Katalog**; tab **Belanja Rutin** khusus member yang masuk dan menampilkan panel masuk untuk tamu (tanpa data personalisasi palsu). Belanja Rutin berisi **Sering dibeli** — rail kartu dari frekuensi akun (badge `N×`, kategori/unit, harga promo, tambah/stepper; tanpa label tanggal "terakhir dibeli" rekaan) — dan **Daftar saya** — folder bookmark terjadwal (cadence mingguan/2 minggu/bulanan, tanggal berikutnya, estimasi item dan total). Copy menegaskan daftar hanya aktif selama sesi ini, bukan klaim tersimpan permanen. Kartu daftar menyediakan **Tambah semua** (langsung ke keranjang) dan **Pilih item** (checkbox + qty per baris, total terpilih, "Tambah terpilih"). **Buat daftar** membuka sheet dengan nama (wajib), jadwal, pencarian, dan pemilih produk; tombol serta toast memakai "Buat daftar", bukan "Simpan". Katalog memakai pencarian, chip kategori berlabel pendek (Sayur, Sembako, Daging, Sarapan) dengan jumlah per chip di desktop dan jumlah hasil aktif di meta, grid 3 kolom mobile / 4 desktop, serta empty state "Hapus filter". Tanpa notifikasi pengingat palsu selama backend belum ada.
- **Promo:** tab Harga Spesial / Tebus Murah / Voucher; hero promo dengan kolase empat produk nyata tanpa tanggal kampanye rekaan; 4 stat tile dihitung dari seed (produk promo, diskon maks., hemat maks., kode voucher); katalog promo dengan label persen di foto dan harga grosir; Tebus Murah menampilkan progres syarat dari subtotal keranjang dan menegaskan penukaran di kasir dengan kartu member; kartu voucher dengan salin kode berstatus.
- **Pesanan:** tab Transaksi di Aplikasi / Transaksi di Toko; empty state jujur tanpa riwayat palsu, masing-masing dengan ilustrasi garis, judul, penjelasan, dan CTA belanja. Transaksi di Toko juga membuka **Kartu Kasir** sebagai jalur pembayaran di cabang. Mobile: kartu empty state bertumpuk; desktop: art 280 px di kiri, salinan dan CTA di kanan.
- **Akun:** header judul memakai band `fresh-600` yang memudar ke kanvas putih; halaman tidak menempelkan header saat scroll. Kartu putih berisi baris profil (avatar inisial, nama, telepon, kode member `mono`), kartu level member dan Kartu Kasir, serta pintasan Poin, Voucher, Belanja rutin, dan Pesanan. Panel cabang aktif menegaskan harga dan ketersediaan mengikuti cabang tersebut dan membuka sheet cabang. Menu nyata: Alamat tersimpan, Voucher saya (deep-link tab Voucher), Belanja rutin, Riwayat pesanan; **Alamat tersimpan** membuka sheet berisi alamat pengiriman akun (bukan pemilih cabang), dan tamu diarahkan ke masuk OTP. Bantuan & garansi serta Pengaturan akun tetap statis berlabel **Menyusul**; garansi segar dijelaskan di panel berikutnya. Menu memakai ikon besar berwarna Fresh dan pemisah baris pada permukaan putih. Footer global memiliki lima tab di permukaan putih solid tanpa blur, ikon 21 px, label 11,5 px, serta indikator hijau selebar tab aktif. Mobile: satu kolom bertumpuk; desktop: dua kolom.
- **Checkout:** dua kolom desktop — kiri (metode pemenuhan, alamat/lokasi, jadwal, pembayaran, catatan), kanan ringkasan lengket (progres gratis ongkir, item, voucher, poin, total + CTA). Semua pilihan adalah state nyata: segmented Antar/Ambil, slot jadwal bergilir (slot hari ini disembunyikan setelah pukul 16.00), QRIS/VA/COD/Bayar di kasir (terakhir khusus pickup), voucher dengan syarat minimum, dan tukar 2.500 poin. Mobile: kartu bertumpuk + bar total lengket di atas nav bawah. CTA membuka sheet **Periksa pesanan** berisi rekapitulasi; tombol kirim memanggil `POST /v1/orders` dengan `Idempotency-Key`, lalu layar sukses menampilkan nomor pesanan dan total dari server. Status pembayaran tetap `pending` sampai payment gateway terhubung. Kartu metode pemenuhan menampilkan cabang sebagai baris statis berikon `Lock` dengan keterangan bahwa harga dan stok mengikuti cabang itu dan cabang hanya bisa diganti dari Beranda setelah keranjang kosong. Empty cart menampilkan state kosong dengan CTA belanja.
- **Admin cabang:** header cabang bertugas (nama, kota, jam) + **Ganti cabang** yang membuka sheet kota + kartu tanpa segmented Antar/Ambil; chip isolasi menampilkan kode cabang (`FG-…`). Kartu **Antrean pesanan** berisi empty state jujur ("Belum ada pesanan masuk", API Fase 2) dan alur status Masuk → Diterima → Disiapkan → Selesai. Kartu **Stok & ketersediaan** memuat 8 produk dengan toggle Tersedia/Habis (`role="switch"`); perubahan langsung memengaruhi katalog pelanggan di cabang itu dan cabang lain tidak terpengaruh. Kolom kanan: ketentuan cabang (ongkir, gratis ongkir, syarat tebus, jam, alamat), kampanye aktif read-only, dan panel **Isolasi data cabang**. Mobile satu kolom; desktop dua kolom (1.1fr / 0.9fr) dengan stok dua kolom.
- **Owner HQ:** header **Hanya pantau** tanpa tombol proses pesanan. Catatan eksplisit bahwa omzet/transaksi/SLA belum tersedia sampai API pesanan aktif. 4 KPI: tiga nilai `—` dan **Stok habis** dari state nyata (seed + toggle admin). Kartu **Status cabang** menghitung Buka/Tutup dari jam buka seed saat render, stok habis per cabang, dan gratis ongkir. Panel dashed **Perbandingan omzet & SLA** (menunggu data nyata), **Peringatan stok** lintas cabang per produk, panel **Tanpa aksi kasir**, dan **Kampanye grup** dengan kode voucher. Mobile satu kolom; desktop grid dua kolom.
- **Sheet cabang & metode (pelanggan):** dibuka dari pemilih cabang di header. Bottom sheet dengan judul **Cabang & metode**, segmented **Antar/Ambil** 36 px, chip kota, dan kartu cabang (alamat, jam, jarak, gratis ongkir) bertanda aktif; hint ongkir atau instruksi ambil di bawah daftar. Memilih cabang menutup sheet dan menampilkan toast; metode yang dipilih langsung tampil sebagai subteks di header. Saat keranjang berisi, sheet menampilkan panel **Cabang terkunci**, kartu cabang lain `disabled`, dan tautan **Kosongkan keranjang & ganti cabang** dengan konfirmasi **Batal / Ya, kosongkan keranjang**.
- **Sheet cabang (admin):** tab kota + daftar kartu cabang (alamat, jam, jarak, gratis ongkir) untuk **Ganti cabang** admin, tanpa segmented dan menegaskan batas cabang.
- **Sheet Kartu Kasir:** kode member `font-mono`, barcode hitam-putih, poin, instruksi ke kasir.

---

## 8. Komponen Kunci

### 8.1 Kartu produk

Foto 1:1 latar `stone-100`; badge diskon kiri atas `promo-600`; meta satuan 10–11 px; nama 11,5 px, maksimal 2 baris dengan tinggi minimum 30 px agar susunan harga sejajar; harga coret `stone-400` di atas harga promo `promo-600` (non-promo `stone-900`); poin `brand-700`; CTA `Tambah` surface `fresh-50` + teks `fresh-700` min 38 px; setelah masuk keranjang menjadi stepper `fresh-50` + border `fresh-200` dengan tombol +/−. Stok habis: disabled `stone-100`, teks alasan.

### 8.2 Kartu flash

Versi kompak shelf 2 kolom mobile / 4 kolom desktop: foto 1:1, label kategori netral di bawah foto, harga coret + harga promo, tombol tambah/stepper. Tanpa poin (poin tampil di kartu besar).

### 8.3 Sheet & modal

Scrim 55% + blur ringan; panel bawah radius 18 px di mobile, terpusat 480 px di desktop; header dengan judul + tutup; isi dapat menggulir; tutup lewat ESC, scrim, atau tombol. Fokus dipindahkan ke panel, dijaga di dalam dialog, lalu dikembalikan setelah ditutup. Tarik handle ke bawah untuk menutup tanpa mengganggu scroll isi.

### 8.4 Toast

`stone-900`, teks putih 12 px, radius 10 px, di atas nav bawah (mobile) / bawah tengah (desktop), `role="status"`, hilang otomatis ±2.8 detik. Penambahan produk menampilkan feedback singkat hanya saat item pertama kali masuk keranjang; stepper memberi feedback visual jumlah.

### 8.5 Empty, loading, error

- Empty: kartu putih + judul tegas + penjelasan + CTA hijau.
- Loading: skeleton `stone-100` pulse meniru bentuk kartu; tanpa spinner.
- Error: teks `promo-600` + pesan spesifik + aksi coba lagi.
- Disabled: `stone-100` + teks `stone-500` + alasan.

---

## 9. Ikon & Gerak

- Ikon hybrid: `@phosphor-icons/react` hanya untuk 5 tab nav bawah (`regular`/`fill`) dan 6 kategori Beranda (`duotone`); sisanya `lucide-react` dengan `strokeWidth={1.75}`. Ukuran 14–26 px. Tanpa emoji.
- Transisi 150–200 ms; sheet slide-up 180 ms; tanpa parallax/confetti. Satu pengecualian: plat pencarian Beranda (`--plate`) dinyalakan oleh gulir lewat rAF tanpa animasi CSS — ease-in 0 → 1 sepanjang 56 px pertama — supaya bar yang naik dari band lalu berhenti sebagai baris atas terasa menyatu dengan jari.
- Hormati `prefers-reduced-motion`.

---

## 10. Aksesibilitas

- Kontras AA: `fresh-600` 5.16:1, `fresh-700` 7.00:1, `promo-600` 5.16:1, `brand-700` 5.02:1, `stone-500` 4.80:1.
- Focus ring 2 px `fresh-700`, offset 2 px.
- Semua tombol ikon punya `aria-label`; sheet `role="dialog"` + `aria-modal`.
- Status tidak hanya dibedakan warna: diskon disertai `-22%`, stok habis disertai label.
- Target sentuh ≥40 px; aksi utama 44–48 px.

---

## 11. Anti-AI-slop

**Dilarang:** emoji, gradient ungu/biru, glassmorphism berlebihan, drop-shadow tebal, glow, badge dekoratif tanpa makna, countdown palsu, angka pembeli fiktif, misi/gamifikasi, ilustrasi pengganti foto produk, teks puitis/jargon.

**Wajib:** border 1 px, netral hangat, foto produk asli, hierarki harga jelas, nominal `tabular-nums`, copy Indonesia singkat dan konkret.

### Do / Don't

| Do                               | Don't                                   |
| :------------------------------- | :-------------------------------------- |
| Hijau untuk aksi utama           | Oranye untuk semua tombol               |
| Harga promo merah + badge persen | Menyembunyikan besaran diskon           |
| Border tipis & bayangan halus    | Glassmorphism, glow, gradient dekoratif |
| Foto produk 1:1 latar bersih     | Foto campur rasio / ilustrasi           |
| 5 tab nav di mobile              | Menu tersembunyi tanpa jalan masuk      |
| Kepadatan ala Alfagift           | Whitespace berlebihan ala SaaS          |
| Netral `stone` hangat            | Abu kebiruan `slate`/`zinc`             |
| Bobot maksimum 700               | `font-extrabold` di banyak elemen       |

---

## 12. Pemetaan Implementasi

| Konsep                                               | Implementasi                                                                                                            |
| :--------------------------------------------------- | :---------------------------------------------------------------------------------------------------------------------- |
| Token warna & tipe                                   | `web/src/index.css` (CSS variables `--fresh-*`, `--brand-*`, `--promo-*`, `--stone-*`)                                  |
| Seed cabang/produk/member                            | `web/src/data/seed.ts`                                                                                                  |
| Shell + state (cabang, keranjang, sheet)             | `web/src/App.tsx`                                                                                                       |
| Gerbang masuk + formulir OTP                         | `web/src/components/LoginGate.tsx`, `OtpForm.tsx`, `LoginSheet.tsx`                                                     |
| Gerbang lokasi + pilihan cabang tersimpan            | `web/src/components/LocationGate.tsx`, `web/src/lib/branchPref.ts`                                                      |
| Saran lokasi terdekat (haversine + izin)             | `web/src/lib/geo.ts`, koordinat perkiraan di `web/src/data/seed.ts`                                                     |
| Sinkronisasi keranjang akun                          | `web/src/lib/useAccountCart.ts`, `web/src/lib/api.ts`, `web/src/lib/mapping.ts`                                         |
| Header dan nav                                       | `web/src/components/AppHeader.tsx`, `BottomNav.tsx`, `MemberStrip.tsx`                                                  |
| Keranjang mengambang dan pengalih demo               | `web/src/components/FloatingActions.tsx`, `web/src/components/AccountScreen.tsx`                                        |
| Layar Beranda                                        | `web/src/components/HomeScreen.tsx`                                                                                     |
| Layar Pencarian                                      | `web/src/components/SearchScreen.tsx`                                                                                   |
| Layar Belanja + daftar rutin                         | `web/src/components/BelanjaScreen.tsx`, `web/src/components/RoutineListCard.tsx`, `web/src/components/RoutineSheet.tsx` |
| Layar Promo                                          | `web/src/components/PromoScreen.tsx`                                                                                    |
| Layar Pesanan                                        | `web/src/components/OrdersScreen.tsx`                                                                                   |
| Layar Akun                                           | `web/src/components/AccountScreen.tsx`                                                                                  |
| Sheet alamat tersimpan                               | `web/src/components/sheets/AddressSheet.tsx`                                                                            |
| Layar Checkout                                       | `web/src/components/CheckoutScreen.tsx`                                                                                 |
| Layar Admin cabang                                   | `web/src/components/AdminScreen.tsx`                                                                                    |
| Layar Owner HQ                                       | `web/src/components/OwnerScreen.tsx`                                                                                    |
| Mode demo (pengalih, header, sheet peran)            | `web/src/components/AccountScreen.tsx`, `DemoHeader.tsx`, `web/src/components/sheets/RoleSheet.tsx`                    |
| State demo, stok per cabang                          | `web/src/App.tsx`, `web/src/lib/stock.ts`                                                                               |
| Kartu produk & flash                                 | `web/src/components/ProductCard.tsx`, `FlashCard.tsx`                                                                   |
| Sheet cabang, scan, favorit, notifikasi, Kartu Kasir | `web/src/components/sheets/BranchSheet.tsx`, `ScanSheet.tsx`, `FavoriteSheet.tsx`, `NoticeSheet.tsx`, `MemberSheet.tsx` |
| Konsep interaktif (review)                           | `design/concepts/fresh-phase1-concept.html`                                                                             |
| Preview konsep                                       | `design/concepts/previews/*.png`                                                                                        |
| Aset foto & logo PoC                                 | `web/public/images/`                                                                                                    |

Layar berikutnya ditambahkan ke `web/src/components/` satu per satu; jangan membuat layar palsu/pengganti. Setiap perubahan token memperbarui dokumen ini.

---

## 13. Sumber Verifikasi Identitas

- Instagram resmi Fresh Swalayan: <https://www.instagram.com/fresh_swalayan_ig/>
- Ekspansi Jambi → Tangerang: <https://www.instagram.com/p/DaFj1Nfk7Ob/>
- Grand opening Palembang + WhatsApp resmi: <https://www.instagram.com/p/DfEVGNUTVtA/>
- Soft opening Fresh Jatiuwung: <https://www.instagram.com/p/Da2X6AMkyut/>

Untuk produksi, konfirmasi ulang aset dan pedoman brand langsung ke pemilik brand.
