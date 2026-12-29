CREATE TABLE players (
  handle_key TEXT PRIMARY KEY,
  handle TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
--> statement-breakpoint
CREATE TABLE scores (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  handle_key TEXT NOT NULL REFERENCES players(handle_key),
  handle TEXT NOT NULL,
  level INTEGER NOT NULL CHECK (level BETWEEN 1 AND 12),
  score INTEGER NOT NULL CHECK (score BETWEEN 0 AND 25000),
  stars INTEGER NOT NULL CHECK (stars BETWEEN 0 AND 3),
  moves_used INTEGER NOT NULL CHECK (moves_used BETWEEN 1 AND 60),
  day TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
--> statement-breakpoint
CREATE INDEX scores_all_time_idx ON scores (score DESC, created_at ASC);
--> statement-breakpoint
CREATE INDEX scores_daily_idx ON scores (day, score DESC, created_at ASC);
--> statement-breakpoint
CREATE INDEX scores_handle_idx ON scores (handle_key, created_at DESC);
--> statement-breakpoint
CREATE TABLE quest_progress (
  handle_key TEXT NOT NULL REFERENCES players(handle_key),
  mission_id TEXT NOT NULL,
  xp INTEGER NOT NULL CHECK (xp >= 0),
  completed_at INTEGER NOT NULL,
  PRIMARY KEY (handle_key, mission_id)
);
--> statement-breakpoint
CREATE TABLE rate_limits (
  bucket_key TEXT NOT NULL,
  bucket TEXT NOT NULL,
  window_start INTEGER NOT NULL,
  count INTEGER NOT NULL,
  PRIMARY KEY (bucket_key, bucket, window_start)
);
