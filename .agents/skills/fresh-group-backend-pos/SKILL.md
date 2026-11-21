---
name: fresh-group-backend-pos
description: Target backend produksi Fresh Group — PostgreSQL 9 tabel, REST /v1, isolasi cabang, adapter Custom POS, dan WhatsApp. Gunakan hanya saat Fase 2 dimulai; bukan untuk PoC UI.
---

# Fresh Group Backend & Custom POS

Target produksi, **belum diimplementasikan**. Detail kontrak ada di `docs/03` dan `docs/04`.

## Prinsip

- Node.js + TypeScript, validasi Zod di setiap batas API.
- PostgreSQL 16 dengan 9 tabel inti; Redis 7 untuk rate limit OTP, idempotency key, dan cache stok.
- REST `/v1` dengan JWT + RBAC: `customer`, `branch_admin`, `owner`.
- Isolasi cabang ketat: setiap query admin difilter `branch_id` lewat `BranchIsolationGuard`.
- Checkout atomik dengan header `Idempotency-Key`. Harga, ongkir, voucher, dan poin dihitung ulang di server.
- Tidak mengganggu Custom POS internal Fresh Group. Integrasi lewat `IPosAdapter`:
  - Fase 2: `StandaloneDashboardAdapter` (dashboard mandiri, tanpa sentuh POS).
  - Fase 3: `CustomPosRestAdapter` (REST/webhook) atau staging table, sesuai kesepakatan tim IT Fresh Group.
- WhatsApp lewat `IWhatsAppAdapter` bertahap: simulasi → gateway lokal → Meta Cloud API.

## Larangan

- Jangan membuat scaffold `backend/`, `web/`, `mobile/`, Prisma, atau docker-compose sebelum Fase 2 dimulai.
- Jangan mengubah penamaan adapter/endpoint tanpa memperbarui `docs/03` dan `docs/04`.
- Jangan menaruh skema SQL di prompt pembuatan UI.
