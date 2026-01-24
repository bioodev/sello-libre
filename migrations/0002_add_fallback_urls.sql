-- Migration: 0002_add_fallback_urls
-- Add fallback URL support for dual audio sources (R2 primary, archive.org fallback)

-- Add description and licenseUrl to releases
ALTER TABLE `releases` ADD COLUMN `description` TEXT;
ALTER TABLE `releases` ADD COLUMN `license_url` TEXT;

-- Make fileKeyR2 nullable (for tracks that only have fallback URL)
-- SQLite doesn't support ALTER COLUMN directly, so we need to recreate
CREATE TABLE IF NOT EXISTS `tracks_new` (
  `id` INTEGER PRIMARY KEY AUTOINCREMENT,
  `release_id` INTEGER NOT NULL REFERENCES `releases`(`id`) ON DELETE CASCADE,
  `track_number` INTEGER NOT NULL,
  `title` TEXT NOT NULL,
  `file_key_r2` TEXT,
  `fallback_url` TEXT,
  `duration` INTEGER,
  `isrc` TEXT,
  `waveform_url` TEXT,
  `created_at` INTEGER DEFAULT (strftime('%s', 'now'))
);

-- Copy existing data
INSERT INTO `tracks_new` (id, release_id, track_number, title, file_key_r2, duration, isrc, waveform_url, created_at)
SELECT id, release_id, track_number, title, file_key_r2, duration, isrc, waveform_url, created_at FROM `tracks`;

-- Drop old table and rename new one
DROP TABLE `tracks`;
ALTER TABLE `tracks_new` RENAME TO `tracks`;

-- Recreate indexes
CREATE INDEX IF NOT EXISTS `idx_tracks_release` ON `tracks`(`release_id`, `track_number`);
CREATE UNIQUE INDEX IF NOT EXISTS `idx_tracks_unique` ON `tracks`(`release_id`, `track_number`);
