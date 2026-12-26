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
    return json({
      ok: true,
      service: "miniatures-backend",
      db: "ok",
      scores: row?.scores ?? 0,
      players: row?.players ?? 0,
      time: new Date().toISOString(),
    });
  } catch (err) {
    return errorResponse(err);
  }
}
