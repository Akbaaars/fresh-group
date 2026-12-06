-- Pengaturan etalase terpusat untuk CMS HQ (mis. teks ticker pengumuman beranda).

CREATE TABLE IF NOT EXISTS storefront_settings (
  key VARCHAR(64) PRIMARY KEY,
  value TEXT NOT NULL DEFAULT '',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO storefront_settings (key, value)
VALUES (
  'ticker_text',
  'Gratis ongkir sesuai minimum cabang aktif · Tukar Fresh Poin langsung di kasir & aplikasi · Promo Harga Spesial diperbarui setiap hari'
)
ON CONFLICT (key) DO NOTHING;
