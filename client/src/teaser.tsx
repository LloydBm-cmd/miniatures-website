import { useState } from "react";
import { ART_STYLES } from "./art-styles";

/* Pre-reveal teaser stage. Blender prototypes based on the initially
   created Miniature identity, shown only as silhouettes and partial
   glimpses. The full 3,333 characters, their traits and their rarity stay
   sealed until the reveal after mint out, when holders meet who they got. */

export function TeaserStage({
  variant,
  onPick,
}: {
  variant: "hero" | "full";
  onPick?: (index: number) => void;
}) {
  const [index, setIndex] = useState(0);
  const [glimpse, setGlimpse] = useState(false);
  const shadow = ART_STYLES[index] ?? ART_STYLES[0]!;

  function step(direction: number) {
    setIndex(
      (current) =>
        (current + direction + ART_STYLES.length) % ART_STYLES.length,
    );
    setGlimpse(false);
  }

  function pick(next: number) {
    setIndex(next);
    setGlimpse(false);
  }

  return (
    <div>
      <div
        className="pixel-frame relative overflow-hidden bg-black"
        style={{ ["--frame" as string]: shadow.color }}
      >
        <button
          type="button"
          onClick={() => step(1)}
          aria-label={`${shadow.name}, unrevealed. ${shadow.hint} Tap for the next shadow.`}
          className="block w-full cursor-pointer"
        >
          <img
            key={`${shadow.id}-${glimpse ? "glimpse" : "teaser"}`}
            src={glimpse ? shadow.src : shadow.teaser}
            alt=""
            width={640}
            height={640}
            decoding="async"
            fetchPriority={variant === "hero" ? "high" : "auto"}
            className={`pop-in aspect-square w-full object-cover ${
              variant === "hero" ? "max-h-[520px]" : ""
            }`}
          />
        </button>
        <span
          className="font-pixel pointer-events-none absolute left-3 top-3 px-2 py-1.5 text-[9px] leading-none"
          style={{ background: shadow.color, color: shadow.ink }}
        >
          UNREVEALED
        </span>
        <span className="font-pixel pointer-events-none absolute right-3 top-3 bg-black/75 px-2 py-1.5 text-[9px] leading-none text-[var(--accent)]">
          {glimpse ? "PARTIAL GLIMPSE" : "SILHOUETTE"}
        </span>
        <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 via-black/55 to-transparent px-4 pb-4 pt-12">
          <p
            className="font-display text-xl leading-tight sm:text-2xl"
            style={{ color: shadow.color }}
          >
            {shadow.name.toUpperCase()}
          </p>
          <p className="mt-1 text-sm font-semibold text-[#dde5d2]">
            {glimpse ? shadow.blurb : shadow.hint}
          </p>
        </div>
      </div>

      <p className="mt-3 text-sm font-semibold text-[var(--dim)]" role="status">
        {shadow.name} of {ART_STYLES.length} shadows.{" "}
        {glimpse
          ? "That is the whole glimpse. The rest stays sealed."
          : "Tap the shadow for the next one, or steal a glimpse."}{" "}
        Full reveal after mint out.
      </p>

      <div className="mt-3 flex items-stretch gap-2">
        <button
          type="button"
          onClick={() => step(-1)}
          aria-label="Previous shadow"
          className="pixel-btn border-2 border-[var(--border)] bg-[var(--surface)] px-3 py-3 font-pixel text-[10px]"
        >
          ◂ PREV
        </button>
        <button
          type="button"
          onClick={() => setGlimpse((value) => !value)}
          aria-pressed={glimpse}
          className="pixel-btn flex-1 px-3 py-3 font-pixel text-[10px] text-black"
          style={{ background: shadow.color }}
        >
          {glimpse ? "BACK TO SHADOW" : "STEAL A GLIMPSE"}
        </button>
        <button
          type="button"
          onClick={() => step(1)}
          aria-label="Next shadow"
          className="pixel-btn border-2 border-[var(--border)] bg-[var(--surface)] px-3 py-3 font-pixel text-[10px]"
        >
          NEXT ▸
        </button>
      </div>

      <div
        className="mt-3 grid grid-cols-7 gap-2"
        role="group"
        aria-label="Choose a shadow"
      >
        {ART_STYLES.map((style, i) => (
          <button
            key={style.id}
            type="button"
            onClick={() => pick(i)}
            aria-pressed={i === index}
            aria-label={`Show ${style.name}, unrevealed`}
            className="overflow-hidden"
            style={{
              outline:
                i === index
                  ? `3px solid ${style.color}`
                  : "2px solid var(--border)",
              outlineOffset: "-3px",
            }}
          >
            <img
              src={style.teaser}
              alt=""
              loading="lazy"
              decoding="async"
              width={640}
              height={640}
              className="aspect-square w-full object-cover"
            />
          </button>
        ))}
      </div>

      {variant === "full" && onPick && (
        <button
          type="button"
          onClick={() => onPick(index)}
          className="pixel-btn mt-4 w-full bg-[var(--accent)] px-4 py-3.5 font-pixel text-[11px] text-[var(--accent-ink)]"
        >
          MAKE WITH {shadow.name.toUpperCase()} IN THE STUDIO
        </button>
      )}
    </div>
  );
}

export function ShadowGrid({ onPick }: { onPick: (index: number) => void }) {
  const [glimpsed, setGlimpsed] = useState<Record<string, boolean>>({});

  return (
    <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
      {ART_STYLES.map((style, i) => {
        const showing = !!glimpsed[style.id];
        return (
          <article
            key={style.id}
            className="bg-[var(--surface)]"
            style={{ boxShadow: `inset 0 6px 0 0 ${style.color}` }}
          >
            <div className="relative">
              <img
                src={showing ? style.src : style.teaser}
                alt={
                  showing
                    ? `Partial glimpse of ${style.name}, unrevealed. ${style.hint}`
                    : `Silhouette of ${style.name}, unrevealed`
                }
                loading="lazy"
                decoding="async"
                width={640}
                height={640}
                className="aspect-square w-full object-cover"
              />
              <span
                className="font-pixel absolute left-2 top-2 px-2 py-1 text-[8px] leading-none"
                style={{ background: style.color, color: style.ink }}
              >
                UNREVEALED
              </span>
            </div>
            <div className="p-3 sm:p-4">
              <h3
                className="font-pixel text-[11px] leading-relaxed"
                style={{ color: style.color }}
              >
                {style.name.toUpperCase()}
              </h3>
              <p className="mt-2 hidden text-sm leading-relaxed text-[var(--dim)] sm:block">
                {style.hint}
              </p>
              <button
                type="button"
                onClick={() =>
                  setGlimpsed((prev) => ({ ...prev, [style.id]: !showing }))
                }
                aria-pressed={showing}
                aria-label={
                  showing
                    ? `Hide the glimpse of ${style.name}`
                    : `Steal a glimpse of ${style.name}`
                }
                className="pixel-btn mt-3 w-full border-2 border-[var(--border)] bg-black px-3 py-2.5 font-pixel text-[9px] text-[var(--text)]"
              >
                {showing ? "BACK TO SHADOW" : "STEAL A GLIMPSE"}
              </button>
              <button
                type="button"
                onClick={() => onPick(i)}
                aria-label={`Make something with ${style.name} in the studio`}
                className="pixel-btn mt-2 w-full px-3 py-2.5 font-pixel text-[9px] text-black"
                style={{ background: style.color }}
              >
                MAKE WITH THIS SHADOW
              </button>
            </div>
          </article>
        );
      })}
    </div>
  );
}

const TRAIT_HINTS = [
  "Caps",
  "Earrings",
  "Bare heads",
  "Other headwear",
  "Different eyes",
  "Eyewear sometimes",
  "Bandanas, face caps, cowboy hats and more",
  "Many kinds of traits",
  "Not all smoking",
  "Not all fully skeletal",
  "Not all one eyed",
  "No two alike",
];

export function TraitVariety() {
  return (
    <section className="mt-14" aria-label="Trait variety, without the reveal">
      <h3 className="font-display text-xl leading-tight sm:text-3xl">
        NOT EVERYONE MATCHES
      </h3>
      <p className="mt-3 max-w-2xl leading-relaxed text-[var(--dim)]">
        Bandanas mix with face caps, hats, cowboy hats and different headwears, none of them on everything. Glasses only sometimes. The visor is eliminated.
        Some Miniatures wear caps, some wear earrings, some go bare-headed,
        and the eyes change from character to character. Each of the 3,333
        carries its own traits and its own unique rarity. The full trait list
        stays sealed until the reveal after mint out, so these are hints, not
        a gallery.
      </p>
      <ul className="mt-5 flex flex-wrap gap-2" aria-label="Trait hints">
        {TRAIT_HINTS.map((hint) => (
          <li
            key={hint}
            className="border-2 border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-sm font-bold"
          >
            {hint}
          </li>
        ))}
      </ul>
    </section>
  );
}

const LIVING_CARDS = [
  {
    title: "IT CHANGES",
    color: "var(--pink)",
    body: "Mood, movement and little surprises. A revealed Miniature is built to feel alive on its page, not frozen in a frame.",
  },
  {
    title: "IT SINGS",
    color: "var(--cyan)",
    body: "Different lullabies for its owner. Fun first: your character can sing you a small song when you come to visit.",
  },
  {
    title: "IT GREETS YOU",
    color: "#facc15",
    body: "The vision is a character that knows who holds it and says hello like it means it, by name where the marketplace makes that available.",
  },
  {
    title: "IT ASKS",
    color: "var(--accent)",
    body: "What do you want to do today? Sing, dance, change, chill. The character asks its owner instead of waiting to be looked at.",
  },
  {
    title: "IT ADAPTS",
    color: "#c084fc",
    body: "Sold to a new owner, it adapts to them. New holder, new greeting, same one-of-one character with its own traits.",
  },
  {
    title: "ITS OWN TRAITS",
    color: "#f87171",
    body: "Every Miniature has its own trait combination and its own unique rarity, revealed to its holder after mint out.",
  },
];

export function LivingReveal() {
  return (
    <section className="mt-14" aria-label="The living reveal vision">
      <p className="font-pixel text-[10px] leading-relaxed text-[var(--cyan)]">
        AFTER MINT OUT <span className="blink text-[var(--accent)]">▮</span>
      </p>
      <h3 className="font-display mt-3 text-xl leading-tight sm:text-3xl">
        THE REVEAL IS ALIVE
      </h3>
      <p className="mt-3 max-w-2xl leading-relaxed text-[var(--dim)]">
        Nobody sees the full collection before the reveal. After mint out,
        holders meet who they got: a fun interactive 3D character on its
        marketplace page. This living reveal is the vision being built now,
        through interactive animation metadata (animation_url) with an owner
        lookup, so the character can respond to whoever currently holds it.
      </p>
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {LIVING_CARDS.map((card) => (
          <article
            key={card.title}
            className="bg-[var(--surface)] p-5"
            style={{ boxShadow: `inset 0 6px 0 0 ${card.color}` }}
          >
            <h4
              className="font-pixel text-[11px] leading-relaxed"
              style={{ color: card.color }}
            >
              {card.title}
            </h4>
            <p className="mt-3 text-sm leading-relaxed text-[var(--dim)]">
              {card.body}
            </p>
          </article>
        ))}
      </div>
      <p className="mt-4 max-w-2xl text-sm leading-relaxed text-[var(--dim)]">
        Honest note: greeting an owner by their marketplace username depends
        on what the marketplace makes available to the artwork, so that part
        is in development and being verified, not promised yet. Where a
        username is not available, the character falls back gracefully
        instead of guessing.
      </p>
    </section>
  );
}
