-- Migration: 0003_add_release_status
-- Add status field to releases for draft/published/hidden workflow

-- Add status column with default value 'draft'
ALTER TABLE `releases` ADD COLUMN `status` TEXT DEFAULT 'draft';

-- Create index for faster status filtering
CREATE INDEX IF NOT EXISTS `idx_releases_status` ON `releases`(`status`);

-- Update existing releases to 'published' if they exist
-- This assumes existing data should be visible
UPDATE `releases` SET `status` = 'published' WHERE `status` IS NULL;
