import { errorResponse, json, requireDb, type PagesContext } from "./_lib";

// GET /api/health — confirms the function runs and D1 answers.
export async function onRequestGet({ env }: PagesContext): Promise<Response> {
  try {
    const db = requireDb(env);
    const row = await db
      .prepare(
        "SELECT (SELECT count(*) FROM scores) AS scores, (SELECT count(*) FROM players) AS players",
      )
      .first<{ scores: number; players: number }>();
    let engagement = 0;
    try {
      const e = await db.prepare("SELECT count(*) AS c FROM engagement_events").first<{ c: number }>();
      engagement = e?.c ?? 0;
    } catch { /* table created on first engagement event */ }
    return json({
      ok: true,
      service: "miniatures-backend",
      db: "ok",
      scores: row?.scores ?? 0,
      players: row?.players ?? 0,
      engagementEvents: engagement,
      time: new Date().toISOString(),
    });
  } catch (err) {
    return errorResponse(err);
  }
}
