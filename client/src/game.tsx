import { useEffect, useRef, useState } from "react";
import {
  HANDLE_EVENT,
  SCORE_EVENT,
  clearHumanPass,
  loadHandle,
  loadHumanPass,
  loadWallet,
  saveHandle,
  submitScore,
  validateHandle,
  type HumanProof,
} from "./backend";
import { HumanCheck } from "./human-check";
import { loadProgressRemote, saveProgressRemote, track } from "./engagement";
import shadow01 from "./assets/miniature-red-bandana-glimpse.svg";
import shadow02 from "./assets/miniature-blue-cap-glimpse.svg";
import shadow03 from "./assets/miniature-gold-crown-glimpse.svg";
import shadow04 from "./assets/miniature-purple-mohawk-glimpse.svg";
import shadow05 from "./assets/miniature-halo-wings-glimpse.svg";
import mysteryShadow from "./assets/miniature-halo-wings-teaser.svg";

const COLS = 8;
const ROWS = 8;
const PROGRESS_KEY = "miniatures-skull-crush-progress-v1";
const SOUND_KEY = "miniatures-pixel-pop-sound-v1";
const X_URL = "https://x.com/MiniaturesRh";
const DEV_X_URL = "https://x.com/Llord_boomer";

type TileType = { name: string; src: string; color: string; points: number; tag: string };

/* Pre-reveal pieces only: partial glimpses plus one pure silhouette.
   Points are game scoring, not collection rarity, which stays sealed
   until the reveal after mint out. */
const TYPES: TileType[] = [
  { name: "Shadow 01", src: shadow01, color: "#ef4444", points: 10, tag: "Glimpse" },
  { name: "Shadow 02", src: shadow02, color: "#38bdf8", points: 10, tag: "Glimpse" },
  { name: "Shadow 03", src: shadow03, color: "#facc15", points: 15, tag: "Glimpse" },
  { name: "Shadow 04", src: shadow04, color: "#c084fc", points: 20, tag: "Glimpse" },
  { name: "Shadow 05", src: shadow05, color: "#fde68a", points: 20, tag: "Glimpse" },
  { name: "Mystery Shadow", src: mysteryShadow, color: "#a3e635", points: 50, tag: "Unrevealed" },
];

type Special = "row" | "col" | "blast" | "bomb";
type Tile = { id: number; type: number; special?: Special };
type Cell = Tile | null;
type Popup = { id: number; x: number; y: number; text: string; color: string };
type Beam = { id: number; kind: "row" | "col"; at: number };
type Group = { cells: number[]; horizontal: boolean };

type Goal =
  | { kind: "score" }
  | { kind: "collect"; type: number; count: number }
  | { kind: "jelly" };

type Difficulty = "hard" | "super";

type Level = {
  name: string;
  blurb: string;
  moves: number;
  target: number;
  types: number;
  goal: Goal;
  difficulty?: Difficulty;
  jellyCells?: number[];
  jellyDouble?: number[];
};

const DIFFICULTY_META: Record<Difficulty, { label: string; color: string; ink: string }> = {
  hard: { label: "HARD", color: "#f97316", ink: "#431407" },
  super: { label: "SUPER HARD", color: "#ef4444", ink: "#450a0a" },
};

const sleep = (ms: number) => new Promise<void>((resolve) => window.setTimeout(resolve, ms));
const idx = (row: number, col: number) => row * COLS + col;
const rowOf = (i: number) => Math.floor(i / COLS);
const colOf = (i: number) => i % COLS;

function rect(r1: number, r2: number, c1: number, c2: number): number[] {
  const cells: number[] = [];
  for (let r = r1; r <= r2; r++) for (let c = c1; c <= c2; c++) cells.push(idx(r, c));
  return cells;
}
function checker(r1: number, r2: number, c1: number, c2: number): number[] {
  const cells: number[] = [];
  for (let r = r1; r <= r2; r++)
    for (let c = c1; c <= c2; c++) if ((r + c) % 2 === 0) cells.push(idx(r, c));
  return cells;
}
function ring(r1: number, r2: number, c1: number, c2: number): number[] {
  const cells: number[] = [];
  for (let r = r1; r <= r2; r++)
    for (let c = c1; c <= c2; c++)
      if (r === r1 || r === r2 || c === c1 || c === c2) cells.push(idx(r, c));
  return cells;
}

// Difficulty tuned 2026-12-26 at Lloyd's ask: a little bit hard, saga style.
// Early levels stay welcoming, later levels carry fewer moves, bigger goals
// and thicker slime, with HARD and SUPER HARD markers on the map. Win rates
// were simulated with a greedy bot that cannot use specials or boosters, so
// real play with blasters, bombs and boosters lands easier than the sim:
// early levels near certain, hard levels a real fight, super hard levels
// roughly a coin flip for good play. Backend score validation mirrors the
// target and moves below; keep server/src/actions.ts and the Cloudflare
// functions/api/_lib.ts in sync.
const LEVELS: Level[] = [
  { name: "First Pop", blurb: "Learn the ropes. Three skulls, one pop.", moves: 16, target: 1000, types: 5, goal: { kind: "score" } },
  { name: "Shadow Row", blurb: "The shadows want a bigger number.", moves: 16, target: 1500, types: 5, goal: { kind: "score" } },
  { name: "First Shadows", blurb: "Round up the Shadow 01 skulls.", moves: 20, target: 2400, types: 5, goal: { kind: "collect", type: 0, count: 28 } },
  { name: "Slime Alley", blurb: "Hard level. Thick slime, double thick in the middle. Pop skulls on it to clear it.", moves: 18, target: 2000, types: 5, goal: { kind: "jelly" }, difficulty: "hard", jellyCells: rect(1, 6, 2, 5), jellyDouble: rect(3, 4, 3, 4) },
  { name: "Second Shadow", blurb: "Shadow 02 is everywhere. Collect them.", moves: 20, target: 2400, types: 5, goal: { kind: "collect", type: 1, count: 30 } },
  { name: "Mystery Rush", blurb: "Hard level. Mystery Shadows join the board and pay 50 a skull. Bag plenty, moves are tight.", moves: 18, target: 2200, types: 6, goal: { kind: "collect", type: 5, count: 18 }, difficulty: "hard" },
  { name: "Slime Checker", blurb: "Hard level. Slime checkerboard, thick in the middle needs two hits.", moves: 20, target: 2400, types: 6, goal: { kind: "jelly" }, difficulty: "hard", jellyCells: checker(1, 6, 1, 6), jellyDouble: rect(3, 4, 3, 4) },
  { name: "Fourth Shadow", blurb: "Chase the Shadow 04 skulls.", moves: 20, target: 2400, types: 6, goal: { kind: "collect", type: 3, count: 18 } },
  { name: "High Score Heist", blurb: "Super hard level. No collecting, just a fat score target and not many moves to chase it.", moves: 18, target: 3600, types: 6, goal: { kind: "score" }, difficulty: "super" },
  { name: "Third Shadow", blurb: "Hard level. Shadow 03 hides in plain sight. Bag them before moves run dry.", moves: 20, target: 2400, types: 6, goal: { kind: "collect", type: 2, count: 22 }, difficulty: "hard" },
  { name: "Slime Fortress", blurb: "Super hard level. A slime ring guards a double thick middle. Break through.", moves: 22, target: 2600, types: 6, goal: { kind: "jelly" }, difficulty: "super", jellyCells: [...ring(1, 6, 1, 6), ...rect(3, 4, 3, 4)], jellyDouble: rect(3, 4, 3, 4) },
  { name: "Mystery Lair", blurb: "Super hard final board. Mystery Shadows or nothing, and the lair does not hand it over.", moves: 22, target: 2600, types: 6, goal: { kind: "collect", type: 5, count: 24 }, difficulty: "super" },
];

const FALLBACK_LEVEL: Level = {
  name: "First Pop",
  blurb: "Learn the ropes.",
  moves: 16,
  target: 1000,
  types: 5,
  goal: { kind: "score" },
};

function goalText(level: Level): string {
  if (level.goal.kind === "score") return `Score ${level.target.toLocaleString()} points`;
  if (level.goal.kind === "collect") {
    const type = TYPES[level.goal.type];
    return `Collect ${level.goal.count} ${type ? type.name : "skull"} skulls`;
  }
  return `Clear all ${(level.jellyCells ?? []).length} slime tiles`;
}

function starsFor(level: Level, score: number): number {
  if (score >= level.target * 1.7) return 3;
  if (score >= level.target * 1.35) return 2;
  if (score >= level.target) return 1;
  return 0;
}

type Progress = {
  unlocked: number;
  currentLevel: number;
  stars: Record<string, number>;
  best: Record<string, number>;
  boosters: { hammer: number; shuffle: number; moves: number };
};

const DEFAULT_PROGRESS: Progress = {
  unlocked: 1,
  currentLevel: 0,
  stars: {},
  best: {},
  boosters: { hammer: 3, shuffle: 2, moves: 2 },
};

export function progressKey(): string {
  try {
    const wallet = loadWallet().trim().toLowerCase();
    const handle = loadHandle().trim().toLowerCase().replace(/^@/, "");
    const identity = wallet || handle;
    return identity ? `${PROGRESS_KEY}:${identity}` : PROGRESS_KEY;
  } catch {
    return PROGRESS_KEY;
  }
}

function loadProgress(): Progress {
  try {
    const key = progressKey();
    // Migrate legacy unscoped progress into the identity scope once.
    const raw =
      window.localStorage.getItem(key) ??
      (key !== PROGRESS_KEY ? window.localStorage.getItem(PROGRESS_KEY) : null);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<Progress>;
      const unlocked = Math.min(LEVELS.length, Math.max(1, parsed.unlocked ?? 1));
      // Continue at the highest unlocked level unless a valid saved
      // current level exists. This fixes the map always showing level 1.
      const savedCurrent =
        typeof parsed.currentLevel === "number" ? parsed.currentLevel : unlocked - 1;
      return {
        unlocked,
        currentLevel: Math.min(unlocked - 1, Math.max(0, savedCurrent)),
        stars: parsed.stars ?? {},
        best: parsed.best ?? {},
        boosters: { ...DEFAULT_PROGRESS.boosters, ...(parsed.boosters ?? {}) },
      };
    }
  } catch {
    /* fresh progress */
  }
  return DEFAULT_PROGRESS;
}

type GameSound =
  | "click"
  | "select"
  | "swap"
  | "invalid"
  | "pop"
  | "special"
  | "blast"
  | "bomb"
  | "hammer"
  | "shuffle"
  | "hint"
  | "powerup"
  | "start"
  | "win"
  | "lose";

function loadSoundOn(): boolean {
  try {
    return window.localStorage.getItem(SOUND_KEY) !== "off";
  } catch {
    return true;
  }
}

function findGroups(board: Cell[]): Group[] {
  const groups: Group[] = [];
  for (let r = 0; r < ROWS; r++) {
    let run: number[] = [];
    for (let c = 0; c <= COLS; c++) {
      const cell = c < COLS ? board[idx(r, c)] : null;
      const first = run.length > 0 ? board[run[0] ?? 0] : null;
      if (cell && first && cell.type >= 0 && cell.type === first.type) {
        run.push(idx(r, c));
      } else {
        if (run.length >= 3) groups.push({ cells: run, horizontal: true });
        run = cell && cell.type >= 0 ? [idx(r, c)] : [];
      }
    }
  }
  for (let c = 0; c < COLS; c++) {
    let run: number[] = [];
    for (let r = 0; r <= ROWS; r++) {
      const cell = r < ROWS ? board[idx(r, c)] : null;
      const first = run.length > 0 ? board[run[0] ?? 0] : null;
      if (cell && first && cell.type >= 0 && cell.type === first.type) {
        run.push(idx(r, c));
      } else {
        if (run.length >= 3) groups.push({ cells: run, horizontal: false });
        run = cell && cell.type >= 0 ? [idx(r, c)] : [];
      }
    }
  }
  return groups;
}

function swapped(board: Cell[], a: number, b: number): Cell[] {
  const next = [...board];
  const tmp = next[a] ?? null;
  next[a] = next[b] ?? null;
  next[b] = tmp;
  return next;
}

function findHint(board: Cell[]): [number, number] | null {
  for (let i = 0; i < board.length; i++) {
    if (board[i]?.special === "bomb") {
      if (colOf(i) + 1 < COLS) return [i, i + 1];
      if (colOf(i) > 0) return [i, i - 1];
    }
  }
  for (let i = 0; i < board.length; i++) {
    if (colOf(i) + 1 < COLS && findGroups(swapped(board, i, i + 1)).length > 0) return [i, i + 1];
    if (rowOf(i) + 1 < ROWS && findGroups(swapped(board, i, i + COLS)).length > 0) return [i, i + COLS];
  }
  return null;
}

export function PixelPopPanic() {
  const idRef = useRef(0);
  const popupRef = useRef(0);
  const beamRef = useRef(0);
  const pointerRef = useRef<{ index: number; x: number; y: number } | null>(null);
  const suppressClickRef = useRef(0);
  const hintTimerRef = useRef(0);
  const audioRef = useRef<AudioContext | null>(null);
  const masterGainRef = useRef<GainNode | null>(null);
  const soundOnRef = useRef(true);

  const [progress, setProgress] = useState<Progress>(() =>
    typeof window === "undefined" ? DEFAULT_PROGRESS : loadProgress(),
  );
  const [screen, setScreen] = useState<"map" | "game">("map");
  const [selectedLevel, setSelectedLevel] = useState(() =>
    typeof window === "undefined" ? 0 : loadProgress().currentLevel,
  );
  const [levelIndex, setLevelIndex] = useState(() =>
    typeof window === "undefined" ? 0 : loadProgress().currentLevel,
  );
  const level = LEVELS[levelIndex] ?? FALLBACK_LEVEL;

  const [board, setBoard] = useState<Cell[]>([]);
  const [jelly, setJelly] = useState<Record<number, number>>({});
  const [selected, setSelected] = useState<number | null>(null);
  const [hint, setHint] = useState<[number, number] | null>(null);
  const [matched, setMatched] = useState<number[]>([]);
  const [beams, setBeams] = useState<Beam[]>([]);
  const [spawned, setSpawned] = useState<number[]>([]);
  const [score, setScore] = useState(0);
  const [moves, setMoves] = useState(0);
  const [collected, setCollected] = useState(0);
  const [phase, setPhase] = useState<"playing" | "won" | "lost">("playing");
  const [busy, setBusy] = useState(false);
  const [combo, setCombo] = useState(0);
  const [popups, setPopups] = useState<Popup[]>([]);
  const [hammerMode, setHammerMode] = useState(false);
  const [bonus, setBonus] = useState(0);
  const [earnedStars, setEarnedStars] = useState(0);
  const [copied, setCopied] = useState(false);
  const [movesUsed, setMovesUsed] = useState(0);
  const [handle, setHandle] = useState(() =>
    typeof window === "undefined" ? "" : loadHandle(),
  );
  const [humanProof, setHumanProof] = useState<HumanProof | null>(null);
  const [humanRefresh, setHumanRefresh] = useState(0);
  const [submitState, setSubmitState] = useState<
    "idle" | "sending" | "done" | "error"
  >("idle");
  const [submitMessage, setSubmitMessage] = useState("");
  const [message, setMessage] = useState("Pick a level and start popping.");
  const [soundOn, setSoundOn] = useState<boolean>(() => {
    const initial = typeof window === "undefined" ? true : loadSoundOn();
    soundOnRef.current = initial;
    return initial;
  });

  // Always save progress: flush on every change and when leaving page.
  useEffect(() => {
    try {
      window.localStorage.setItem(progressKey(), JSON.stringify(progress));
      window.localStorage.setItem(PROGRESS_KEY, JSON.stringify(progress));
    } catch { /* storage unavailable */ }
  }, [progress]);

  useEffect(() => {
    const flush = () => {
      try {
        window.localStorage.setItem(progressKey(), JSON.stringify(progress));
        window.localStorage.setItem(PROGRESS_KEY, JSON.stringify(progress));
      } catch { /* ignore */ }
    };
    window.addEventListener("pagehide", flush);
    document.addEventListener("visibilitychange", flush);
    return () => {
      window.removeEventListener("pagehide", flush);
      document.removeEventListener("visibilitychange", flush);
    };
  }, [progress]);

  useEffect(() => {
    void loadProgressRemote<Progress>().then((remote) => {
      if (!remote) return;
      setProgress((local) => {
        const merged: Progress = {
          unlocked: Math.max(local.unlocked, remote.unlocked ?? 1),
          currentLevel: Math.max(local.currentLevel, remote.currentLevel ?? 0),
          stars: { ...remote.stars, ...Object.fromEntries(Object.entries(local.stars).map(([k, v]) => [k, Math.max(v, remote.stars?.[k] ?? 0)])) },
          best: { ...remote.best, ...Object.fromEntries(Object.entries(local.best).map(([k, v]) => [k, Math.max(v, remote.best?.[k] ?? 0)])) },
          boosters: local.boosters,
        };
        try { window.localStorage.setItem(progressKey(), JSON.stringify(merged)); } catch { /* ignore */ }
        return merged;
      });
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const onHandle = (event: Event) => {
      setHandle(String((event as CustomEvent).detail ?? ""));
    };
    window.addEventListener(HANDLE_EVENT, onHandle);
    return () => window.removeEventListener(HANDLE_EVENT, onHandle);
  }, []);

  const jellyLeft = Object.values(jelly).filter((hp) => hp > 0).length;
  const totalStars = Object.values(progress.stars).reduce((s, n) => s + n, 0);

  function saveProgress(next: Progress) {
    setProgress(next);
    saveProgressRemote(next);
    try {
      window.localStorage.setItem(progressKey(), JSON.stringify(next));
      window.localStorage.setItem(PROGRESS_KEY, JSON.stringify(next));
    } catch {
      /* storage unavailable */
    }
  }

  // Synthesized retro arcade sounds. The AudioContext is created lazily on
  // the first user interaction, never on page load.
  function ensureAudio(): AudioContext | null {
    if (!soundOnRef.current || typeof window === "undefined") return null;
    try {
      if (!audioRef.current) {
        const Ctor =
          window.AudioContext ??
          (window as unknown as { webkitAudioContext?: typeof AudioContext })
            .webkitAudioContext;
        if (!Ctor) return null;
        const ctx = new Ctor();
        const master = ctx.createGain();
        master.gain.value = 0.5;
        master.connect(ctx.destination);
        audioRef.current = ctx;
        masterGainRef.current = master;
      }
      if (audioRef.current.state === "suspended") void audioRef.current.resume();
      return audioRef.current;
    } catch {
      return null;
    }
  }

  function tone(
    ctx: AudioContext,
    freq: number,
    duration: number,
    opts: {
      type?: OscillatorType;
      delay?: number;
      slideTo?: number;
      volume?: number;
    } = {},
  ) {
    const master = masterGainRef.current;
    if (!master) return;
    const start = ctx.currentTime + (opts.delay ?? 0);
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = opts.type ?? "square";
    osc.frequency.setValueAtTime(freq, start);
    if (opts.slideTo) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, opts.slideTo), start + duration);
    }
    const peak = opts.volume ?? 0.16;
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(peak, start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    osc.connect(gain);
    gain.connect(master);
    osc.start(start);
    osc.stop(start + duration + 0.05);
  }

  function noiseBurst(
    ctx: AudioContext,
    duration: number,
    opts: { delay?: number; from?: number; to?: number; volume?: number } = {},
  ) {
    const master = masterGainRef.current;
    if (!master) return;
    const start = ctx.currentTime + (opts.delay ?? 0);
    const length = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(opts.from ?? 1400, start);
    filter.frequency.exponentialRampToValueAtTime(opts.to ?? 120, start + duration);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(opts.volume ?? 0.3, start);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    source.start(start);
  }

  function playSound(sound: GameSound, chain = 1) {
    const ctx = ensureAudio();
    if (!ctx) return;
    const arp = (notes: number[], step: number, type: OscillatorType, volume = 0.15) => {
      notes.forEach((note, i) =>
        tone(ctx, note, step * 1.9, { type, delay: i * step, volume }),
      );
    };
    switch (sound) {
      case "click":
        tone(ctx, 660, 0.07, { type: "square", slideTo: 990, volume: 0.1 });
        break;
      case "select":
        tone(ctx, 523, 0.06, { type: "triangle", slideTo: 784, volume: 0.12 });
        break;
      case "swap":
        tone(ctx, 320, 0.14, { type: "triangle", slideTo: 640, volume: 0.14 });
        break;
      case "invalid":
        tone(ctx, 185, 0.16, { type: "sawtooth", slideTo: 110, volume: 0.1 });
        tone(ctx, 147, 0.18, { type: "sawtooth", delay: 0.1, slideTo: 98, volume: 0.1 });
        break;
      case "pop": {
        // Rising pentatonic pop, higher and brighter with every cascade.
        const scale = [523, 587, 659, 784, 880, 1047, 1175, 1319];
        const base = scale[Math.min(chain - 1, scale.length - 1)] ?? 523;
        tone(ctx, base * 1.6, 0.12, { type: "sine", slideTo: base, volume: 0.24 });
        tone(ctx, base, 0.14, { type: "square", delay: 0.03, volume: 0.1 });
        tone(ctx, base * 1.5, 0.16, { type: "triangle", delay: 0.07, volume: 0.14 });
        noiseBurst(ctx, 0.09, { from: 2600, to: 500, volume: 0.12 });
        break;
      }
      case "special":
        arp([659, 784, 988, 1319], 0.07, "square", 0.13);
        break;
      case "blast":
        noiseBurst(ctx, 0.38, { from: 1600, to: 90, volume: 0.38 });
        tone(ctx, 220, 0.36, { type: "sine", slideTo: 42, volume: 0.32 });
        tone(ctx, 880, 0.2, { type: "sawtooth", slideTo: 110, volume: 0.08 });
        break;
      case "bomb":
        noiseBurst(ctx, 0.55, { from: 2200, to: 60, volume: 0.42 });
        tone(ctx, 196, 0.52, { type: "sine", slideTo: 36, volume: 0.36 });
        arp([523, 659, 784, 1047, 1319, 1568], 0.06, "square", 0.11);
        break;
      case "hammer":
        noiseBurst(ctx, 0.16, { from: 900, to: 80, volume: 0.4 });
        tone(ctx, 140, 0.22, { type: "sine", slideTo: 48, volume: 0.36 });
        break;
      case "shuffle":
        arp([784, 659, 880, 587, 988, 740, 1175], 0.055, "triangle", 0.13);
        noiseBurst(ctx, 0.3, { from: 3000, to: 900, volume: 0.06 });
        break;
      case "hint":
        tone(ctx, 988, 0.12, { type: "sine", volume: 0.16 });
        tone(ctx, 1319, 0.18, { type: "sine", delay: 0.11, volume: 0.16 });
        break;
      case "powerup":
        arp([523, 659, 784, 1047], 0.08, "square", 0.13);
        break;
      case "start":
        arp([659, 988], 0.09, "square", 0.14);
        tone(ctx, 1319, 0.24, { type: "triangle", delay: 0.18, volume: 0.16 });
        break;
      case "win":
        arp([523, 659, 784, 1047, 784, 1047], 0.13, "square", 0.14);
        [523, 659, 784, 1047].forEach((note) =>
          tone(ctx, note, 0.55, { type: "triangle", delay: 0.82, volume: 0.13 }),
        );
        noiseBurst(ctx, 0.4, { delay: 0.82, from: 4200, to: 1600, volume: 0.05 });
        break;
      case "lose":
        tone(ctx, 392, 0.3, { type: "triangle", slideTo: 370, volume: 0.16 });
        tone(ctx, 330, 0.3, { type: "triangle", delay: 0.26, slideTo: 311, volume: 0.16 });
        tone(ctx, 262, 0.34, { type: "triangle", delay: 0.52, slideTo: 247, volume: 0.16 });
        tone(ctx, 220, 0.7, { type: "sawtooth", delay: 0.84, slideTo: 110, volume: 0.1 });
        break;
    }
  }

  function toggleSound() {
    const next = !soundOn;
    soundOnRef.current = next;
    setSoundOn(next);
    try {
      window.localStorage.setItem(SOUND_KEY, next ? "on" : "off");
    } catch {
      /* storage unavailable */
    }
    if (next) {
      playSound("powerup");
    } else if (audioRef.current && audioRef.current.state === "running") {
      // Fully silent: freeze anything already scheduled.
      void audioRef.current.suspend();
    }
  }

  function makeTile(typeCount: number, type?: number): Tile {
    idRef.current += 1;
    return { id: idRef.current, type: type ?? Math.floor(Math.random() * typeCount) };
  }

  function freshBoard(typeCount: number): Cell[] {
    for (let attempt = 0; attempt < 60; attempt++) {
      const next: Cell[] = Array.from({ length: ROWS * COLS }, () => null);
      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
          let type = Math.floor(Math.random() * typeCount);
          let guard = 0;
          while (
            guard < 24 &&
            ((c >= 2 && next[idx(r, c - 1)]?.type === type && next[idx(r, c - 2)]?.type === type) ||
              (r >= 2 && next[idx(r - 1, c)]?.type === type && next[idx(r - 2, c)]?.type === type))
          ) {
            type = Math.floor(Math.random() * typeCount);
            guard += 1;
          }
          next[idx(r, c)] = makeTile(typeCount, type);
        }
      }
      if (findHint(next)) return next;
    }
    return Array.from({ length: ROWS * COLS }, () => makeTile(typeCount));
  }

  function startLevel(index: number) {
    const config = LEVELS[index];
    if (!config) return;
    playSound("start");
    track("game_start", { level: index + 1 });
    saveProgress({ ...progress, currentLevel: index });
    setLevelIndex(index);
    setSelectedLevel(index);
    setScreen("game");
    setBoard(freshBoard(config.types));
    const jellyState: Record<number, number> = {};
    for (const cell of config.jellyCells ?? []) jellyState[cell] = 1;
    for (const cell of config.jellyDouble ?? []) jellyState[cell] = 2;
    setJelly(jellyState);
    setSelected(null);
    setHint(null);
    setMatched([]);
    setBeams([]);
    setSpawned([]);
    setPopups([]);
    setCombo(0);
    setScore(0);
    setMoves(config.moves);
    setCollected(0);
    setPhase("playing");
    setBusy(false);
    setHammerMode(false);
    setBonus(0);
    setEarnedStars(0);
    setCopied(false);
    setMovesUsed(0);
    setSubmitState("idle");
    setSubmitMessage("");
    setMessage(
      `Level ${index + 1}${config.difficulty ? `, ${DIFFICULTY_META[config.difficulty].label.toLowerCase()}` : ""}. ${goalText(config)} in ${config.moves} moves. Swipe or tap two neighbours to swap.`,
    );
  }

  function addPopup(cells: number[], text: string, color: string) {
    if (cells.length === 0) return;
    const avgRow = cells.reduce((s, i) => s + rowOf(i), 0) / cells.length;
    const avgCol = cells.reduce((s, i) => s + colOf(i), 0) / cells.length;
    popupRef.current += 1;
    const id = popupRef.current;
    setPopups((prev) => [
      ...prev.slice(-4),
      { id, x: ((avgCol + 0.5) / COLS) * 100, y: ((avgRow + 0.5) / ROWS) * 100, text, color },
    ]);
    window.setTimeout(() => setPopups((prev) => prev.filter((p) => p.id !== id)), 950);
  }

  function expandCleared(
    current: Cell[],
    initial: Set<number>,
    protectedCells: Set<number>,
  ): { cleared: Set<number>; beams: Beam[] } {
    const cleared = new Set<number>();
    const firedBeams: Beam[] = [];
    const queue: number[] = [];
    const add = (i: number) => {
      if (i < 0 || i >= ROWS * COLS || cleared.has(i) || protectedCells.has(i)) return;
      cleared.add(i);
      queue.push(i);
    };
    initial.forEach(add);
    const processed = new Set<number>();
    while (queue.length > 0) {
      const i = queue.pop() ?? 0;
      if (processed.has(i)) continue;
      processed.add(i);
      const tile = current[i];
      if (!tile?.special) continue;
      if (tile.special === "row") {
        beamRef.current += 1;
        firedBeams.push({ id: beamRef.current, kind: "row", at: rowOf(i) });
        for (let c = 0; c < COLS; c++) add(idx(rowOf(i), c));
      } else if (tile.special === "col") {
        beamRef.current += 1;
        firedBeams.push({ id: beamRef.current, kind: "col", at: colOf(i) });
        for (let r = 0; r < ROWS; r++) add(idx(r, colOf(i)));
      } else if (tile.special === "blast") {
        for (let r = rowOf(i) - 1; r <= rowOf(i) + 1; r++)
          for (let c = colOf(i) - 1; c <= colOf(i) + 1; c++)
            if (r >= 0 && r < ROWS && c >= 0 && c < COLS) add(idx(r, c));
      } else if (tile.special === "bomb") {
        const counts = new Map<number, number>();
        for (const cell of current) {
          if (cell && cell.type >= 0) counts.set(cell.type, (counts.get(cell.type) ?? 0) + 1);
        }
        let bestType = 0;
        let bestCount = -1;
        counts.forEach((count, type) => {
          if (count > bestCount) {
            bestCount = count;
            bestType = type;
          }
        });
        current.forEach((cell, j) => {
          if (cell && cell.type === bestType) add(j);
        });
      }
    }
    return { cleared, beams: firedBeams };
  }

  function collapse(
    current: Cell[],
    cleared: Set<number>,
    creations: Map<number, Special>,
    typeCount: number,
  ): Cell[] {
    const staged: Cell[] = current.map((cell, i) => {
      const special = creations.get(i);
      if (special && cell) {
        idRef.current += 1;
        return { id: idRef.current, type: special === "bomb" ? -1 : cell.type, special };
      }
      if (cleared.has(i)) return null;
      return cell;
    });
    const next: Cell[] = Array.from({ length: ROWS * COLS }, () => null);
    const fresh: number[] = [];
    for (let c = 0; c < COLS; c++) {
      const survivors: Tile[] = [];
      for (let r = ROWS - 1; r >= 0; r--) {
        const cell = staged[idx(r, c)];
        if (cell) survivors.push(cell);
      }
      let writeRow = ROWS - 1;
      for (const tile of survivors) {
        next[idx(writeRow, c)] = tile;
        writeRow -= 1;
      }
      while (writeRow >= 0) {
        const tile = makeTile(typeCount);
        fresh.push(tile.id);
        next[idx(writeRow, c)] = tile;
        writeRow -= 1;
      }
    }
    creations.forEach((_special, i) => {
      const cell = next[i];
      if (cell) fresh.push(cell.id);
    });
    setSpawned(fresh);
    return next;
  }

  function shuffledBoard(current: Cell[], typeCount: number): Cell[] {
    const normalCells = current
      .map((cell, i) => (cell && !cell.special ? i : -1))
      .filter((i) => i >= 0);
    for (let attempt = 0; attempt < 80; attempt++) {
      const types = normalCells.map((i) => current[i]?.type ?? 0);
      for (let i = types.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        const tmp = types[i] ?? 0;
        types[i] = types[j] ?? 0;
        types[j] = tmp;
      }
      const next = [...current];
      normalCells.forEach((cellIndex, k) => {
        const cell = next[cellIndex];
        if (cell) next[cellIndex] = { ...cell, type: types[k] ?? 0 };
      });
      if (findGroups(next).length === 0 && findHint(next)) return next;
    }
    return freshBoard(typeCount);
  }

  function goalMet(config: Level, total: number, got: number, jellyState: Record<number, number>) {
    if (config.goal.kind === "score") return total >= config.target;
    if (config.goal.kind === "collect") return got >= config.goal.count;
    return Object.values(jellyState).every((hp) => hp <= 0);
  }

  function finishLevel(won: boolean, finalScore: number, bonusPoints: number) {
    playSound(won ? "win" : "lose");
    const stars = won ? Math.max(1, starsFor(level, finalScore)) : 0;
    setBonus(bonusPoints);
    setEarnedStars(stars);
    setPhase(won ? "won" : "lost");
    const key = String(levelIndex);
    const previousStars = progress.stars[key] ?? 0;
    const nextUnlocked = won
      ? Math.min(LEVELS.length, Math.max(progress.unlocked, levelIndex + 2))
      : progress.unlocked;
    const next: Progress = {
      unlocked: nextUnlocked,
      currentLevel: won ? Math.min(LEVELS.length - 1, nextUnlocked - 1) : levelIndex,
      stars: { ...progress.stars, [key]: Math.max(previousStars, stars) },
      best: { ...progress.best, [key]: Math.max(progress.best[key] ?? 0, finalScore) },
      boosters: { ...progress.boosters },
    };
    if (won && stars === 3 && previousStars < 3) {
      next.boosters.hammer += 1;
      setMessage("Three stars. A bonus hammer booster landed in your stash.");
    } else {
      setMessage(
        won
          ? levelIndex + 1 >= LEVELS.length
            ? "Final level cleared. Every skull on the map bows to you."
            : "Level cleared. Next board is unlocked on the map."
          : "Out of moves. The skulls keep this level. Run it back.",
      );
    }
    saveProgress(next);
    track("game_finish", { level: levelIndex + 1, won, score: finalScore, stars });
    setSelectedLevel(next.currentLevel);
  }

  async function resolve(
    startBoard: Cell[],
    movesLeft: number,
    startScore: number,
    startCollected: number,
    startJelly: Record<number, number>,
    preferred: number | null,
    initialCleared?: Set<number>,
  ) {
    let current = startBoard;
    let total = startScore;
    let got = startCollected;
    let jellyState = { ...startJelly };
    let chain = 1;
    let pendingInitial = initialCleared;
    for (;;) {
      const groups = pendingInitial ? [] : findGroups(current);
      if (!pendingInitial && groups.length === 0) break;

      const creations = new Map<number, Special>();
      if (!pendingInitial) {
        const inHorizontal = new Set(groups.filter((g) => g.horizontal).flatMap((g) => g.cells));
        const inVertical = new Set(groups.filter((g) => !g.horizontal).flatMap((g) => g.cells));
        const intersections = [...inHorizontal].filter((i) => inVertical.has(i));
        for (const cell of intersections) creations.set(cell, "blast");
        for (const group of groups) {
          if (group.cells.length < 4) continue;
          if (group.cells.some((i) => creations.get(i) === "blast") && group.cells.length < 5) continue;
          const choice =
            preferred !== null && chain === 1 && group.cells.includes(preferred)
              ? preferred
              : (group.cells[Math.floor(group.cells.length / 2)] ?? group.cells[0] ?? 0);
          if (!creations.has(choice)) {
            creations.set(
              choice,
              group.cells.length >= 5 ? "bomb" : group.horizontal ? "row" : "col",
            );
          }
        }
      }

      const baseCleared = pendingInitial
        ? new Set(pendingInitial)
        : new Set(groups.flatMap((g) => g.cells));
      creations.forEach((_special, cell) => baseCleared.delete(cell));
      const { cleared, beams: fired } = expandCleared(
        current,
        baseCleared,
        new Set(creations.keys()),
      );

      let gained = 0;
      cleared.forEach((i) => {
        const cell = current[i];
        if (!cell) return;
        gained += cell.special === "bomb" ? 100 : (TYPES[cell.type]?.points ?? 10);
        if (level.goal.kind === "collect" && cell.type === level.goal.type) got += 1;
        if ((jellyState[i] ?? 0) > 0) jellyState[i] = (jellyState[i] ?? 0) - 1;
      });
      let groupBonus = 0;
      for (const group of groups) {
        if (group.cells.length >= 5) groupBonus += 250;
        else if (group.cells.length === 4) groupBonus += 100;
      }
      if ([...creations.values()].includes("blast")) groupBonus += 150;
      gained = gained * chain + groupBonus * chain;
      total += gained;

      setCombo(chain);
      setMatched([...cleared]);
      setBeams(fired);
      setScore(total);
      setCollected(got);
      setJelly({ ...jellyState });
      addPopup([...cleared], `+${gained}`, chain > 1 ? "#f472b6" : "#a3e635");
      if (fired.length > 0) playSound("blast");
      else playSound("pop", chain);
      if (creations.size > 0) {
        window.setTimeout(() => playSound("special"), 140);
      }
      if (creations.size > 0) {
        const kinds = [...creations.values()];
        setMessage(
          kinds.includes("bomb")
            ? "Rainbow bomb created. Swap it with any skull to wipe that whole crew."
            : kinds.includes("blast")
              ? "Blast skull created. Match it to blow a 3 by 3 hole in the board."
              : "Striped blaster created. Match it to fire across the board.",
        );
      } else if (chain > 1) {
        setMessage(`Cascade combo x${chain}. The board is doing the heavy lifting.`);
      }
      await sleep(350);
      current = collapse(current, cleared, creations, level.types);
      setBoard(current);
      setMatched([]);
      setBeams([]);
      pendingInitial = undefined;
      await sleep(350);
      chain += 1;
    }
    setCombo(0);

    if (goalMet(level, total, got, jellyState)) {
      const bonusPoints = Math.max(0, movesLeft) * 100;
      const finalScore = total + bonusPoints;
      setScore(finalScore);
      setBusy(false);
      finishLevel(true, finalScore, bonusPoints);
      return;
    }
    if (movesLeft <= 0) {
      setBusy(false);
      finishLevel(false, total, 0);
      return;
    }
    if (!findHint(current)) {
      playSound("shuffle");
      setMessage("No moves on the board. Skulls shuffled for free.");
      await sleep(450);
      current = shuffledBoard(current, level.types);
      setSpawned(current.filter((t): t is Tile => t !== null).map((t) => t.id));
      setBoard(current);
      await sleep(300);
    }
    setBusy(false);
  }

  async function attemptSwap(a: number, b: number) {
    if (busy || phase !== "playing" || screen !== "game") return;
    if (Math.abs(rowOf(a) - rowOf(b)) + Math.abs(colOf(a) - colOf(b)) !== 1) return;
    const tileA = board[a];
    const tileB = board[b];
    if (!tileA || !tileB) return;
    setBusy(true);
    setSelected(null);
    setHint(null);
    playSound("swap");

    if (tileA.special === "bomb" || tileB.special === "bomb") {
      const bombIndex = tileA.special === "bomb" ? a : b;
      const other = tileA.special === "bomb" ? tileB : tileA;
      const next = swapped(board, a, b);
      setBoard(next);
      await sleep(240);
      const cleared = new Set<number>([bombIndex === a ? b : a]);
      if (other.special === "bomb") {
        next.forEach((_cell, i) => cleared.add(i));
        setMessage("Double rainbow bomb. The whole board goes.");
      } else {
        next.forEach((cell, i) => {
          if (cell && cell.type === other.type) cleared.add(i);
        });
        const typeName = TYPES[other.type]?.name ?? "skull";
        setMessage(`Rainbow bomb fired. Every ${typeName} skull is gone.`);
      }
      playSound("bomb");
      const movesLeft = moves - 1;
      setMoves(movesLeft);
      setMovesUsed((used) => used + 1);
      await resolve(next, movesLeft, score, collected, jelly, null, cleared);
      return;
    }

    const next = swapped(board, a, b);
    setBoard(next);
    await sleep(240);
    if (findGroups(next).length === 0) {
      playSound("invalid");
      setMessage("No match. The skulls refuse to move for that.");
      setBoard(board);
      await sleep(240);
      setBusy(false);
      return;
    }
    const movesLeft = moves - 1;
    setMoves(movesLeft);
    setMovesUsed((used) => used + 1);
    await resolve(next, movesLeft, score, collected, jelly, b);
  }

  async function hammerTile(i: number) {
    if (busy || phase !== "playing") return;
    if (progress.boosters.hammer <= 0) {
      playSound("invalid");
      setHammerMode(false);
      setMessage("No hammers left. Earn one with a three star clear.");
      return;
    }
    playSound("hammer");
    setBusy(true);
    setHammerMode(false);
    setSelected(null);
    saveProgress({
      ...progress,
      boosters: { ...progress.boosters, hammer: progress.boosters.hammer - 1 },
    });
    setMessage("Hammer down. One skull, smashed.");
    await resolve(board, moves, score, collected, jelly, null, new Set([i]));
  }

  function tapTile(i: number) {
    if (Date.now() - suppressClickRef.current < 350) return;
    if (busy || phase !== "playing") return;
    if (hammerMode) {
      void hammerTile(i);
      return;
    }
    if (selected === null) {
      playSound("select");
      setSelected(i);
      return;
    }
    if (selected === i) {
      playSound("click");
      setSelected(null);
      return;
    }
    if (Math.abs(rowOf(selected) - rowOf(i)) + Math.abs(colOf(selected) - colOf(i)) === 1) {
      void attemptSwap(selected, i);
    } else {
      playSound("select");
      setSelected(i);
    }
  }

  function pointerUp(x: number, y: number) {
    const start = pointerRef.current;
    pointerRef.current = null;
    if (!start || busy || phase !== "playing" || hammerMode) return;
    const dx = x - start.x;
    const dy = y - start.y;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return;
    suppressClickRef.current = Date.now();
    const r = rowOf(start.index);
    const c = colOf(start.index);
    let target: number | null = null;
    if (Math.abs(dx) > Math.abs(dy)) {
      if (dx > 0 && c + 1 < COLS) target = start.index + 1;
      if (dx < 0 && c > 0) target = start.index - 1;
    } else {
      if (dy > 0 && r + 1 < ROWS) target = start.index + COLS;
      if (dy < 0 && r > 0) target = start.index - COLS;
    }
    if (target !== null) void attemptSwap(start.index, target);
  }

  function showHint() {
    if (busy || phase !== "playing") return;
    const found = findHint(board);
    if (!found) {
      playSound("invalid");
      setMessage("No moves hiding in there. Use a shuffle booster.");
      return;
    }
    playSound("hint");
    setHint(found);
    setMessage("Hint lit up. Swap the glowing skulls.");
    window.clearTimeout(hintTimerRef.current);
    hintTimerRef.current = window.setTimeout(() => setHint(null), 2200);
  }

  async function useShuffle() {
    if (busy || phase !== "playing") return;
    if (progress.boosters.shuffle <= 0) {
      playSound("invalid");
      setMessage("No shuffle boosters left.");
      return;
    }
    playSound("shuffle");
    setBusy(true);
    setSelected(null);
    setHint(null);
    saveProgress({
      ...progress,
      boosters: { ...progress.boosters, shuffle: progress.boosters.shuffle - 1 },
    });
    const next = shuffledBoard(board, level.types);
    setSpawned(next.filter((t): t is Tile => t !== null).map((t) => t.id));
    setBoard(next);
    setMessage("Shuffle booster used. Fresh board, same moves.");
    await sleep(320);
    setBusy(false);
  }

  function useExtraMoves() {
    if (busy || phase !== "playing") return;
    if (progress.boosters.moves <= 0) {
      playSound("invalid");
      setMessage("No extra move boosters left.");
      return;
    }
    playSound("powerup");
    saveProgress({
      ...progress,
      boosters: { ...progress.boosters, moves: progress.boosters.moves - 1 },
    });
    setMoves(moves + 5);
    setMessage("Five extra moves. Make them count.");
  }

  async function submitToLeaderboard() {
    const problem = validateHandle(handle);
    if (problem) {
      setSubmitState("error");
      setSubmitMessage(problem);
      return;
    }
    const pass = loadHumanPass();
    const proof: HumanProof | null = pass ? { passToken: pass } : humanProof;
    if (!proof) {
      setSubmitState("error");
      setSubmitMessage("Complete the human check first, then submit your score.");
      return;
    }
    setSubmitState("sending");
    setSubmitMessage("");
    try {
      const result = await submitScore({
        handle,
        level: levelIndex + 1,
        score,
        stars: earnedStars,
        movesUsed: Math.max(1, movesUsed),
        human: proof,
      });
      saveHandle(handle);
      setSubmitState("done");
      setSubmitMessage(
        `On the board at rank ${result.rank} all time. The crew sees you, @${result.entry.handle}.`,
      );
      window.dispatchEvent(new CustomEvent(SCORE_EVENT));
      playSound("powerup");
    } catch (err) {
      clearHumanPass();
      setHumanRefresh((r) => r + 1);
      setSubmitState("error");
      setSubmitMessage(
        err instanceof Error ? err.message : "Score submission failed. Try again.",
      );
    }
  }

  const shareText = `I scored ${score.toLocaleString()} on level ${levelIndex + 1} of Pixel Pop Panic, the tiny skull match game${
    phase === "won" ? `, with ${earnedStars} star${earnedStars === 1 ? "" : "s"}` : ""
  }. Think you can beat it? @MiniaturesRh`;
  const shareUrl = `https://x.com/intent/post?text=${encodeURIComponent(shareText)}`;

  async function copyScore() {
    playSound("click");
    try {
      await navigator.clipboard.writeText(shareText);
      track("share", { level: levelIndex + 1, score });
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  const goalProgress =
    level.goal.kind === "score"
      ? `${Math.min(score, level.target).toLocaleString()} / ${level.target.toLocaleString()} pts`
      : level.goal.kind === "collect"
        ? `${Math.min(collected, level.goal.count)} / ${level.goal.count} collected`
        : `${jellyLeft} slime left`;
  const goalPct =
    level.goal.kind === "score"
      ? Math.min(100, Math.round((score / level.target) * 100))
      : level.goal.kind === "collect"
        ? Math.min(100, Math.round((collected / level.goal.count) * 100))
        : Math.min(
            100,
            Math.round(
              (((level.jellyCells ?? []).length - jellyLeft) /
                Math.max(1, (level.jellyCells ?? []).length)) *
                100,
            ),
          );

  // Levels stay in numeric DOM order so keyboard and screen reader users
  // travel 1 to 12. Grid placement below draws the snake path visually:
  // 1-4 along the bottom, 5-8 back across the middle, 9-12 on top.
  const mapOrder = LEVELS.map((_, index) => index);
  const mapPlacement = (index: number) => {
    const rowFromBottom = Math.floor(index / 4);
    const within = index % 4;
    return {
      gridRow: 3 - rowFromBottom,
      gridColumn: rowFromBottom % 2 === 0 ? within + 1 : 4 - within,
    };
  };
  const detailLevel = LEVELS[selectedLevel] ?? FALLBACK_LEVEL;
  const detailLocked = selectedLevel + 1 > progress.unlocked;

  return (
    <section id="game" className="mt-14 scroll-mt-28 sm:mt-20" aria-label="Pixel Pop Panic match game">
      <p className="font-pixel text-[10px] leading-relaxed text-[var(--pink)]">
        DEGEN ARCADE <span className="blink text-[var(--accent)]">▮</span>
      </p>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-2xl leading-tight sm:text-4xl">PIXEL POP PANIC</h2>
        <button
          type="button"
          onClick={toggleSound}
          aria-pressed={soundOn}
          aria-label={soundOn ? "Turn game sound off" : "Turn game sound on"}
          className="pixel-btn flex items-center gap-2.5 px-4 py-3 font-pixel text-[10px]"
          style={
            soundOn
              ? { background: "var(--accent)", color: "var(--accent-ink)" }
              : {
                  background: "var(--surface)",
                  color: "var(--dim)",
                  border: "2px solid var(--border)",
                }
          }
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            className="h-5 w-5 shrink-0"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="square"
            strokeLinejoin="miter"
          >
            <path d="M4 9v6h4l6 5V4L8 9H4z" fill="currentColor" stroke="none" />
            {soundOn ? (
              <>
                <path d="M17 9c1.2 1.8 1.2 4.2 0 6" />
                <path d="M19.5 6.5c2.4 3.4 2.4 7.6 0 11" />
              </>
            ) : (
              <>
                <path d="M17 9l5 6" />
                <path d="M22 9l-5 6" />
              </>
            )}
          </svg>
          SOUND {soundOn ? "ON" : "OFF"}
        </button>
      </div>
      <p className="mt-3 max-w-2xl leading-relaxed text-[var(--dim)]">
        Twelve match-three levels. Chain cascades, build blasters and rainbow
        bombs, chase three stars. HARD and SUPER HARD boards bite. Winning
        scores go on the global leaderboard.
      </p>

      <button
        type="button"
        onClick={() => startLevel(progress.currentLevel)}
        className="pixel-btn mt-5 inline-block bg-[var(--pink)] px-7 py-4 font-pixel text-[11px] text-[#3b0a22]"
      >
        {progress.unlocked > 1 || progress.currentLevel > 0
          ? `CONTINUE LEVEL ${progress.currentLevel + 1}`
          : "PLAY LEVEL 1"}
      </button>

      {screen === "map" ? (
        <div id="game-board" className="mt-6 grid scroll-mt-28 items-start gap-6 lg:grid-cols-[minmax(0,560px)_1fr]">
          <div
            className="pixel-frame relative mx-auto w-full max-w-[560px] overflow-hidden bg-black/60 p-5 sm:p-7"
            style={{ ["--frame" as string]: "var(--pink)" }}
          >
            <div className="dotgrid pointer-events-none absolute inset-0 opacity-40" aria-hidden="true" />
            <div className="relative flex items-center justify-between gap-3">
              <h3 className="font-pixel text-[10px] leading-relaxed text-[var(--accent)]">LEVEL MAP</h3>
              <p className="text-sm font-bold text-[#facc15]">
                ★ {totalStars} / {LEVELS.length * 3}
              </p>
            </div>
            <div className="relative mt-6 grid grid-cols-4 gap-x-2 gap-y-7" role="list" aria-label="Levels">
              {[0, 1, 2].map((row) => (
                <span
                  key={row}
                  aria-hidden="true"
                  className="absolute left-[12%] right-[12%] border-t-4 border-dashed border-[var(--border)]"
                  style={{ top: `calc(${(row * 100) / 3 + 100 / 6}% - 18px)` }}
                />
              ))}
              {mapOrder.map((index) => {
                const config = LEVELS[index];
                if (!config) return null;
                const locked = index + 1 > progress.unlocked;
                const stars = progress.stars[String(index)] ?? 0;
                const isCurrent = index + 1 === progress.unlocked && stars === 0;
                const isSelected = selectedLevel === index;
                return (
                  <span
                    key={index}
                    className="relative z-10 mx-auto block w-[68px] sm:w-[80px]"
                    style={mapPlacement(index)}
                  >
                  <button
                    type="button"
                    role="listitem"
                    disabled={locked}
                    onClick={() => {
                      playSound("select");
                      setSelectedLevel(index);
                    }}
                    aria-label={`Level ${index + 1} of ${LEVELS.length}, ${config.name}${config.difficulty ? `, ${DIFFICULTY_META[config.difficulty].label.toLowerCase()} level` : ""}${locked ? ", locked, clear the level before it" : `, unlocked, ${stars} of 3 stars`}`}
                    aria-pressed={isSelected}
                    className={`flex h-[76px] w-[68px] flex-col items-center justify-center rounded-full border-4 sm:h-[88px] sm:w-[80px] ${
                      isCurrent ? "game-node-current" : ""
                    } ${locked ? "opacity-45 saturate-0" : ""}`}
                    style={{
                      borderColor: isSelected ? "#ffffff" : locked ? "var(--border)" : stars > 0 ? "var(--accent)" : "var(--pink)",
                      background: locked
                        ? "radial-gradient(circle at 32% 28%, #3f4440, #171a15 70%)"
                        : stars > 0
                          ? "radial-gradient(circle at 32% 28%, #d9f99d, #65a30d 62%, #365314)"
                          : "radial-gradient(circle at 32% 28%, #fbcfe8, #ec4899 62%, #9d174d)",
                      boxShadow: "0 5px 0 0 rgba(0,0,0,0.85)",
                    }}
                  >
                    <span className="font-display text-2xl leading-none text-white" style={{ textShadow: "2px 2px 0 rgba(0,0,0,0.55)" }}>
                      {index + 1}
                    </span>
                    <span aria-hidden="true" className="mt-1 text-[11px] leading-none tracking-[0.15em] text-[#facc15]">
                      {locked ? "LOCK" : "★".repeat(stars) + "☆".repeat(3 - stars)}
                    </span>
                  </button>
                  {config.difficulty && (
                    <span
                      aria-hidden="true"
                      className="font-pixel pointer-events-none absolute -bottom-3 left-1/2 z-20 -translate-x-1/2 whitespace-nowrap px-1.5 py-1 text-[7px] leading-none"
                      style={{
                        background: DIFFICULTY_META[config.difficulty].color,
                        color: DIFFICULTY_META[config.difficulty].ink,
                        boxShadow: "0 3px 0 0 rgba(0,0,0,0.85)",
                      }}
                    >
                      {DIFFICULTY_META[config.difficulty].label}
                    </span>
                  )}
                  </span>
                );
              })}
            </div>
            <p className="relative mt-6 text-center text-sm text-[var(--dim)]">
              Clear a level to unlock the next. Three stars earns a bonus hammer.
              Orange HARD and red SUPER HARD levels bite harder, bring boosters.
            </p>
          </div>

          <div className="grid gap-4">
            <div className="bg-[var(--surface)] p-6" style={{ boxShadow: "inset 0 6px 0 0 var(--pink)" }}>
              <p className="font-pixel flex flex-wrap items-center gap-2 text-[10px] leading-relaxed text-[var(--cyan)]">
                LEVEL {selectedLevel + 1} OF {LEVELS.length}
                {detailLevel.difficulty && (
                  <span
                    className="px-2 py-1 text-[8px] leading-none"
                    style={{
                      background: DIFFICULTY_META[detailLevel.difficulty].color,
                      color: DIFFICULTY_META[detailLevel.difficulty].ink,
                    }}
                  >
                    {DIFFICULTY_META[detailLevel.difficulty].label}
                  </span>
                )}
              </p>
              <h3 className="font-display mt-2 text-3xl">{detailLevel.name.toUpperCase()}</h3>
              <p className="mt-2 leading-relaxed text-[var(--dim)]">{detailLevel.blurb}</p>
              <ul className="mt-4 grid gap-2 text-sm font-semibold">
                <li>Goal: {goalText(detailLevel)}</li>
                <li>Moves: {detailLevel.moves}</li>
                {detailLevel.difficulty && (
                  <li>
                    {DIFFICULTY_META[detailLevel.difficulty].label} level. Fewer moves,
                    bigger goal. Save a booster for the endgame.
                  </li>
                )}
                <li>
                  Stars at {detailLevel.target.toLocaleString()} ·{" "}
                  {Math.round(detailLevel.target * 1.35).toLocaleString()} ·{" "}
                  {Math.round(detailLevel.target * 1.7).toLocaleString()} points
                </li>
                <li>
                  Best score: {(progress.best[String(selectedLevel)] ?? 0).toLocaleString()}
                </li>
              </ul>
              <button
                type="button"
                disabled={detailLocked}
                onClick={() => startLevel(selectedLevel)}
                className="pixel-btn mt-5 w-full bg-[var(--accent)] px-5 py-4 font-pixel text-xs text-[var(--accent-ink)] disabled:opacity-50"
              >
                {detailLocked ? "LOCKED. CLEAR THE LEVEL BEFORE IT" : `PLAY LEVEL ${selectedLevel + 1}`}
              </button>
            </div>

            <div className="bg-[var(--surface)] p-5">
              <h3 className="font-pixel text-[10px] leading-relaxed text-[var(--accent)]">BOOSTER STASH</h3>
              <ul className="mt-3 grid gap-2 text-sm font-semibold sm:grid-cols-3">
                <li className="bg-black/40 px-3 py-2">Hammer × {progress.boosters.hammer}</li>
                <li className="bg-black/40 px-3 py-2">Shuffle × {progress.boosters.shuffle}</li>
                <li className="bg-black/40 px-3 py-2">+5 Moves × {progress.boosters.moves}</li>
              </ul>
              <p className="mt-3 text-sm leading-relaxed text-[var(--dim)]">
                Match four for a striped blaster that fires a whole row or column. Match
                an L or T shape for a blast skull. Match five for the rainbow bomb, then
                swap it with any skull to wipe that crew off the board.
              </p>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <a href={X_URL} target="_blank" rel="noreferrer" className="pixel-btn bg-[var(--accent)] px-4 py-3 text-center font-pixel text-[10px] text-[var(--accent-ink)]">
                FOLLOW @MINIATURESRH
              </a>
              <a href={DEV_X_URL} target="_blank" rel="noreferrer" className="pixel-btn bg-[var(--pink)] px-4 py-3 text-center font-pixel text-[10px] text-[#3b0a22]">
                FOLLOW @LLORD_BOOMER
              </a>
              <a href="#art" className="pixel-btn bg-[var(--cyan)] px-4 py-3 text-center font-pixel text-[10px] text-[#062a33]">
                EXPLORE THE MYSTERY
              </a>
            </div>
          </div>
        </div>
      ) : (
        <div className="mt-6 grid items-start gap-6 lg:grid-cols-[minmax(0,560px)_1fr]">
          <div className="relative mx-auto w-full max-w-[560px]">
            <div
              className="pixel-frame relative aspect-square w-full overflow-hidden bg-black/70"
              style={{ ["--frame" as string]: "var(--pink)" }}
              role="grid"
              aria-label={`Pixel Pop Panic level ${levelIndex + 1} board, 8 by 8`}
            >
              <div className="dotgrid pointer-events-none absolute inset-0 opacity-40" aria-hidden="true" />
              {board.map((cell, i) => {
                if (!cell) return null;
                const type =
                  TYPES[cell.type] ??
                  { name: "Rainbow Bomb", src: mysteryShadow, color: "#ffffff", points: 100, tag: "Special" };
                const isSelected = selected === i;
                const isHint = hint !== null && (hint[0] === i || hint[1] === i);
                const isMatched = matched.includes(i);
                const jellyHp = jelly[i] ?? 0;
                return (
                  <button
                    key={cell.id}
                    type="button"
                    role="gridcell"
                    aria-label={`Row ${rowOf(i) + 1} column ${colOf(i) + 1}, ${cell.special === "bomb" ? "rainbow bomb" : `${type.name} skull`}${cell.special === "row" ? ", row blaster" : cell.special === "col" ? ", column blaster" : cell.special === "blast" ? ", blast skull" : ""}${jellyHp > 0 ? `, on slime with ${jellyHp} hit${jellyHp === 1 ? "" : "s"} left` : ""}`}
                    aria-pressed={isSelected}
                    onClick={() => tapTile(i)}
                    onPointerDown={(e) => {
                      pointerRef.current = { index: i, x: e.clientX, y: e.clientY };
                    }}
                    onPointerUp={(e) => pointerUp(e.clientX, e.clientY)}
                    onKeyDown={(e) => {
                      const r = rowOf(i);
                      const c = colOf(i);
                      let target: number | null = null;
                      if (e.key === "ArrowRight" && c + 1 < COLS) target = i + 1;
                      if (e.key === "ArrowLeft" && c > 0) target = i - 1;
                      if (e.key === "ArrowDown" && r + 1 < ROWS) target = i + COLS;
                      if (e.key === "ArrowUp" && r > 0) target = i - COLS;
                      if (target !== null) {
                        e.preventDefault();
                        void attemptSwap(i, target);
                      }
                    }}
                    className="game-tile absolute left-0 top-0 p-[2px] transition-transform duration-300 ease-out sm:p-[3px]"
                    style={{
                      width: `${100 / COLS}%`,
                      height: `${100 / ROWS}%`,
                      transform: `translate(${colOf(i) * 100}%, ${rowOf(i) * 100}%)`,
                      zIndex: isSelected ? 20 : isMatched ? 15 : 10,
                    }}
                  >
                    {jellyHp > 0 && (
                      <span
                        aria-hidden="true"
                        className="absolute inset-0 rounded-[24%]"
                        style={{
                          background:
                            jellyHp > 1
                              ? "radial-gradient(circle at 35% 30%, rgba(217,249,157,0.95), rgba(101,163,13,0.9) 70%)"
                              : "radial-gradient(circle at 35% 30%, rgba(217,249,157,0.55), rgba(101,163,13,0.5) 70%)",
                          boxShadow: "inset 0 0 0 2px rgba(163,230,53,0.8)",
                        }}
                      />
                    )}
                    <span
                      className={`relative block h-full w-full overflow-hidden rounded-[30%] border-2 ${
                        spawned.includes(cell.id) ? "pop-in" : ""
                      } ${isMatched ? "game-matched" : ""} ${isHint ? "game-hint" : ""}`}
                      style={{
                        borderColor: isSelected ? "#ffffff" : type.color,
                        background:
                          cell.special === "bomb"
                            ? "conic-gradient(#ef4444, #facc15, #22c55e, #22d3ee, #a855f7, #f472b6, #ef4444)"
                            : type.color,
                        boxShadow: isSelected
                          ? "0 0 0 2px #000, 0 0 18px rgba(255,255,255,0.85)"
                          : "inset 0 -6px 10px rgba(0,0,0,0.45), inset 0 4px 8px rgba(255,255,255,0.35)",
                        transform: isSelected ? "scale(1.12)" : undefined,
                      }}
                    >
                      <img
                        src={type.src}
                        alt=""
                        draggable={false}
                        style={{ filter: "brightness(1.45) saturate(1.25)", transform: "scale(1.55)" }}
                        className={`pointer-events-none absolute select-none object-cover ${
                          cell.special === "bomb"
                            ? "inset-[18%] h-[64%] w-[64%] rounded-full border-2 border-white"
                            : "inset-0 h-full w-full"
                        }`}
                      />
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0"
                        style={{
                          background:
                            "radial-gradient(ellipse 70% 42% at 32% 18%, rgba(255,255,255,0.55), rgba(255,255,255,0) 70%)",
                        }}
                      />
                      {(cell.special === "row" || cell.special === "col") && (
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-0"
                          style={{
                            background:
                              cell.special === "row"
                                ? "repeating-linear-gradient(to bottom, transparent 0 18%, rgba(255,255,255,0.9) 18% 30%, transparent 30% 48%, rgba(255,255,255,0.9) 48% 60%, transparent 60% 78%, rgba(255,255,255,0.9) 78% 90%, transparent 90%)"
                                : "repeating-linear-gradient(to right, transparent 0 18%, rgba(255,255,255,0.9) 18% 30%, transparent 30% 48%, rgba(255,255,255,0.9) 48% 60%, transparent 60% 78%, rgba(255,255,255,0.9) 78% 90%, transparent 90%)",
                          }}
                        />
                      )}
                      {cell.special === "blast" && (
                        <span
                          aria-hidden="true"
                          className="font-pixel absolute inset-0 flex items-center justify-center text-lg text-white"
                          style={{ textShadow: "2px 2px 0 #000" }}
                        >
                          ✦
                        </span>
                      )}
                      {cell.type === TYPES.length - 1 && !cell.special && (
                        <span
                          aria-hidden="true"
                          className="font-pixel absolute right-0.5 top-0.5 bg-black/70 px-1 text-[8px] leading-tight text-[#facc15]"
                        >
                          ★
                        </span>
                      )}
                    </span>
                  </button>
                );
              })}

              {beams.map((beam) => (
                <span
                  key={beam.id}
                  aria-hidden="true"
                  className="game-beam pointer-events-none absolute z-30 bg-white"
                  style={
                    beam.kind === "row"
                      ? {
                          left: 0,
                          right: 0,
                          top: `${((beam.at + 0.5) / ROWS) * 100}%`,
                          height: 6,
                          transform: "translateY(-50%)",
                          boxShadow: "0 0 22px 6px rgba(163,230,53,0.9)",
                        }
                      : {
                          top: 0,
                          bottom: 0,
                          left: `${((beam.at + 0.5) / COLS) * 100}%`,
                          width: 6,
                          transform: "translateX(-50%)",
                          boxShadow: "0 0 22px 6px rgba(163,230,53,0.9)",
                        }
                  }
                />
              ))}

              {popups.map((popup) => (
                <span
                  key={popup.id}
                  aria-hidden="true"
                  className="float-up font-pixel pointer-events-none absolute z-30 -translate-x-1/2 text-sm sm:text-base"
                  style={{
                    left: `${popup.x}%`,
                    top: `${popup.y}%`,
                    color: popup.color,
                    textShadow: "2px 2px 0 #000",
                  }}
                >
                  {popup.text}
                </span>
              ))}

              {combo > 1 && (
                <span
                  aria-hidden="true"
                  className="pop-in font-display pointer-events-none absolute left-1/2 top-4 z-30 -translate-x-1/2 bg-[var(--pink)] px-4 py-2 text-lg text-[#3b0a22]"
                >
                  COMBO x{combo}
                </span>
              )}

              {phase !== "playing" && (
                <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/80 p-5">
                  <div
                    className="pop-in w-full max-w-sm bg-[var(--surface)] p-6 text-center"
                    style={{ boxShadow: `inset 0 6px 0 0 ${phase === "won" ? "var(--accent)" : "#f43f5e"}` }}
                    role="dialog"
                    aria-label={phase === "won" ? "Level complete" : "Level failed"}
                  >
                    <p className="font-pixel text-xs leading-relaxed text-[var(--accent)]">
                      {phase === "won" ? `LEVEL ${levelIndex + 1} COMPLETE` : "LEVEL FAILED"}
                    </p>
                    {phase === "won" && (
                      <p aria-label={`${earnedStars} of 3 stars`} className="mt-3 text-4xl tracking-[0.25em] text-[#facc15]">
                        {"★".repeat(earnedStars)}
                        <span className="text-[var(--border)]">{"★".repeat(3 - earnedStars)}</span>
                      </p>
                    )}
                    <p className="font-display mt-3 text-4xl">{score.toLocaleString()}</p>
                    <p className="mt-2 text-sm leading-relaxed text-[var(--dim)]">
                      {phase === "won"
                        ? bonus > 0
                          ? `Goal smashed with moves to spare. Leftover moves added ${bonus.toLocaleString()} bonus points.`
                          : "Goal smashed on the last legs. The crew salutes you."
                        : `Goal was ${goalText(level).toLowerCase()}. You reached ${goalProgress}. One more run.`}
                    </p>
                    {phase === "won" && (
                      <form
                        className="mt-5 border-2 border-[#facc15] bg-black/40 p-4 text-left"
                        onSubmit={(event) => {
                          event.preventDefault();
                          void submitToLeaderboard();
                        }}
                      >
                        <label
                          htmlFor="leaderboard-handle"
                          className="font-pixel block text-[9px] leading-relaxed text-[#facc15]"
                        >
                          CLAIM YOUR SPOT ON THE LEADERBOARD
                        </label>
                        <div className="mt-3 flex gap-2">
                          <input
                            id="leaderboard-handle"
                            value={handle}
                            onChange={(event) => {
                              setHandle(event.target.value);
                              if (submitState !== "done") setSubmitState("idle");
                            }}
                            placeholder="your X handle"
                            autoComplete="username"
                            maxLength={25}
                            disabled={submitState === "sending" || submitState === "done"}
                            className="min-w-0 flex-1 border-2 border-[var(--border)] bg-black px-3 py-2.5 font-semibold text-[var(--text)] placeholder:text-[var(--dim)]"
                          />
                          <button
                            type="submit"
                            disabled={submitState === "sending" || submitState === "done"}
                            className="pixel-btn shrink-0 bg-[#facc15] px-4 py-2.5 font-pixel text-[10px] text-[#3a2a02] disabled:opacity-60"
                          >
                            {submitState === "sending"
                              ? "SENDING"
                              : submitState === "done"
                                ? "ON BOARD"
                                : "SUBMIT SCORE"}
                          </button>
                        </div>
                        <div className="mt-3">
                          <HumanCheck
                            idPrefix="score"
                            refreshKey={humanRefresh}
                            onProof={setHumanProof}
                          />
                        </div>
                        {submitMessage && (
                          <p
                            role="status"
                            className={`mt-2 text-sm font-semibold ${
                              submitState === "error" ? "text-[#fda4af]" : "text-[var(--accent)]"
                            }`}
                          >
                            {submitMessage}
                          </p>
                        )}
                      </form>
                    )}
                    <div className="mt-5 grid gap-2">
                      {phase === "won" && levelIndex + 1 < LEVELS.length ? (
                        <button
                          type="button"
                          onClick={() => startLevel(levelIndex + 1)}
                          className="pixel-btn bg-[var(--accent)] px-4 py-3 font-pixel text-[11px] text-[var(--accent-ink)]"
                        >
                          NEXT LEVEL
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => startLevel(levelIndex)}
                          className="pixel-btn bg-[var(--accent)] px-4 py-3 font-pixel text-[11px] text-[var(--accent-ink)]"
                        >
                          {phase === "won" ? "PLAY IT AGAIN" : "TRY AGAIN"}
                        </button>
                      )}
                      <a
                        href={shareUrl}
                        onClick={() => playSound("click")}
                        target="_blank"
                        rel="noreferrer"
                        className="pixel-btn bg-[var(--cyan)] px-4 py-3 font-pixel text-[11px] text-[#062a33]"
                      >
                        SHARE SCORE ON X
                      </a>
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={copyScore}
                          className="pixel-btn border-2 border-[var(--border)] px-3 py-3 font-pixel text-[10px]"
                        >
                          {copied ? "COPIED" : "COPY SCORE"}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            playSound("click");
                            setSelectedLevel(levelIndex);
                            setScreen("map");
                          }}
                          className="pixel-btn border-2 border-[var(--border)] px-3 py-3 font-pixel text-[10px]"
                        >
                          LEVEL MAP
                        </button>
                      </div>
                      {phase === "won" && levelIndex + 1 < LEVELS.length && (
                        <button
                          type="button"
                          onClick={() => startLevel(levelIndex)}
                          className="px-4 py-2 text-sm font-semibold text-[var(--dim)] underline underline-offset-4"
                        >
                          Replay for more stars
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
            <p className="mt-3 text-sm font-semibold" role="status" aria-live="polite">
              {message}
            </p>
          </div>

          <div className="grid gap-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="font-pixel text-[10px] leading-relaxed text-[var(--cyan)]">
                  LEVEL {levelIndex + 1} · {level.name.toUpperCase()}
                </p>
                <p className="mt-1 font-bold">{goalText(level)}</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  playSound("click");
                  setSelectedLevel(levelIndex);
                  setScreen("map");
                }}
                className="pixel-btn border-2 border-[var(--border)] px-4 py-2.5 font-pixel text-[10px]"
              >
                LEVEL MAP
              </button>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="bg-[var(--surface)] px-4 py-3 text-center" style={{ boxShadow: "inset 0 6px 0 0 var(--accent)" }}>
                <p className="font-pixel text-[9px] text-[var(--dim)]">SCORE</p>
                <p className="font-display mt-1 text-2xl">{score.toLocaleString()}</p>
                <p className="text-xs text-[var(--dim)]">
                  ★ at {level.target.toLocaleString()}
                </p>
              </div>
              <div className="bg-[var(--surface)] px-4 py-3 text-center" style={{ boxShadow: "inset 0 6px 0 0 var(--pink)" }}>
                <p className="font-pixel text-[9px] text-[var(--dim)]">MOVES</p>
                <p className={`font-display mt-1 text-2xl ${moves <= 5 && phase === "playing" ? "text-[#fda4af]" : ""}`}>
                  {moves}
                </p>
                <p className="text-xs text-[var(--dim)]">left</p>
              </div>
              <div className="bg-[var(--surface)] px-4 py-3 text-center" style={{ boxShadow: "inset 0 6px 0 0 var(--cyan)" }}>
                <p className="font-pixel text-[9px] text-[var(--dim)]">GOAL</p>
                <p className="font-display mt-1 text-lg leading-8">{goalProgress}</p>
                <p className="text-xs text-[var(--dim)]">{goalPct}% there</p>
              </div>
            </div>

            <div
              className="h-5 border-2 border-[var(--border)] bg-black/60"
              role="progressbar"
              aria-valuenow={goalPct}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Level goal progress"
            >
              <div
                className="h-full bg-[var(--accent)] transition-all duration-500"
                style={{
                  width: `${goalPct}%`,
                  backgroundImage:
                    "repeating-linear-gradient(90deg, rgba(0,0,0,0.25) 0 10px, transparent 10px 20px)",
                }}
              />
            </div>

            <div className="bg-[var(--surface)] p-5">
              <h3 className="font-pixel text-[10px] leading-relaxed text-[var(--accent)]">BOOSTERS</h3>
              <div className="mt-3 flex flex-wrap gap-3">
                <button
                  type="button"
                  disabled={busy || phase !== "playing" || progress.boosters.hammer <= 0}
                  aria-pressed={hammerMode}
                  onClick={() => {
                    playSound("click");
                    setHammerMode(!hammerMode);
                    setMessage(
                      hammerMode
                        ? "Hammer put away."
                        : "Hammer armed. Tap any skull to smash it.",
                    );
                  }}
                  className="pixel-btn px-4 py-3 font-pixel text-[10px] disabled:opacity-50"
                  style={{
                    background: hammerMode ? "#ffffff" : "#facc15",
                    color: "#3a2a02",
                  }}
                >
                  HAMMER × {progress.boosters.hammer}
                </button>
                <button
                  type="button"
                  disabled={busy || phase !== "playing" || progress.boosters.shuffle <= 0}
                  onClick={() => void useShuffle()}
                  className="pixel-btn bg-[var(--cyan)] px-4 py-3 font-pixel text-[10px] text-[#062a33] disabled:opacity-50"
                >
                  SHUFFLE × {progress.boosters.shuffle}
                </button>
                <button
                  type="button"
                  disabled={busy || phase !== "playing" || progress.boosters.moves <= 0}
                  onClick={useExtraMoves}
                  className="pixel-btn bg-[var(--pink)] px-4 py-3 font-pixel text-[10px] text-[#3b0a22] disabled:opacity-50"
                >
                  +5 MOVES × {progress.boosters.moves}
                </button>
                <button
                  type="button"
                  disabled={busy || phase !== "playing"}
                  onClick={showHint}
                  className="pixel-btn border-2 border-[var(--text)] px-4 py-3 font-pixel text-[10px] disabled:opacity-50"
                >
                  HINT
                </button>
                <button
                  type="button"
                  onClick={() => startLevel(levelIndex)}
                  className="pixel-btn border-2 border-[var(--border)] px-4 py-3 font-pixel text-[10px]"
                >
                  RESTART LEVEL
                </button>
                <a
                  href={shareUrl}
                  onClick={() => playSound("click")}
                  target="_blank"
                  rel="noreferrer"
                  className="pixel-btn border-2 border-[var(--border)] px-4 py-3 font-pixel text-[10px]"
                >
                  SHARE SCORE
                </a>
              </div>
              <ul className="mt-4 grid gap-2 text-sm leading-relaxed text-[var(--dim)]">
                <li>Match 4 for a striped blaster. Match it again to fire a row or column.</li>
                <li>Match an L or T shape for a blast skull that clears 3 by 3.</li>
                <li>Match 5 for the rainbow bomb. Swap it with a skull to wipe that crew.</li>
                <li>Finish early and leftover moves turn into 100 points each.</li>
              </ul>
            </div>

            <div className="bg-[var(--surface)] p-5">
              <h3 className="font-pixel text-[10px] leading-relaxed text-[var(--accent)]">SKULL VALUES</h3>
              <ul className="mt-4 grid gap-3 sm:grid-cols-2">
                {TYPES.slice(0, level.types).map((type) => (
                  <li key={type.name} className="flex items-center gap-3">
                    <img
                      src={type.src}
                      alt={`${type.name} Miniatures skull`}
                      className="h-11 w-11 shrink-0 rounded-[30%] object-cover"
                      style={{ border: `2px solid ${type.color}` }}
                      loading="lazy"
                    />
                    <span className="min-w-0">
                      <span className="block text-sm font-bold">{type.name}</span>
                      <span className="block text-xs text-[var(--dim)]">
                        {type.tag} · {type.points} pts each
                      </span>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
