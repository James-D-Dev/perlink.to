-- The AI site builder (server/utils/aiSite): one conversation per site being
-- made. The messages are kept here, not in the browser, so what the model
-- saw can't be changed from outside, and the latest site it built is ready
-- to create.
CREATE TABLE IF NOT EXISTS ai_site_chats (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  -- JSON: the Messages API conversation, exactly as sent and received
  messages TEXT NOT NULL DEFAULT '[]',
  -- JSON: the last site built (templateId, language, title, bio, blocks...)
  spec TEXT,
  turns INTEGER NOT NULL DEFAULT 0,
  builds INTEGER NOT NULL DEFAULT 0,
  input_tokens INTEGER NOT NULL DEFAULT 0,
  output_tokens INTEGER NOT NULL DEFAULT 0,
  -- The site it ended up as, once created
  bio_page_id TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (user_id) REFERENCES profiles(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_ai_site_chats_user ON ai_site_chats(user_id, created_at);
