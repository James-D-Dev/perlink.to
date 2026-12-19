-- When the account was last used (signed in, opening the app); written at most
-- every 10 minutes per account, for Superadmin → Users
ALTER TABLE profiles ADD COLUMN last_active_at TEXT;
