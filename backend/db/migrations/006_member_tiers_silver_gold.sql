-- Standarisasi level keanggotaan menjadi 2 tingkat resmi: SILVER dan GOLD.

UPDATE users
SET tier = CASE
  WHEN UPPER(tier) LIKE '%GOLD%' THEN 'GOLD'
  ELSE 'SILVER'
END;

ALTER TABLE users
  ALTER COLUMN tier SET DEFAULT 'SILVER';

ALTER TABLE users
  DROP CONSTRAINT IF EXISTS users_tier_check;

ALTER TABLE users
  ADD CONSTRAINT users_tier_check CHECK (tier IN ('SILVER', 'GOLD'));
