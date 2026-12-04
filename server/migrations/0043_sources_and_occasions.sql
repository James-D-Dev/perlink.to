-- Where a person first came from (the pl_src cookie, set on their first visit
-- and saved on their first signed-in request after signing up): a site they
-- saw or its "Made with Perlink" badge, an affiliate, an email, a search
-- engine, another website or nothing (direct)
ALTER TABLE profiles ADD COLUMN signup_source TEXT;
ALTER TABLE profiles ADD COLUMN signup_medium TEXT;
ALTER TABLE profiles ADD COLUMN signup_campaign TEXT;

-- The day a site is made for (a birthday, an anniversary…), as MM-DD, so its
-- owner is reminded two weeks before it comes round again; the year that
-- reminder last went out
ALTER TABLE bio_pages ADD COLUMN occasion_kind TEXT;
ALTER TABLE bio_pages ADD COLUMN occasion_date TEXT;
ALTER TABLE bio_pages ADD COLUMN occasion_reminded_year INTEGER;
