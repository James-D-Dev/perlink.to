-- Why a card plan (or trial) was cancelled, and what the cancel sheet offered
-- instead: one row each time someone answers it. The code reads and writes
-- this only when it exists, so the app keeps working until it's applied.
CREATE TABLE IF NOT EXISTS cancel_feedback (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id TEXT NOT NULL,
  -- The Creem subscription (sub_…)
  subscription_id TEXT,
  plan TEXT,
  period TEXT,
  -- 1: still in the free trial
  was_trial INTEGER NOT NULL DEFAULT 0,
  -- Reason ids (shared/cancelReasons), comma separated
  reasons TEXT NOT NULL DEFAULT '',
  -- What they wrote
  message TEXT,
  -- What was offered instead: starter | free | feature | help
  offer TEXT,
  -- cancelled | switched | kept | asked (cancelled in Creem's portal) | skipped
  outcome TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (user_id) REFERENCES profiles(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_cancel_feedback_created ON cancel_feedback(created_at);
CREATE INDEX IF NOT EXISTS idx_cancel_feedback_user ON cancel_feedback(user_id);
