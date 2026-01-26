-- Add description_markdown column to releases table
-- This allows markdown formatting for release descriptions
-- Note: If this migration has already been applied manually, it will fail
-- In that case, manually mark as applied in _cf_KV table or recreate the migration
ALTER TABLE `releases` ADD COLUMN `description_markdown` TEXT;
