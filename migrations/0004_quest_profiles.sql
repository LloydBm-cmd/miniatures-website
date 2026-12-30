-- Handle+wallet binding for quest proof review. Code also creates these
-- tables IF NOT EXISTS at runtime, so deploy does not wait on migration.
CREATE TABLE IF NOT EXISTS quest_profiles (
  handle_key TEXT PRIMARY KEY, handle TEXT NOT NULL,
  wallet TEXT NOT NULL UNIQUE, created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL);
