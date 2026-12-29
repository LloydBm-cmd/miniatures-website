import { useEffect, useMemo, useRef, useState } from "react";
import {
  HANDLE_EVENT,
  clearHumanPass,
  fetchQuestProgress,
  loadHandle,
  loadHumanPass,
  saveHandle,
  setQuestMission,
  submitQuoteTweet,
  validateHandle,
  validateQuoteUrl,
  type HumanProof,
  type QuestSubmission,
} from "./backend";
import { HumanCheck } from "./human-check";

export type QuestState = Record<string, boolean>;

const X_URL = "https://x.com/MiniaturePixels";
const DEV_X_URL = "https://x.com/Llord_boomer";

type Task = {
  id: string;
  title: string;
  body: string;
  xp: number;
  actionLabel: string;
  href?: string;
  anchor?: string;
  color: string;
  // How completion is checked, stated plainly on every card. Nothing here
  // claims automatic X verification: there is no X API check behind the
  // follow and engage missions.
  verify: string;
  kind?: "quote";
};

export const TASKS: Task[] = [
  {
    id: "follow-project",
    title: "Follow @MiniaturePixels",
    body: "The project account. Shadows, glimpses and replies from the crew while the full characters stay hidden.",
    xp: 100,
    actionLabel: "FOLLOW THE PROJECT",
    href: X_URL,
    color: "var(--accent)",
    verify: "SELF-ATTESTED · SPOT-CHECKED AT SELECTION",
  },
  {
    id: "follow-founder",
    title: "Follow the founder @Llord_boomer",
    body: "The dev behind Miniatures. Collabs, questions and anything that needs attention land here.",
    xp: 100,
    actionLabel: "FOLLOW THE FOUNDER",
    href: DEV_X_URL,
    color: "var(--pink)",
    verify: "SELF-ATTESTED · SPOT-CHECKED AT SELECTION",
  },
  {
    id: "like-pinned",
    title: "Like the pinned post",
    body: "No pinned campaign post is live yet, so this link opens the project profile. When the pinned post lands at the top of the profile, give it a like.",
    xp: 50,
    actionLabel: "OPEN THE PROFILE",
    href: X_URL,
    color: "var(--cyan)",
    verify: "SELF-ATTESTED · SPOT-CHECKED AT SELECTION",
  },
  {
    id: "repost-pinned",
    title: "Repost the pinned post",
    body: "This link opens the project profile, where the pinned post will sit once campaign posting resumes. Repost it and put the 3,333 characters in front of your people.",
    xp: 75,
    actionLabel: "OPEN THE PROFILE",
    href: X_URL,
    color: "#facc15",
    verify: "SELF-ATTESTED · SPOT-CHECKED AT SELECTION",
  },
  {
    id: "reply",
    title: "Reply with your take",
    body: "Tell the crew which shadow you are watching. Shadow 01 to 05, one glimpse each, nobody fully revealed. Defend your pick.",
    xp: 75,
    actionLabel: "JOIN THE REPLIES",
    href: X_URL,
    color: "var(--blue)",
    verify: "SELF-ATTESTED · SPOT-CHECKED AT SELECTION",
  },
  {
    id: "quote-tweet",
    title: "Quote tweet the campaign post",
    body: "This link opens the project profile. Quote the pinned or campaign post there with your own take on the hidden 3D characters and the reveal after mint out, then submit the link to your quote post below. A human reviews it, and the 125 XP lands once approved.",
    xp: 125,
    actionLabel: "OPEN THE PROFILE",
    href: X_URL,
    color: "#facc15",
    verify: "LINK REVIEWED BY A HUMAN · XP AFTER APPROVAL",
    kind: "quote",
  },
  {
    id: "create",
    title: "Create something in the studio",
    body: "Make a meme, a GIF or a caption in the Studio view, save it, and post it. Tag @MiniaturePixels so the crew sees it.",
    xp: 150,
    actionLabel: "OPEN THE STUDIO",
    anchor: "#studio",
    color: "var(--pink)",
    verify: "SELF-ATTESTED · SEEN AT SELECTION",
  },
  {
    id: "explore-art",
    title: "Meet the shadows",
    body: "Open the Art view, flip each shadow to its partial glimpse, pick a favourite and bring your take back to the replies. Full reveal happens after mint out.",
    xp: 100,
    actionLabel: "EXPLORE THE MYSTERY",
    anchor: "#art",
    color: "var(--accent)",
    verify: "SELF-ATTESTED · ON THIS SITE",
  },
];

const LEVELS: [number, string][] = [
  [0, "Fresh Visitor"],
  [150, "Skull Watcher"],
  [300, "Shadow Scout"],
  [450, "Glimpse Hunter"],
  [600, "Culture Carrier"],
  [775, "Certified Miniature"],
];

export function Quest({
  done,
  onToggle,
}: {
  done: QuestState;
  onToggle: (id: string, value: boolean) => void;
}) {
  const [burst, setBurst] = useState(0);
  const [handle, setHandle] = useState(() =>
    typeof window === "undefined" ? "" : loadHandle(),
  );
  const [syncState, setSyncState] = useState<"idle" | "syncing" | "done" | "error">("idle");
  const [syncMessage, setSyncMessage] = useState("");
  const [syncProof, setSyncProof] = useState<HumanProof | null>(null);
  const [syncHumanRefresh, setSyncHumanRefresh] = useState(0);
  const [quoteUrl, setQuoteUrl] = useState("");
  const [quoteSubmission, setQuoteSubmission] = useState<QuestSubmission | null>(null);
  const [quoteState, setQuoteState] = useState<"idle" | "sending" | "done" | "error">("idle");
  const [quoteMessage, setQuoteMessage] = useState("");
  const [quoteProof, setQuoteProof] = useState<HumanProof | null>(null);
  const [quoteHumanRefresh, setQuoteHumanRefresh] = useState(0);
  const syncedRef = useRef<Record<string, boolean>>({});
  const firstSyncRef = useRef(true);
  const totalXp = TASKS.reduce((sum, t) => sum + t.xp, 0);
  const quoteApproved = quoteSubmission?.status === "approved";
  const isDone = (task: Task) =>
    task.kind === "quote" ? quoteApproved : !!done[task.id];
  const xp = TASKS.filter(isDone).reduce((sum, t) => sum + t.xp, 0);
  const doneCount = TASKS.filter(isDone).length;
  const allDone = doneCount === TASKS.length;
  const level = useMemo(() => {
    let current = LEVELS[0]![1];
    for (const [threshold, name] of LEVELS) {
      if (xp >= threshold) current = name;
    }
    return current;
  }, [xp]);
  const pct = Math.round((xp / totalXp) * 100);

  useEffect(() => {
    const onHandle = (event: Event) => {
      setHandle(String((event as CustomEvent).detail ?? ""));
    };
    window.addEventListener(HANDLE_EVENT, onHandle);
    return () => window.removeEventListener(HANDLE_EVENT, onHandle);
  }, []);

  // With a handle saved, pull the quote submission status so pending and
  // approved states show without pressing sync first.
  useEffect(() => {
    const saved = loadHandle();
    if (!saved || validateHandle(saved)) return;
    let cancelled = false;
    void (async () => {
      try {
        const remote = await fetchQuestProgress(saved);
        if (cancelled) return;
        const submission = remote.submissions["quote-tweet"] ?? null;
        setQuoteSubmission(submission);
        if (submission?.status === "approved") onToggle("quote-tweet", true);
      } catch {
        /* offline: local progress still shows */
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // With a handle saved and a human pass live, mission changes sync to the
  // backend automatically. Without a pass, progress stays on this device
  // until the sync form below is submitted with the human check.
  useEffect(() => {
    const saved = loadHandle();
    if (!saved || validateHandle(saved)) return;
    const changes = TASKS.filter((task) => {
      if (task.kind === "quote") return false;
      const taskDone = !!done[task.id];
      if (firstSyncRef.current) return taskDone;
      return syncedRef.current[task.id] !== taskDone;
    });
    firstSyncRef.current = false;
    for (const task of TASKS) syncedRef.current[task.id] = !!done[task.id];
    if (changes.length === 0) return;
    const pass = loadHumanPass();
    if (!pass) return;
    let cancelled = false;
    void (async () => {
      try {
        for (const task of changes) {
          await setQuestMission(saved, task.id, !!done[task.id], {
            passToken: pass,
          });
        }
        if (!cancelled) {
          setSyncState("done");
          setSyncMessage(`Quest synced for @${saved}. XP is safe on the backend.`);
        }
      } catch (err) {
        if (!cancelled) {
          setSyncState("error");
          setSyncMessage(
            err instanceof Error
              ? err.message
              : "Quest sync failed. Progress still saves on this device.",
          );
        }
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [done]);

  function nextProof(fallback: HumanProof | null): HumanProof | null {
    const pass = loadHumanPass();
    return pass ? { passToken: pass } : fallback;
  }

  async function syncQuest() {
    const problem = validateHandle(handle);
    if (problem) {
      setSyncState("error");
      setSyncMessage(problem);
      return;
    }
    const proof = nextProof(syncProof);
    if (!proof) {
      setSyncState("error");
      setSyncMessage("Complete the human check first, then sync.");
      return;
    }
    setSyncState("syncing");
    setSyncMessage("");
    try {
      saveHandle(handle);
      // Push local completions, then pull the server copy and merge. The
      // first call spends the challenge and earns the pass the rest reuse.
      let currentProof: HumanProof | undefined = proof;
      for (const task of TASKS) {
        if (task.kind === "quote") continue;
        if (done[task.id]) {
          await setQuestMission(handle, task.id, true, currentProof);
          const pass = loadHumanPass();
          if (pass) currentProof = { passToken: pass };
        }
      }
      if (!loadHumanPass()) {
        // Nothing was done locally, so no call spent the check yet. Sync a
        // no-op undo of an undone mission to verify the human and bank XP.
        const probe = TASKS.find((task) => task.kind !== "quote" && !done[task.id]);
        if (probe) await setQuestMission(handle, probe.id, false, currentProof);
      }
      const remote = await fetchQuestProgress(handle);
      for (const task of TASKS) {
        if (task.kind === "quote") continue;
        if (remote.missions[task.id] && !done[task.id]) onToggle(task.id, true);
        syncedRef.current[task.id] = !!(done[task.id] || remote.missions[task.id]);
      }
      const submission = remote.submissions["quote-tweet"] ?? null;
      setQuoteSubmission(submission);
      if (submission?.status === "approved") onToggle("quote-tweet", true);
      firstSyncRef.current = false;
      setSyncState("done");
      setSyncMessage(
        `Synced. @${remote.handle} holds ${remote.xp} of ${remote.totalXp} XP on the backend.`,
      );
    } catch (err) {
      clearHumanPass();
      setSyncHumanRefresh((r) => r + 1);
      setSyncState("error");
      setSyncMessage(
        err instanceof Error
          ? err.message
          : "Quest sync failed. Progress still saves on this device.",
      );
    }
  }

  async function submitQuote() {
    const problem = validateHandle(handle);
    if (problem) {
      setQuoteState("error");
      setQuoteMessage(`Add your X handle in the sync box below first. ${problem}`);
      return;
    }
    const urlProblem = validateQuoteUrl(quoteUrl, handle);
    if (urlProblem) {
      setQuoteState("error");
      setQuoteMessage(urlProblem);
      return;
    }
    const proof = nextProof(quoteProof);
    if (!proof) {
      setQuoteState("error");
      setQuoteMessage("Pass the human check first, then submit your link.");
      return;
    }
    setQuoteState("sending");
    setQuoteMessage("");
    try {
      saveHandle(handle);
      const result = await submitQuoteTweet(handle, quoteUrl.trim(), proof);
      setQuoteSubmission(result.submission);
      if (result.submission.status === "approved") onToggle("quote-tweet", true);
      setQuoteState("done");
      setQuoteMessage(
        result.submission.status === "approved"
          ? "Approved. The 125 XP is on your bar."
          : "Link in. Status pending review. The 125 XP lands once a human approves your quote post, and your XP bar updates when you sync.",
      );
    } catch (err) {
      clearHumanPass();
      setQuoteHumanRefresh((r) => r + 1);
      setQuoteState("error");
      setQuoteMessage(
        err instanceof Error ? err.message : "Link submission failed. Try again.",
      );
    }
  }

  function toggle(task: Task) {
    const next = !done[task.id];
    onToggle(task.id, next);
    if (next && doneCount + 1 === TASKS.length) {
      setBurst((b) => b + 1);
    }
  }

  return (
    <section id="quest" className="relative mt-14 scroll-mt-28 sm:mt-20" aria-label="Follow and engage quest">
      {burst > 0 && <Confetti key={burst} />}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl leading-tight sm:text-4xl">FOLLOW AND ENGAGE QUEST</h2>
          <p className="mt-3 max-w-2xl leading-relaxed text-[var(--dim)]">
            Eight small missions, {totalXp} XP. Follow, engage, quote, create. XP
            counts toward whitelist selection, with 300 XP as the suggested bar.
          </p>
        </div>
        <div className="bg-[var(--surface)] px-5 py-4 text-center" style={{ boxShadow: "inset 0 6px 0 0 var(--accent)" }}>
          <p className="font-pixel text-sm text-[var(--accent)]">
            {xp} / {totalXp} XP
          </p>
          <p className="mt-1 text-sm font-semibold">{level}</p>
          <p className="text-xs text-[var(--dim)]">
            {doneCount} of {TASKS.length} missions done
          </p>
        </div>
      </div>

      <div
        className="mt-5 h-5 border-2 border-[var(--border)] bg-black/60"
        role="progressbar"
        aria-valuenow={pct}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label="Quest progress"
      >
        <div
          className="h-full bg-[var(--accent)] transition-all duration-500"
          style={{
            width: `${pct}%`,
            backgroundImage:
              "repeating-linear-gradient(90deg, rgba(0,0,0,0.25) 0 10px, transparent 10px 20px)",
          }}
        />
      </div>

      {allDone && (
        <div className="pop-in mt-5 bg-[var(--accent)] p-5 text-[var(--accent-ink)]" role="status">
          <p className="font-pixel text-xs leading-relaxed sm:text-sm">QUEST COMPLETE. CERTIFIED MINIATURE.</p>
          <p className="mt-2 font-semibold">
            You follow the project and the founder, you stirred the timeline, you
            quoted the crew and made something. Sync your handle below, then go
            apply for whitelist with a full XP bar behind you.
          </p>
        </div>
      )}

      <nav aria-label="All eight quest missions" className="mt-5 border-2 border-[var(--border)] bg-[var(--surface)] p-4">
        <p className="font-pixel text-[10px] leading-relaxed text-[var(--accent)]">
          ALL 8 MISSIONS · {totalXp} XP TOTAL
        </p>
        <ol className="mt-3 grid gap-2 sm:grid-cols-2">
          {TASKS.map((task, i) => (
            <li key={task.id}>
              <a href={`#quest-task-${task.id}`} className="flex items-baseline justify-between gap-3 border border-[var(--border)] px-3 py-2 text-sm font-semibold hover:border-[var(--accent)]">
                <span>{i + 1}. {task.title}</span>
                <span className="shrink-0 font-pixel text-[9px]" style={{ color: task.color }}>+{task.xp} XP</span>
              </a>
            </li>
          ))}
        </ol>
        <p className="mt-3 text-sm text-[var(--dim)]">
          Mission 6 is the quote tweet link submission: submit your post link for human review and the 125 XP lands after approval.
        </p>
      </nav>

      <ol className="mt-6 grid gap-3 lg:grid-cols-2" aria-label="Quest mission cards">
        {TASKS.map((task, i) => {
          const taskDone = isDone(task);
          const quoteRejected =
            task.kind === "quote" && quoteSubmission?.status === "rejected";
          return (
            <li
              id={`quest-task-${task.id}`}
              key={task.id}
              className={`flex gap-4 border-2 p-5 transition-colors ${
                taskDone ? "border-[var(--accent)] bg-[var(--surface-2)]" : "border-[var(--border)] bg-[var(--surface)]"
              }`}
            >
              <span
                aria-hidden="true"
                className="font-pixel flex h-11 w-11 shrink-0 items-center justify-center text-xs"
                style={{
                  background: taskDone ? "var(--accent)" : "black",
                  color: taskDone ? "var(--accent-ink)" : task.color,
                  border: `2px solid ${task.color}`,
                }}
              >
                {taskDone ? "✓" : i + 1}
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className={`font-bold ${taskDone ? "line-through opacity-70" : ""}`}>{task.title}</h3>
                  <span className="font-pixel text-[10px]" style={{ color: task.color }}>
                    +{task.xp} XP
                  </span>
                </div>
                <p className="mt-1 text-sm leading-relaxed text-[var(--dim)]">{task.body}</p>
                <p className="font-pixel mt-2 text-[8px] leading-relaxed text-[var(--dim)]">
                  {task.verify}
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {task.href ? (
                    <a
                      href={task.href}
                      target="_blank"
                      rel="noreferrer"
                      className="pixel-btn px-3 py-2 font-pixel text-[9px] text-black"
                      style={{ background: task.color }}
                    >
                      {task.actionLabel}
                    </a>
                  ) : (
                    <a
                      href={task.anchor}
                      className="pixel-btn px-3 py-2 font-pixel text-[9px] text-black"
                      style={{ background: task.color }}
                    >
                      {task.actionLabel}
                    </a>
                  )}
                  {task.kind !== "quote" && (
                    <button
                      type="button"
                      onClick={() => toggle(task)}
                      aria-pressed={taskDone}
                      className={`border-2 px-3 py-2 text-sm font-semibold ${
                        taskDone
                          ? "border-[var(--accent)] text-[var(--accent)]"
                          : "border-[var(--border)]"
                      }`}
                    >
                      {taskDone ? "Done. Undo?" : "Mark done"}
                    </button>
                  )}
                </div>
                {task.kind === "quote" && (
                  <form
                    className="mt-4 grid gap-3"
                    onSubmit={(event) => {
                      event.preventDefault();
                      void submitQuote();
                    }}
                  >
                    {quoteSubmission && (
                      <p
                        role="status"
                        className={`border-2 px-3 py-2 text-sm font-semibold ${
                          quoteApproved
                            ? "border-[var(--accent)] text-[var(--accent)]"
                            : quoteRejected
                              ? "border-[#fda4af] text-[#fda4af]"
                              : "border-[#facc15] text-[#facc15]"
                        }`}
                      >
                        {quoteApproved
                          ? "APPROVED. 125 XP earned."
                          : quoteRejected
                            ? "Not approved. Quote the campaign post with your own take and submit the new link."
                            : "PENDING REVIEW. Your link is in, XP lands after approval."}{" "}
                        <a
                          href={quoteSubmission.url}
                          target="_blank"
                          rel="noreferrer"
                          className="underline"
                        >
                          View submitted post
                        </a>
                      </p>
                    )}
                    <div>
                      <label htmlFor="quote-url" className="text-sm font-bold">
                        Link to your quote post
                      </label>
                      <input
                        id="quote-url"
                        value={quoteUrl}
                        onChange={(event) => setQuoteUrl(event.target.value)}
                        placeholder="https://x.com/yourhandle/status/..."
                        autoComplete="off"
                        autoCapitalize="none"
                        spellCheck={false}
                        maxLength={300}
                        className="mt-1 w-full border-2 border-[var(--border)] bg-black px-3 py-2.5 font-semibold text-[var(--text)] placeholder:text-[var(--dim)]"
                      />
                      <p className="mt-1 text-xs leading-relaxed text-[var(--dim)]">
                        Uses the X handle from the sync box below, and the link must
                        belong to that handle. One submission per handle; a new link
                        goes back to pending review.
                      </p>
                    </div>
                    <HumanCheck
                      idPrefix="quote"
                      refreshKey={quoteHumanRefresh}
                      onProof={setQuoteProof}
                    />
                    <div>
                      <button
                        type="submit"
                        disabled={quoteState === "sending"}
                        className="pixel-btn bg-[#facc15] px-4 py-2.5 font-pixel text-[10px] text-[#3a2a02] disabled:opacity-60"
                      >
                        {quoteState === "sending" ? "SUBMITTING" : "SUBMIT QUOTE LINK"}
                      </button>
                    </div>
                    {quoteMessage && (
                      <p
                        role="status"
                        className={`text-sm font-semibold ${
                          quoteState === "error" ? "text-[#fda4af]" : "text-[var(--accent)]"
                        }`}
                      >
                        {quoteMessage}
                      </p>
                    )}
                  </form>
                )}
              </div>
            </li>
          );
        })}
      </ol>

      <article
        className="mt-6 border-2 border-[var(--border)] bg-[var(--surface)] p-5"
        style={{ boxShadow: "inset 0 6px 0 0 var(--cyan)" }}
        aria-label="How quest verification works"
      >
        <h3 className="font-pixel text-[11px] leading-relaxed text-[var(--cyan)]">
          HOW VERIFICATION WORKS
        </h3>
        <div className="mt-3 grid gap-3 text-sm leading-relaxed text-[var(--dim)] sm:grid-cols-2">
          <p>
            <strong className="text-[var(--text)]">Follow, like, repost, reply, create, explore:</strong>{" "}
            self-attested on the honour system. You mark them done, the server
            records the XP under your handle. There is no automatic X check
            behind these, and we will not pretend otherwise.
          </p>
          <p>
            <strong className="text-[var(--text)]">Quote tweet:</strong> you submit
            the link, it is stored pending review, and a human opens it before
            the 125 XP counts. The link must belong to your handle.
          </p>
          <p>
            <strong className="text-[var(--text)]">Human check:</strong> one
            check when the site loads covers every submission for 15 minutes
            (quest sync, quote link, leaderboard score, whitelist
            application), so bots cannot farm XP or spots.
          </p>
          <p>
            <strong className="text-[var(--text)]">Final selection is manual.</strong>{" "}
            Whitelist picks are reviewed against real X activity: follows,
            replies, quotes and creations under your handle. Inflated XP with
            no activity behind it gets skipped, and duplicate handles or
            wallets are rejected. XP is computed on the server, mission
            sync is idempotent, and submissions are rate limited.
          </p>
        </div>
      </article>

      <form
        className="mt-6 grid gap-3 border-2 border-[var(--border)] bg-[var(--surface)] p-5"
        onSubmit={(event) => {
          event.preventDefault();
          void syncQuest();
        }}
      >
        <label htmlFor="quest-handle" className="font-pixel block text-[10px] leading-relaxed text-[var(--accent)]">
          SAVE YOUR XP TO THE BACKEND
        </label>
        <p className="text-sm leading-relaxed text-[var(--dim)]">
          Progress saves on this device either way. Add your X handle and
          sync, and your missions and XP live on the backend too, ready on
          any device. The same handle claims your leaderboard scores, carries
          your quote link and proves your XP for whitelist selection. While
          your 15 minute human check pass lasts, mission changes sync on
          their own.
        </p>
        <div className="flex flex-wrap gap-2">
          <input
            id="quest-handle"
            value={handle}
            onChange={(event) => setHandle(event.target.value)}
            placeholder="your X handle"
            autoComplete="username"
            maxLength={25}
            className="min-w-0 flex-1 border-2 border-[var(--border)] bg-black px-3 py-2.5 font-semibold text-[var(--text)] placeholder:text-[var(--dim)]"
          />
          <button
            type="submit"
            disabled={syncState === "syncing"}
            className="pixel-btn shrink-0 bg-[var(--accent)] px-4 py-2.5 font-pixel text-[10px] text-[var(--accent-ink)] disabled:opacity-60"
          >
            {syncState === "syncing" ? "SYNCING" : "SYNC QUEST"}
          </button>
        </div>
        <HumanCheck
          idPrefix="quest-sync"
          refreshKey={syncHumanRefresh}
          onProof={setSyncProof}
        />
        {syncMessage && (
          <p
            role="status"
            className={`text-sm font-semibold ${
              syncState === "error" ? "text-[#fda4af]" : "text-[var(--accent)]"
            }`}
          >
            {syncMessage}
          </p>
        )}
      </form>
    </section>
  );
}

function Confetti() {
  const pieces = useMemo(
    () =>
      Array.from({ length: 42 }, (_, i) => ({
        id: i,
        left: Math.random() * 100,
        delay: Math.random() * 0.5,
        duration: 2.2 + Math.random() * 1.6,
        color: ["#a3e635", "#22d3ee", "#f472b6", "#facc15", "#2f6bff"][i % 5],
        size: 7 + Math.random() * 8,
      })),
    [],
  );
  return (
    <div className="pointer-events-none absolute inset-x-0 -top-6 z-10 h-0" aria-hidden="true">
      {pieces.map((p) => (
        <span
          key={p.id}
          className="confetti-piece"
          style={{
            left: `${p.left}%`,
            width: p.size,
            height: p.size,
            background: p.color,
            animationDelay: `${p.delay}s`,
            animationDuration: `${p.duration}s`,
          }}
        />
      ))}
    </div>
  );
}
