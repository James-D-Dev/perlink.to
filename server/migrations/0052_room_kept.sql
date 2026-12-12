-- The 3D room needs a paid plan from now on. Sites already opening in 3D
-- (live, or in the draft) keep it whatever the plan: roomKept
ALTER TABLE bio_pages ADD COLUMN room_kept_at TEXT;
UPDATE bio_pages SET room_kept_at = CURRENT_TIMESTAMP
WHERE json_extract(theme_config, '$.pageMode') = '3d'
   OR json_extract(draft, '$.themeConfig.pageMode') = '3d';
