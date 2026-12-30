import {
  ApiError,
  LEVELS,
  cleanHandle,
  cleanHumanProof,
  ensurePlayer,
  errorResponse,
  intField,
  json,
  rateLimit,
  readJsonBody,
  requireDb,
  requireSameOrigin,
  utcDay,
  verifyHuman,
  type PagesContext,
} from "./_lib";

type ScoreRow = {
  handle: string;
  score: number;
  level: number;
  stars: number;
  created_at: number;
};

// GET /api/leaderboard?scope=all|daily&limit=10
// Daily means the current UTC day.
export async function onRequestGet({ request, env }: PagesContext): Promise<Response> {
  try {
    const db = requireDb(env);
    const url = new URL(request.url);
    const scopeParam = url.searchParams.get("scope") ?? "all";
    if (scopeParam !== "all" && scopeParam !== "daily") {
      throw new ApiError(400, "scope must be all or daily.");
    }
    const limitParam = Number(url.searchParams.get("limit") ?? "10");
    const limit =
      Number.isInteger(limitParam) && limitParam >= 1 && limitParam <= 50
        ? limitParam
        : 10;

    const query =
      scopeParam === "daily"
        ? `SELECT handle, score, level, stars, created_at FROM scores
           WHERE day = ? ORDER BY score DESC, created_at ASC LIMIT ?`
        : `SELECT handle, score, level, stars, created_at FROM scores
           ORDER BY score DESC, created_at ASC LIMIT ?`;
    const statement =
      scopeParam === "daily"
        ? db.prepare(query).bind(utcDay(Date.now()), limit)
        : db.prepare(query).bind(limit);
    const { results } = await statement.all<ScoreRow>();

    return json({
      ok: true,
      scope: scopeParam,
      entries: results.map((row, i) => ({
        rank: i + 1,
        handle: row.handle,
        score: row.score,
        level: row.level,
        stars: row.stars,
        createdAt: row.created_at,
      })),
    });
  } catch (err) {
    return errorResponse(err);
  }
}

// POST /api/leaderboard  { handle, level, score, stars, movesUsed, human }
export async function onRequestPost({ request, env }: PagesContext): Promise<Response> {
  try {
    requireSameOrigin(request);
    const db = requireDb(env);
    const body = await readJsonBody(request);
    const { handle, handleKey } = cleanHandle(body.handle);
    const levelNumber = intField(body, "level", 1, 12);
    const score = intField(body, "score", 0, 25000);
    const stars = intField(body, "stars", 0, 3);
    const movesUsed = intField(body, "movesUsed", 1, 60);

    const level = LEVELS[levelNumber - 1];
    if (!level) throw new ApiError(400, "That level does not exist.");
    if (score > level.maxScore) {
      throw new ApiError(
        400,
        `That score is beyond what level ${levelNumber} can produce. Nice try though.`,
      );
    }
    // Board moves plus up to three +5 booster spends.
    if (movesUsed > level.moves + 15) {
      throw new ApiError(400, "That move count does not fit this level.");
    }
    const earnedStars =
      score >= level.target * 1.7
        ? 3
        : score >= level.target * 1.35
          ? 2
          : score >= level.target
            ? 1
            : 0;
    if (stars > Math.max(1, earnedStars)) {
      throw new ApiError(400, "Those stars do not match that score.");
    }

    const humanPass = await verifyHuman(db, env, cleanHumanProof(body.human), request);
    const now = Date.now();
    await rateLimit(db, request, env, "leaderboard-post", 10, now);

    // Reject the same score replayed in quick succession.
    const duplicate = await db
      .prepare(
        `SELECT id FROM scores
         WHERE handle_key = ? AND level = ? AND score = ? AND created_at > ?
         LIMIT 1`,
      )
      .bind(handleKey, levelNumber, score, now - 60000)
      .first<{ id: number }>();
    if (duplicate) {
      throw new ApiError(409, "That exact score just went in. Play another level.");
    }

    await ensurePlayer(db, handle, handleKey, now);
    await db
      .prepare(
        `INSERT INTO scores (handle_key, handle, level, score, stars, moves_used, day, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .bind(handleKey, handle, levelNumber, score, stars, movesUsed, utcDay(now), now)
      .run();

    const ahead = await db
      .prepare(
        `SELECT count(*) AS count FROM scores
         WHERE score > ? OR (score = ? AND created_at < ?)`,
      )
      .bind(score, score, now)
      .first<{ count: number }>();
    const rank = (ahead?.count ?? 0) + 1;

    return json(
      {
        ok: true,
        rank,
        humanPass,
        entry: { rank, handle, score, level: levelNumber, stars, createdAt: now },
      },
      201,
    );
  } catch (err) {
    return errorResponse(err);
  }
}
