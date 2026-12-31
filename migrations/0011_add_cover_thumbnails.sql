-- Miniaturas propias de portadas (WebP en R2, generadas con scripts/generate-cover-thumbs.mjs)
ALTER TABLE releases ADD COLUMN cover_thumb_url TEXT;   -- 400 px
ALTER TABLE releases ADD COLUMN cover_medium_url TEXT;  -- 800 px
