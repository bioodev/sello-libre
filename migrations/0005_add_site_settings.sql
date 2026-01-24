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
  'Pueblo Nuevo Netlabel',
  'https://pueblonuevo.cl',
  'Música libre para mentes abiertas',
  'Pueblo Nuevo es un netlabel chileno dedicado a la distribución gratuita de música experimental y electrónica bajo licencias Creative Commons. Desde 2005, hemos publicado más de 50 releases de artistas emergentes de Chile y Latinoamérica, promoviendo la cultura libre y la colaboración musical.',
  'Fundado en 2005 en Concepción, Chile, Pueblo Nuevo nació como una plataforma para distribuir música experimental y electrónica de manera gratuita. Lo que comenzó como un pequeño proyecto de amigos pronto se convirtió en uno de los netlabels más influyentes de América Latina. Con más de 50 releases y cientos de tracks, hemos ayudado a lanzar las carreras de numerosos artistas que hoy son referentes en la escena electrónica chilena. Nuestro catálogo abarca desde música experimental y glitch hasta dub, techno y ambient, siempre con un enfoque en la innovación y la libertad creativa.',
  'Pueblo Nuevo Netlabel - Música Experimental y Electrónica Gratis',
  'Pueblo Nuevo Netlabel: descarga gratuita música experimental, electrónica, glitch, dub, techno bajo Creative Commons. Más de 50 releases de artistas chilenos y latinoamericanos.',
  'netlabel, música experimental, electrónica, glitch, dub, techno, Creative Commons, música gratis, música chilena, free download, Biobío, Concepción',
  '© 2025 Pueblo Nuevo Netlabel. Música libre bajo Creative Commons.'
);

CREATE INDEX IF NOT EXISTS `idx_site_settings_updated` ON `site_settings`(`updated_at`);
