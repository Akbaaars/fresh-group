---
name: fresh-group-roles-demo
description: Pemisahan 3 peran Fresh Group, isolasi branch_id, dan seed demo resmi. Gunakan saat membangun alur customer, admin cabang, owner, atau data simulasi pitching.
---

# Fresh Group Roles & Demo Data

## 3 Peran

1. **`customer`** — terikat satu `activeBranchId`. Katalog, harga, stok, ongkir, dan promo mengikuti cabang aktif.
   - Lokasi dipilih sebelum katalog lewat gerbang **Pilih lokasi**; saran lokasi terdekat hanya setelah izin browser eksplisit, dan koordinat tidak disimpan/dikirim.
   - Selama keranjang berisi, cabang terkunci (header berganti ikon kunci, cabang lain `disabled`). Pindah cabang hanya lewat **Kosongkan keranjang & ganti cabang** dengan konfirmasi; checkout menampilkan cabang statis.
2. **`branch_admin`** — terisolasi 100% pada `branch_id` miliknya. Pesanan cabang lain tidak boleh muncul.
3. **`owner`** — executive view read-only. Tanpa tombol proses pesanan kasir. Hanya omzet gabungan, perbandingan cabang, SLA, dan peringatan stok kritis.

## Seed Resmi

- Member: Beta Tester — WhatsApp `081274001122` — kode `FGJ-2026-8841` — 12.500 poin.
- Cabang:
  1. `FG-JMB-01` Sentot Ali Basya — Jambi (pusat)
  2. `FG-JMB-02` One Mayang — Jambi
  3. `FG-PLG-01` Ulu — Palembang
  4. `FG-TNG-01` Jatiuwung — Tangerang
- Voucher: `FRESHHEMAT10` (potongan Rp 10.000, min. Rp 50.000) dan `ONGKIRGRATIS`.
- Katalog master berisi 52 SKU dalam tujuh kategori, tersedia pada `web/src/data/product-catalog.ts`; backend seed mencerminkannya. Master tidak memberi barcode, dan stok awal bukan data POS terverifikasi. Jangan jalankan seed terhadap Azure tanpa persetujuan dan verifikasi inventori.

Cabang fiktif lama (mis. Kaliwungu) tidak dipakai. Nilai turunan seperti jarak, ongkir, dan stok adalah estimasi yang wajar, bukan klaim data POS nyata.

## Demo

- Role switcher hanya untuk demo/pitching dan harus jelas terpisah dari alur pelanggan.
- Jangan menampilkan angka omzet atau pesanan yang tidak berasal dari seed/alur nyata.
