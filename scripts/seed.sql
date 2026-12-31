-- Datos de ejemplo para desarrollo local (artistas y lanzamientos ficticios).
-- Requiere las migraciones aplicadas antes (npm run db:migrate).
-- Uso: npm run db:seed
--
-- El usuario administrador no se crea aquí: se crea con POST /api/admin/init
-- (solo funciona mientras la tabla users está vacía).

-- Artistas
INSERT INTO artists (slug, name, bio_markdown, image_url) VALUES ('marea-baja', 'Marea Baja', '**Marea Baja** es un proyecto ficticio de ambient y grabaciones de campo.', NULL);
INSERT INTO artists (slug, name, bio_markdown, image_url) VALUES ('satelites-mudos', 'Satélites Mudos', '**Satélites Mudos** es un dúo ficticio de electrónica minimalista.', NULL);
INSERT INTO artists (slug, name, bio_markdown, image_url) VALUES ('niebla-fm', 'Niebla FM', '**Niebla FM** es un proyecto ficticio de collage sonoro y radio.', NULL);

-- Lanzamientos (publicados, con licencia Creative Commons)
INSERT INTO releases (slug, catalog_number, title, cover_url, release_date, type, license_url, status) VALUES ('orilla', 'SL001', 'Orilla', '/demo/sl001.svg', 1704067200, 'album', 'https://creativecommons.org/licenses/by-sa/4.0/', 'published');
INSERT INTO releases (slug, catalog_number, title, cover_url, release_date, type, license_url, status) VALUES ('orbita-baja', 'SL002', 'Órbita baja', '/demo/sl002.svg', 1701388800, 'ep', 'https://creativecommons.org/licenses/by-nc-sa/4.0/', 'published');
INSERT INTO releases (slug, catalog_number, title, cover_url, release_date, type, license_url, status) VALUES ('frecuencia-perdida', 'SL003', 'Frecuencia perdida', '/demo/sl003.svg', 1669766400, 'single', 'https://creativecommons.org/licenses/by/4.0/', 'published');

-- Marea Baja: 1, Satélites Mudos: 2, Niebla FM: 3
-- Orilla (1), Órbita baja (2), Frecuencia perdida (3)
INSERT INTO release_artists (release_id, artist_id, role) VALUES (1, 1, 'primary');
INSERT INTO release_artists (release_id, artist_id, role) VALUES (2, 2, 'primary');
INSERT INTO release_artists (release_id, artist_id, role) VALUES (3, 3, 'primary');

-- Pistas (las claves de R2 son de ejemplo: los archivos no existen)
INSERT INTO tracks (release_id, track_number, title, file_key_r2, duration) VALUES (1, 1, 'Bajamar', 'tracks/demo1.mp3', 307);
INSERT INTO tracks (release_id, track_number, title, file_key_r2, duration) VALUES (1, 2, 'Arena húmeda', 'tracks/demo2.mp3', 285);
INSERT INTO tracks (release_id, track_number, title, file_key_r2, duration) VALUES (1, 3, 'Faro', 'tracks/demo3.mp3', 263);
INSERT INTO tracks (release_id, track_number, title, file_key_r2, duration) VALUES (2, 1, 'Perigeo', 'tracks/demo4.mp3', 298);
INSERT INTO tracks (release_id, track_number, title, file_key_r2, duration) VALUES (2, 2, 'Señal débil', 'tracks/demo5.mp3', 274);
INSERT INTO tracks (release_id, track_number, title, file_key_r2, duration) VALUES (3, 1, 'Dial', 'tracks/demo6.mp3', 236);

-- Identidad y atribución del catálogo de ejemplo (la fila base la crea la migración 0005).
-- Requiere la migración 0010 (columnas catalog_attribution*).
UPDATE site_settings SET
  site_name = 'Sello Libre',
  catalog_attribution = 'Catálogo de ejemplo: lanzamientos de Pueblo Nuevo netlabel publicados en archive.org bajo licencias Creative Commons.',
  catalog_attribution_url = 'https://archive.org/';
