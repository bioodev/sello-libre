-- Migration: 0004_add_artist_user_system
-- Add artist user system for artist-owned releases

-- Add artistId to releases
ALTER TABLE `releases` ADD COLUMN `artist_id` INTEGER REFERENCES `artists`(`id`);

-- Add artistId to users and update role enum
CREATE TABLE IF NOT EXISTS `users_new` (
  `id` INTEGER PRIMARY KEY AUTOINCREMENT,
  `email` TEXT NOT NULL UNIQUE,
  `password_hash` TEXT NOT NULL,
  `role` TEXT NOT NULL DEFAULT 'artist',
  `artist_id` INTEGER REFERENCES `artists`(`id`),
  `created_at` INTEGER DEFAULT (strftime('%s', 'now'))
);

-- Copy existing data
INSERT INTO `users_new` (id, email, password_hash, role, created_at)
SELECT id, email, password_hash,
  CASE
    WHEN role = 'editor' THEN 'artist'
    ELSE role
  END as role,
  created_at
FROM `users`;

-- Drop old table and rename
DROP TABLE `users`;
ALTER TABLE `users_new` RENAME TO `users`;

-- Recreate indexes
CREATE UNIQUE INDEX IF NOT EXISTS `idx_users_email` ON `users`(`email`);
CREATE INDEX IF NOT EXISTS `idx_users_artist_id` ON `users`(`artist_id`);
