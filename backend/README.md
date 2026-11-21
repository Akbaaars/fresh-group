# backend/ — API & Integrasi (Fase 2)

Belum ada kode di folder ini. Direktori dibuat sekarang agar struktur repo mengikuti target monorepo; implementasi dimulai saat Fase 2 ([docs/06](../docs/06_development_roadmap.md)).

## Target

- Node.js 22 LTS + NestJS + TypeScript, validasi Zod.
- PostgreSQL 16 (9 tabel inti) + Redis 7 (`docker-compose.yml` di root).
- REST `/v1`: auth WhatsApp OTP, branches, catalog, orders (idempoten), loyalty, analytics.
- Guard RBAC + isolasi `branch_id`.
- Adapter POS: `StandaloneDashboardAdapter` (Fase 2) → `CustomPosRestAdapter`/staging (Fase 3).
- Worker BullMQ untuk notifikasi WhatsApp dan sinkronisasi stok.

Kontrak dan skema detail ada di [docs/03](../docs/03_architecture_and_custom_pos.md) dan [docs/04](../docs/04_database_and_api_spec.md). Jangan membuat modul atau endpoint tiruan sebelum fasenya.
