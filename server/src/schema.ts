import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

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
