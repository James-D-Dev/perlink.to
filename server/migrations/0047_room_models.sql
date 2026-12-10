-- The owner's own .glb models for the 3D room (stored in R2 under
-- rooms/<user_id>/), with a picture of each for phones too weak to draw it.
-- Plans limit how many an account keeps (PLAN_LIMITS.models); the files go
-- with the account (account/delete removes rooms/<user_id>/).
CREATE TABLE IF NOT EXISTS room_models (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  -- R2 key of the model, rooms/<user_id>/<id>.glb
  model_key TEXT NOT NULL,
  -- R2 key of its picture, rooms/<user_id>/<id>-thumb.webp; null when the
  -- browser couldn't draw one
  thumb_key TEXT,
  -- The file's name on the owner's computer, to tell models apart
  name TEXT NOT NULL,
  size INTEGER NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (user_id) REFERENCES profiles(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_room_models_user ON room_models(user_id, created_at);
