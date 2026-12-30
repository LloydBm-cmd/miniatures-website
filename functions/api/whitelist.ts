import {
  ApiError,
  bindQuestProfile,
  QUEST_TOTAL_XP,
  WL_SUGGESTED_XP,
  cleanHandle,
  cleanHumanProof,
  cleanReferral,
  cleanWallet,
  ensurePlayer,
  errorResponse,
  json,
  publicApplication,
  rateLimit,
  readJsonBody,
  requireDb,
  requireSameOrigin,
  verifyHuman,
  whitelistEligibility,
  type D1Database,
  type PagesContext,
  type WhitelistRow,
} from "./_lib";

// Whitelist campaign applications. One per handle and per wallet, status
// starts pending and is moved by hand in the D1 console (see README admin
// queries). There is deliberately no public admin endpoint.

const SELECT_APPLICATION =
  "SELECT id, handle_key, handle, wallet, referral_handle, xp_snapshot, best_score, status, created_at, updated_at FROM whitelist_applications";

async function findByHandle(db: D1Database, handleKey: string) {
  return db
    .prepare(`${SELECT_APPLICATION} WHERE handle_key = ?`)
    .bind(handleKey)
    .first<WhitelistRow>();
}

async function findByWallet(db: D1Database, wallet: string) {
  return db
    .prepare(`${SELECT_APPLICATION} WHERE wallet = ?`)
    .bind(wallet)
    .first<WhitelistRow>();
}

// Until migration 0002 runs in D1 the table is absent. Say so plainly
// instead of a generic 500, the UI shows it as a warming up state.
function whitelistError(err: unknown): Response {
  if (err instanceof Error && /no such table/i.test(err.message)) {
    return errorResponse(
      new ApiError(
        503,
        "The whitelist backend is warming up. Run the quest and pop some skulls, then apply again in a bit.",
      ),
    );
  }
  return errorResponse(err);
}

function emptyEligibility() {
  return {
    handle: "",
    xp: 0,
    totalXp: QUEST_TOTAL_XP,
    bestScore: 0,
    suggestedXp: WL_SUGGESTED_XP,
    meetsSuggested: false,
  };
}

// GET /api/whitelist?handle=somehandle  or  ?wallet=0x...
// Returns the application (wallet masked) plus live quest XP and best
// score eligibility for the handle, applied or not.
export async function onRequestGet({ request, env }: PagesContext): Promise<Response> {
  try {
    const db = requireDb(env);
    const url = new URL(request.url);
    const rawHandle = url.searchParams.get("handle");
    const rawWallet = url.searchParams.get("wallet");
    if (!rawHandle && !rawWallet) {
      throw new ApiError(400, "Enter a handle or a wallet address.");
    }
    await rateLimit(db, request, env, "whitelist-status", 30, Date.now());

    let row: WhitelistRow | null = null;
    let handle = "";
    let handleKey = "";
    if (rawHandle) {
      ({ handle, handleKey } = cleanHandle(rawHandle));
      row = await findByHandle(db, handleKey);
    } else if (rawWallet) {
      row = await findByWallet(db, cleanWallet(rawWallet));
      if (row) {
        handle = row.handle;
        handleKey = row.handle_key;
      }
    }

    const eligibility = handleKey
      ? await whitelistEligibility(db, handle, handleKey)
      : emptyEligibility();
    return json({
      ok: true,
      found: !!row,
      application: row ? publicApplication(row) : null,
      eligibility,
      humanPass: null,
    });
  } catch (err) {
    return whitelistError(err);
  }
}

// POST /api/whitelist  { handle, wallet, referralHandle?, human }
// XP and best score snapshots are computed server side from quest_progress
// and scores, never trusted from the client. Applying again with the same
// handle and wallet refreshes the snapshot and returns the existing status.
// A handle or wallet that already applied with a different partner returns
// the original application flagged as a conflict, never a duplicate row.
export async function onRequestPost({ request, env }: PagesContext): Promise<Response> {
  try {
    requireSameOrigin(request);
    const db = requireDb(env);
    const body = await readJsonBody(request);
    const { handle, handleKey } = cleanHandle(body.handle);
    const wallet = cleanWallet(body.wallet);
    const referralHandle = cleanReferral(body.referralHandle);
    if (referralHandle && referralHandle.toLowerCase() === handleKey) {
      throw new ApiError(400, "Your referral cannot be yourself. Bring a friend instead.");
    }

    const humanPass = await verifyHuman(db, env, cleanHumanProof(body.human), request);
    const now = Date.now();
    await rateLimit(db, request, env, "whitelist-post", 5, now);
    await ensurePlayer(db, handle, handleKey, now);
    await bindQuestProfile(db, handle, handleKey, wallet, now);
    const eligibility = await whitelistEligibility(db, handle, handleKey);

    const byHandle = await findByHandle(db, handleKey);
    const byWallet = await findByWallet(db, wallet);

    if (byHandle && byWallet && byHandle.id === byWallet.id) {
      await db
        .prepare(
          `UPDATE whitelist_applications
           SET handle = ?, referral_handle = COALESCE(?, referral_handle),
               xp_snapshot = ?, best_score = ?, updated_at = ?
           WHERE id = ?`,
        )
        .bind(handle, referralHandle, eligibility.xp, eligibility.bestScore, now, byHandle.id)
        .run();
      const refreshed = await findByHandle(db, handleKey);
      return json({
        ok: true,
        found: true,
        alreadyApplied: true,
        conflict: null,
        application: publicApplication(refreshed ?? byHandle),
        eligibility,
        humanPass,
      });
    }
    if (byHandle || byWallet) {
      const row = (byHandle ?? byWallet) as WhitelistRow;
      return json({
        ok: true,
        found: true,
        alreadyApplied: true,
        conflict: byHandle ? "handle" : "wallet",
        application: publicApplication(row),
        eligibility,
        humanPass,
      });
    }

    await db
      .prepare(
        `INSERT INTO whitelist_applications
           (handle_key, handle, wallet, referral_handle, xp_snapshot, best_score, status, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, 'pending', ?, ?)`,
      )
      .bind(
        handleKey,
        handle,
        wallet,
        referralHandle,
        eligibility.xp,
        eligibility.bestScore,
        now,
        now,
      )
      .run();
    const inserted = await findByHandle(db, handleKey);
    if (!inserted) {
      throw new ApiError(500, "Application did not save. Try again in a bit.");
    }
    return json(
      {
        ok: true,
        found: true,
        alreadyApplied: false,
        conflict: null,
        application: publicApplication(inserted),
        eligibility,
        humanPass,
      },
      201,
    );
  } catch (err) {
    return whitelistError(err);
  }
}
