import { useEffect, useRef, useState } from "react";
import {
  HUMAN_EVENT,
  fetchHumanChallenge,
  fetchHumanConfig,
  loadHumanPass,
  verifyHumanCheck,
  type HumanChallenge,
  type HumanConfig,
  type HumanProof,
} from "./backend";

// Human verification, shown once when the site loads. The gate panel at
// the bottom of the screen holds the only challenge on the site: passing
// it earns a 15 minute pass that covers every submission (quest sync,
// quote link, leaderboard score, whitelist application), so no form asks
// its own question. Forms render HumanCheck, which only reports the pass
// state and can reopen the gate. Browsing needs no check: the panel can
// be dismissed, and it stays away until a pass is earned and expires.
// When Cloudflare Turnstile keys are configured on the backend the gate
// renders the Turnstile widget; otherwise it runs the built-in fallback,
// a server-issued math question with a honeypot field.

declare global {
  interface Window {
    turnstile?: {
      render: (
        element: HTMLElement,
        options: {
          sitekey: string;
          theme?: string;
          action?: string;
          size?: string;
          callback: (token: string) => void;
          "expired-callback"?: () => void;
          "error-callback"?: () => void;
        },
      ) => string;
      reset: (widgetId?: string) => void;
      remove: (widgetId: string) => void;
    };
  }
}

let configPromise: Promise<HumanConfig> | null = null;
function loadConfig(): Promise<HumanConfig> {
  if (!configPromise) {
    configPromise = fetchHumanConfig().catch((err) => {
      configPromise = null;
      throw err;
    });
  }
  return configPromise;
}

let turnstileScript: Promise<void> | null = null;
function loadTurnstileScript(): Promise<void> {
  if (window.turnstile) return Promise.resolve();
  if (!turnstileScript) {
    turnstileScript = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
      script.async = true;
      script.onload = () => resolve();
      script.onerror = () => {
        turnstileScript = null;
        reject(new Error("Turnstile script failed to load."));
      };
      document.head.appendChild(script);
    });
  }
  return turnstileScript;
}

export const OPEN_HUMAN_GATE_EVENT = "miniatures:open-human-gate";
const GATE_DISMISSED_KEY = "miniatures-human-gate-dismissed-v1";

let sharedChallenge: Promise<HumanChallenge> | null = null;
function loadSharedChallenge(force: boolean): Promise<HumanChallenge> {
  if (force || !sharedChallenge) {
    sharedChallenge = fetchHumanChallenge().catch((err) => {
      sharedChallenge = null;
      throw err;
    });
  }
  return sharedChallenge;
}

function HumanChallengeWidget({
  idPrefix,
  refreshKey = 0,
  onProof,
}: {
  idPrefix: string;
  refreshKey?: number;
  onProof: (proof: HumanProof | null) => void;
}) {
  // The gate only mounts this while no pass is live.
  const [pass, setPass] = useState<string | null>(() =>
    typeof window === "undefined" ? null : loadHumanPass(),
  );
  const [config, setConfig] = useState<HumanConfig | null>(null);
  const [challenge, setChallenge] = useState<HumanChallenge | null>(null);
  const [answer, setAnswer] = useState("");
  const [honeypot, setHoneypot] = useState("");
  const [loadError, setLoadError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const widgetRef = useRef<HTMLDivElement>(null);
  const widgetIdRef = useRef<string | null>(null);
  const proofRef = useRef(onProof);
  proofRef.current = onProof;

  useEffect(() => {
    const onPass = () => setPass(loadHumanPass());
    window.addEventListener(HUMAN_EVENT, onPass);
    return () => window.removeEventListener(HUMAN_EVENT, onPass);
  }, []);

  useEffect(() => {
    if (pass) {
      proofRef.current({ passToken: pass });
      return;
    }
    let cancelled = false;
    setLoadError("");
    setAnswer("");
    setChallenge(null);
    proofRef.current(null);
    void (async () => {
      try {
        const loaded = await loadConfig();
        if (cancelled) return;
        setConfig(loaded);
        if (loaded.mode === "challenge") {
          const next = await loadSharedChallenge(refreshKey > 0 || attempt > 0).catch(() => null);
          if (cancelled) return;
          if (next) setChallenge(next);
          else throw new Error("challenge unavailable");
        }
      } catch {
        if (!cancelled) {
          setLoadError(
            "The check could not load just now. Browsing still works, and submissions will offer the check again.",
          );
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [pass, refreshKey, attempt]);

  // Turnstile widget lifecycle.
  useEffect(() => {
    if (pass || config?.mode !== "turnstile" || !config.turnstileSiteKey) return;
    let cancelled = false;
    void (async () => {
      try {
        await loadTurnstileScript();
        if (cancelled || !widgetRef.current || !window.turnstile) return;
        widgetRef.current.innerHTML = "";
        widgetIdRef.current = window.turnstile.render(widgetRef.current, {
          sitekey: config.turnstileSiteKey as string,
          theme: "dark",
          action: "human-check",
          size: "flexible",
          callback: (token) => proofRef.current({ turnstileToken: token }),
          "expired-callback": () => proofRef.current(null),
          "error-callback": () => proofRef.current(null),
        });
      } catch {
        if (!cancelled) {
          setLoadError("The human check could not load. Try again in a bit.");
        }
      }
    })();
    return () => {
      cancelled = true;
      if (widgetIdRef.current && window.turnstile) {
        try {
          window.turnstile.remove(widgetIdRef.current);
        } catch {
          /* widget already gone */
        }
        widgetIdRef.current = null;
      }
    };
  }, [pass, config, refreshKey, attempt]);

  useEffect(() => {
    if (pass || config?.mode !== "challenge") return;
    if (challenge && answer.trim()) {
      proofRef.current({
        challengeId: challenge.challengeId,
        answer: answer.trim(),
        honeypot,
      });
    } else {
      proofRef.current(null);
    }
  }, [pass, config, challenge, answer, honeypot]);

  if (pass) return null;

  return (
    <div>
      {/* Honeypot: real visitors never see or fill this. */}
      <input
        type="text"
        name="website"
        value={honeypot}
        onChange={(event) => setHoneypot(event.target.value)}
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
        className="absolute -left-[9999px] h-0 w-0 opacity-0"
      />
      {loadError ? (
        <div className="mt-2">
          <p className="text-sm font-semibold text-[#fda4af]" role="alert">
            {loadError}
          </p>
          <button
            type="button"
            onClick={() => setAttempt((a) => a + 1)}
            className="pixel-btn mt-2 bg-[var(--cyan)] px-3 py-2 font-pixel text-[9px] text-[#062a33]"
          >
            TRY THE CHECK AGAIN
          </button>
        </div>
      ) : !config ? (
        <p className="mt-2 text-sm font-semibold text-[var(--dim)]" role="status">
          Loading Cloudflare verification...
        </p>
      ) : config.mode === "turnstile" ? (
        <div ref={widgetRef} className="mt-2 min-h-[65px]" aria-label="Cloudflare Turnstile human verification" />
      ) : (
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <label
            htmlFor={`${idPrefix}-human-answer`}
            className="text-sm font-semibold"
          >
            {challenge ? challenge.question : "One second..."}
          </label>
          <input
            id={`${idPrefix}-human-answer`}
            value={answer}
            onChange={(event) => setAnswer(event.target.value)}
            inputMode="numeric"
            autoComplete="off"
            maxLength={6}
            placeholder="answer"
            disabled={!challenge}
            className="w-24 border-2 border-[var(--border)] bg-black px-3 py-2 font-semibold text-[var(--text)] placeholder:text-[var(--dim)]"
          />
          <button
            type="button"
            onClick={() => setAttempt((a) => a + 1)}
            className="text-sm font-semibold text-[var(--cyan)] underline"
          >
            New question
          </button>
        </div>
      )}
    </div>
  );
}

/* Form-side status only. The challenge itself lives in the gate, so a
   page with two forms never shows two questions. */
export function HumanCheck({
  onProof,
}: {
  idPrefix: string;
  refreshKey?: number;
  onProof: (proof: HumanProof | null) => void;
}) {
  const [pass, setPass] = useState<string | null>(() =>
    typeof window === "undefined" ? null : loadHumanPass(),
  );
  const proofRef = useRef(onProof);
  proofRef.current = onProof;

  useEffect(() => {
    const onPass = () => setPass(loadHumanPass());
    window.addEventListener(HUMAN_EVENT, onPass);
    const timer = window.setInterval(onPass, 15000);
    return () => {
      window.removeEventListener(HUMAN_EVENT, onPass);
      window.clearInterval(timer);
    };
  }, []);

  useEffect(() => {
    proofRef.current(pass ? { passToken: pass } : null);
  }, [pass]);

  if (pass) {
    return (
      <div
        className="border-2 border-[var(--accent)] bg-black/40 px-3 py-2.5 text-sm font-semibold text-[var(--accent)]"
        role="status"
      >
        Human check passed. Submissions are covered for 15 minutes.
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-2 border-[var(--border)] bg-black/40 px-3 py-2.5">
      <p className="text-sm font-semibold">
        Human check required before submitting.
        <span className="block text-xs font-normal text-[var(--dim)]">
          One pass covers every form for 15 minutes.
        </span>
      </p>
      <button
        type="button"
        onClick={() =>
          window.dispatchEvent(new CustomEvent(OPEN_HUMAN_GATE_EVENT))
        }
        className="pixel-btn bg-[var(--cyan)] px-3 py-2.5 font-pixel text-[9px] text-[#062a33]"
      >
        DO THE HUMAN CHECK
      </button>
    </div>
  );
}

function gateDismissed(): boolean {
  try {
    return window.sessionStorage.getItem(GATE_DISMISSED_KEY) === "1";
  } catch {
    return false;
  }
}

/* First-load panel. Prominent, but never a wall: dismiss it and browse
   freely, submissions simply ask for the check again. A live pass keeps
   it hidden; when the pass expires it returns. */
export function HumanGate() {
  const [open, setOpen] = useState(
    () =>
      typeof window !== "undefined" && !loadHumanPass() && !gateDismissed(),
  );
  const [proof, setProof] = useState<HumanProof | null>(null);
  const [message, setMessage] = useState("");
  const [verifying, setVerifying] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    const sync = () => {
      // A live pass closes the panel. An expired pass never reopens it on
      // its own: browsing is never interrupted, and the next submission
      // form offers the check again.
      if (loadHumanPass()) setOpen(false);
    };
    const reopen = () => {
      try {
        window.sessionStorage.removeItem(GATE_DISMISSED_KEY);
      } catch {
        /* storage unavailable */
      }
      setMessage("");
      setOpen(true);
    };
    window.addEventListener(HUMAN_EVENT, sync);
    window.addEventListener(OPEN_HUMAN_GATE_EVENT, reopen);
    return () => {
      window.removeEventListener(HUMAN_EVENT, sync);
      window.removeEventListener(OPEN_HUMAN_GATE_EVENT, reopen);
    };
  }, []);

  function dismiss() {
    try {
      window.sessionStorage.setItem(GATE_DISMISSED_KEY, "1");
    } catch {
      /* storage unavailable */
    }
    setOpen(false);
  }

  async function verify() {
    if (!proof || verifying) return;
    setVerifying(true);
    setMessage("");
    try {
      await verifyHumanCheck(proof);
      setOpen(false);
    } catch (err) {
      setMessage(
        err instanceof Error
          ? err.message
          : "Human check failed. Try the new question.",
      );
      setProof(null);
      setRefreshKey((key) => key + 1);
    } finally {
      setVerifying(false);
    }
  }

  // Turnstile is one tap: verify as soon as Cloudflare issues a token,
  // no extra VERIFY ME press. Math fallback still uses the button.
  useEffect(() => {
    if (open && proof?.turnstileToken && !verifying) void verify();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, proof?.turnstileToken]);

  if (!open) return null;

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-40 px-3 pb-safe">
      <section
        aria-label="Human verification. Optional for browsing, needed before submitting."
        className="pop-in pointer-events-auto relative mx-auto mb-2 w-full max-w-md border-2 border-[var(--accent)] bg-[var(--surface)] p-3 shadow-[0_-6px_0_0_rgba(0,0,0,0.85)] sm:mb-3 sm:max-w-xl sm:p-5"
      >
        <button
          type="button"
          onClick={dismiss}
          aria-label="Close human check panel"
          className="absolute right-1.5 top-1.5 flex h-10 w-10 items-center justify-center font-pixel text-sm text-[var(--dim)]"
        >
          ✕
        </button>
        <p className="font-pixel text-[9px] leading-relaxed text-[var(--accent)]">
          HUMAN CHECK · OPTIONAL TO BROWSE <span aria-hidden="true" className="blink">▮</span>
        </p>
        <h2 className="font-display mt-1 pr-10 text-base leading-tight sm:mt-1.5 sm:text-2xl">
          QUICK HUMAN CHECK
        </h2>
        <p className="mt-1 hidden text-[13px] leading-relaxed text-[var(--dim)] sm:mt-1.5 sm:block sm:text-sm">
          Pass once and submissions are covered for 15 minutes. Looking
          around needs no check at all.
        </p>
        <form
          className="mt-3"
          onSubmit={(event) => {
            event.preventDefault();
            void verify();
          }}
        >
          <HumanChallengeWidget
            idPrefix="gate"
            refreshKey={refreshKey}
            onProof={setProof}
          />
          {message && (
            <p role="alert" className="mt-2 text-sm font-semibold text-[#fda4af]">
              {message}
            </p>
          )}
          <div className="mt-3 grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
            <button
              type="submit"
              disabled={!proof || verifying}
              className="pixel-btn bg-[var(--accent)] px-4 py-3 font-pixel text-[10px] text-[var(--accent-ink)] disabled:opacity-50 sm:px-5"
            >
              {verifying ? "CHECKING" : "VERIFY ME"}
            </button>
            <button
              type="button"
              onClick={dismiss}
              aria-label="Dismiss human check and browse first"
              className="pixel-btn border-2 border-[var(--text)] px-4 py-3 font-pixel text-[10px] text-[var(--text)] sm:px-5"
            >
              DISMISS · BROWSE
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
