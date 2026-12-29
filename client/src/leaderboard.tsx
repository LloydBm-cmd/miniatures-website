import { useCallback, useEffect, useState } from "react";
import {
  BackendError,
  SCORE_EVENT,
  fetchLeaderboard,
  type LeaderboardEntry,
  type LeaderboardScope,
} from "./backend";

const RANK_COLORS = ["#facc15", "#e5e7eb", "#f59e0b"];

export function Leaderboard() {
  const [scope, setScope] = useState<LeaderboardScope>("all");
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [state, setState] = useState<"loading" | "ready" | "offline" | "error">("loading");
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async (nextScope: LeaderboardScope) => {
    // First load shows skeleton rows. Later refreshes keep the current
    // scores on screen instead of blanking the board.
    setRefreshing(true);
    setState((prev) => (prev === "ready" ? prev : "loading"));
    try {
      const result = await fetchLeaderboard(nextScope);
      setEntries(result.entries);
      setState("ready");
    } catch (err) {
      if (err instanceof BackendError && err.offline) {
        setError(err.message);
        setState("offline");
      } else {
        setError(err instanceof Error ? err.message : "Could not load the leaderboard.");
        setState((prev) => (prev === "ready" ? prev : "error"));
      }
    } finally {
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void load(scope);
  }, [scope, load]);

  useEffect(() => {
    const onScore = () => void load(scope);
    window.addEventListener(SCORE_EVENT, onScore);
    return () => window.removeEventListener(SCORE_EVENT, onScore);
  }, [scope, load]);

  return (
    <section id="leaderboard" className="mt-14 scroll-mt-28" aria-label="Pixel Pop Panic leaderboard">
      <p className="font-pixel text-[10px] leading-relaxed text-[#facc15]">
        HALL OF SKULLS <span className="blink text-[var(--accent)]">▮</span>
      </p>
      <div className="mt-3 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h3 className="font-display text-2xl leading-tight sm:text-4xl">LEADERBOARD</h3>
          <p className="mt-2 max-w-2xl leading-relaxed text-[var(--dim)]">
            Real scores from real runs. Beat a level, drop your handle on the
            win screen, and take your place among the legends.
          </p>
        </div>
        <div className="flex gap-2" role="group" aria-label="Leaderboard period">
          {(
            [
              ["all", "ALL TIME"],
              ["daily", "TODAY"],
            ] as [LeaderboardScope, string][]
          ).map(([value, label]) => (
            <button
              key={value}
              type="button"
              onClick={() => setScope(value)}
              aria-pressed={scope === value}
              className="pixel-btn px-4 py-2.5 font-pixel text-[10px]"
              style={
                scope === value
                  ? { background: "#facc15", color: "#3a2a02" }
                  : {
                      background: "var(--surface)",
                      color: "var(--dim)",
                      border: "2px solid var(--border)",
                    }
              }
            >
              {label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => void load(scope)}
            disabled={refreshing}
            aria-label="Refresh leaderboard"
            className="pixel-btn border-2 border-[var(--border)] bg-[var(--surface)] px-4 py-2.5 font-pixel text-[10px] text-[var(--text)] disabled:opacity-60"
          >
            {refreshing ? "LOADING" : "REFRESH"}
          </button>
        </div>
      </div>

      <div
        className="mt-6 bg-[var(--surface)] p-4 sm:p-6"
        style={{ boxShadow: "inset 0 6px 0 0 #facc15" }}
        aria-busy={state === "loading" || refreshing}
      >
        {state === "loading" && (
          <div role="status" aria-label="Loading leaderboard scores">
            <p className="text-center font-semibold text-[var(--dim)]">
              Loading scores...
            </p>
            <div className="mt-4 grid gap-2" aria-hidden="true">
              {[0, 1, 2, 3, 4].map((row) => (
                <div key={row} className="flex h-[60px] items-center gap-3 bg-black/40 px-4">
                  <span className="h-5 w-8 animate-pulse bg-[var(--border)]" />
                  <span className="h-4 flex-1 animate-pulse bg-[var(--border)]" />
                  <span className="h-5 w-14 animate-pulse bg-[var(--border)]" />
                </div>
              ))}
            </div>
          </div>
        )}

        {(state === "offline" || state === "error") && (
          <div className="py-6 text-center" role="status">
            <p className="font-pixel text-[11px] leading-relaxed text-[#facc15]">
              BOARD IS WARMING UP
            </p>
            <p className="mx-auto mt-3 max-w-md leading-relaxed text-[var(--dim)]">{error}</p>
            <button
              type="button"
              onClick={() => void load(scope)}
              className="pixel-btn mt-4 bg-[#facc15] px-4 py-2.5 font-pixel text-[10px] text-[#3a2a02]"
            >
              TRY AGAIN
            </button>
          </div>
        )}

        {state === "ready" && entries.length === 0 && (
          <div className="py-6 text-center" role="status">
            <p className="font-pixel text-[11px] leading-relaxed text-[#facc15]">
              NO SCORES {scope === "daily" ? "TODAY" : "YET"}
            </p>
            <p className="mx-auto mt-3 max-w-md leading-relaxed text-[var(--dim)]">
              The board is empty and the crown is unclaimed. Clear a level above and
              be the first character on it.
            </p>
            <a
              href="#game-board"
              className="pixel-btn mt-4 inline-block bg-[var(--pink)] px-4 py-2.5 font-pixel text-[10px] text-[#3b0a22]"
            >
              PLAY PIXEL POP PANIC
            </a>
          </div>
        )}

        {state === "ready" && entries.length > 0 && (
          <ol className="grid gap-2" aria-label={`Top scores, ${scope === "daily" ? "today" : "all time"}`}>
            {entries.map((entry) => (
              <li
                key={`${entry.rank}-${entry.handle}-${entry.createdAt}`}
                className="flex items-center gap-3 bg-black/40 px-3 py-3 sm:gap-4 sm:px-4"
              >
                <span
                  className="font-display w-10 shrink-0 text-center text-xl"
                  style={{ color: RANK_COLORS[entry.rank - 1] ?? "var(--dim)" }}
                  aria-label={`Rank ${entry.rank}`}
                >
                  {entry.rank}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-bold">@{entry.handle}</span>
                  <span className="block text-xs text-[var(--dim)]">
                    Level {entry.level} · {"★".repeat(entry.stars)}
                    <span className="text-[var(--border)]">{"★".repeat(3 - entry.stars)}</span>
                    {" · "}
                    {new Date(entry.createdAt).toLocaleDateString(undefined, {
                      month: "short",
                      day: "numeric",
                    })}
                  </span>
                </span>
                <span className="font-display shrink-0 text-lg text-[var(--accent)] sm:text-xl">
                  {entry.score.toLocaleString()}
                </span>
              </li>
            ))}
          </ol>
        )}
      </div>
    </section>
  );
}
