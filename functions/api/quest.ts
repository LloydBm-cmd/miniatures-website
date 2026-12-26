import {
  ApiError,
  QUEST_XP,
  cleanHandle,
  cleanHumanProof,
  ensurePlayer,
  errorResponse,
  json,
  questState,
  rateLimit,
  readJsonBody,
  requireDb,
  requireSameOrigin,
  verifyHuman,
  type PagesContext,
} from "./_lib";

// GET /api/quest?handle=somehandle
export async function onRequestGet({ request, env }: PagesContext): Promise<Response> {
  try {
    const db = requireDb(env);
    const url = new URL(request.url);
    const { handle, handleKey } = cleanHandle(url.searchParams.get("handle"));
    return json(await questState(db, handle, handleKey));
  } catch (err) {
    return errorResponse(err);
  }
}

// POST /api/quest  { handle, missionId, completed?, human }
// Completing is idempotent. completed: false undoes a mission.
// XP always comes from the fixed server table.
export async function onRequestPost({ request, env }: PagesContext): Promise<Response> {
  try {
    requireSameOrigin(request);
    const db = requireDb(env);
    const body = await readJsonBody(request);
    const { handle, handleKey } = cleanHandle(body.handle);

    const missionId = body.missionId;
    if (typeof missionId !== "string" || !(missionId in QUEST_XP)) {
      throw new ApiError(400, "That mission does not exist.");
    }
    const completed = body.completed === undefined ? true : body.completed;
    if (typeof completed !== "boolean") {
      throw new ApiError(400, "completed must be true or false.");
    }

    if (missionId === "quote-tweet") {
      throw new ApiError(
        400,
        "Quote tweet XP is earned by submitting your post link for review, not by marking it done.",
      );
    }

    const humanPass = await verifyHuman(db, env, cleanHumanProof(body.human));
    const now = Date.now();
    await rateLimit(db, request, env, "quest-post", 30, now);
    await ensurePlayer(db, handle, handleKey, now);

    if (completed) {
      await db
        .prepare(
          `INSERT INTO quest_progress (handle_key, mission_id, xp, completed_at)
           VALUES (?, ?, ?, ?)
           ON CONFLICT(handle_key, mission_id) DO NOTHING`,
        )
        .bind(handleKey, missionId, QUEST_XP[missionId] ?? 0, now)
        .run();
    } else {
      await db
        .prepare("DELETE FROM quest_progress WHERE handle_key = ? AND mission_id = ?")
        .bind(handleKey, missionId)
        .run();
    }

    const state = await questState(db, handle, handleKey);
    return json({ ...state, humanPass });
  } catch (err) {
    return errorResponse(err);
  }
}
