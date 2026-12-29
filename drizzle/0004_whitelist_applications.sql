CREATE TABLE whitelist_applications (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  handle_key TEXT NOT NULL UNIQUE,
  handle TEXT NOT NULL,
  wallet TEXT NOT NULL UNIQUE,
  referral_handle TEXT,
  xp_snapshot INTEGER NOT NULL DEFAULT 0 CHECK (xp_snapshot >= 0),
  best_score INTEGER NOT NULL DEFAULT 0 CHECK (best_score >= 0),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected', 'waitlisted')),
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
--> statement-breakpoint
CREATE INDEX whitelist_status_idx ON whitelist_applications (status, xp_snapshot DESC);
--> statement-breakpoint
CREATE INDEX whitelist_created_idx ON whitelist_applications (created_at DESC);
