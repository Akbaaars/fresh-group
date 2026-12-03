---
name: anti-slop-senior-pro
description: Aturan kualitas kode Fresh Group — zero TODO/stub, strict TypeScript, validasi Zod, verifikasi build dan layar nyata. Gunakan sebelum menyatakan pekerjaan selesai.
---

# Anti-Slop Senior Pro

## Larangan

- Komentar `// TODO`, `// implement later`, fungsi kosong, dan `alert()` palsu.
- `as any`, `@ts-ignore`, `@ts-expect-error`, tipe implisit, dan `{}` sebagai tipe data.
- Komponen interaktif yang tidak mengubah state atau memanggil API nyata.
- Data rekaan yang tidak berasal dari seed resmi: pesanan palsu, countdown buatan, angka omzet karangan.
- Emoji di UI. Gunakan ikon `lucide-react` dengan `strokeWidth={1.75}`.

## Standar

- `strict: true` dan `noUncheckedIndexedAccess: true` di setiap tsconfig.
- Zod untuk semua payload masuk API dan form (saat backend ada). Di PoC, data statis tetap bertipe eksplisit.
- Satu sumber kebenaran per hal: warna di `DESIGN.md`, master katalog UI di `web/src/data/product-catalog.ts` (dipetakan ke model UI oleh `seed.ts`), seed API yang dicerminkan di `backend/src/database/product-catalog.ts`, dan kontrak API di `docs/04`. Pertahankan paritas nama/SKU/kategori dan jangan mengarang barcode atau stok POS.
- Hapus kode mati sebelum menambah abstraksi baru.

## Verifikasi Wajib

```bash
npm run lint:web    # tsc --noEmit
npm run build:web   # vite build
```

- Untuk perubahan UI, buka layar nyata di browser pada 390 px dan 1280 px. Jangan mengandalkan typecheck sebagai bukti fitur benar.
- Laporkan dengan jujur jika ada bagian yang belum diuji.

## Git

- Stage file spesifik; jangan `git add -A` atau `git add .`.
- Jangan pernah mem-commit perubahan milik orang lain yang belum diminta.
- Commit/push hanya saat diminta eksplisit.
