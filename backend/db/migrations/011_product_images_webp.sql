-- Migrasi path foto produk dan banner seed dari .png ke format .webp (kodeproduk.webp).

UPDATE products
SET image_url = regexp_replace(image_url, '\.(png|jpe?g)$', '.webp', 'i')
WHERE image_url ~* '^/images/products/[^/]+\.(png|jpe?g)$';

UPDATE products
SET image_url = '/images/products/' || upper(sku) || '.webp'
WHERE sku ~* '^FG-(SMB|MKN|MNM|BUH|SYR|PRD|RMT)-[0-9]{3}$'
  AND (length(btrim(image_url)) = 0 OR image_url = '/images/product-placeholder.svg');

DO $$
BEGIN
  IF to_regclass('public.hero_banners') IS NOT NULL THEN
    UPDATE hero_banners
    SET image_url = regexp_replace(image_url, '\.(png|jpe?g)$', '.webp', 'i')
    WHERE image_url ~* '^/images/products/[^/]+\.(png|jpe?g)$';
  END IF;
END $$;
