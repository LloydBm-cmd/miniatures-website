-- Engagement ledger + server game progress. Code also creates these
-- IF NOT EXISTS at runtime, so deploy does not wait on migration.
CREATE TABLE IF NOT EXISTS engagement_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT, visitor_id TEXT NOT NULL,
  handle_key TEXT, wallet TEXT, type TEXT NOT NULL, detail TEXT,
  day TEXT NOT NULL, created_at INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS engagement_type_day_idx
  ON engagement_events (type, day, created_at);
CREATE TABLE IF NOT EXISTS game_progress (
  identity TEXT PRIMARY KEY, progress TEXT NOT NULL, updated_at INTEGER NOT NULL);
