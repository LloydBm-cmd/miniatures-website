import { useEffect, useMemo, useRef, useState } from "react";
import {
  HANDLE_EVENT,
  fetchQuestProgress,
  loadHandle,
  saveHandle,
  setQuestMission,
  validateHandle,
} from "./backend";

export type QuestState = Record<string, boolean>;

const X_URL = "https://x.com/MiniaturePixels";
const DEV_X_URL = "https://x.com/Llord_boomer";
const OPENSEA_URL = "https://opensea.io/collection/miniatures/overview";

type Task = {
  id: string;
  title: string;
  body: string;
  xp: number;
  actionLabel: string;
  href?: string;
  anchor?: string;
  color: string;
};

export const TASKS: Task[] = [
  {
    id: "follow-project",
    title: "Follow @MiniaturePixels",
    body: "The project account. Daily posts, fresh art in new styles, replies from the crew.",
    xp: 100,
    actionLabel: "FOLLOW THE PROJECT",
    href: X_URL,
    color: "var(--accent)",
  },
  {
    id: "follow-founder",
    title: "Follow the founder @Llord_boomer",
    body: "The dev behind Miniatures. Collabs, questions and anything that needs attention land here.",
    xp: 100,
    actionLabel: "FOLLOW THE FOUNDER",
    href: DEV_X_URL,
    color: "var(--pink)",
  },
  {
    id: "like-pinned",
    title: "Like the pinned post",
    body: "Open the project profile, find the pinned post at the top and give it a like.",
    xp: 50,
    actionLabel: "OPEN THE PROFILE",
    href: X_URL,
    color: "var(--cyan)",
  },
  {
    id: "repost-pinned",
    title: "Repost the pinned post",
    body: "Put the tiny skulls in front of your people. One repost carries the culture further than you think.",
    xp: 75,
    actionLabel: "OPEN THE PROFILE",
    href: X_URL,
    color: "#facc15",
  },
  {
    id: "reply",
    title: "Reply with your take",
    body: "Tell the crew which look wins. Crew blue bandana, rainbow, camo, the crown, the helmet or the halo. Defend your pick.",
    xp: 75,
    actionLabel: "JOIN THE REPLIES",
    href: X_URL,
    color: "var(--blue)",
  },
  {
    id: "create",
    title: "Create something in the studio",
    body: "Make a meme, a GIF or a caption below, save it, and post it. Tag @MiniaturePixels so the crew sees it.",
    xp: 150,
    actionLabel: "OPEN THE STUDIO",
    anchor: "#studio",
    color: "var(--pink)",
  },
  {
    id: "opensea",
    title: "Mint on OpenSea",
    body: "Mint your Miniature on OpenSea while the mint runs. See the 7,777 where they live, pick a favorite look and bring your take back to the replies.",
    xp: 100,
    actionLabel: "MINT ON OPENSEA",
    href: OPENSEA_URL,
    color: "var(--accent)",
  },
];

const LEVELS: [number, string][] = [
  [0, "Fresh Visitor"],
  [150, "Skull Watcher"],
  [300, "Bandana Buddy"],
  [450, "Visor Crew"],
  [600, "Culture Carrier"],
  [650, "Certified Miniature"],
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
  const syncedRef = useRef<Record<string, boolean>>({});
  const firstSyncRef = useRef(true);
  const totalXp = TASKS.reduce((sum, t) => sum + t.xp, 0);
  const xp = TASKS.filter((t) => done[t.id]).reduce((sum, t) => sum + t.xp, 0);
  const doneCount = TASKS.filter((t) => done[t.id]).length;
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

  // With a handle saved, mission changes sync to the backend automatically.
  // The first pass pushes anything already done on this device.
  useEffect(() => {
    const saved = loadHandle();
    if (!saved || validateHandle(saved)) return;
    const changes = TASKS.filter((task) => {
      const isDone = !!done[task.id];
      if (firstSyncRef.current) return isDone;
      return syncedRef.current[task.id] !== isDone;
    });
    firstSyncRef.current = false;
    for (const task of TASKS) syncedRef.current[task.id] = !!done[task.id];
    if (changes.length === 0) return;
    let cancelled = false;
    void (async () => {
      try {
        for (const task of changes) {
          await setQuestMission(saved, task.id, !!done[task.id]);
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

  async function syncQuest() {
    const problem = validateHandle(handle);
    if (problem) {
      setSyncState("error");
      setSyncMessage(problem);
      return;
    }
    setSyncState("syncing");
    setSyncMessage("");
    try {
      saveHandle(handle);
      // Push local completions, then pull the server copy and merge.
      for (const task of TASKS) {
        if (done[task.id]) await setQuestMission(handle, task.id, true);
      }
      const remote = await fetchQuestProgress(handle);
      for (const task of TASKS) {
        if (remote.missions[task.id] && !done[task.id]) onToggle(task.id, true);
        syncedRef.current[task.id] = !!(done[task.id] || remote.missions[task.id]);
      }
      firstSyncRef.current = false;
      setSyncState("done");
      setSyncMessage(
        `Synced. @${remote.handle} holds ${remote.xp} of ${remote.totalXp} XP on the backend.`,
      );
    } catch (err) {
      setSyncState("error");
      setSyncMessage(
        err instanceof Error
          ? err.message
          : "Quest sync failed. Progress still saves on this device.",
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
    <section id="quest" className="relative mt-20 scroll-mt-24" aria-label="Follow and engage quest">
      {burst > 0 && <Confetti key={burst} />}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl leading-tight sm:text-4xl">FOLLOW AND ENGAGE QUEST</h2>
          <p className="mt-3 max-w-2xl leading-relaxed text-[var(--dim)]">
            Seven small missions. Follow the project, follow the founder, stir the timeline,
            make something loud. Tick each one off as you go and climb the ranks. This XP
            is whitelist fuel: selection weighs it, and 300 XP is the suggested bar
            before you apply.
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
            You follow the project and the founder, you stirred the timeline, you made
            something. The crew knows your name now. Sync your handle below, then go
            apply for whitelist with a full XP bar behind you.
          </p>
        </div>
      )}

      <ol className="mt-6 grid gap-3 lg:grid-cols-2">
        {TASKS.map((task, i) => {
          const isDone = !!done[task.id];
          return (
            <li
              key={task.id}
              className={`flex gap-4 border-2 p-5 transition-colors ${
                isDone ? "border-[var(--accent)] bg-[var(--surface-2)]" : "border-[var(--border)] bg-[var(--surface)]"
              }`}
            >
              <span
                aria-hidden="true"
                className="font-pixel flex h-11 w-11 shrink-0 items-center justify-center text-xs"
                style={{
                  background: isDone ? "var(--accent)" : "black",
                  color: isDone ? "var(--accent-ink)" : task.color,
                  border: `2px solid ${task.color}`,
                }}
              >
                {isDone ? "✓" : i + 1}
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className={`font-bold ${isDone ? "line-through opacity-70" : ""}`}>{task.title}</h3>
                  <span className="font-pixel text-[10px]" style={{ color: task.color }}>
                    +{task.xp} XP
                  </span>
                </div>
                <p className="mt-1 text-sm leading-relaxed text-[var(--dim)]">{task.body}</p>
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
                  <button
                    type="button"
                    onClick={() => toggle(task)}
                    aria-pressed={isDone}
                    className={`border-2 px-3 py-2 text-sm font-semibold ${
                      isDone
                        ? "border-[var(--accent)] text-[var(--accent)]"
                        : "border-[var(--border)]"
                    }`}
                  >
                    {isDone ? "Done. Undo?" : "Mark done"}
                  </button>
                </div>
              </div>
            </li>
          );
        })}
      </ol>
      <form
        className="mt-6 border-2 border-[var(--border)] bg-[var(--surface)] p-5"
        onSubmit={(event) => {
          event.preventDefault();
          void syncQuest();
        }}
      >
        <label htmlFor="quest-handle" className="font-pixel block text-[10px] leading-relaxed text-[var(--accent)]">
          SAVE YOUR XP TO THE BACKEND
        </label>
        <p className="mt-2 text-sm leading-relaxed text-[var(--dim)]">
          Progress saves on this device either way. Add your X handle and sync, and
          your missions and XP live on the backend too, ready on any device. The
          same handle claims your leaderboard scores and proves your XP for
          whitelist selection.
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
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
        {syncMessage && (
          <p
            role="status"
            className={`mt-3 text-sm font-semibold ${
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
