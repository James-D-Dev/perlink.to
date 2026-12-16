-- The weekly content scan (server/utils/contentScan.ts): a live site or blog
-- post that links to a blocked domain or uses a blocked phrase gets a flag,
-- its owner an email, and 2 days to fix it before it is hidden.
CREATE TABLE IF NOT EXISTS content_flags (
  id TEXT PRIMARY KEY,
  bio_page_id TEXT NOT NULL,
  -- NULL: the site's own page; else one of its blog posts
  post_id TEXT,
  user_id TEXT NOT NULL,
  -- JSON array of what matched, e.g. ["domain:example.com", "keyword:..."]
  matches TEXT NOT NULL,
  -- open (owner told, waiting) | resolved (fixed) | hidden (taken down at the deadline) | dismissed (admin: not a problem) | restored (admin put it back)
  status TEXT NOT NULL DEFAULT 'open',
  -- The matching row in reports, so the superadmin sees it there
  report_id TEXT,
  notified_at TEXT,
  deadline_at TEXT NOT NULL,
  hidden_at TEXT,
  resolved_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (bio_page_id) REFERENCES bio_pages(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_content_flags_status ON content_flags(status, deadline_at);
CREATE INDEX IF NOT EXISTS idx_content_flags_item ON content_flags(bio_page_id, post_id, status);
CREATE INDEX IF NOT EXISTS idx_content_flags_report ON content_flags(report_id);

-- A post hidden by the scan: unpublished, and its owner can't publish it again until an admin restores it
ALTER TABLE posts ADD COLUMN removed_at TEXT;
