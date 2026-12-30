// Engagement saving: every meaningful action is recorded in the D1
// backend via /api/engagement. Events queue in localStorage when
// offline and flush on next load/action, so nothing is lost to a
// dropped connection. Anonymous visitor id only; handle/wallet attach
// when the visitor already registered them. Never blocks the UI.
import { loadHandle, loadWallet } from "./backend";

const VISITOR_KEY = "miniatures-visitor-v1";
const QUEUE_KEY = "miniatures-engagement-queue-v1";

export function visitorId(): string {
  try {
    let id = window.localStorage.getItem(VISITOR_KEY);
    if (!id) {
      id = `v_${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36)}`;
      window.localStorage.setItem(VISITOR_KEY, id);
    }
    return id;
  } catch { return "v_anonymous"; }
}

type Event = { type: string; detail?: unknown; at: number };

function readQueue(): Event[] {
  try { return JSON.parse(window.localStorage.getItem(QUEUE_KEY) ?? "[]") as Event[]; }
  catch { return []; }
}
function writeQueue(q: Event[]) {
  try { window.localStorage.setItem(QUEUE_KEY, JSON.stringify(q.slice(-100))); } catch { /* ignore */ }
}

async function send(event: Event): Promise<boolean> {
  try {
    const res = await fetch("/api/engagement", {
      method: "POST", keepalive: true,
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        type: event.type, detail: event.detail ?? null,
        visitorId: visitorId(), handle: loadHandle() || null,
        wallet: loadWallet() || null,
      }),
    });
    return res.ok;
  } catch { return false; }
}

export function track(type: string, detail?: unknown) {
  if (typeof window === "undefined") return;
  const event: Event = { type, detail, at: Date.now() };
  void (async () => {
    const queued = readQueue();
    for (const old of queued) { if (await send(old)) writeQueue(readQueue().filter((e) => e.at !== old.at)); }
    if (!(await send(event))) writeQueue([...readQueue(), event]);
  })();
}

export function saveProgressRemote(progress: unknown) {
  track("game_progress", progress);
}

export async function loadProgressRemote<T>(): Promise<T | null> {
  const identity = (loadWallet() || loadHandle() || visitorId()).toLowerCase();
  try {
    const res = await fetch(`/api/engagement?identity=${encodeURIComponent(identity)}`);
    if (!res.ok) return null;
    const data = (await res.json()) as { progress: T | null };
    return data.progress;
  } catch { return null; }
}
