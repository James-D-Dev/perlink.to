-- When the owner said yes to listing the site on perlink.to/showcase (in its
-- settings). NULL = not listed, the default: no site is shown without a yes.
-- Only published, open sites appear there (server/api/showcase.get.ts).
ALTER TABLE bio_pages ADD COLUMN showcase_opt_in_at TEXT;
