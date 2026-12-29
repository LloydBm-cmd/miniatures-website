import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import {
  BackendError,
  HANDLE_EVENT,
  clearHumanPass,
  loadHumanPass,
  WL_SUGGESTED_XP,
  applyWhitelist,
  fetchWhitelistStatus,
  loadHandle,
  normalizeHandle,
  saveHandle,
  validateHandle,
  validateWallet,
  type WhitelistApplication,
  type WhitelistEligibility,
  type HumanProof,
  type WhitelistStatusValue,
} from "./backend";
import { HumanCheck } from "./human-check";
import { TASKS, type QuestState } from "./quest";

const GOLD = "#facc15";
const GOLD_INK = "#3a2a02";

const STATUS_LABEL: Record<WhitelistStatusValue, string> = {
  pending: "PENDING REVIEW",
  approved: "APPROVED",
  waitlisted: "WAITLISTED",
  rejected: "NOT THIS ROUND",
};

const STATUS_BODY: Record<WhitelistStatusValue, string> = {
  pending:
    "Your application is in. Keep stacking quest XP, leaderboard score and community noise while selection runs. Every bit counts.",
  approved:
    "You are on the whitelist. Watch @MiniaturePixels for what comes next and keep your wallet ready.",
  waitlisted:
    "You are on the waitlist for a spot. Keep earning XP and climbing the board. If a spot opens, the loudest skulls move first.",
  rejected:
    "Not this round. The quest, the game and the community are still wide open, and the next round rewards the skulls who stayed loud.",
};

const STEPS = [
  {
    title: "1. EARN QUEST XP",
    color: "var(--accent)",
    body: "Run the follow and engage quest in the Quests view. Follow the project and the founder, stir the replies, quote the campaign post on the profile and submit the link, make something in the studio. Sync your handle so your XP counts on the backend.",
    href: "#quest",
    label: "OPEN THE QUEST",
  },
  {
    title: "2. POP SKULLS, CLIMB THE BOARD",
    color: "var(--pink)",
    body: "Play Pixel Pop Panic and submit your winning scores to the leaderboard under the same handle. A loud score is proof you actually play with the crew.",
    href: "#game",
    label: "PLAY THE GAME",
  },
  {
    title: "3. DROP YOUR WALLET",
    color: GOLD,
    body: "Apply with your X handle and wallet address. Selection weighs quest XP, leaderboard presence and community activity. No fixed number of spots has been announced and nothing is guaranteed, so earn it loud.",
    href: "#whitelist-apply",
    label: "APPLY BELOW",
  },
];

export function Whitelist({ questDone }: { questDone: QuestState }) {
  const [handle, setHandle] = useState(() =>
    typeof window === "undefined" ? "" : loadHandle(),
  );
  const [wallet, setWallet] = useState("");
  const [referral, setReferral] = useState("");
  const [eligibility, setEligibility] = useState<WhitelistEligibility | null>(null);
  const [checking, setChecking] = useState(false);
  const [applying, setApplying] = useState(false);
  const [application, setApplication] = useState<WhitelistApplication | null>(null);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [statusLookup, setStatusLookup] = useState("");
  const [statusChecking, setStatusChecking] = useState(false);
  const [humanProof, setHumanProof] = useState<HumanProof | null>(null);
  const [humanRefresh, setHumanRefresh] = useState(0);
  const [statusResult, setStatusResult] = useState<{
    found: boolean;
    application: WhitelistApplication | null;
    message: string;
  } | null>(null);
  const checkedHandleRef = useRef("");

  const totalXp = TASKS.reduce((sum, t) => sum + t.xp, 0);
  const localXp = TASKS.filter((t) => questDone[t.id]).reduce(
    (sum, t) => sum + t.xp,
    0,
  );
  const serverXp =
    eligibility && eligibility.handle.toLowerCase() === normalizeHandle(handle).toLowerCase()
      ? eligibility.xp
      : 0;
  const xp = Math.max(localXp, serverXp);
  const bestScore =
    eligibility && eligibility.handle.toLowerCase() === normalizeHandle(handle).toLowerCase()
      ? eligibility.bestScore
      : 0;
  const meetsSuggested = xp >= WL_SUGGESTED_XP;
  const xpPct = Math.min(100, Math.round((xp / totalXp) * 100));
  const suggestedPct = Math.round((WL_SUGGESTED_XP / totalXp) * 100);

  const checkEligibility = useCallback(async (rawHandle: string) => {
    const clean = normalizeHandle(rawHandle);
    if (validateHandle(clean)) return;
    setChecking(true);
    try {
      const result = await fetchWhitelistStatus({ handle: clean });
      setEligibility(result.eligibility);
      if (result.application) setApplication(result.application);
      checkedHandleRef.current = clean.toLowerCase();
    } catch {
      // Offline or backend warming up. Local XP still drives the meter.
    } finally {
      setChecking(false);
    }
  }, []);

  useEffect(() => {
    const saved = loadHandle();
    if (saved) void checkEligibility(saved);
  }, [checkEligibility]);

  useEffect(() => {
    const onHandle = (event: Event) => {
      const next = String((event as CustomEvent).detail ?? "");
      setHandle((prev) => (prev === next ? prev : next));
      if (next && next.toLowerCase() !== checkedHandleRef.current) {
        void checkEligibility(next);
      }
    };
    window.addEventListener(HANDLE_EVENT, onHandle);
    return () => window.removeEventListener(HANDLE_EVENT, onHandle);
  }, [checkEligibility]);

  const shareUrl = useMemo(() => {
    const text =
      "I just applied for the Miniatures whitelist. 3,333 3D interactive characters hiding in shadow, reveal after mint out. Quest XP stacked, Pixel Pop Panic scores on the board. Earn your spot @MiniaturePixels";
    return `https://x.com/intent/post?text=${encodeURIComponent(text)}`;
  }, []);

  async function submitApplication(event: FormEvent) {
    event.preventDefault();
    setError("");
    setNotice("");
    const handleProblem = validateHandle(handle);
    if (handleProblem) {
      setError(handleProblem);
      return;
    }
    const walletProblem = validateWallet(wallet);
    if (walletProblem) {
      setError(walletProblem);
      return;
    }
    if (referral.trim()) {
      const referralProblem = validateHandle(referral);
      if (referralProblem) {
        setError(`Referral handle: ${referralProblem}`);
        return;
      }
      if (normalizeHandle(referral).toLowerCase() === normalizeHandle(handle).toLowerCase()) {
        setError("Your referral cannot be yourself. Bring a friend instead.");
        return;
      }
    }
    const pass = loadHumanPass();
    const proof: HumanProof | null = pass ? { passToken: pass } : humanProof;
    if (!proof) {
      setError("Complete the human check first, then apply.");
      return;
    }
    setApplying(true);
    try {
      const result = await applyWhitelist({
        handle,
        wallet,
        referralHandle: referral.trim() ? referral : undefined,
        human: proof,
      });
      saveHandle(handle);
      setEligibility(result.eligibility);
      setApplication(result.application);
      if (result.conflict === "handle") {
        setNotice(
          "That handle already applied with a different wallet. The original application stands. Message @Llord_boomer if the wallet needs changing.",
        );
      } else if (result.conflict === "wallet") {
        setNotice(
          "That wallet already applied under a different handle. The original application stands, one spot per wallet.",
        );
      } else if (result.alreadyApplied) {
        setNotice(
          "You are already in. Your XP and best score snapshot just refreshed, so keep stacking both.",
        );
      } else {
        setNotice(
          meetsSuggested
            ? "Application in. Status pending review. Now go make some noise so selection sees you."
            : `Application in with ${xp} XP. Status pending review. Stack more quest XP past ${WL_SUGGESTED_XP} to strengthen your case.`,
        );
      }
    } catch (err) {
      clearHumanPass();
      setHumanRefresh((r) => r + 1);
      setError(
        err instanceof BackendError || err instanceof Error
          ? err.message
          : "Application failed. Try again in a bit.",
      );
    } finally {
      setApplying(false);
    }
  }

  async function checkStatus(event: FormEvent) {
    event.preventDefault();
    const raw = statusLookup.trim();
    if (!raw) {
      setStatusResult({ found: false, application: null, message: "Enter your X handle or wallet address first." });
      return;
    }
    const isWallet = raw.toLowerCase().startsWith("0x");
    if (isWallet && validateWallet(raw)) {
      setStatusResult({ found: false, application: null, message: validateWallet(raw) ?? "" });
      return;
    }
    if (!isWallet && validateHandle(raw)) {
      setStatusResult({ found: false, application: null, message: validateHandle(raw) ?? "" });
      return;
    }
    setStatusChecking(true);
    try {
      const result = await fetchWhitelistStatus(
        isWallet ? { wallet: raw } : { handle: raw },
      );
      setStatusResult({
        found: result.found,
        application: result.application,
        message: result.found
          ? ""
          : "No application found for that yet. Run the quest, pop some skulls, then apply above.",
      });
    } catch (err) {
      setStatusResult({
        found: false,
        application: null,
        message:
          err instanceof Error
            ? err.message
            : "Status check failed. Try again in a bit.",
      });
    } finally {
      setStatusChecking(false);
    }
  }

  return (
    <section id="whitelist" className="relative mt-14 scroll-mt-28 sm:mt-20" aria-label="Whitelist quest">
      <p className="font-pixel text-[10px] leading-relaxed" style={{ color: GOLD }}>
        QUESTS · WHITELIST <span className="blink text-[var(--accent)]">▮</span>
      </p>
      <div className="mt-3 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl leading-tight sm:text-4xl">
            EARN YOUR WHITELIST SPOT
          </h2>
          <p className="mt-3 max-w-2xl leading-relaxed text-[var(--dim)]">
            Spots are earned, not asked for. No fixed number of spots has
            been announced. Bring your quest XP, your best Pixel Pop Panic
            score and your loudest replies. The quest holds {totalXp} XP in
            total, with {WL_SUGGESTED_XP} XP as the suggested bar.
          </p>
        </div>
        <div
          className="bg-[var(--surface)] px-5 py-4 text-center"
          style={{ boxShadow: `inset 0 6px 0 0 ${GOLD}` }}
        >
          <p className="font-pixel text-sm" style={{ color: GOLD }}>
            {xp} / {totalXp} XP
          </p>
          <p className="mt-1 text-sm font-semibold">
            {meetsSuggested ? "Past the suggested bar" : `${WL_SUGGESTED_XP} XP suggested`}
          </p>
          <p className="text-xs text-[var(--dim)]">
            Best score {bestScore > 0 ? bestScore.toLocaleString() : "not on the board yet"}
          </p>
        </div>
      </div>

      <div className="mt-6 grid gap-3 lg:grid-cols-3">
        {STEPS.map((step) => (
          <article
            key={step.title}
            className="border-2 border-[var(--border)] bg-[var(--surface)] p-5"
            style={{ boxShadow: `inset 0 6px 0 0 ${step.color}` }}
          >
            <h3 className="font-pixel text-[11px] leading-relaxed" style={{ color: step.color }}>
              {step.title}
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[var(--dim)]">{step.body}</p>
            <a
              href={step.href}
              className="pixel-btn mt-4 inline-block px-3 py-2 font-pixel text-[9px] text-black"
              style={{ background: step.color }}
            >
              {step.label}
            </a>
          </article>
        ))}
      </div>

      <div className="mt-6 grid gap-3 lg:grid-cols-5">
        <form
          id="whitelist-apply"
          className="scroll-mt-28 border-2 bg-[var(--surface)] p-5 lg:col-span-3"
          style={{ borderColor: GOLD }}
          onSubmit={(event) => void submitApplication(event)}
        >
          <h3 className="font-pixel text-[11px] leading-relaxed" style={{ color: GOLD }}>
            WHITELIST APPLICATION
          </h3>
          <p className="mt-2 text-sm leading-relaxed text-[var(--dim)]">
            One application per handle and per wallet. Wallet address only. We will
            never ask for your seed phrase or private key, and anyone who does is
            not us.
          </p>

          <div className="mt-5">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <span className="text-sm font-bold">Eligibility meter</span>
              <span className="text-xs font-semibold text-[var(--dim)]">
                {checking ? "Checking the backend..." : `${xp} XP · best score ${bestScore.toLocaleString()}`}
              </span>
            </div>
            <div
              className="relative mt-2 h-5 border-2 border-[var(--border)] bg-black/60"
              role="progressbar"
              aria-valuenow={xp}
              aria-valuemin={0}
              aria-valuemax={totalXp}
              aria-label={`Quest XP ${xp} of ${totalXp}, ${WL_SUGGESTED_XP} suggested to apply`}
            >
              <div
                className="h-full transition-all duration-500"
                style={{
                  width: `${xpPct}%`,
                  background: meetsSuggested ? "var(--accent)" : GOLD,
                  backgroundImage:
                    "repeating-linear-gradient(90deg, rgba(0,0,0,0.25) 0 10px, transparent 10px 20px)",
                }}
              />
              <span
                aria-hidden="true"
                className="absolute -top-1 h-6 w-1 bg-white"
                style={{ left: `calc(${suggestedPct}% - 2px)` }}
              />
            </div>
            <div className="mt-1.5 flex justify-between text-[11px] font-semibold text-[var(--dim)]" aria-hidden="true">
              <span>0 XP</span>
              <span className="text-white">{WL_SUGGESTED_XP} XP suggested</span>
              <span>{totalXp} XP max</span>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-[var(--dim)]">
              How to read this meter: the fill is your quest XP, the higher of
              what this device has recorded and what the backend holds for your
              handle. The white marker is the {WL_SUGGESTED_XP} XP suggested
              bar, not a lock. Below it you can still apply, your case just
              gets stronger as XP climbs. Your best Pixel Pop Panic score is
              counted separately in selection and does not move this meter.
              Sync your quest handle in the Quests view so backend XP counts
              too.
            </p>
          </div>

          <div className="mt-5 grid gap-4">
            <div>
              <label htmlFor="wl-handle" className="text-sm font-bold">
                X handle
              </label>
              <input
                id="wl-handle"
                value={handle}
                onChange={(event) => setHandle(event.target.value)}
                onBlur={() => void checkEligibility(handle)}
                placeholder="your X handle"
                autoComplete="username"
                maxLength={25}
                className="mt-1 w-full border-2 border-[var(--border)] bg-black px-3 py-2.5 font-semibold text-[var(--text)] placeholder:text-[var(--dim)]"
              />
            </div>
            <div>
              <label htmlFor="wl-wallet" className="text-sm font-bold">
                Wallet address
              </label>
              <input
                id="wl-wallet"
                value={wallet}
                onChange={(event) => setWallet(event.target.value)}
                placeholder="0x..."
                autoComplete="off"
                autoCapitalize="none"
                spellCheck={false}
                maxLength={42}
                className="mt-1 w-full border-2 border-[var(--border)] bg-black px-3 py-2.5 font-mono text-sm font-semibold text-[var(--text)] placeholder:text-[var(--dim)]"
              />
            </div>
            <div>
              <label htmlFor="wl-referral" className="text-sm font-bold">
                Referral handle <span className="font-normal text-[var(--dim)]">(optional)</span>
              </label>
              <input
                id="wl-referral"
                value={referral}
                onChange={(event) => setReferral(event.target.value)}
                placeholder="who sent you"
                autoComplete="off"
                maxLength={25}
                className="mt-1 w-full border-2 border-[var(--border)] bg-black px-3 py-2.5 font-semibold text-[var(--text)] placeholder:text-[var(--dim)]"
              />
            </div>
          </div>

          <div className="mt-5">
            <HumanCheck
              idPrefix="whitelist"
              refreshKey={humanRefresh}
              onProof={setHumanProof}
            />
          </div>

          {!meetsSuggested && (
            <p className="mt-4 border-2 border-dashed px-3 py-2 text-sm font-semibold" style={{ borderColor: GOLD, color: GOLD }} role="note">
              Heads up: {xp} XP is below the {WL_SUGGESTED_XP} XP suggested bar. You can
              apply now and keep stacking, selection weighs XP.
            </p>
          )}
          {error && (
            <p className="mt-4 text-sm font-semibold text-[#fda4af]" role="alert">
              {error}
            </p>
          )}
          {notice && (
            <p className="mt-4 text-sm font-semibold text-[var(--accent)]" role="status">
              {notice}
            </p>
          )}

          <div className="mt-5 flex flex-wrap gap-2">
            <button
              type="submit"
              disabled={applying}
              className="pixel-btn px-5 py-3 font-pixel text-[11px] disabled:opacity-60"
              style={{ background: GOLD, color: GOLD_INK }}
            >
              {applying ? "APPLYING" : "APPLY FOR WHITELIST"}
            </button>
            {application && (
              <a
                href={shareUrl}
                target="_blank"
                rel="noreferrer"
                className="pixel-btn bg-[var(--cyan)] px-5 py-3 font-pixel text-[11px] text-[#062a33]"
              >
                POST THAT YOU APPLIED
              </a>
            )}
          </div>

          {application && (
            <div className="pop-in mt-5 bg-black/50 p-4" role="status">
              <p className="font-pixel text-[11px] leading-relaxed" style={{ color: GOLD }}>
                @{application.handle} · {STATUS_LABEL[application.status]}
              </p>
              <p className="mt-2 text-sm leading-relaxed text-[var(--dim)]">
                Wallet {application.walletMasked} · {application.xpSnapshot} XP snapshot
                · best score {application.bestScore.toLocaleString()} · applied{" "}
                {new Date(application.createdAt).toLocaleDateString(undefined, {
                  month: "short",
                  day: "numeric",
                  year: "numeric",
                })}
              </p>
              <p className="mt-2 text-sm leading-relaxed">
                {STATUS_BODY[application.status]}
              </p>
            </div>
          )}
        </form>

        <div className="grid content-start gap-3 lg:col-span-2">
          <form
            className="border-2 border-[var(--border)] bg-[var(--surface)] p-5"
            onSubmit={(event) => void checkStatus(event)}
          >
            <h3 className="font-pixel text-[11px] leading-relaxed text-[var(--cyan)]">
              CHECK YOUR STATUS
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[var(--dim)]">
              Already applied? Look yourself up by X handle or wallet address.
            </p>
            <label htmlFor="wl-status-lookup" className="mt-4 block text-sm font-bold">
              Handle or wallet
            </label>
            <input
              id="wl-status-lookup"
              value={statusLookup}
              onChange={(event) => setStatusLookup(event.target.value)}
              placeholder="@handle or 0x..."
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              maxLength={42}
              className="mt-1 w-full border-2 border-[var(--border)] bg-black px-3 py-2.5 font-semibold text-[var(--text)] placeholder:text-[var(--dim)]"
            />
            <button
              type="submit"
              disabled={statusChecking}
              className="pixel-btn mt-3 bg-[var(--cyan)] px-4 py-2.5 font-pixel text-[10px] text-[#062a33] disabled:opacity-60"
            >
              {statusChecking ? "CHECKING" : "CHECK STATUS"}
            </button>
            {statusResult && (
              <div className="mt-4" role="status">
                {statusResult.application ? (
                  <>
                    <p className="font-pixel text-[11px] leading-relaxed" style={{ color: GOLD }}>
                      @{statusResult.application.handle} ·{" "}
                      {STATUS_LABEL[statusResult.application.status]}
                    </p>
                    <p className="mt-2 text-sm leading-relaxed text-[var(--dim)]">
                      Wallet {statusResult.application.walletMasked} ·{" "}
                      {statusResult.application.xpSnapshot} XP snapshot · best score{" "}
                      {statusResult.application.bestScore.toLocaleString()}
                    </p>
                    <p className="mt-2 text-sm leading-relaxed">
                      {STATUS_BODY[statusResult.application.status]}
                    </p>
                  </>
                ) : (
                  <p className="text-sm font-semibold text-[var(--dim)]">
                    {statusResult.message}
                  </p>
                )}
              </div>
            )}
          </form>

          <article
            className="border-2 border-[var(--border)] bg-[var(--surface)] p-5"
            style={{ boxShadow: "inset 0 6px 0 0 var(--pink)" }}
          >
            <h3 className="font-pixel text-[11px] leading-relaxed text-[var(--pink)]">
              HOW SPOTS GET CHOSEN
            </h3>
            <ul className="mt-3 grid gap-2 text-sm leading-relaxed text-[var(--dim)]">
              <li>
                <strong className="text-[var(--text)]">Quest XP.</strong> Missions done
                and synced under your handle.
              </li>
              <li>
                <strong className="text-[var(--text)]">Leaderboard.</strong> Real Pixel
                Pop Panic scores under the same handle.
              </li>
              <li>
                <strong className="text-[var(--text)]">Community.</strong> Replies,
                memes, GIFs and showing up for the crew on X.
              </li>
              <li>
                <strong className="text-[var(--text)]">Manual check.</strong> Quest
                missions are self-attested, so selection reviews real X activity
                under your handle, including your submitted quote link. XP with
                nothing behind it gets skipped.
              </li>
            </ul>
            <p className="mt-3 text-sm leading-relaxed text-[var(--dim)]">
              No fixed spot count has been announced, allocation is not
              guaranteed, and it is one per wallet. Bots and duplicate wallets
              get skipped. The loudest real skulls win.
            </p>
          </article>
        </div>
      </div>
    </section>
  );
}
