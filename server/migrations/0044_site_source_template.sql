-- The template a site was made from (its id in app/data/pageTemplates, e.g.
-- wedding-song-hy), for reports on what people build; null for a blank site
ALTER TABLE bio_pages ADD COLUMN source_template TEXT;
