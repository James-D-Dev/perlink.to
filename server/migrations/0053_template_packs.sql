-- Template packs an account owns (bought once, by card on Creem or by bank
-- transfer, or given by an admin). Max includes every pack without a row here.
CREATE TABLE IF NOT EXISTS template_packs (
  user_id TEXT NOT NULL,
  pack_id TEXT NOT NULL,
  -- creem | bank | gift
  source TEXT NOT NULL DEFAULT 'creem',
  -- creem:order:<id> or payment:<id>, so a refund can take it back
  order_ref TEXT,
  amount_usd REAL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (user_id, pack_id)
);
CREATE INDEX IF NOT EXISTS idx_template_packs_order ON template_packs(order_ref);
