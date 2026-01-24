-- Migration: 0001_initial_schema
-- Created at: 2025-01-14

-- Artists table
CREATE TABLE IF NOT EXISTS `artists` (
  `id` INTEGER PRIMARY KEY AUTOINCREMENT,
  `slug` TEXT NOT NULL UNIQUE,
  `name` TEXT NOT NULL,
  `bio_markdown` TEXT,
  `image_url` TEXT,
  `created_at` INTEGER DEFAULT (strftime('%s', 'now')),
  `updated_at` INTEGER DEFAULT (strftime('%s', 'now')),
  `deleted_at` INTEGER
);

-- Releases table
CREATE TABLE IF NOT EXISTS `releases` (
  `id` INTEGER PRIMARY KEY AUTOINCREMENT,
  `slug` TEXT NOT NULL UNIQUE,
  `catalog_number` TEXT NOT NULL UNIQUE,
  `title` TEXT NOT NULL,
  `cover_url` TEXT,
  `release_date` INTEGER,
  `type` TEXT CHECK(`type` IN ('album', 'ep', 'single')),
  `created_at` INTEGER DEFAULT (strftime('%s', 'now')),
  `updated_at` INTEGER DEFAULT (strftime('%s', 'now')),
  `deleted_at` INTEGER
);

-- Release-Artists junction table
CREATE TABLE IF NOT EXISTS `release_artists` (
  `release_id` INTEGER NOT NULL REFERENCES `releases`(`id`) ON DELETE CASCADE,
  `artist_id` INTEGER NOT NULL REFERENCES `artists`(`id`) ON DELETE CASCADE,
  `role` TEXT CHECK(`role` IN ('primary', 'remixer', 'featured')) DEFAULT 'primary',
  PRIMARY KEY (`release_id`, `artist_id`)
);

-- Tracks table
CREATE TABLE IF NOT EXISTS `tracks` (
  `id` INTEGER PRIMARY KEY AUTOINCREMENT,
  `release_id` INTEGER NOT NULL REFERENCES `releases`(`id`) ON DELETE CASCADE,
  `track_number` INTEGER NOT NULL,
  `title` TEXT NOT NULL,
  `file_key_r2` TEXT NOT NULL,
  `duration` INTEGER,
  `isrc` TEXT,
  `waveform_url` TEXT,
  `created_at` INTEGER DEFAULT (strftime('%s', 'now'))
);

-- Users table
CREATE TABLE IF NOT EXISTS `users` (
  `id` INTEGER PRIMARY KEY AUTOINCREMENT,
  `email` TEXT NOT NULL UNIQUE,
  `password_hash` TEXT NOT NULL,
  `role` TEXT CHECK(`role` IN ('admin', 'editor')) DEFAULT 'admin',
  `created_at` INTEGER DEFAULT (strftime('%s', 'now'))
);

-- Sessions table for Better Auth
CREATE TABLE IF NOT EXISTS `sessions` (
  `id` TEXT PRIMARY KEY,
  `user_id` INTEGER NOT NULL REFERENCES `users`(`id`) ON DELETE CASCADE,
  `expires_at` INTEGER NOT NULL,
  `created_at` INTEGER DEFAULT (strftime('%s', 'now'))
);

-- Indexes
CREATE INDEX IF NOT EXISTS `idx_artists_slug` ON `artists`(`slug`);
CREATE INDEX IF NOT EXISTS `idx_releases_date` ON `releases`(`release_date` DESC);
CREATE INDEX IF NOT EXISTS `idx_tracks_release` ON `tracks`(`release_id`, `track_number`);
CREATE UNIQUE INDEX IF NOT EXISTS `idx_tracks_unique` ON `tracks`(`release_id`, `track_number`);
CREATE INDEX IF NOT EXISTS `idx_sessions_expires` ON `sessions`(`expires_at`);
