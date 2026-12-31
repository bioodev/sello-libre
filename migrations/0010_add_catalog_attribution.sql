-- Migration 0010: atribución del catálogo (fuente de los lanzamientos mostrados)
-- Ambas columnas son opcionales; si están vacías no se muestra nada en el sitio.
ALTER TABLE site_settings ADD COLUMN catalog_attribution TEXT;
ALTER TABLE site_settings ADD COLUMN catalog_attribution_url TEXT;
