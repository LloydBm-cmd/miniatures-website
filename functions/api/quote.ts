import {
  ApiError,
  cleanHandle,
  cleanHumanProof,
  cleanQuoteUrl,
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

// POST /api/quote  { handle, url, human }
// Quote tweet quest mission. The link must be an x.com or twitter.com
// status URL belonging to the submitting handle. It is stored pending
// human review in quest_submissions; the 125 XP counts only after a
// human approves it in the D1 console (see README admin queries). One
// submission per handle: a new link goes back to pending review, even
// after an approval, so XP always matches the link actually checked.

type SubmissionRow = {
  id: number;
  url: string;
  status: "pending" | "approved" | "rejected";
  updated_at: number;
};

export async function onRequestPost({ request, env }: PagesContext): Promise<Response> {
  try {
    requireSameOrigin(request);
    const db = requireDb(env);
    const body = await readJsonBody(request);
    const { handle, handleKey } = cleanHandle(body.handle);
    const url = cleanQuoteUrl(body.url, handle, handleKey);

    const humanPass = await verifyHuman(db, env, cleanHumanProof(body.human));
    const now = Date.now();
    await rateLimit(db, request, env, "quote-post", 5, now);
    await ensurePlayer(db, handle, handleKey, now);

    const existing = await db
      .prepare(
        `SELECT id, url, status, updated_at FROM quest_submissions
         WHERE handle_key = ? AND mission_id = 'quote-tweet'`,
      )
      .bind(handleKey)
      .first<SubmissionRow>();

    let row = existing;
    if (!existing) {
      await db
        .prepare(
          `INSERT INTO quest_submissions
             (handle_key, handle, mission_id, url, status, created_at, updated_at)
           VALUES (?, ?, 'quote-tweet', ?, 'pending', ?, ?)`,
        )
        .bind(handleKey, handle, url, now, now)
        .run();
    } else if (existing.url !== url || existing.status === "rejected") {
      await db
        .prepare(
          `UPDATE quest_submissions
           SET handle = ?, url = ?, status = 'pending', updated_at = ?
           WHERE id = ?`,
        )
        .bind(handle, url, now, existing.id)
        .run();
    }
    row = await db
      .prepare(
        `SELECT id, url, status, updated_at FROM quest_submissions
         WHERE handle_key = ? AND mission_id = 'quote-tweet'`,
      )
      .bind(handleKey)
      .first<SubmissionRow>();
    if (!row) {
      throw new ApiError(500, "Submission did not save. Try again in a bit.");
    }

    return json(
      {
        ok: true,
        submission: {
          missionId: "quote-tweet",
          url: row.url,
          status: row.status,
          updatedAt: row.updated_at,
        },
        quest: await questState(db, handle, handleKey),
        humanPass,
      },
      existing ? 200 : 201,
    );
  } catch (err) {
    if (err instanceof Error && /no such table/i.test(err.message)) {
      return errorResponse(
        new ApiError(
          503,
          "The quote review backend is warming up. Run migration 0003, then submit again in a bit.",
        ),
      );
    }
    return errorResponse(err);
  }
}
