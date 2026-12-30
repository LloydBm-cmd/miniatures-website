import { useEffect, useMemo, useRef, useState, type PointerEvent } from "react";
import { ART_STYLES } from "./art-styles";

type Tile = {
  key: string;
  styleIndex: number;
  lat: number;
  lon: number;
};

const ROWS: { lat: number; count: number }[] = [
  { lat: -58, count: 6 },
  { lat: -30, count: 10 },
  { lat: 0, count: 12 },
  { lat: 30, count: 10 },
  { lat: 58, count: 6 },
];

export function ArtGlobe({ onPick }: { onPick: (index: number) => void }) {
  const tiles = useMemo<Tile[]>(() => {
    const out: Tile[] = [];
    let n = 0;
    for (const row of ROWS) {
      for (let i = 0; i < row.count; i++) {
        out.push({
          key: `${row.lat}-${i}`,
          styleIndex: (n * 3 + 1) % ART_STYLES.length,
          lat: row.lat,
          lon: (360 / row.count) * i + row.lat / 2,
        });
        n++;
      }
    }
    return out;
  }, []);

  const [rot, setRot] = useState({ x: -10, y: 0 });
  const [playing, setPlaying] = useState(
    () =>
      typeof window === "undefined" ||
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  const [selected, setSelected] = useState(0);
  const dragRef = useRef<{ id: number; x: number; y: number; moved: number; tileIndex: number | null } | null>(null);
  const suppressClickRef = useRef(false);
  const playingRef = useRef(playing);
  playingRef.current = playing;

  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    const loop = (now: number) => {
      const dt = Math.min(50, now - last);
      last = now;
      if (playingRef.current && !dragRef.current) {
        setRot((r) => ({ x: r.x, y: (r.y + dt * 0.012) % 360 }));
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  function onPointerDown(event: PointerEvent<HTMLDivElement>) {
    const tile = (event.target as HTMLElement).closest<HTMLElement>("[data-globe-style]");
    const raw = tile?.dataset.globeStyle;
    dragRef.current = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      moved: 0,
      tileIndex: raw === undefined ? null : Number(raw),
    };
    event.currentTarget.setPointerCapture(event.pointerId);
  }
  function onPointerMove(event: PointerEvent<HTMLDivElement>) {
    const drag = dragRef.current;
    if (!drag || drag.id !== event.pointerId) return;
    const dx = event.clientX - drag.x;
    const dy = event.clientY - drag.y;
    drag.x = event.clientX;
    drag.y = event.clientY;
    drag.moved += Math.abs(dx) + Math.abs(dy);
    setRot((r) => ({
      x: Math.max(-55, Math.min(55, r.x - dy * 0.35)),
      y: r.y + dx * 0.45,
    }));
  }
  function endDrag(event: PointerEvent<HTMLDivElement>) {
    const drag = dragRef.current;
    if (drag && drag.moved > 8) {
      suppressClickRef.current = true;
      window.setTimeout(() => {
        suppressClickRef.current = false;
      }, 120);
    } else if (drag && drag.tileIndex !== null && Number.isInteger(drag.tileIndex)) {
      // A tap, not a drag: switch the detail character. Pointer capture on
      // the stage can swallow the tile button click, so select here.
      selectStyle(drag.tileIndex);
      suppressClickRef.current = true;
      window.setTimeout(() => {
        suppressClickRef.current = false;
      }, 120);
    }
    dragRef.current = null;
    try {
      event.currentTarget.releasePointerCapture(event.pointerId);
    } catch {
      /* already released */
    }
  }

  const style = ART_STYLES[selected] ?? ART_STYLES[0]!;

  function selectStyle(index: number) {
    setSelected(((index % ART_STYLES.length) + ART_STYLES.length) % ART_STYLES.length);
    setPlaying(false);
  }
  function stepStyle(direction: number) {
    selectStyle(selected + direction);
  }

  return (
    <section id="globe" className="mt-14 scroll-mt-28 sm:mt-20" aria-label="Rotating globe of Miniatures shadows">
      <h2 className="font-display text-2xl leading-tight sm:text-4xl">
        THE SHADOW GLOBE
      </h2>
      <p className="mt-3 max-w-2xl leading-relaxed text-[var(--dim)]">
        A little earth made of shadows. The 3,333 3D interactive characters
        stay hidden until the reveal after mint out, so the globe spins
        silhouettes only. Drag to spin it, tap a tile for one partial glimpse.
      </p>

      <div className="mt-6 grid items-center gap-6 lg:grid-cols-[1.25fr_1fr]">
        <div>
          <div
            className="globe-stage relative mx-auto aspect-square w-full max-w-[560px] cursor-grab touch-none select-none overflow-hidden border-2 border-[var(--border)] bg-[radial-gradient(circle_at_50%_42%,#17351f_0%,#0a140c_52%,#050505_100%)] active:cursor-grabbing"
            role="application"
            aria-label="Drag to spin the shadow globe. Tap a tile for a partial glimpse."
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={endDrag}
            onPointerCancel={endDrag}
          >
            <div className="globe-ring" aria-hidden="true" />
            <div className="globe-ring globe-ring-tilt" aria-hidden="true" />
            <div
              className="absolute inset-0"
              style={{
                transformStyle: "preserve-3d",
                transform: `rotateX(${rot.x}deg) rotateY(${rot.y}deg)`,
              }}
            >
              {tiles.map((tile, tileIndex) => {
                const tileStyle = ART_STYLES[tile.styleIndex] ?? ART_STYLES[0]!;
                // Each shadow appears on several tiles. Only the first tile
                // of each shadow is announced and focusable, so screen reader
                // and keyboard users meet 5 shadows, not 44 duplicates.
                const duplicate =
                  tiles.findIndex((t) => t.styleIndex === tile.styleIndex) !== tileIndex;
                return (
                  <button
                    key={tile.key}
                    type="button"
                    aria-hidden={duplicate || undefined}
                    tabIndex={duplicate ? -1 : undefined}
                    aria-label={
                      duplicate
                        ? undefined
                        : `Glimpse ${tileStyle.name}, unrevealed. ${tileStyle.hint}`
                    }
                    data-globe-style={tile.styleIndex}
                    onClick={() => {
                      if (!suppressClickRef.current) selectStyle(tile.styleIndex);
                    }}
                    className="globe-tile"
                    style={{
                      transform: `translate(-50%, -50%) rotateY(${tile.lon}deg) rotateX(${-tile.lat}deg) translateZ(var(--globe-r))`,
                      borderColor:
                        tile.styleIndex === selected
                          ? "#ffffff"
                          : tileStyle.color,
                      boxShadow:
                        tile.styleIndex === selected
                          ? "0 0 0 3px #000, 0 0 18px rgba(255,255,255,0.9)"
                          : undefined,
                    }}
                  >
                    <img
                      src={tileStyle.teaser}
                      alt=""
                      draggable={false}
                      loading="lazy"
                      className="h-full w-full object-cover"
                    />
                  </button>
                );
              })}
            </div>
            <span className="font-pixel pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 whitespace-nowrap bg-black/75 px-3 py-1.5 text-[9px] text-[var(--accent)]">
              DRAG TO SPIN THE WORLD
            </span>
          </div>

          <div className="mt-4 flex flex-wrap justify-center gap-2">
            <button
              type="button"
              onClick={() => setRot((r) => ({ ...r, y: r.y - 45 }))}
              aria-label="Spin globe left"
              className="pixel-btn border-2 border-[var(--border)] bg-[var(--surface)] px-4 py-2.5 font-pixel text-[10px]"
            >
              SPIN LEFT
            </button>
            <button
              type="button"
              onClick={() => setPlaying((v) => !v)}
              aria-pressed={playing}
              className="pixel-btn bg-[var(--accent)] px-4 py-2.5 font-pixel text-[10px] text-[var(--accent-ink)]"
            >
              {playing ? "PAUSE GLOBE" : "PLAY GLOBE"}
            </button>
            <button
              type="button"
              onClick={() => setRot((r) => ({ ...r, y: r.y + 45 }))}
              aria-label="Spin globe right"
              className="pixel-btn border-2 border-[var(--border)] bg-[var(--surface)] px-4 py-2.5 font-pixel text-[10px]"
            >
              SPIN RIGHT
            </button>
          </div>
        </div>

        <article
          className="bg-[var(--surface)] p-5"
          style={{ boxShadow: `inset 0 6px 0 0 ${style.color}, 0 0 28px ${style.color}44` }}
          aria-live="polite"
        >
          <div className="relative">
            <img
              key={style.id}
              src={style.src}
              alt={`Partial glimpse of ${style.name}, unrevealed. ${style.hint}`}
              style={{ filter: style.filter }}
              className="pop-in aspect-square w-full object-cover"
            />
            <span
              className="font-pixel absolute left-3 top-3 px-2 py-1 text-[9px]"
              style={{ background: style.color, color: style.ink }}
            >
              UNREVEALED
            </span>
          </div>
          <h3 className="font-display mt-4 text-xl" style={{ color: style.color }}>
            {style.name}
          </h3>
          <p className="mt-2 leading-relaxed text-[var(--dim)]">{style.blurb}</p>
          <p className="mt-3 text-sm font-semibold">{style.hint}</p>
          <p className="mt-2 text-sm leading-relaxed text-[var(--dim)]">
            Full traits and rarity stay sealed until the reveal after mint
            out, when holders meet who they got.
          </p>
          <div className="mt-5 flex items-center gap-2">
            <button
              type="button"
              onClick={() => stepStyle(-1)}
              aria-label="Previous globe shadow"
              className="pixel-btn flex-1 border-2 border-[var(--border)] bg-black px-3 py-3 font-pixel text-[10px] text-[var(--text)]"
            >
              ◂ PREV SHADOW
            </button>
            <span className="shrink-0 text-xs font-bold text-[var(--dim)]" aria-live="polite">
              {selected + 1} of {ART_STYLES.length}
            </span>
            <button
              type="button"
              onClick={() => stepStyle(1)}
              aria-label="Next globe shadow"
              className="pixel-btn flex-1 border-2 border-[var(--border)] bg-black px-3 py-3 font-pixel text-[10px] text-[var(--text)]"
            >
              NEXT SHADOW ▸
            </button>
          </div>
          <button
            type="button"
            onClick={() => onPick(selected)}
            className="pixel-btn mt-3 w-full px-4 py-3 font-pixel text-[10px] text-black"
            style={{ background: style.color }}
          >
            MAKE WITH THIS SHADOW
          </button>
        </article>
      </div>
    </section>
  );
}
