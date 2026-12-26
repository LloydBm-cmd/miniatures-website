-- Quote tweet link submissions and human verification for Cloudflare D1
-- (database: miniatures-db). Apply with:
--   wrangler d1 migrations apply miniatures-db --remote
-- or paste this file into the D1 console SQL editor.
-- quest_submissions: one row per handle and mission, status starts
-- pending and is moved by hand after a human opens the link: approved
-- (125 XP counts) or rejected. human_challenges and human_passes back
-- the built in human check used when Turnstile keys are not configured.
-- Timestamps are epoch milliseconds.

CREATE TABLE IF NOT EXISTS quest_submissions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  handle_key TEXT NOT NULL,
  handle TEXT NOT NULL,
  mission_id TEXT NOT NULL,
  url TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'approved', 'rejected')),
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE UNIQUE INDEX IF NOT EXISTS quest_submissions_handle_mission_idx
  ON quest_submissions (handle_key, mission_id);
CREATE INDEX IF NOT EXISTS quest_submissions_status_idx
  ON quest_submissions (status, created_at);

CREATE TABLE IF NOT EXISTS human_challenges (
  id TEXT PRIMARY KEY,
  answer TEXT NOT NULL,
  issued_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS human_passes (
  token TEXT PRIMARY KEY,
  expires_at INTEGER NOT NULL
);
