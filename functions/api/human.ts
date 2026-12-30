import {
  cleanHumanProof,
  errorResponse,
  humanConfig,
  issueHumanChallenge,
  json,
  rateLimit,
  readJsonBody,
  requireDb,
  requireSameOrigin,
  verifyHuman,
  type PagesContext,
} from "./_lib";

// GET /api/human             which human verification runs (Turnstile when
//                            keys are configured, built in challenge else)
// GET /api/human?challenge=1 a single use built in check question; the
//                            answer stays on the server
// POST /api/human            { human } standalone check on first load;
//                            passing issues the 15 minute pass every
//                            submission form then reuses
export async function onRequestGet({ request, env }: PagesContext): Promise<Response> {
  try {
    const url = new URL(request.url);
    if (url.searchParams.get("challenge") !== "1") {
      return json(humanConfig(env));
    }
    const db = requireDb(env);
    await rateLimit(db, request, env, "human-challenge", 30, Date.now());
    return json(await issueHumanChallenge(db));
  } catch (err) {
    return errorResponse(err);
  }
}

export async function onRequestPost({ request, env }: PagesContext): Promise<Response> {
  try {
    requireSameOrigin(request);
    const db = requireDb(env);
    const body = await readJsonBody(request);
    await rateLimit(db, request, env, "human-verify", 30, Date.now());
    const humanPass = await verifyHuman(db, env, cleanHumanProof(body.human), request);
    return json({ ok: true, humanPass });
  } catch (err) {
    return errorResponse(err);
  }
}
