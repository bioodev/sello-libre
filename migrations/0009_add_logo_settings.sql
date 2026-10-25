-- Migration 0009: Add logo display settings to site_settings
-- Allows hiding site title/description when using a custom logo
ALTER TABLE site_settings ADD COLUMN hide_site_title INTEGER DEFAULT 0;
ALTER TABLE site_settings ADD COLUMN hide_site_description INTEGER DEFAULT 0;
