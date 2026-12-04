-- Tambah kolom hash kata sandi untuk autentikasi Nomor WhatsApp + Password.
ALTER TABLE users
  ADD COLUMN IF NOT EXISTS password_hash TEXT;
