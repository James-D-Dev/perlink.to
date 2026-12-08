-- When someone turned off Perlink's tips and offers (the unsubscribe link in
-- those emails). NULL = they still get them. Account and order emails are
-- not affected.
ALTER TABLE profiles ADD COLUMN marketing_opt_out_at TEXT;
