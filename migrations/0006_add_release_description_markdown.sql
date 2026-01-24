-- Add description_markdown column to releases table
-- This allows markdown formatting for release descriptions
ALTER TABLE `releases` ADD COLUMN `description_markdown` TEXT;
