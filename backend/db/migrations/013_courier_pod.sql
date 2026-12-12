-- Tambah kolom foto bukti pengantaran kurir (Proof of Delivery) pada pesanan.
ALTER TABLE orders
  ADD COLUMN IF NOT EXISTS delivery_proof_url TEXT;
