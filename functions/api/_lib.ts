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
  opensea: 100,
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

const MAX_BODY_BYTES = 2048;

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

export async function questState(db: D1Database, handle: string, handleKey: string) {
  const { results } = await db
    .prepare("SELECT mission_id FROM quest_progress WHERE handle_key = ?")
    .bind(handleKey)
    .all<{ mission_id: string }>();
  const missions: Record<string, boolean> = {};
  let xp = 0;
  for (const missionId of Object.keys(QUEST_XP)) missions[missionId] = false;
  for (const row of results) {
    if (row.mission_id in QUEST_XP) {
      missions[row.mission_id] = true;
      xp += QUEST_XP[row.mission_id] ?? 0;
    }
  }
  return { ok: true, handle, missions, xp, totalXp: QUEST_TOTAL_XP };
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
