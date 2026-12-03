# mobile/ — Aplikasi Native (Fase 4)

Belum ada kode di folder ini. Fase 4 ([docs/06](../docs/06_development_roadmap.md)) membungkus antarmuka pelanggan yang sudah stabil menjadi aplikasi Android/iOS.

## Target

- React Native + Expo Router, terhubung ke REST `/v1` yang sama.
- Kamera native untuk scan barcode di lorong toko.
- Push notification (FCM/APNs) untuk status pesanan dan promo.
- Cache kartu member untuk mode offline terbatas.

Native app nantinya memakai kontrak katalog API yang sama, bukan menyalin seed UI web. Endpoint katalog belum tersedia. Master saat ini berisi 52 SKU dalam tujuh kategori, tanpa barcode; jangan mengarang barcode atau menggunakan stok awal sebagai inventori POS.

Selama PoC, semua pekerjaan UI dilakukan di [web/](../web/).
