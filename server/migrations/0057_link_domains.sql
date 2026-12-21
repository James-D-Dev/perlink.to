-- Sites that Perlink pages link to, checked once each (server/utils/linkCheck):
-- Cloudflare's category for the domain, words found on the linked page, and
-- Claude's reading when those are unclear. Suspect ones wait for an admin in
-- Superadmin → Content scan, who blocks (adds to the scan's list) or allows.
CREATE TABLE IF NOT EXISTS link_domains (
  domain TEXT PRIMARY KEY,
  -- pending | clean | suspect | blocked | allowed | unreachable
  status TEXT NOT NULL DEFAULT 'pending',
  -- A link to it, and the site it was seen on
  sample_url TEXT,
  sample_site TEXT,
  categories TEXT,
  signals TEXT,
  score INTEGER NOT NULL DEFAULT 0,
  verdict TEXT,
  checked_at TEXT,
  decided_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_link_domains_status ON link_domains(status, created_at);
