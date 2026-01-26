-- Seed data for netlabel database
-- Run with: wrangler d1 execute netlabel-db --local --file=migrations/seed.sql
-- Or production: wrangler d1 execute netlabel-db --remote --file=migrations/seed.sql

-- NOTE: Admin user should be created via POST /api/admin/init endpoint
-- This ensures proper password hashing
-- The init endpoint creates: admin@netlabel.com / admin123

-- Create artists
INSERT INTO artists (slug, name, bio_markdown, image_url) VALUES ('floating-points', 'Floating Points', '**Floating Points** is the solo project of Sam Shepherd.', NULL);
INSERT INTO artists (slug, name, bio_markdown, image_url) VALUES ('bonobo', 'Bonobo', '**Bonobo** is British electronic musician Simon Green.', NULL);
INSERT INTO artists (slug, name, bio_markdown, image_url) VALUES ('little-dragon', 'Little Dragon', '**Little Dragon** is a Swedish electronic music band.', NULL);

-- Create releases
INSERT INTO releases (slug, catalog_number, title, cover_url, release_date, type) VALUES ('crush', 'NT001', 'Crush', NULL, 1704067200, 'album');
INSERT INTO releases (slug, catalog_number, title, cover_url, release_date, type) VALUES ('migration', 'NT002', 'Migration', NULL, 1701388800, 'album');
INSERT INTO releases (slug, catalog_number, title, cover_url, release_date, type) VALUES ('season-high', 'NT003', 'Season High', NULL, 1669766400, 'album');

-- Get artist IDs (for reference)
-- Floating Points: 1, Bonobo: 2, Little Dragon: 3
-- Releases: Crush (1), Migration (2), Season High (3)

-- Link artists to releases
INSERT INTO release_artists (release_id, artist_id, role) VALUES (1, 1, 'primary');
INSERT INTO release_artists (release_id, artist_id, role) VALUES (2, 2, 'primary');
INSERT INTO release_artists (release_id, artist_id, role) VALUES (3, 3, 'primary');

-- Create tracks for Crush (release_id = 1)
INSERT INTO tracks (release_id, track_number, title, file_key_r2, duration) VALUES (1, 1, 'LesAlpx', 'tracks/demo1.mp3', 307);
INSERT INTO tracks (release_id, track_number, title, file_key_r2, duration) VALUES (1, 2, 'Silhouettes', 'tracks/demo2.mp3', 285);
INSERT INTO tracks (release_id, track_number, title, file_key_r2, duration) VALUES (1, 3, 'Ratio', 'tracks/demo3.mp3', 263);

-- Create tracks for Migration (release_id = 2)
INSERT INTO tracks (release_id, track_number, title, file_key_r2, duration) VALUES (2, 1, 'Migration', 'tracks/demo4.mp3', 298);
INSERT INTO tracks (release_id, track_number, title, file_key_r2, duration) VALUES (2, 2, 'Second Sun', 'tracks/demo5.mp3', 274);

-- Create tracks for Season High (release_id = 3)
INSERT INTO tracks (release_id, track_number, title, file_key_r2, duration) VALUES (3, 1, 'Celebrate', 'tracks/demo6.mp3', 236);
INSERT INTO tracks (release_id, track_number, title, file_key_r2, duration) VALUES (3, 2, 'Sweet', 'tracks/demo7.mp3', 251);
