-- Create site_settings table for netlabel branding and SEO
CREATE TABLE IF NOT EXISTS `site_settings` (
  `id` INTEGER PRIMARY KEY AUTOINCREMENT,
  `site_name` TEXT NOT NULL DEFAULT 'Netlabel',
  `site_url` TEXT NOT NULL DEFAULT 'https://localhost:8788',
  `logo_url` TEXT,
  `favicon_url` TEXT,
  `slogan` TEXT,
  `description` TEXT,
  `story` TEXT,
  `meta_title` TEXT,
  `meta_description` TEXT,
  `meta_keywords` TEXT,
  `soundcloud_url` TEXT,
  `bandcamp_url` TEXT,
  `instagram_url` TEXT,
  `twitter_url` TEXT,
  `youtube_url` TEXT,
  `spotify_url` TEXT,
  `contact_email` TEXT,
  `discord_url` TEXT,
  `telegram_url` TEXT,
  `footer_text` TEXT,
  `updated_at` INTEGER DEFAULT (strftime('%s', 'now'))
);

-- Insert default settings
INSERT INTO `site_settings` (
  `site_name`,
  `site_url`,
  `slogan`,
  `description`,
  `story`,
  `meta_title`,
  `meta_description`,
  `meta_keywords`,
  `footer_text`
) VALUES (
  'Sello Libre',
  'http://localhost:8788',
  'Música libre para mentes abiertas',
  'Sello independiente dedicado a publicar música bajo licencias Creative Commons. Edita este texto desde /admin/settings.',
  'Escribe aquí la historia del sello desde /admin/settings.',
  'Sello Libre - Música libre y Creative Commons',
  'Catálogo de lanzamientos y artistas publicados bajo licencias Creative Commons.',
  'netlabel, música libre, Creative Commons, música experimental, electrónica',
  'Música libre bajo Creative Commons.'
);

CREATE INDEX IF NOT EXISTS `idx_site_settings_updated` ON `site_settings`(`updated_at`);
