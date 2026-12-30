// Shared helpers for the Miniatures backend: Cloudflare Pages Functions
// backed by a D1 database bound as DB. No secrets live in code. The only
// optional secret is RATE_LIMIT_SALT, set in the Cloudflare dashboard, used
// to hash visitor IPs for rate limiting so raw IPs are never stored.

export interface D1PreparedStatement {
  bind(...values: unknown[]): D1PreparedStatement;
  first<T = Record<string, unknown>>(): Promise<T | null>;
  all<T = Record<string, unknown>>(): Promise<{ results: T[] }>;
  run(): Promise<{ success: boolean; meta: { last_row_id?: number } }>;
}

export interface D1Database {
  prepare(query: string): D1PreparedStatement;
}

export interface Env {
  DB?: D1Database;
  RATE_LIMIT_SALT?: string;
  // Optional Cloudflare Turnstile keys. When both are set, human
  // verification uses Turnstile; when absent, the built in challenge
  // below runs instead and forms keep working either way.
  TURNSTILE_SITE_KEY?: string;
  TURNSTILE_SECRET_KEY?: string;
}

export interface PagesContext {
  request: Request;
  env: Env;
}

export const HANDLE_PATTERN = /^@?[A-Za-z0-9_]{2,24}$/;

const RESERVED_HANDLES = new Set([
  "miniaturepixels",
  "llord_boomer",
  "museai",
  "admin",
  "official",
  "miniatures",
]);

// Per level: score target, moves on the board, plausible maximum score.
// Generous for cascades and rainbow bombs, far below script territory.
// Keep in sync with the Muse copy in server/src/actions.ts.
export const LEVELS: { target: number; moves: number; maxScore: number }[] = [
  { target: 1000, moves: 16, maxScore: 8000 },
  { target: 1500, moves: 16, maxScore: 9000 },
  { target: 2400, moves: 20, maxScore: 12000 },
  { target: 2000, moves: 18, maxScore: 11000 },
  { target: 2400, moves: 20, maxScore: 12000 },
  { target: 2200, moves: 18, maxScore: 11000 },
  { target: 2400, moves: 20, maxScore: 12000 },
  { target: 2400, moves: 20, maxScore: 12000 },
  { target: 3600, moves: 18, maxScore: 14000 },
  { target: 2400, moves: 20, maxScore: 12000 },
  { target: 2600, moves: 22, maxScore: 13000 },
  { target: 2600, moves: 22, maxScore: 13000 },
];

// Fixed quest missions, matching client/src/quest.tsx. XP is computed here,
// never trusted from the client.
export const QUEST_XP: Record<string, number> = {
  "follow-project": 100,
  "follow-founder": 100,
  "like-pinned": 50,
  "repost-pinned": 75,
  reply: 75,
  create: 150,
  "explore-art": 100,
  // Link submitted by the visitor, stored pending review in
  // quest_submissions. XP counts only after a human approves it.
  "quote-tweet": 125,
};
export const QUEST_TOTAL_XP = Object.values(QUEST_XP).reduce(
  (sum, xp) => sum + xp,
  0,
);

export class ApiError extends Error {
  readonly status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
      "x-content-type-options": "nosniff",
    },
  });
}

export function errorResponse(err: unknown): Response {
  if (err instanceof ApiError) {
    return json({ ok: false, error: err.message }, err.status);
  }
  // Never leak internals. The detail stays in Cloudflare logs.
  console.error("api error", err);
  return json({ ok: false, error: "Something went wrong. Try again in a bit." }, 500);
}

export function requireDb(env: Env): D1Database {
  if (!env.DB) {
    throw new ApiError(
      503,
      "The backend database is not bound yet. Bind D1 database miniatures-db as DB to this Pages project.",
    );
  }
  return env.DB;
}

// Same origin only. Browsers send Origin on POST; when present it must match
// the host serving the API. No CORS headers are ever emitted, so other sites
// cannot read responses either.
export function requireSameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  if (!origin) return;
  let originHost: string;
  try {
    originHost = new URL(origin).host;
  } catch {
    throw new ApiError(403, "Bad origin.");
  }
  if (originHost !== new URL(request.url).host) {
    throw new ApiError(403, "Cross origin requests are not allowed.");
  }
}

const MAX_BODY_BYTES = 4096;

export async function readJsonBody(request: Request): Promise<Record<string, unknown>> {
  const contentType = request.headers.get("content-type") ?? "";
  if (!contentType.toLowerCase().includes("application/json")) {
    throw new ApiError(415, "Send JSON.");
  }
  const declared = Number(request.headers.get("content-length") ?? "0");
  if (declared > MAX_BODY_BYTES) {
    throw new ApiError(413, "Body too large.");
  }
  const text = await request.text();
  if (text.length > MAX_BODY_BYTES) {
    throw new ApiError(413, "Body too large.");
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new ApiError(400, "Body is not valid JSON.");
  }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new ApiError(400, "Body must be a JSON object.");
  }
  return parsed as Record<string, unknown>;
}

export function cleanHandle(raw: unknown): { handle: string; handleKey: string } {
  if (typeof raw !== "string") {
    throw new ApiError(400, "A handle is required.");
  }
  const handle = raw.trim().replace(/^@/, "");
  if (!HANDLE_PATTERN.test(handle)) {
    throw new ApiError(400, "Use 2 to 24 letters, numbers or underscores, like your X handle.");
  }
  const handleKey = handle.toLowerCase();
  if (RESERVED_HANDLES.has(handleKey)) {
    throw new ApiError(400, "That handle is reserved for the project. Use your own.");
  }
  return { handle, handleKey };
}

export function intField(
  body: Record<string, unknown>,
  name: string,
  min: number,
  max: number,
): number {
  const value = body[name];
  if (typeof value !== "number" || !Number.isInteger(value) || value < min || value > max) {
    throw new ApiError(400, `${name} must be a whole number between ${min} and ${max}.`);
  }
  return value;
}

export function utcDay(now: number): string {
  return new Date(now).toISOString().slice(0, 10);
}

export async function ensurePlayer(
  db: D1Database,
  handle: string,
  handleKey: string,
  now: number,
) {
  await db
    .prepare(
      `INSERT INTO players (handle_key, handle, created_at, updated_at)
       VALUES (?, ?, ?, ?)
       ON CONFLICT(handle_key) DO UPDATE SET handle = excluded.handle, updated_at = excluded.updated_at`,
    )
    .bind(handleKey, handle, now, now)
    .run();
}

async function ipHash(request: Request, env: Env): Promise<string> {
  const ip =
    request.headers.get("cf-connecting-ip") ??
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    "unknown";
  const salt = env.RATE_LIMIT_SALT ?? "miniatures-rate-limit";
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(`${salt}:${ip}`),
  );
  return [...new Uint8Array(digest)]
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("")
    .slice(0, 32);
}

// Fixed window rate limit, one row per hashed IP per bucket per minute.
export async function rateLimit(
  db: D1Database,
  request: Request,
  env: Env,
  bucket: string,
  limit: number,
  now: number,
) {
  const key = await ipHash(request, env);
  const windowStart = Math.floor(now / 60000) * 60000;
  const row = await db
    .prepare(
      `INSERT INTO rate_limits (bucket_key, bucket, window_start, count)
       VALUES (?, ?, ?, 1)
       ON CONFLICT(bucket_key, bucket, window_start)
       DO UPDATE SET count = count + 1
       RETURNING count`,
    )
    .bind(key, bucket, windowStart)
    .first<{ count: number }>();
  if ((row?.count ?? 1) > limit) {
    throw new ApiError(429, "Slow down a touch. Too many submissions in a minute.");
  }
  // Opportunistic cleanup of stale windows, cheap and keeps the table tiny.
  if (Math.random() < 0.02) {
    await db
      .prepare("DELETE FROM rate_limits WHERE window_start < ?")
      .bind(windowStart - 3600000)
      .run();
  }
}

export interface QuestSubmissionRow {
  mission_id: string;
  url: string;
  status: "pending" | "approved" | "rejected";
  updated_at: number;
}

export async function ensureQuestTables(db: D1Database) {
  await db.prepare(`CREATE TABLE IF NOT EXISTS quest_profiles (
    handle_key TEXT PRIMARY KEY, handle TEXT NOT NULL,
    wallet TEXT NOT NULL UNIQUE, created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL)`).run();
  await db.prepare(`CREATE TABLE IF NOT EXISTS quest_submissions (
    id INTEGER PRIMARY KEY AUTOINCREMENT, handle_key TEXT NOT NULL, handle TEXT NOT NULL,
    mission_id TEXT NOT NULL, url TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected')),
    created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL)`).run();
  await db.prepare(`CREATE UNIQUE INDEX IF NOT EXISTS quest_submissions_handle_mission_idx ON quest_submissions (handle_key, mission_id)`).run();
  await db.prepare(`CREATE INDEX IF NOT EXISTS quest_submissions_status_idx ON quest_submissions (status, created_at)`).run();
}

// One X handle bound to one EVM wallet, across quest and whitelist.
// A different pairing is rejected, so XP cannot be farmed across wallets.
export async function bindQuestProfile(db: D1Database, handle: string, handleKey: string, wallet: string, now: number) {
  await ensureQuestTables(db);
  const byHandle = await db.prepare("SELECT handle_key, wallet FROM quest_profiles WHERE handle_key = ?").bind(handleKey).first<{handle_key:string;wallet:string}>();
  const byWallet = await db.prepare("SELECT handle_key, wallet FROM quest_profiles WHERE wallet = ?").bind(wallet).first<{handle_key:string;wallet:string}>();
  if (byHandle && byHandle.wallet !== wallet) throw new ApiError(409, "This X handle is already bound to a different wallet. Use the wallet you first registered with.");
  if (byWallet && byWallet.handle_key !== handleKey) throw new ApiError(409, "This wallet is already bound to a different X handle. One wallet, one handle.");
  try {
    const wlH = await db.prepare("SELECT wallet FROM whitelist_applications WHERE handle_key = ?").bind(handleKey).first<{wallet:string}>();
    const wlW = await db.prepare("SELECT handle_key FROM whitelist_applications WHERE wallet = ?").bind(wallet).first<{handle_key:string}>();
    if (wlH && wlH.wallet !== wallet) throw new ApiError(409, "This X handle already applied for whitelist with a different wallet.");
    if (wlW && wlW.handle_key !== handleKey) throw new ApiError(409, "This wallet already applied for whitelist with a different X handle.");
  } catch (err) { if (err instanceof ApiError) throw err; if (!(err instanceof Error && /no such table/i.test(err.message))) throw err; }
  if (!byHandle) await db.prepare("INSERT INTO quest_profiles (handle_key, handle, wallet, created_at, updated_at) VALUES (?, ?, ?, ?, ?)").bind(handleKey, handle, wallet, now, now).run();
  else await db.prepare("UPDATE quest_profiles SET handle = ?, updated_at = ? WHERE handle_key = ?").bind(handle, now, handleKey).run();
}

const STATUS_MISSIONS = new Set(["reply","quote-tweet","create","explore-art"]);
// Proof must be a link belonging to the submitting handle. Reviewer opens it
// and checks the actual follow/like/repost/post before approving XP.
export function cleanProofUrl(raw: unknown, missionId: string, handle: string, handleKey: string): string {
  if (typeof raw !== "string" || raw.trim().length > 300) throw new ApiError(400, "Paste your proof link for this mission.");
  const value = raw.trim();
  const status = value.match(/^https:\/\/(?:www\.)?(?:x\.com|twitter\.com)\/([A-Za-z0-9_]{2,24})\/status\/(\d{5,25})(?:[/?#].*)?$/);
  const profile = value.match(/^https:\/\/(?:www\.)?(?:x\.com|twitter\.com)\/([A-Za-z0-9_]{2,24})(?:\/(following|likes|with_replies))?\/?(?:[?#].*)?$/);
  const match = STATUS_MISSIONS.has(missionId) ? status : profile;
  if (!match) throw new ApiError(400, STATUS_MISSIONS.has(missionId)
    ? "Paste the full link to your own X post, like https://x.com/yourhandle/status/1234567890"
    : "Paste your own X profile link, like https://x.com/yourhandle (add /following or /likes if that shows the proof).");
  const urlHandle = match[1] ?? "";
  if (urlHandle.toLowerCase() !== handleKey) throw new ApiError(400, `That proof belongs to @${urlHandle}, not @${handle}. Submit proof from your own account.`);
  if (STATUS_MISSIONS.has(missionId)) return `https://x.com/${handle}/status/${match[2]}`;
  const tab = (match as RegExpMatchArray)[2];
  return `https://x.com/${handle}${tab ? "/" + tab : ""}`;
}

export async function questState(db: D1Database, handle: string, handleKey: string) {
  await ensureQuestTables(db);
  const profile = await db.prepare("SELECT wallet FROM quest_profiles WHERE handle_key = ?").bind(handleKey).first<{wallet:string}>();
  const { results } = await db.prepare("SELECT mission_id, url, status, updated_at FROM quest_submissions WHERE handle_key = ?").bind(handleKey).all<QuestSubmissionRow>();
  const missions: Record<string, boolean> = {};
  const submissions: Record<string,{missionId:string;url:string;status:string;updatedAt:number}> = {};
  let xp = 0, pendingXp = 0;
  for (const id of Object.keys(QUEST_XP)) missions[id] = false;
  for (const row of results) {
    if (!(row.mission_id in QUEST_XP)) continue;
    submissions[row.mission_id] = { missionId: row.mission_id, url: row.url, status: row.status, updatedAt: row.updated_at };
    if (row.status === "approved") { missions[row.mission_id] = true; xp += QUEST_XP[row.mission_id] ?? 0; }
    if (row.status === "pending") pendingXp += QUEST_XP[row.mission_id] ?? 0;
  }
  return { ok: true, handle, walletMasked: profile ? maskWallet(profile.wallet) : null,
    missions, submissions, xp, pendingXp, totalXp: QUEST_TOTAL_XP, humanPass: null as string | null };
}

// Human verification on every submission (whitelist application, quest
// sync, quote link, leaderboard score). With TURNSTILE_SITE_KEY and
// TURNSTILE_SECRET_KEY set in the Pages environment, the Turnstile token
// is verified with Cloudflare. Otherwise a built in fallback runs: a
// server issued single use math challenge (answer never leaves the
// server), a honeypot field and a minimum fill time. Passing either way
// issues a 15 minute pass so one check covers a session of submissions.
const HUMAN_PASS_MS = 15 * 60 * 1000;
const HUMAN_CHALLENGE_MS = 10 * 60 * 1000;
const HUMAN_MIN_FILL_MS = 1000;

export function humanConfig(env: Env) {
  const siteKey = env.TURNSTILE_SITE_KEY?.trim();
  const secretKey = env.TURNSTILE_SECRET_KEY?.trim();
  return siteKey && secretKey
    ? { mode: "turnstile" as const, turnstileSiteKey: siteKey }
    : { mode: "challenge" as const, turnstileSiteKey: null };
}

export interface HumanProof {
  passToken?: string;
  turnstileToken?: string;
  challengeId?: string;
  answer?: string;
  honeypot?: string;
}

export function cleanHumanProof(raw: unknown): HumanProof {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  const body = raw as Record<string, unknown>;
  const pick = (name: string, max: number) =>
    typeof body[name] === "string" && (body[name] as string).length <= max
      ? (body[name] as string)
      : undefined;
  return {
    passToken: pick("passToken", 80),
    turnstileToken: pick("turnstileToken", 2048),
    challengeId: pick("challengeId", 80),
    answer: pick("answer", 20),
    honeypot: pick("honeypot", 100),
  };
}

function humanTablesMissing(err: unknown): ApiError | null {
  if (err instanceof Error && /no such table/i.test(err.message)) {
    return new ApiError(
      503,
      "The human check backend is warming up. Run migration 0003, then try again in a bit.",
    );
  }
  return null;
}

export async function issueHumanChallenge(db: D1Database) {
  const now = Date.now();
  try {
    await db
      .prepare("DELETE FROM human_challenges WHERE expires_at < ?")
      .bind(now)
      .run();
    const a = 2 + Math.floor(Math.random() * 8);
    const b = 2 + Math.floor(Math.random() * 8);
    const op = ["+", "-", "x"][Math.floor(Math.random() * 3)] ?? "+";
    const [left, right] = op === "-" && b > a ? [b, a] : [a, b];
    const answer =
      op === "+" ? left + right : op === "-" ? left - right : left * right;
    const id = crypto.randomUUID();
    const expiresAt = now + HUMAN_CHALLENGE_MS;
    await db
      .prepare(
        "INSERT INTO human_challenges (id, answer, issued_at, expires_at) VALUES (?, ?, ?, ?)",
      )
      .bind(id, String(answer), now, expiresAt)
      .run();
    return { challengeId: id, question: `What is ${left} ${op} ${right}?`, expiresAt };
  } catch (err) {
    throw humanTablesMissing(err) ?? err;
  }
}

export async function verifyHuman(
  db: D1Database,
  env: Env,
  proof: HumanProof,
  request?: Request,
): Promise<string> {
  const now = Date.now();
  try {
    if (proof.passToken) {
      const pass = await db
        .prepare("SELECT token, expires_at FROM human_passes WHERE token = ?")
        .bind(proof.passToken)
        .first<{ token: string; expires_at: number }>();
      if (pass && pass.expires_at > now) return pass.token;
    }
    if (proof.honeypot) {
      throw new ApiError(400, "Human check failed. Reload the check and try again.");
    }
    const secretKey = env.TURNSTILE_SECRET_KEY?.trim();
    const siteKey = env.TURNSTILE_SITE_KEY?.trim();
    if (secretKey && siteKey) {
      if (!proof.turnstileToken) {
        throw new ApiError(400, "Complete the human check, then submit again.");
      }
      let verified = false;
      try {
        const remoteip = request?.headers.get("CF-Connecting-IP") ?? undefined;
        const response = await fetch(
          "https://challenges.cloudflare.com/turnstile/v0/siteverify",
          {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({
              secret: secretKey,
              response: proof.turnstileToken,
              ...(remoteip ? { remoteip } : {}),
              idempotency_key: crypto.randomUUID(),
            }),
          },
        );
        const data = (await response.json()) as {
          success?: boolean;
          action?: string;
          hostname?: string;
        };
        const allowedHosts = new Set([
          "miniaturearts.xyz",
          "www.miniaturearts.xyz",
          "miniatures-website.pages.dev",
          "localhost",
          "127.0.0.1",
        ]);
        verified =
          data.success === true &&
          (!data.action || data.action === "human-check") &&
          (!data.hostname || allowedHosts.has(data.hostname));
      } catch {
        verified = false;
      }
      if (!verified) {
        throw new ApiError(400, "Human check failed. Complete it again and resubmit.");
      }
    } else {
      if (!proof.challengeId || proof.answer === undefined) {
        throw new ApiError(400, "Answer the human check question, then submit again.");
      }
      const challenge = await db
        .prepare(
          "SELECT id, answer, issued_at, expires_at FROM human_challenges WHERE id = ?",
        )
        .bind(proof.challengeId)
        .first<{ id: string; answer: string; issued_at: number; expires_at: number }>();
      // Single use either way: a wrong answer means a fresh question.
      await db
        .prepare("DELETE FROM human_challenges WHERE id = ?")
        .bind(proof.challengeId)
        .run();
      if (!challenge || challenge.expires_at < now) {
        throw new ApiError(
          400,
          "That human check expired. Answer the new question and resubmit.",
        );
      }
      if (now - challenge.issued_at < HUMAN_MIN_FILL_MS) {
        throw new ApiError(
          400,
          "That was a touch too fast. Answer the new question and resubmit.",
        );
      }
      if (proof.answer.trim() !== challenge.answer) {
        throw new ApiError(400, "Human check answer was off. Try the new question.");
      }
    }
    const token = crypto.randomUUID();
    await db
      .prepare("INSERT INTO human_passes (token, expires_at) VALUES (?, ?)")
      .bind(token, now + HUMAN_PASS_MS)
      .run();
    await db
      .prepare("DELETE FROM human_passes WHERE expires_at < ?")
      .bind(now)
      .run();
    return token;
  } catch (err) {
    throw humanTablesMissing(err) ?? err;
  }
}

// Quote tweet link: must be an x.com or twitter.com status URL belonging
// to the submitting handle. Stored normalized to x.com.
export function cleanQuoteUrl(raw: unknown, handle: string, handleKey: string): string {
  if (typeof raw !== "string" || raw.trim().length > 300) {
    throw new ApiError(400, "Paste the full link to your quote post.");
  }
  const match = raw
    .trim()
    .match(
      /^https:\/\/(?:www\.)?(?:x\.com|twitter\.com)\/([A-Za-z0-9_]{2,24})\/status\/(\d{5,25})(?:[/?#].*)?$/,
    );
  if (!match) {
    throw new ApiError(
      400,
      "Paste the full link to your quote post, like https://x.com/yourhandle/status/1234567890",
    );
  }
  const urlHandle = match[1] ?? "";
  const statusId = match[2] ?? "";
  if (urlHandle.toLowerCase() !== handleKey) {
    throw new ApiError(
      400,
      `That link belongs to @${urlHandle}, not @${handle}. Submit your own quote post.`,
    );
  }
  return `https://x.com/${handle}/status/${statusId}`;
}

// Whitelist campaign. Suggested XP is a guide shown in the UI, not a gate:
// applications below it are accepted and selection weighs XP, leaderboard
// score and community activity. Keep in sync with the Muse copy in
// server/src/actions.ts.
export const WL_SUGGESTED_XP = 300;
export const WALLET_PATTERN = /^0x[0-9a-fA-F]{40}$/;

export function cleanWallet(raw: unknown): string {
  if (typeof raw !== "string" || !WALLET_PATTERN.test(raw.trim())) {
    throw new ApiError(
      400,
      "Use a full EVM wallet address: 0x followed by 40 hex characters.",
    );
  }
  return raw.trim().toLowerCase();
}

// Referrals may name the project accounts, so pattern only, no reserved
// check. Returns null when absent or empty.
export function cleanReferral(raw: unknown): string | null {
  if (raw === undefined || raw === null || raw === "") return null;
  if (typeof raw !== "string") {
    throw new ApiError(400, "Referral handle must be text.");
  }
  const referral = raw.trim().replace(/^@/, "");
  if (!HANDLE_PATTERN.test(referral)) {
    throw new ApiError(
      400,
      "Referral handle: use 2 to 24 letters, numbers or underscores.",
    );
  }
  return referral;
}

export interface WhitelistRow {
  id: number;
  handle_key: string;
  handle: string;
  wallet: string;
  referral_handle: string | null;
  xp_snapshot: number;
  best_score: number;
  status: "pending" | "approved" | "rejected" | "waitlisted";
  created_at: number;
  updated_at: number;
}

export function maskWallet(wallet: string): string {
  return `${wallet.slice(0, 6)}…${wallet.slice(-4)}`;
}

// Public shape: the full wallet is never echoed back, only a masked form.
export function publicApplication(row: WhitelistRow) {
  return {
    handle: row.handle,
    walletMasked: maskWallet(row.wallet),
    referralHandle: row.referral_handle,
    xpSnapshot: row.xp_snapshot,
    bestScore: row.best_score,
    status: row.status,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export async function whitelistEligibility(
  db: D1Database,
  handle: string,
  handleKey: string,
) {
  const quest = await questState(db, handle, handleKey);
  const best = await db
    .prepare("SELECT COALESCE(MAX(score), 0) AS best FROM scores WHERE handle_key = ?")
    .bind(handleKey)
    .first<{ best: number }>();
  return {
    handle,
    xp: quest.xp,
    totalXp: QUEST_TOTAL_XP,
    bestScore: best?.best ?? 0,
    suggestedXp: WL_SUGGESTED_XP,
    meetsSuggested: quest.xp >= WL_SUGGESTED_XP,
  };
}
