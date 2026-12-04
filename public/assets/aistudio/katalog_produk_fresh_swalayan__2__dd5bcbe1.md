# Katalog Master Produk & Kategori — Fresh Swalayan (Fresh Group)

Dokumen ini berisi daftar master katalog produk ritel untuk **Fresh Swalayan (Fresh Group)** lengkap dengan pembagian departemen operasional, kategori utama etalase, sub-kategori, merk dan nama produk asli, satuan kemasan, serta referensi harga dan stok awal untuk kebutuhan *seed data* maupun dokumentasi sistem.

## 1. Struktur Departemen & Kategori Utama

Seluruh produk dipisahkan menjadi **3 Departemen Operasional** dan **6 Kategori Utama** untuk memastikan standar tata letak lorong toko, pemisahan penyimpanan (produk *Non-Food* terpisah dari bahan pangan), serta konsistensi tampilan katalog di aplikasi:

| Kode Kategori | Departemen Operasional | Kategori Utama | Label Pendek UI | Jumlah SKU | Sub-Kategori | Aturan Penyimpanan & Penanganan | 
| ----- | ----- | ----- | ----- | ----- | ----- | ----- | 
| `CAT-01` | Dry Food / Groceries | **Sembako & Bahan Pokok** | `Sembako` | 8 | Minyak Goreng, Beras, Gula & Garam, Tepung, Telur | Suhu ruang kering; minyak goreng khusus **1 merk (Vipco)** | 
| `CAT-02` | Dry Food / Groceries | **Makanan & Mi Instan** | `Makanan` | 8 | Mi Instan, Bumbu Masak, Camilan & Biskuit | Suhu ruang kering, rak barang *fast-moving* | 
| `CAT-03` | Dry Food / Groceries | **Susu & Minuman** | `Susu & Minum` | 8 | Susu UHT & Steril, Susu Bubuk, Kopi & Teh, Air Mineral | Suhu ruang kering / rak pendingin (*chiller* opsional) | 
| `CAT-04` | Fresh Food | **Buah Segar** | `Buah Segar` | 6 | Buah Lokal, Buah Impor | Area *Fresh Food* bersuhu sejuk, rotasi FIFO ketat | 
| `CAT-05` | Fresh Food | **Sayuran Segar** | `Sayuran` | 8 | Sayur Daun, Sayur Buah & Umbi, Bumbu Dapur Segar | Area *Fresh Food* lembap/sejuk, dipisah dari bahan kimia | 
| `CAT-06` | Non-Food / FMCG | **Perawatan Diri** | `Perawatan Diri` | 8 | Sabun Mandi Batang, Sabun Mandi Cair, Tisu, Perawatan Gigi & Rambut | **Lorong Non-Food** (wajib terpisah dari bahan makanan) | 
| `CAT-07` | Non-Food / FMCG | **Kebersihan Rumah Tangga** | `Rumah Tangga` | 6 | Deterjen & Pewangi, Pencuci Piring, Pembersih Lantai, Pembasmi Serangga | **Lorong Non-Food** (bahan kimia, wajib terpisah dari makanan) | 

## 2. Daftar Lengkap Produk (52 SKU)

### A. Kategori: Sembako & Bahan Pokok (`CAT-01`)

> **Catatan Khusus:** Sesuai ketentuan operasional katalog, kategori minyak sayur/minyak goreng hanya menggunakan **1 merk tunggal yaitu Vipco**.

| Kode SKU | Sub-Kategori | Merk | Nama Produk Lengkap | Kemasan / Satuan | Harga Beli (Rp) | Harga Jual (Rp) | Stok Awal | 
| ----- | ----- | ----- | ----- | ----- | ----- | ----- | ----- | 
| `FG-SMB-001` | Minyak Goreng | **Vipco** | Vipco Minyak Goreng Sawit Pouch 2 Liter | Pouch 2 Liter | 32.500 | 35.900 | 120 | 
| `FG-SMB-002` | Minyak Goreng | **Vipco** | Vipco Minyak Goreng Sawit Pouch 1 Liter | Pouch 1 Liter | 16.500 | 18.500 | 150 | 
| `FG-SMB-003` | Beras | **Topi Koki** | Topi Koki Beras Setra Ramos 5 Kg | Sak 5 Kg | 68.000 | 74.500 | 85 | 
| `FG-SMB-004` | Beras | **Raja Ultima** | Raja Ultima Beras Pandan Wangi 5 Kg | Sak 5 Kg | 72.000 | 78.900 | 60 | 
| `FG-SMB-005` | Gula & Garam | **Gulaku** | Gulaku Gula Kristal Putih Premium 1 Kg | Pack 1 Kg | 15.800 | 17.500 | 140 | 
| `FG-SMB-006` | Gula & Garam | **Refina** | Refina Garam Meja Beryodium 500 g | Pack 500 g | 5.200 | 6.500 | 95 | 
| `FG-SMB-007` | Tepung | **Segitiga Biru** | Bogasari Segitiga Biru Tepung Terigu 1 Kg | Pack 1 Kg | 11.200 | 12.900 | 110 | 
| `FG-SMB-008` | Telur | **Fresh Farm** | Telur Ayam Negeri Segar Curah 1 Kg | Tray / 1 Kg | 25.500 | 28.500 | 75 | 

### B. Kategori: Makanan & Mi Instan (`CAT-02`)

| Kode SKU | Sub-Kategori | Merk | Nama Produk Lengkap | Kemasan / Satuan | Harga Beli (Rp) | Harga Jual (Rp) | Stok Awal | 
| ----- | ----- | ----- | ----- | ----- | ----- | ----- | ----- | 
| `FG-MKN-001` | Mi Instan | **Indomie** | Indomie Mi Goreng Original 85 g | Bungkus 85 g | 2.750 | 3.200 | 300 | 
| `FG-MKN-002` | Mi Instan | **Indomie** | Indomie Kuah Rasa Soto Mie 70 g | Bungkus 70 g | 2.650 | 3.100 | 260 | 
| `FG-MKN-003` | Mi Instan | **Mie Sedaap** | Mie Sedaap Mi Goreng Original 90 g | Bungkus 90 g | 2.750 | 3.200 | 240 | 
| `FG-MKN-004` | Mi Instan | **Pop Mie** | Pop Mie Kuah Rasa Ayam Cup 75 g | Cup 75 g | 4.600 | 5.500 | 130 | 
| `FG-MKN-005` | Bumbu Masak | **Bango** | Bango Kecap Manis Refill 520 ml | Pouch 520 ml | 20.500 | 23.500 | 90 | 
| `FG-MKN-006` | Bumbu Masak | **ABC** | ABC Sambal Asli Botol 335 ml | Botol 335 ml | 14.200 | 16.500 | 80 | 
| `FG-MKN-007` | Camilan & Biskuit | **Roma** | Roma Malkist Crackers 135 g | Pack 135 g | 6.800 | 8.200 | 100 | 
| `FG-MKN-008` | Camilan & Biskuit | **Chitato** | Chitato Keripik Kentang Rasa Sapi Panggang 68 g | Pack 68 g | 9.500 | 11.500 | 95 | 

### C. Kategori: Susu & Minuman (`CAT-03`)

| Kode SKU | Sub-Kategori | Merk | Nama Produk Lengkap | Kemasan / Satuan | Harga Beli (Rp) | Harga Jual (Rp) | Stok Awal | 
| ----- | ----- | ----- | ----- | ----- | ----- | ----- | ----- | 
| `FG-MNM-001` | Susu UHT & Steril | **Frisian Flag** | Frisian Flag Susu UHT Purefarm Full Cream 946 ml | Kotak 946 ml | 16.500 | 18.900 | 85 | 
| `FG-MNM-002` | Susu UHT & Steril | **Ultra Milk** | Ultra Milk Susu UHT Rasa Cokelat 250 ml | Kotak 250 ml | 5.800 | 6.900 | 160 | 
| `FG-MNM-003` | Susu UHT & Steril | **Bear Brand** | Nestle Bear Brand Susu Steril Kaleng 189 ml | Kaleng 189 ml | 9.200 | 10.800 | 140 | 
| `FG-MNM-004` | Susu Bubuk | **Dancow** | Nestle Dancow FortiGro Instant Cokelat 400 g | Box 400 g | 38.500 | 43.500 | 55 | 
| `FG-MNM-005` | Susu Kental Manis | **Indomilk** | Indomilk Kental Manis Putih Pouch 545 g | Pouch 545 g | 14.800 | 16.900 | 75 | 
| `FG-MNM-006` | Kopi & Teh | **Kapal Api** | Kapal Api Kopi Bubuk Special 165 g | Pack 165 g | 12.500 | 14.500 | 90 | 
| `FG-MNM-007` | Kopi & Teh | **SariWangi** | SariWangi Teh Asli Celup Isi 25 Kantong | Box 25 Kantong | 6.200 | 7.500 | 110 | 
| `FG-MNM-008` | Air Mineral | **Aqua** | Aqua Air Mineral Botol 600 ml | Botol 600 ml | 3.100 | 4.000 | 220 | 

### D. Kategori: Buah Segar (`CAT-04`)

| Kode SKU | Sub-Kategori | Merk / Varietas | Nama Produk Lengkap | Kemasan / Satuan | Harga Beli (Rp) | Harga Jual (Rp) | Stok Awal | 
| ----- | ----- | ----- | ----- | ----- | ----- | ----- | ----- | 
| `FG-BUH-001` | Buah Lokal | **Sunpride** | Pisang Cavendish Sunpride Sisir (±1 Kg) | Sisir / ±1 Kg | 18.500 | 22.500 | 45 | 
| `FG-BUH-002` | Buah Impor | **Fresh Import** | Apel Fuji Super Wangshan 1 Kg | Pack / 1 Kg | 32.000 | 37.900 | 40 | 
| `FG-BUH-003` | Buah Lokal | **Fresh Local** | Jeruk Medan Manis Pilihan 1 Kg | Pack / 1 Kg | 21.000 | 25.500 | 50 | 
| `FG-BUH-004` | Buah Lokal | **Fresh Local** | Semangka Merah Tanpa Biji Utuh (±3 Kg) | Buah / ±3 Kg | 24.000 | 29.500 | 30 | 
| `FG-BUH-005` | Buah Lokal | **Fresh Local** | Pepaya California Matang Pohon (±1.2 Kg) | Buah / ±1.2 Kg | 10.500 | 13.500 | 35 | 
| `FG-BUH-006` | Buah Impor | **Fresh Import** | Anggur Merah Red Globe Seedless 500 g | Pack 500 g | 24.500 | 29.900 | 28 | 

### E. Kategori: Sayuran Segar (`CAT-05`)

| Kode SKU | Sub-Kategori | Merk / Varietas | Nama Produk Lengkap | Kemasan / Satuan | Harga Beli (Rp) | Harga Jual (Rp) | Stok Awal | 
| ----- | ----- | ----- | ----- | ----- | ----- | ----- | ----- | 
| `FG-SYR-001` | Sayur Daun | **Fresh Farm** | Bayam Hijau Segar Petik 250 g | Ikat / 250 g | 3.200 | 4.500 | 45 | 
| `FG-SYR-002` | Sayur Daun | **Fresh Farm** | Kangkung Akar Segar 250 g | Ikat / 250 g | 3.000 | 4.200 | 50 | 
| `FG-SYR-003` | Sayur Daun | **Fresh Farm** | Sawi Hijau / Caisim Segar 250 g | Ikat / 250 g | 3.500 | 4.800 | 40 | 
| `FG-SYR-004` | Sayur Buah & Umbi | **Fresh Brastagi** | Wortel Brastagi Manis Segar 500 g | Pack 500 g | 7.500 | 9.500 | 55 | 
| `FG-SYR-005` | Sayur Buah & Umbi | **Fresh Farm** | Tomat Merah Segar Pilihan 500 g | Pack 500 g | 6.800 | 8.900 | 60 | 
| `FG-SYR-006` | Sayur Buah & Umbi | **Fresh Dieng** | Kentang Dieng Kuning Ukuran Sedang 1 Kg | Pack 1 Kg | 15.500 | 18.900 | 50 | 
| `FG-SYR-007` | Bumbu Dapur Segar | **Fresh Farm** | Cabai Merah Keriting Segar 250 g | Pack 250 g | 11.000 | 14.500 | 40 | 
| `FG-SYR-008` | Bumbu Dapur Segar | **Fresh Brebes** | Bawang Merah Brebes & Bawang Putih Kating (Paket 500 g) | Pack 500 g | 17.500 | 21.500 | 55 | 

### F. Kategori: Perawatan Diri — Non-Food (`CAT-06`)

| Kode SKU | Sub-Kategori | Merk | Nama Produk Lengkap | Kemasan / Satuan | Harga Beli (Rp) | Harga Jual (Rp) | Stok Awal | 
| ----- | ----- | ----- | ----- | ----- | ----- | ----- | ----- | 
| `FG-PRD-001` | Sabun Mandi Batang | **Lifebuoy** | Lifebuoy Sabun Mandi Batang Total 10 (110 g) | Batang 110 g | 4.100 | 5.200 | 140 | 
| `FG-PRD-002` | Sabun Mandi Batang | **Giv** | Giv Sabun Mandi Batang White Mulberry & Collagen 76 g | Batang 76 g | 3.000 | 3.900 | 130 | 
| `FG-PRD-003` | Sabun Mandi Cair | **Biore** | Biore Guard Sabun Mandi Cair Lively Refresh Refill 400 ml | Pouch 400 ml | 17.800 | 21.500 | 85 | 
| `FG-PRD-004` | Sabun Mandi Cair | **Lux** | Lux Sabun Mandi Cair Soft Rose Refill 400 ml | Pouch 400 ml | 18.200 | 21.900 | 80 | 
| `FG-PRD-005` | Tisu | **Paseo** | Paseo Smart Facial Tissue Soft Pack 250 Sheets (2 Ply) | Pack 250 Sheets | 10.500 | 12.900 | 120 | 
| `FG-PRD-006` | Tisu | **Nice** | Nice Facial Tissue Genuine Soft Pack 180 Sheets (2 Ply) | Pack 180 Sheets | 7.800 | 9.500 | 135 | 
| `FG-PRD-007` | Perawatan Gigi | **Pepsodent** | Pepsodent Pasta Gigi Pencegah Gigi Berlubang 190 g | Tube 190 g | 11.200 | 13.500 | 110 | 
| `FG-PRD-008` | Perawatan Rambut | **Pantene** | Pantene Sampo Anti Ketombe 130 ml | Botol 130 ml | 16.500 | 19.900 | 75 | 

### G. Kategori: Kebersihan Rumah Tangga — Non-Food (`CAT-07`)

| Kode SKU | Sub-Kategori | Merk | Nama Produk Lengkap | Kemasan / Satuan | Harga Beli (Rp) | Harga Jual (Rp) | Stok Awal | 
| ----- | ----- | ----- | ----- | ----- | ----- | ----- | ----- | 
| `FG-RMT-001` | Deterjen & Pewangi | **Rinso** | Rinso Anti Noda Classic Fresh Deterjen Bubuk 770 g | Pack 770 g | 18.500 | 21.900 | 90 | 
| `FG-RMT-002` | Deterjen & Pewangi | **Daia** | Daia Deterjen Bubuk Bunga 800 g | Pack 800 g | 14.800 | 17.500 | 95 | 
| `FG-RMT-003` | Deterjen & Pewangi | **Molto** | Molto Pelembut & Pewangi Pakaian All-in-1 Blue 650 ml | Pouch 650 ml | 15.200 | 18.500 | 80 | 
| `FG-RMT-004` | Pencuci Piring | **Sunlight** | Sunlight Sabun Cuci Piring Jeruk Nipis Refill 650 ml | Pouch 650 ml | 11.800 | 14.200 | 125 | 
| `FG-RMT-005` | Pembersih Lantai | **Wipol** | Wipol Karbol Cemara Pembersih Lantai Refill 750 ml | Pouch 750 ml | 13.500 | 16.200 | 85 | 
| `FG-RMT-006` | Pembasmi Serangga | **Baygon** | Baygon Aerosol Anti Nyamuk & Kecoa Flower Garden 600 ml | Kaleng 600 ml | 33.500 | 38.900 | 50 | 

## 3. Aturan Bisnis & Integrasi Data untuk AI Agent

1. **Aturan Merk Tunggal Minyak Goreng:** Pada kategori `Sembako & Bahan Pokok` (`CAT-01`), sub-kategori *Minyak Goreng* dikunci hanya untuk merk **Vipco** (`FG-SMB-001` dan `FG-SMB-002`). Jangan menambahkan merk minyak goreng lain tanpa persetujuan eksplisit.

2. **Pemetaan ke Label UI Pendek:** Gunakan kolom `Label Pendek UI` (maksimal 2 kata) saat merender *chip* kategori atau pita label pada kartu produk di layar mobile (`390px`) agar tinggi kartu tetap seragam.

3. **Pemisahan Keranjang / Pengemasan (Non-Food vs Food):** Item dengan departemen `Non-Food / FMCG` (`CAT-06` dan `CAT-07`) wajib ditandai secara terpisah pada alur penyiapan barang toko (*picker checklist*) agar tidak dikemas dalam satu kantong yang sama dengan `Fresh Food` (`CAT-04` dan `CAT-05`) maupun `Dry Food` (`CAT-01` s.d. `CAT-03`).