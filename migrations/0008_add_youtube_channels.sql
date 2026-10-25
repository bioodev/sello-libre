-- Migration 0008: Add YouTube channel ID to artists table
-- This allows storing YouTube channel IDs for individual artists
ALTER TABLE artists ADD COLUMN youtube_channel_id TEXT;
