import { ApiError, QUEST_XP, bindQuestProfile, cleanHandle, cleanHumanProof, cleanProofUrl, cleanWallet, ensurePlayer, errorResponse, json, questState, rateLimit, readJsonBody, requireDb, requireSameOrigin, verifyHuman, type PagesContext } from "./_lib";

// GET /api/quest?handle=somehandle  (approved XP + pending proof status)
export async function onRequestGet({ request, env }: PagesContext): Promise<Response> {
  try {
    const db = requireDb(env);
    const { handle, handleKey } = cleanHandle(new URL(request.url).searchParams.get("handle"));
    return json(await questState(db, handle, handleKey));
  } catch (err) { return errorResponse(err); }
}

// POST /api/quest { handle, wallet, missionId, proofUrl, human }
// No instant XP and no mark-done: handle+wallet are bound 1:1, proof link
// must belong to the handle, submission lands pending manual review.
// XP counts only after a human approves it in D1 (see README).
export async function onRequestPost({ request, env }: PagesContext): Promise<Response> {
  try {
    requireSameOrigin(request);
    const db = requireDb(env);
    const body = await readJsonBody(request);
    const { handle, handleKey } = cleanHandle(body.handle);
    const wallet = cleanWallet(body.wallet);
    const missionId = body.missionId;
    if (typeof missionId !== "string" || !(missionId in QUEST_XP)) throw new ApiError(400, "That mission does not exist.");
    const proofUrl = cleanProofUrl(body.proofUrl, missionId, handle, handleKey);
    const humanPass = await verifyHuman(db, env, cleanHumanProof(body.human), request);
    const now = Date.now();
    await rateLimit(db, request, env, "quest-proof", 20, now);
    await ensurePlayer(db, handle, handleKey, now);
    await bindQuestProfile(db, handle, handleKey, wallet, now);
    // Same proof link cannot be recycled for a second mission.
    const dupe = await db.prepare("SELECT mission_id FROM quest_submissions WHERE handle_key = ? AND url = ? AND mission_id != ?").bind(handleKey, proofUrl, missionId).first<{mission_id:string}>();
    if (dupe && !["follow-project","follow-founder","like-pinned","repost-pinned"].includes(missionId)) {
      throw new ApiError(400, "That proof link is already used for another mission. Submit a different post link.");
    }
    const existing = await db.prepare("SELECT id, url, status FROM quest_submissions WHERE handle_key = ? AND mission_id = ?").bind(handleKey, missionId).first<{id:number;url:string;status:string}>();
    if (!existing) {
      await db.prepare("INSERT INTO quest_submissions (handle_key, handle, mission_id, url, status, created_at, updated_at) VALUES (?, ?, ?, ?, 'pending', ?, ?)").bind(handleKey, handle, missionId, proofUrl, now, now).run();
    } else if (existing.url !== proofUrl || existing.status === "rejected") {
      await db.prepare("UPDATE quest_submissions SET handle = ?, url = ?, status = 'pending', updated_at = ? WHERE id = ?").bind(handle, proofUrl, now, existing.id).run();
    }
    const row = await db.prepare("SELECT mission_id, url, status, updated_at FROM quest_submissions WHERE handle_key = ? AND mission_id = ?").bind(handleKey, missionId).first<{mission_id:string;url:string;status:string;updated_at:number}>();
    return json({ ok: true, submission: { missionId, url: row?.url ?? proofUrl, status: row?.status ?? "pending", updatedAt: row?.updated_at ?? now },
      quest: await questState(db, handle, handleKey), humanPass }, existing ? 200 : 201);
  } catch (err) { return errorResponse(err); }
}
