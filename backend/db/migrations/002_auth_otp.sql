-- OTP pelanggan disimpan di PostgreSQL selama Redis belum tersedia.
-- Kode disimpan sebagai hash HMAC, bukan teks polos.

CREATE TABLE otp_challenges (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  phone_number VARCHAR(20) NOT NULL,
  code_hash CHAR(64) NOT NULL,
  request_ip VARCHAR(64) NOT NULL,
  attempts SMALLINT NOT NULL DEFAULT 0 CHECK (attempts >= 0),
  expires_at TIMESTAMPTZ NOT NULL,
  consumed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX otp_challenges_phone_created_idx ON otp_challenges (phone_number, created_at DESC);
CREATE INDEX otp_challenges_ip_created_idx ON otp_challenges (request_ip, created_at DESC);
