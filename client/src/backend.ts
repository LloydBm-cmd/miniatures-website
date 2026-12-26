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

export type SubmitScoreInput = {
  handle: string;
  level: number;
  score: number;
  stars: number;
  movesUsed: number;
};

export type SubmitScoreResult = {
  ok: true;
  rank: number;
  entry: LeaderboardEntry;
};

export type QuestProgressResult = {
  handle: string;
  missions: Record<string, boolean>;
  xp: number;
  totalXp: number;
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
};

export type ApplyWhitelistInput = {
  handle: string;
  wallet: string;
  referralHandle?: string;
};

export type ApplyWhitelistResult = WhitelistStatusResult & {
  alreadyApplied: boolean;
  conflict: "handle" | "wallet" | null;
};

// Suggested quest XP before applying. A guide, not a gate: applying below
// it is allowed, the form just warns that selection weighs XP.
export const WL_SUGGESTED_XP = 300;

export type BackendTransport = {
  leaderboard: (scope: LeaderboardScope) => Promise<LeaderboardResult>;
  submitScore: (input: SubmitScoreInput) => Promise<SubmitScoreResult>;
  questProgress: (handle: string) => Promise<QuestProgressResult>;
  setQuestMission: (
    handle: string,
    missionId: string,
    completed: boolean,
  ) => Promise<QuestProgressResult>;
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
export const HANDLE_EVENT = "miniatures:handle-changed";
export const SCORE_EVENT = "miniatures:score-submitted";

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
    setQuestMission: (handle, missionId, completed) =>
      apiFetch<QuestProgressResult>("/api/quest", {
        method: "POST",
        body: JSON.stringify({
          handle: normalizeHandle(handle),
          missionId,
          completed,
        }),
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
        }),
      }),
  };
}

export function fetchLeaderboard(scope: LeaderboardScope) {
  return transport().leaderboard(scope);
}

export function submitScore(input: SubmitScoreInput) {
  return transport().submitScore({ ...input, handle: normalizeHandle(input.handle) });
}

export function fetchQuestProgress(handle: string) {
  return transport().questProgress(normalizeHandle(handle));
}

export function setQuestMission(handle: string, missionId: string, completed: boolean) {
  return transport().setQuestMission(normalizeHandle(handle), missionId, completed);
}

export function fetchWhitelistStatus(lookup: { handle?: string; wallet?: string }) {
  return transport().whitelistStatus(lookup);
}

export function applyWhitelist(input: ApplyWhitelistInput) {
  return transport().applyWhitelist(input);
}
