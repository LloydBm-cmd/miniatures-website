// Client for the Miniatures backend (leaderboard, quest sync, whitelist).
//
// On the public site this talks to Cloudflare Pages Functions under /api.
// Inside Muse, main.tsx registers an equivalent transport backed by Space
// actions, so the same UI works in both places. If neither is reachable the
// UI shows a graceful offline message and everything local keeps working.

export type LeaderboardScope = "all" | "daily";

export type LeaderboardEntry = {
  rank: number;
  handle: string;
  score: number;
  level: number;
  stars: number;
  createdAt: number;
};

export type LeaderboardResult = {
  scope: LeaderboardScope;
  entries: LeaderboardEntry[];
};

// Human verification proof sent with every submission. With Cloudflare
// Turnstile keys configured the widget token rides along; otherwise the
// built-in challenge answer does. A passing check returns a 15 minute
// pass token the client reuses, so visitors solve one check per session.
export type HumanProof = {
  passToken?: string;
  turnstileToken?: string;
  challengeId?: string;
  answer?: string;
  honeypot?: string;
};

export type HumanConfig = {
  mode: "turnstile" | "challenge";
  turnstileSiteKey: string | null;
};

export type HumanChallenge = {
  challengeId: string;
  question: string;
  expiresAt: number;
};

export type SubmitScoreInput = {
  handle: string;
  level: number;
  score: number;
  stars: number;
  movesUsed: number;
  human?: HumanProof;
};

export type SubmitScoreResult = {
  ok: true;
  rank: number;
  entry: LeaderboardEntry;
  humanPass: string | null;
};

export type QuestSubmission = {
  missionId: string;
  url: string;
  status: "pending" | "approved" | "rejected";
  updatedAt: number;
};

export type QuestProgressResult = {
  handle: string;
  walletMasked?: string | null;
  pendingXp?: number;
  missions: Record<string, boolean>;
  submissions: Record<string, QuestSubmission>;
  xp: number;
  totalXp: number;
  humanPass: string | null;
};

export type SubmitQuoteResult = {
  ok: true;
  submission: QuestSubmission;
  quest: QuestProgressResult;
  humanPass: string | null;
};

export type WhitelistStatusValue =
  | "pending"
  | "approved"
  | "rejected"
  | "waitlisted";

export type WhitelistApplication = {
  handle: string;
  walletMasked: string;
  referralHandle: string | null;
  xpSnapshot: number;
  bestScore: number;
  status: WhitelistStatusValue;
  createdAt: number;
  updatedAt: number;
};

export type WhitelistEligibility = {
  handle: string;
  xp: number;
  totalXp: number;
  bestScore: number;
  suggestedXp: number;
  meetsSuggested: boolean;
};

export type WhitelistStatusResult = {
  ok: true;
  found: boolean;
  application: WhitelistApplication | null;
  eligibility: WhitelistEligibility;
  humanPass: string | null;
};

export type ApplyWhitelistInput = {
  handle: string;
  wallet: string;
  referralHandle?: string;
  human?: HumanProof;
};

export type ApplyWhitelistResult = WhitelistStatusResult & {
  alreadyApplied: boolean;
  conflict: "handle" | "wallet" | null;
};

// Suggested quest XP before applying. A guide, not a gate: applying below
// it is allowed, the form just warns that selection weighs XP.
export const WL_SUGGESTED_XP = 300;

export type BackendTransport = {
  humanConfig: () => Promise<HumanConfig>;
  humanChallenge: () => Promise<HumanChallenge>;
  verifyHuman: (human: HumanProof) => Promise<{ ok: true; humanPass: string }>;
  leaderboard: (scope: LeaderboardScope) => Promise<LeaderboardResult>;
  submitScore: (input: SubmitScoreInput) => Promise<SubmitScoreResult>;
  questProgress: (handle: string) => Promise<QuestProgressResult>;
  submitQuestProof: (
    handle: string,
    wallet: string,
    missionId: string,
    proofUrl: string,
    human?: HumanProof,
  ) => Promise<SubmitQuoteResult>;
  whitelistStatus: (lookup: {
    handle?: string;
    wallet?: string;
  }) => Promise<WhitelistStatusResult>;
  applyWhitelist: (input: ApplyWhitelistInput) => Promise<ApplyWhitelistResult>;
};

declare global {
  interface Window {
    __miniaturesBackend?: BackendTransport;
  }
}

export class BackendError extends Error {
  readonly offline: boolean;
  constructor(message: string, offline = false) {
    super(message);
    this.offline = offline;
  }
}

const HANDLE_KEY = "miniatures-handle-v1";
const WALLET_KEY = "miniatures-wallet-v1";
export const HANDLE_EVENT = "miniatures:handle-changed";
export const SCORE_EVENT = "miniatures:score-submitted";
export const HUMAN_EVENT = "miniatures:human-pass-changed";

const HUMAN_PASS_KEY = "miniatures-human-pass-v1";
// Server pass lasts 15 minutes; stop trusting it locally a minute early.
const HUMAN_PASS_LOCAL_MS = 14 * 60 * 1000;

export function loadHumanPass(): string | null {
  try {
    const raw = window.sessionStorage.getItem(HUMAN_PASS_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { token?: string; expiresAt?: number };
    if (!parsed.token || !parsed.expiresAt || parsed.expiresAt < Date.now()) {
      window.sessionStorage.removeItem(HUMAN_PASS_KEY);
      return null;
    }
    return parsed.token;
  } catch {
    return null;
  }
}

export function saveHumanPass(token: string | null | undefined) {
  if (!token) return;
  try {
    window.sessionStorage.setItem(
      HUMAN_PASS_KEY,
      JSON.stringify({ token, expiresAt: Date.now() + HUMAN_PASS_LOCAL_MS }),
    );
  } catch {
    /* storage unavailable */
  }
  window.dispatchEvent(new CustomEvent(HUMAN_EVENT, { detail: token }));
}

export function clearHumanPass() {
  try {
    window.sessionStorage.removeItem(HUMAN_PASS_KEY);
  } catch {
    /* storage unavailable */
  }
  window.dispatchEvent(new CustomEvent(HUMAN_EVENT, { detail: null }));
}

export const HANDLE_PATTERN = /^@?[A-Za-z0-9_]{2,24}$/;

export function normalizeHandle(raw: string): string {
  return raw.trim().replace(/^@/, "");
}

export function validateHandle(raw: string): string | null {
  const handle = normalizeHandle(raw);
  if (!HANDLE_PATTERN.test(handle)) {
    return "Use 2 to 24 letters, numbers or underscores, like your X handle.";
  }
  return null;
}

export const WALLET_PATTERN = /^0x[0-9a-fA-F]{40}$/;

export function normalizeWallet(raw: string): string {
  return raw.trim().toLowerCase();
}

export function validateWallet(raw: string): string | null {
  if (!WALLET_PATTERN.test(raw.trim())) {
    return "Use a full EVM wallet address: 0x followed by 40 hex characters.";
  }
  return null;
}

export function loadHandle(): string {
  try {
    return window.localStorage.getItem(HANDLE_KEY) ?? "";
  } catch {
    return "";
  }
}

export function saveHandle(handle: string) {
  const clean = normalizeHandle(handle);
  try {
    if (clean) window.localStorage.setItem(HANDLE_KEY, clean);
    else window.localStorage.removeItem(HANDLE_KEY);
  } catch {
    /* storage unavailable */
  }
  window.dispatchEvent(new CustomEvent(HANDLE_EVENT, { detail: clean }));
}

export function loadWallet(): string {
  try { return window.localStorage.getItem(WALLET_KEY) ?? ""; } catch { return ""; }
}
export function saveWallet(wallet: string) {
  try { if (wallet.trim()) window.localStorage.setItem(WALLET_KEY, normalizeWallet(wallet)); } catch { /* ignore */ }
}

async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(path, {
      ...init,
      headers: { "content-type": "application/json", ...(init?.headers ?? {}) },
    });
  } catch {
    throw new BackendError(
      "The site backend is not reachable right now. Your score and quest progress still save on this device, and you can apply again in a bit.",
      true,
    );
  }
  const text = await response.text();
  let data: unknown = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = null;
  }
  if (!response.ok) {
    const message =
      data && typeof data === "object" && "error" in data
        ? String((data as { error: unknown }).error)
        : "";
    if (response.status === 404 || !message) {
      throw new BackendError(
        "The site backend is not live on this copy of the site yet. Play on, everything still saves on this device.",
        true,
      );
    }
    throw new BackendError(message);
  }
  if (!data || typeof data !== "object") {
    throw new BackendError("The backend sent something unexpected. Try again in a bit.", true);
  }
  return data as T;
}

function transport(): BackendTransport {
  if (typeof window !== "undefined" && window.__miniaturesBackend) {
    return window.__miniaturesBackend;
  }
  return {
    humanConfig: () => apiFetch<HumanConfig>("/api/human"),
    humanChallenge: () => apiFetch<HumanChallenge>("/api/human?challenge=1"),
    verifyHuman: (human) =>
      apiFetch<{ ok: true; humanPass: string }>("/api/human", {
        method: "POST",
        body: JSON.stringify({ human }),
      }),
    leaderboard: (scope) =>
      apiFetch<LeaderboardResult>(`/api/leaderboard?scope=${scope}&limit=10`),
    submitScore: (input) =>
      apiFetch<SubmitScoreResult>("/api/leaderboard", {
        method: "POST",
        body: JSON.stringify(input),
      }),
    questProgress: (handle) =>
      apiFetch<QuestProgressResult>(
        `/api/quest?handle=${encodeURIComponent(normalizeHandle(handle))}`,
      ),
    submitQuestProof: (handle, wallet, missionId, proofUrl, human) =>
      apiFetch<SubmitQuoteResult>("/api/quest", {
        method: "POST",
        body: JSON.stringify({ handle: normalizeHandle(handle), wallet: normalizeWallet(wallet), missionId, proofUrl, human }),
      }),
    whitelistStatus: (lookup) => {
      const params = new URLSearchParams();
      if (lookup.handle) params.set("handle", normalizeHandle(lookup.handle));
      if (lookup.wallet) params.set("wallet", normalizeWallet(lookup.wallet));
      return apiFetch<WhitelistStatusResult>(`/api/whitelist?${params.toString()}`);
    },
    applyWhitelist: (input) =>
      apiFetch<ApplyWhitelistResult>("/api/whitelist", {
        method: "POST",
        body: JSON.stringify({
          handle: normalizeHandle(input.handle),
          wallet: normalizeWallet(input.wallet),
          ...(input.referralHandle
            ? { referralHandle: normalizeHandle(input.referralHandle) }
            : {}),
          human: input.human,
        }),
      }),
  };
}

export function fetchHumanConfig() {
  return transport().humanConfig();
}

export function fetchHumanChallenge() {
  return transport().humanChallenge();
}

// Standalone check on first load: passing issues the 15 minute pass every
// submission form then reuses, so no form asks its own question.
export async function verifyHumanCheck(human: HumanProof) {
  const result = await transport().verifyHuman(human);
  saveHumanPass(result.humanPass);
  return result;
}

export function fetchLeaderboard(scope: LeaderboardScope) {
  return transport().leaderboard(scope);
}

export async function submitScore(input: SubmitScoreInput) {
  const result = await transport().submitScore({
    ...input,
    handle: normalizeHandle(input.handle),
  });
  saveHumanPass(result.humanPass);
  void import("./engagement").then((m) => m.track("score_submit", { level: input.level, score: input.score, rank: result.rank }));
  return result;
}

function normalizeQuest(result: QuestProgressResult): QuestProgressResult {
  // Older backend copies may not send submissions yet.
  return {
    ...result,
    submissions: result.submissions ?? {},
    humanPass: result.humanPass ?? null,
  };
}

export async function fetchQuestProgress(handle: string) {
  return normalizeQuest(await transport().questProgress(normalizeHandle(handle)));
}

export async function submitQuestProof(handle: string, wallet: string, missionId: string, proofUrl: string, human?: HumanProof) {
  const result = await transport().submitQuestProof(normalizeHandle(handle), wallet, missionId, proofUrl, human);
  saveHumanPass(result.humanPass);
  saveWallet(wallet);
  void import("./engagement").then((m) => m.track("quest_submit", { missionId }));
  return { ...result, quest: normalizeQuest(result.quest) };
}

export function fetchWhitelistStatus(lookup: { handle?: string; wallet?: string }) {
  return transport().whitelistStatus(lookup);
}

export async function applyWhitelist(input: ApplyWhitelistInput) {
  const result = await transport().applyWhitelist(input);
  saveHumanPass(result.humanPass);
  void import("./engagement").then((m) => m.track("whitelist_apply", {}));
  return result;
}

const STATUS_MISSIONS = new Set(["reply", "quote-tweet", "create", "explore-art"]);
export function validateProofUrl(raw: string, missionId: string, handle: string): string | null {
  const value = raw.trim();
  const status = value.match(/^https:\/\/(?:www\.)?(?:x\.com|twitter\.com)\/([A-Za-z0-9_]{2,24})\/status\/(\d{5,25})(?:[/?#].*)?$/);
  const profile = value.match(/^https:\/\/(?:www\.)?(?:x\.com|twitter\.com)\/([A-Za-z0-9_]{2,24})(?:\/(following|likes|with_replies))?\/?(?:[?#].*)?$/);
  const match = STATUS_MISSIONS.has(missionId) ? status : profile;
  if (!match) return STATUS_MISSIONS.has(missionId)
    ? "Paste the full link to your own X post, like https://x.com/yourhandle/status/1234567890"
    : "Paste your own X profile link, like https://x.com/yourhandle";
  if ((match[1] ?? "").toLowerCase() !== normalizeHandle(handle).toLowerCase())
    return `That proof belongs to @${match[1]}, not @${normalizeHandle(handle)}. Submit proof from your own account.`;
  return null;
}
export function validateQuoteUrl(raw: string, handle: string): string | null {
  const match = raw
    .trim()
    .match(
      /^https:\/\/(?:www\.)?(?:x\.com|twitter\.com)\/([A-Za-z0-9_]{2,24})\/status\/(\d{5,25})(?:[/?#].*)?$/,
    );
  if (!match) {
    return "Paste the full link to your quote post, like https://x.com/yourhandle/status/1234567890";
  }
  const urlHandle = match[1] ?? "";
  if (urlHandle.toLowerCase() !== normalizeHandle(handle).toLowerCase()) {
    return `That link belongs to @${urlHandle}, not @${normalizeHandle(handle)}. Submit your own quote post.`;
  }
  return null;
}
