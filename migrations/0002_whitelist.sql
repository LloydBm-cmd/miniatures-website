-- Miniatures whitelist campaign applications for Cloudflare D1
-- (database: miniatures-db). Apply with:
--   wrangler d1 migrations apply miniatures-db --remote
-- or paste this file into the D1 console SQL editor.
-- One application per handle and per wallet. Wallet is stored lowercase.
-- status starts pending and is moved by hand: approved, waitlisted,
-- rejected. Timestamps are epoch milliseconds.

CREATE TABLE IF NOT EXISTS whitelist_applications (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  handle_key TEXT NOT NULL UNIQUE,
  handle TEXT NOT NULL,
  wallet TEXT NOT NULL UNIQUE,
  referral_handle TEXT,
  xp_snapshot INTEGER NOT NULL DEFAULT 0 CHECK (xp_snapshot >= 0),
  best_score INTEGER NOT NULL DEFAULT 0 CHECK (best_score >= 0),
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'approved', 'rejected', 'waitlisted')),
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS whitelist_status_idx
  ON whitelist_applications (status, xp_snapshot DESC);
CREATE INDEX IF NOT EXISTS whitelist_created_idx
  ON whitelist_applications (created_at DESC);
