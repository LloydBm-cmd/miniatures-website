import { index, integer, primaryKey, sqliteTable, text } from "drizzle-orm/sqlite-core";

// Retained only so signups collected before the waitlist was removed on
// 2026-12-26 are not destroyed. Nothing reads or writes this table now.
export const waitlistSignups = sqliteTable("waitlist_signups", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  email: text("email").notNull().unique(),
  xHandle: text("x_handle"),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});

// Leaderboard and quest backend. Mirrors the Cloudflare D1 schema in the
// public repo export (migrations/0001_init.sql) so both copies of the site
// enforce the same rules and store the same shape of data.
export const players = sqliteTable("players", {
  handleKey: text("handle_key").primaryKey(),
  handle: text("handle").notNull(),
  createdAt: integer("created_at").notNull(),
  updatedAt: integer("updated_at").notNull(),
});

export const scores = sqliteTable(
  "scores",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    handleKey: text("handle_key").notNull(),
    handle: text("handle").notNull(),
    level: integer("level").notNull(),
    score: integer("score").notNull(),
    stars: integer("stars").notNull(),
    movesUsed: integer("moves_used").notNull(),
    day: text("day").notNull(),
    createdAt: integer("created_at").notNull(),
  },
  (table) => [
    index("scores_all_time_idx").on(table.score, table.createdAt),
    index("scores_daily_idx").on(table.day, table.score),
    index("scores_handle_idx").on(table.handleKey, table.createdAt),
  ],
);

export const questProgress = sqliteTable(
  "quest_progress",
  {
    handleKey: text("handle_key").notNull(),
    missionId: text("mission_id").notNull(),
    xp: integer("xp").notNull(),
    completedAt: integer("completed_at").notNull(),
  },
  (table) => [primaryKey({ columns: [table.handleKey, table.missionId] })],
);

// Whitelist campaign applications. Mirrors migrations/0002_whitelist.sql in
// the public Cloudflare export. One application per handle and per wallet;
// status moves pending to approved, waitlisted or rejected by hand.
export const whitelistApplications = sqliteTable(
  "whitelist_applications",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    handleKey: text("handle_key").notNull().unique(),
    handle: text("handle").notNull(),
    wallet: text("wallet").notNull().unique(),
    referralHandle: text("referral_handle"),
    xpSnapshot: integer("xp_snapshot").notNull().default(0),
    bestScore: integer("best_score").notNull().default(0),
    status: text("status", {
      enum: ["pending", "approved", "rejected", "waitlisted"],
    })
      .notNull()
      .default("pending"),
    createdAt: integer("created_at").notNull(),
    updatedAt: integer("updated_at").notNull(),
  },
  (table) => [
    index("whitelist_status_idx").on(table.status, table.xpSnapshot),
    index("whitelist_created_idx").on(table.createdAt),
  ],
);

export const rateLimits = sqliteTable(
  "rate_limits",
  {
    bucketKey: text("bucket_key").notNull(),
    bucket: text("bucket").notNull(),
    windowStart: integer("window_start").notNull(),
    count: integer("count").notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.bucketKey, table.bucket, table.windowStart] }),
  ],
);
