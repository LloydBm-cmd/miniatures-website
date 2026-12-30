import { ApiError, errorResponse, json, rateLimit, readJsonBody, requireDb, requireSameOrigin, utcDay, type D1Database, type PagesContext } from "./_lib";

// Engagement ledger: every meaningful site action is saved in D1, not
// only leaderboard wins. Tables are created IF NOT EXISTS at runtime
// (same pattern as quest_profiles) so deploy does not wait on migration;
// migrations/0005_engagement.sql records the schema. No raw IPs, no
// passwords. Anonymous visitor id is a random client id; handle/wallet
// attach only when the visitor already registered them on the site.
const TYPES = new Set([
  "page_view", "game_start", "game_finish", "score_submit",
  "quest_submit", "whitelist_apply", "share", "studio_create",
  "game_progress",
]);

async function ensureTables(db: D1Database) {
  await db.prepare(`CREATE TABLE IF NOT EXISTS engagement_events (
    id INTEGER PRIMARY KEY AUTOINCREMENT, visitor_id TEXT NOT NULL,
    handle_key TEXT, wallet TEXT, type TEXT NOT NULL, detail TEXT,
    day TEXT NOT NULL, created_at INTEGER NOT NULL)`).run();
  await db.prepare(`CREATE INDEX IF NOT EXISTS engagement_type_day_idx
    ON engagement_events (type, day, created_at)`).run();
  await db.prepare(`CREATE TABLE IF NOT EXISTS game_progress (
    identity TEXT PRIMARY KEY, progress TEXT NOT NULL, updated_at INTEGER NOT NULL)`).run();
}

function clean(value: unknown, max: number): string | null {
  if (typeof value !== "string") return null;
  const v = value.trim().slice(0, max);
  return v ? v : null;
}

export async function onRequestPost({ request, env }: PagesContext): Promise<Response> {
  try {
    requireSameOrigin(request);
    const db = requireDb(env);
    const body = await readJsonBody(request);
    const type = clean(body.type, 32);
    if (!type || !TYPES.has(type)) throw new ApiError(400, "Unknown engagement type.");
    const visitorId = clean(body.visitorId, 64);
    if (!visitorId || !/^[A-Za-z0-9_-]{8,64}$/.test(visitorId)) throw new ApiError(400, "visitorId required.");
    const handle = clean(body.handle, 25)?.replace(/^@/, "").toLowerCase() ?? null;
    const walletRaw = clean(body.wallet, 42)?.toLowerCase() ?? null;
    const wallet = walletRaw && /^0x[0-9a-f]{40}$/.test(walletRaw) ? walletRaw : null;
    const detail = body.detail && typeof body.detail === "object"
      ? JSON.stringify(body.detail).slice(0, 1500) : clean(body.detail, 200);
    const now = Date.now();
    await ensureTables(db);
    await rateLimit(db, request, env, "engagement", 120, now);
    await db.prepare(`INSERT INTO engagement_events
      (visitor_id, handle_key, wallet, type, detail, day, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)`)
      .bind(visitorId, handle, wallet, type, detail, utcDay(now), now).run();
    // Server copy of game progress, keyed by wallet else handle else
    // visitor, so progress survives device/browser changes once the
    // visitor has registered a handle or wallet.
    if (type === "game_progress" && detail) {
      const identity = wallet ?? handle ?? visitorId;
      await db.prepare(`INSERT INTO game_progress (identity, progress, updated_at)
        VALUES (?, ?, ?) ON CONFLICT(identity) DO UPDATE SET
        progress = excluded.progress, updated_at = excluded.updated_at`)
        .bind(identity, detail, now).run();
    }
    return json({ ok: true, saved: type, at: now }, 201);
  } catch (err) { return errorResponse(err); }
}

// GET /api/engagement?identity=<wallet|handle|visitorId> -> saved progress
// GET /api/engagement?summary=1 -> counts by type (no personal data)
export async function onRequestGet({ request, env }: PagesContext): Promise<Response> {
  try {
    const db = requireDb(env);
    await ensureTables(db);
    const url = new URL(request.url);
    if (url.searchParams.get("summary") === "1") {
      const { results } = await db.prepare(
        `SELECT type, count(*) AS count, count(DISTINCT visitor_id) AS visitors
         FROM engagement_events GROUP BY type ORDER BY count DESC`).all();
      const totals = await db.prepare(
        `SELECT count(*) AS events, count(DISTINCT visitor_id) AS visitors,
         (SELECT count(*) FROM game_progress) AS progressRows FROM engagement_events`).first();
      return json({ ok: true, totals, byType: results });
    }
    const identity = clean(url.searchParams.get("identity"), 64)?.toLowerCase();
    if (!identity) throw new ApiError(400, "identity required.");
    const row = await db.prepare(
      "SELECT progress, updated_at FROM game_progress WHERE identity = ?")
      .bind(identity).first<{ progress: string; updated_at: number }>();
    return json({ ok: true, progress: row ? JSON.parse(row.progress) : null, updatedAt: row?.updated_at ?? null });
  } catch (err) { return errorResponse(err); }
}
