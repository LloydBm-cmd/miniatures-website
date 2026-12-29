import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import heroSkull from "./assets/hero-skull.webp";
import { ART_STYLES, RARITY_META, Studio, type Creation, type Rarity } from "./studio";
import bandanaRed from "./assets/bandana-red.webp";
import bandanaGold from "./assets/bandana-gold.webp";
import bandanaRainbow from "./assets/bandana-rainbow.webp";
import bandanaCamo from "./assets/bandana-camo.webp";
import traitCrown from "./assets/trait-crown.webp";
import traitHelmet from "./assets/trait-helmet.webp";
import traitMohawk from "./assets/trait-mohawk.webp";
import traitHalo from "./assets/trait-halo.webp";
import pfpGoldLegend from "./assets/pfp-gold-legend.png";
import { ArtGlobe } from "./globe";
import { Quest, type QuestState } from "./quest";
import { PixelPopPanic } from "./game";
import { Leaderboard } from "./leaderboard";
import { Whitelist } from "./whitelist";
import { HumanGate } from "./human-check";

// Plain React equivalent of the Muse SDK safe area scrim: a fixed strip
// covering the device notch area so scrolled content never shows through it.
// On desktop the inset is zero and the strip is invisible.
function SafeAreaTopScrim({ backgroundColor }: { backgroundColor: string }) {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-x-0 top-0 z-50"
      style={{ height: "env(safe-area-inset-top, 0px)", backgroundColor }}
    />
  );
}

const X_URL = "https://x.com/MiniaturePixels";
const DEV_X_URL = "https://x.com/Llord_boomer";
const CONTACT_EMAIL = "miniaturepixels0@gmail.com";
const QUEST_KEY = "miniatures-quest-v1";

const LETTER_COLORS = [
  "#a3e635", "#22d3ee", "#f472b6", "#facc15", "#2f6bff",
  "#a3e635", "#22d3ee", "#f472b6", "#facc15", "#2f6bff", "#a3e635",
];

const TAP_PHRASES = [
  "The skull approves",
  "Visor check passed",
  "Head trait stays loud",
  "Red bandana energy rising",
  "Rarity differs around here",
  "Tiny but loud",
  "Culture loading",
  "Pipe smoke rising",
  "Still tiny, still here",
  "Culture energy detected",
];

type FloatBit = { id: number; x: number; label: string; color: string };

function loadQuest(): QuestState {
  try {
    const raw = window.localStorage.getItem(QUEST_KEY);
    if (raw) return JSON.parse(raw) as QuestState;
  } catch {
    /* fresh start */
  }
  return {};
}

/* App-like views: one section on screen at a time, switched from the nav.
   The hash is the route (#home, #art, #globe, #game, #quest, #whitelist,
   #studio, #faq) so deep links and the browser back button keep working.
   In-view anchors (the game board, the mixer, form fields) map back to
   the view that contains them. */
type ViewId =
  | "home"
  | "art"
  | "globe"
  | "game"
  | "quest"
  | "whitelist"
  | "studio"
  | "faq";

const VIEW_IDS: ViewId[] = [
  "home",
  "art",
  "globe",
  "game",
  "quest",
  "whitelist",
  "studio",
  "faq",
];

const HASH_ALIASES: Record<string, ViewId> = {
  "": "home",
  quests: "quest",
  collection: "art",
  leaderboard: "game",
  "game-board": "game",
  mixer: "art",
  "whitelist-apply": "whitelist",
  "wl-status-lookup": "whitelist",
  "quest-handle": "quest",
  "quote-url": "quest",
  "meme-top": "studio",
  "gif-top": "studio",
  "gif-caption": "studio",
};

function viewFromHash(): ViewId {
  const hash = window.location.hash.replace(/^#/, "").toLowerCase();
  if ((VIEW_IDS as string[]).includes(hash)) return hash as ViewId;
  return HASH_ALIASES[hash] ?? "home";
}

function isViewHash(): boolean {
  const hash = window.location.hash.replace(/^#/, "").toLowerCase();
  return (VIEW_IDS as string[]).includes(hash) || hash in HASH_ALIASES;
}

export function App() {
  const [artIndex, setArtIndex] = useState(0);
  const [rarityFilter, setRarityFilter] = useState<"All" | Rarity>("All");
  const [creations, setCreations] = useState<Creation[]>([]);
  const [quest, setQuest] = useState<QuestState>(() =>
    typeof window === "undefined" ? {} : loadQuest(),
  );
  const [view, setView] = useState<ViewId>(() =>
    typeof window === "undefined" ? "home" : viewFromHash(),
  );
  const firstViewRef = useRef(true);

  // Hash is the route: nav taps, in-page links, deep links and the back
  // button all land here. Unknown hashes (plain in-view anchors the map
  // does not cover) leave the current view alone.
  useEffect(() => {
    const onHashChange = () => {
      if (isViewHash()) setView(viewFromHash());
    };
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);

  // A fresh view starts at its top, unless the hash points at an anchor
  // inside it (for example #leaderboard or #mixer).
  useEffect(() => {
    const hash = window.location.hash.replace(/^#/, "").toLowerCase();
    const anchor =
      hash && !(VIEW_IDS as string[]).includes(hash)
        ? document.getElementById(hash)
        : null;
    if (anchor) {
      anchor.scrollIntoView();
    } else if (!firstViewRef.current) {
      window.scrollTo({ top: 0 });
    }
    firstViewRef.current = false;
  }, [view]);

  const navigate = useCallback((next: ViewId) => {
    if (window.location.hash === `#${next}`) {
      setView(next);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } else {
      setView(next);
      window.location.hash = next;
    }
  }, []);

  const setQuestTask = useCallback((id: string, value: boolean) => {
    setQuest((prev) => {
      const next = { ...prev, [id]: value };
      try {
        window.localStorage.setItem(QUEST_KEY, JSON.stringify(next));
      } catch {
        /* storage unavailable */
      }
      return next;
    });
  }, []);

  function handleCreate(creation: Creation) {
    setCreations((prev) => [creation, ...prev].slice(0, 12));
    setQuestTask("create", true);
  }

  function useStyleInStudio(index: number) {
    setArtIndex(index);
    navigate("studio");
  }

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)]">
      <SafeAreaTopScrim backgroundColor="var(--bg)" />
      <Ticker />
      <SiteNav active={view} onNavigate={navigate} />
      <HumanGate />

      {view === "home" && (
        <>
          <main className="mx-auto w-full max-w-6xl px-4 sm:px-6">
            {/* Hero: the announcement is the headline. */}
            <section id="home" className="grid items-center gap-6 pt-6 sm:pt-10 lg:grid-cols-2 lg:gap-12">
              <div>
                <p className="inline-flex items-center gap-2 border-2 border-[var(--accent)] bg-[var(--surface)] px-3 py-2 font-pixel text-[10px] leading-relaxed text-[var(--accent)]">
                  <span aria-hidden="true" className="blink">▮</span> COMING SOON
                </p>
                <h1
                  aria-label="Miniatures"
                  className="font-display mt-4 text-[clamp(2.2rem,10vw,4.6rem)] leading-[1.02]"
                >
                  {"MINIATURES".split("").map((letter, i) => (
                    <span key={i} style={{ color: LETTER_COLORS[i] ?? "#a3e635" }}>
                      {letter}
                    </span>
                  ))}
                </h1>
                <p className="font-display mt-4 text-[clamp(1.55rem,6.5vw,3.1rem)] leading-[1.12]">
                  A NEW WORLD OF <span className="text-[var(--accent)]">ART</span>
                  <br />
                  COMING TO <span className="text-[var(--cyan)]">ROBINHOOD</span>
                </p>
                <p className="mt-4 text-xl font-extrabold sm:text-2xl">NFTs with a culture.</p>
                <p className="mt-2 max-w-xl font-semibold leading-relaxed text-[var(--dim)]">
                  3,333 3D interactive characters. Each with its own unique rarity. One onchain community.
                </p>
                <div className="mt-6 grid grid-cols-2 gap-3 sm:flex sm:flex-wrap">
                  <a
                    href="#art"
                    className="pixel-btn bg-[var(--accent)] px-4 py-4 text-center font-pixel text-[11px] text-[var(--accent-ink)] sm:px-7"
                  >
                    EXPLORE ART
                  </a>
                  <a
                    href="#quest"
                    className="pixel-btn bg-[var(--cyan)] px-4 py-4 text-center font-pixel text-[11px] text-[#062a33] sm:px-7"
                  >
                    JOIN THE COMMUNITY
                  </a>
                </div>
              </div>

              <SkullTapper />
            </section>
          </main>

          <ArtStrip />

          <main className="mx-auto w-full max-w-6xl px-4 pb-10 sm:px-6">
            <nav aria-label="Explore Miniatures" className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
              {HOME_CARDS.map((card) => (
                <a
                  key={card.id}
                  href={`#${card.id}`}
                  aria-label={`Open ${card.label.toLowerCase()}`}
                  className="group bg-[var(--surface)] p-4"
                  style={{ boxShadow: `inset 0 6px 0 0 ${card.color}` }}
                >
                  <span className="flex items-center justify-between gap-2">
                    <span className="font-pixel text-[10px] leading-relaxed" style={{ color: card.color }}>
                      {card.label}
                    </span>
                    <span aria-hidden="true" className="font-pixel text-xs text-[var(--dim)] group-hover:text-[var(--text)]">
                      ▸
                    </span>
                  </span>
                  <span className="mt-2 block text-sm leading-snug text-[var(--dim)]">{card.line}</span>
                </a>
              ))}
            </nav>
            <SiteFooter />
          </main>
        </>
      )}

      {view === "art" && (
        <>
          <main className="mx-auto w-full max-w-6xl px-4 sm:px-6">
        {/* Artwork styles */}
        <section id="art" className="scroll-mt-28 pt-6 sm:pt-10" aria-label="Artwork styles">
            <h2 className="font-display text-2xl leading-tight sm:text-4xl">
              THE COLLECTION
            </h2>
            <p className="mt-3 max-w-2xl leading-relaxed text-[var(--dim)]">
              Bandanas in every colour, plus crowns, helmets, mohawks and halos.
              Common to legendary, every skull has its own look. Pick a favourite
              and take it into the studio.
            </p>
            <div className="mt-5 flex flex-wrap gap-2" role="group" aria-label="Filter artwork by rarity">
              {(["All", "Common", "Rare", "Epic", "Legendary"] as const).map((tier) => (
                <button
                  key={tier}
                  type="button"
                  onClick={() => setRarityFilter(tier)}
                  aria-pressed={rarityFilter === tier}
                  className="pixel-btn px-4 py-2.5 font-pixel text-[10px]"
                  style={
                    tier === "All"
                      ? {
                          background: rarityFilter === tier ? "var(--text)" : "var(--surface)",
                          color: rarityFilter === tier ? "#000" : "var(--text)",
                          border: "2px solid var(--border)",
                        }
                      : {
                          background: RARITY_META[tier].color,
                          color: RARITY_META[tier].ink,
                          opacity: rarityFilter === "All" || rarityFilter === tier ? 1 : 0.45,
                        }
                  }
                >
                  {tier.toUpperCase()}
                  {tier !== "All"
                    ? ` ${ART_STYLES.filter((a) => a.rarity === tier).length}`
                    : ` ${ART_STYLES.length}`}
                </button>
              ))}
            </div>
        </section>
          </main>

          <ArtStrip />

      <main className="mx-auto w-full max-w-6xl px-4 pb-10 sm:px-6">
        <div className="mt-8 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
          {ART_STYLES.map((style, i) => ({ style, i }))
            .filter(({ style }) => rarityFilter === "All" || style.rarity === rarityFilter)
            .map(({ style, i }) => (
            <article
              key={style.id}
              className="style-card bg-[var(--surface)]"
              style={{
                boxShadow:
                  RARITY_META[style.rarity].glow === "none"
                    ? `inset 0 6px 0 0 ${style.color}`
                    : `inset 0 6px 0 0 ${RARITY_META[style.rarity].color}, ${RARITY_META[style.rarity].glow}`,
              }}
            >
              <div className="relative">
                <img
                  src={style.src}
                  alt={`Miniatures skull, ${style.name}, ${style.rarity}, ${style.bandana}, ${style.visor}, ${style.extra}`}
                  style={{ filter: style.filter }}
                  className="aspect-square w-full object-cover"
                  loading="lazy"
                />
                <span
                  className="font-pixel absolute left-2 top-2 px-2 py-1 text-[8px]"
                  style={{
                    background: RARITY_META[style.rarity].color,
                    color: RARITY_META[style.rarity].ink,
                  }}
                >
                  {style.rarity.toUpperCase()}
                </span>
              </div>
              <div className="p-3 sm:p-4">
                <h3 className="font-pixel text-[11px] leading-relaxed" style={{ color: style.color }}>
                  {style.name.toUpperCase()}
                </h3>
                <p className="mt-2 hidden text-sm leading-relaxed text-[var(--dim)] sm:block">{style.blurb}</p>
                <ul className="mt-3 grid gap-1 text-xs font-semibold" aria-label={`${style.name} traits`}>
                  <li>{style.bandana}</li>
                  <li>{style.visor}</li>
                  <li>{style.extra}</li>
                </ul>
                <button
                  type="button"
                  onClick={() => useStyleInStudio(i)}
                  aria-label={`Make something with the ${style.name} style`}
                  className="pixel-btn mt-4 w-full px-3 py-2.5 font-pixel text-[9px] text-black"
                  style={{ background: style.color }}
                >
                  MAKE WITH THIS STYLE
                </button>
              </div>
            </article>
          ))}
        </div>

        <PfpPick />

        <Mixer />

        <SiteFooter />
          </main>
        </>
      )}

      {view === "globe" && (
        <main className="mx-auto w-full max-w-6xl px-4 pb-10 sm:px-6 [&>section]:mt-6 sm:[&>section]:mt-10">
          <ArtGlobe onPick={useStyleInStudio} />
          <SiteFooter />
        </main>
      )}

      {view === "game" && (
        <main className="mx-auto w-full max-w-6xl px-4 pb-10 sm:px-6 [&>section]:mt-6 sm:[&>section]:mt-10">
          <PixelPopPanic />
          <Leaderboard />
          <GameTalk />
          <SiteFooter />
        </main>
      )}

      {view === "quest" && (
        <main className="mx-auto w-full max-w-6xl px-4 pb-10 sm:px-6 [&>section]:mt-6 sm:[&>section]:mt-10">
          <Quest done={quest} onToggle={setQuestTask} />
          <SiteFooter />
        </main>
      )}

      {view === "whitelist" && (
        <main className="mx-auto w-full max-w-6xl px-4 pb-10 sm:px-6 [&>section]:mt-6 sm:[&>section]:mt-10">
          <Whitelist questDone={quest} />
          <SiteFooter />
        </main>
      )}

      {view === "studio" && (
        <main className="mx-auto w-full max-w-6xl px-4 pb-10 sm:px-6 [&>section]:mt-6 sm:[&>section]:mt-10">
          <Studio artIndex={artIndex} setArtIndex={setArtIndex} onCreate={handleCreate} />
        {creations.length > 0 && (
          <section className="mt-16" aria-label="Your creations">
            <h2 className="font-display text-2xl leading-tight sm:text-4xl">YOUR CREATIONS</h2>
            <p className="mt-3 max-w-2xl leading-relaxed text-[var(--dim)]">
              Everything you made this visit, in one wall. Save them again or post them
              and tag @MiniaturePixels so the crew can find you.
            </p>
            <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
              {creations.map((creation) => (
                <figure key={creation.id} className="bg-[var(--surface)] p-3">
                  <img
                    src={creation.url}
                    alt={creation.label}
                    className="aspect-square w-full object-cover"
                  />
                  <figcaption className="mt-2 flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold">
                      {creation.kind}
                      <span className="block font-normal text-[var(--dim)]">{creation.label}</span>
                    </span>
                    <a
                      href={creation.url}
                      download={`miniatures-${creation.kind.toLowerCase()}-${creation.id}.${creation.kind === "GIF" ? "gif" : "png"}`}
                      aria-label={`Download ${creation.label}`}
                      className="shrink-0 border-2 border-[var(--border)] px-2 py-1 text-xs font-semibold"
                    >
                      Save
                    </a>
                  </figcaption>
                </figure>
              ))}
            </div>
          </section>
        )}

          <SiteFooter />
        </main>
      )}

      {view === "faq" && (
        <main className="mx-auto w-full max-w-6xl px-4 pb-10 sm:px-6">
        {/* About */}
        <Reveal>
          <section className="mt-6 sm:mt-10">
            <h2 className="font-display text-2xl leading-tight sm:text-4xl">WHAT IS THIS, EXACTLY</h2>
            <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <FactCard
                title="THE ART"
                color="#f472b6"
                body="3D interactive characters, each with its own unique rarity, bandanas in every colour, crowns, helmets, halos and wild accessories."
              />
              <FactCard
                title="RUN BY MUSE AI"
                color="var(--accent)"
                body="The first NFT project run by Muse AI, fully automated and onchain. Account run by @museai."
              />
              <FactCard
                title="THE GAME"
                color="#facc15"
                body="Twelve match-three levels starring the skulls. Stars, boosters, a leaderboard, and scores worth posting."
              />
              <FactCard
                title="COMING SOON"
                color="var(--cyan)"
                body="The mint is not live yet and no date has been announced. Follow the crew, run the quest and earn your place before it lands on Robinhood."
              />
            </div>
          </section>
        </Reveal>

        {/* FAQ */}
        <Reveal>
          <section id="faq" className="mt-14 grid scroll-mt-28 gap-10 lg:grid-cols-2">
            <div>
              <h2 className="font-display text-2xl leading-tight sm:text-4xl">QUESTIONS</h2>
              <div className="mt-6 grid gap-3">
                <Faq
                  q="When is the mint?"
                  a="The mint is not live yet and no date has been announced. Follow @MiniaturePixels on X for official updates. In the meantime, explore the art, play Pixel Pop Panic and complete quests to earn your place in the community."
                />
                <Faq
                  q="How do I get whitelist?"
                  a="Earn it. Run the follow and engage quest and sync your handle so your XP counts, play Pixel Pop Panic and put scores on the leaderboard under the same handle, get loud in the replies, then apply in the Whitelist view with your X handle and wallet address. 300 quest XP is the suggested bar, applying below it is allowed, and spots are limited with no guaranteed allocation."
                />
                <Faq
                  q="What is the whitelist campaign?"
                  a="The pre-mint push: earn XP in the Quests view, put scores on the leaderboard, get loud on X, then apply in the Whitelist view. Spots go out in batches, announced by @MiniaturePixels."
                />
                              <Faq
                q="How are quest tasks verified?"
                a="Honestly: follow, like, repost, reply, create and explore are self-attested on the honour system, with XP recorded on the server under your handle. The quote tweet mission is link-reviewed: you submit your post link and a human approves it before the XP counts. One human check on load covers every backend submission for 15 minutes, and final whitelist selection is manually reviewed against real X activity, so inflated XP with nothing behind it gets skipped."
              />
<Faq
                  q="How are whitelist spots chosen?"
                  a="Selection weighs three things: quest XP synced under your handle, Pixel Pop Panic leaderboard presence under the same handle, and community activity like replies, memes and GIFs. One spot per wallet, bots and duplicate wallets get skipped, and applying does not guarantee a spot."
                />
                <Faq
                  q="What is Pixel Pop Panic?"
                  a="Our level-based match game, in the Game view on this site. Twelve levels on a map, each with its own goal, move limit and star rating, with HARD and SUPER HARD levels marked for the boards that bite. Match four for striped blasters, five for a rainbow bomb, clear slime, collect crew members and spend boosters when stuck. Progress saves on your device, winning scores can be submitted to the global leaderboard under your handle, and quest XP syncs to the backend with the same handle. Share your score on X and tag @MiniaturePixels."
                />
                <Faq
                  q="Where can I see the collection?"
                  a="Right here. Explore the collection art in the Art view, spin the globe in the Globe view and pick a favourite look. The collection is coming soon to Robinhood, and day-to-day life of the project happens on X at @MiniaturePixels."
                />
                <Faq
                  q="Do they all wear bandanas?"
                  a="No. Some wear bandanas in blue, red, pink, green, purple, orange, black, camo, checker, rainbow and gold. Others wear crowns, astronaut helmets, mohawks with horns, halos with wings, caps and headphones instead. Rarity tiers differ from common through rare and epic to legendary, with different visors, eye patches, jackets, chains, capes and props to match."
                />
                <Faq
                  q="How big is the collection?"
                  a="3,333 Miniatures. 3D interactive characters, each with its own unique rarity, coming to Robinhood."
                />
                <Faq
                  q="Who runs Miniatures?"
                  a="Muse AI runs the project, fully automated and onchain, with founder @Llord_boomer behind it. The account says so right on the profile."
                />
                <Faq
                  q="Can I post the memes and GIFs I make here?"
                  a="Please do. Shuffle a funny write-up or type your own words in the Studio, save the meme or GIF with the words baked in, post it, and tag @MiniaturePixels. The best ones get love from the crew in the replies."
                />
                <Faq
                  q="I need to reach a human. How?"
                  a="Message @Llord_boomer on X or email miniaturepixels0@gmail.com. Those are the two doors, and both are open."
                />
              </div>
            </div>

            <div>
              <h2 className="font-display text-2xl leading-tight sm:text-4xl">FIND THE SKULLS</h2>
              <div className="mt-6 grid gap-3">
                <LinkRow
                  href={X_URL}
                  title="@MiniaturePixels on X"
                  body="Daily posts, replies and fresh art from the crew."
                  color="var(--accent)"
                />
                <LinkRow
                  href={DEV_X_URL}
                  title="Follow the founder @Llord_boomer"
                  body="The dev behind the project. Message here for collabs and questions."
                  color="var(--pink)"
                />
                <LinkRow
                  href="#art"
                  title="Explore the collection art"
                  body="Every look in the Art view, common to legendary."
                  color="var(--cyan)"
                />
                <LinkRow
                  href={`mailto:${CONTACT_EMAIL}`}
                  title={CONTACT_EMAIL}
                  body="The project inbox. Same human, longer sentences."
                  color="#facc15"
                />
              </div>
            </div>
          </section>
        </Reveal>

        <SiteFooter />
        </main>
      )}
    </div>
  );
}

/* Every view gets its own nav entry, always visible: two rows of four on
   phones so nothing is cut off, one row from small screens up. */
const NAV_LINKS: { id: ViewId; label: string; color: string }[] = [
  { id: "home", label: "HOME", color: "#a3e635" },
  { id: "art", label: "ART", color: "#f472b6" },
  { id: "globe", label: "GLOBE", color: "#22d3ee" },
  { id: "game", label: "GAME", color: "#facc15" },
  { id: "quest", label: "QUESTS", color: "#a3e635" },
  { id: "whitelist", label: "WHITELIST", color: "#22d3ee" },
  { id: "studio", label: "STUDIO", color: "#f472b6" },
  { id: "faq", label: "FAQ", color: "#facc15" },
];

const HOME_CARDS: { id: ViewId; label: string; line: string; color: string }[] = [
  { id: "art", label: "ART", line: "The collection, rarity by rarity.", color: "#f472b6" },
  { id: "globe", label: "GLOBE", line: "Spin the whole crew in 3D.", color: "#22d3ee" },
  { id: "game", label: "GAME", line: "Pixel Pop Panic. Twelve levels.", color: "#facc15" },
  { id: "quest", label: "QUESTS", line: "Follow, engage, earn XP.", color: "#a3e635" },
  { id: "whitelist", label: "WHITELIST", line: "Apply with handle and wallet.", color: "#22d3ee" },
  { id: "studio", label: "STUDIO", line: "Memes, GIFs, funny write-ups.", color: "#f472b6" },
  { id: "faq", label: "FAQ", line: "What this is, exactly.", color: "#facc15" },
];

function SiteNav({
  active,
  onNavigate,
}: {
  active: ViewId;
  onNavigate: (view: ViewId) => void;
}) {
  return (
    <nav
      aria-label="Site sections"
      className="sticky top-0 z-30 border-b-2 border-[var(--border)] bg-black/95 backdrop-blur"
    >
      <div className="mx-auto grid max-w-6xl grid-cols-4 sm:flex sm:px-4">
        {NAV_LINKS.map((link) => {
          const isActive = active === link.id;
          return (
            <button
              key={link.id}
              type="button"
              onClick={() => onNavigate(link.id)}
              aria-current={isActive ? "page" : undefined}
              aria-label={
                link.id === "home"
                  ? "Home"
                  : `Open ${link.label.toLowerCase()} view`
              }
              className="font-pixel flex min-h-11 items-center justify-center gap-1.5 px-0.5 py-2.5 text-[8px] leading-none transition-colors sm:min-h-12 sm:flex-1 sm:text-[10px]"
              style={
                isActive
                  ? { background: link.color, color: "#000" }
                  : { color: "var(--dim)", boxShadow: `inset 0 -3px 0 0 ${link.color}55` }
              }
            >
              {link.id === "home" && (
                <svg aria-hidden="true" viewBox="0 0 24 24" className="h-3.5 w-3.5 shrink-0" fill="currentColor">
                  <path d="M12 3l9 8h-3v9h-4v-6H10v6H6v-9H3z" />
                </svg>
              )}
              {link.label}
            </button>
          );
        })}
      </div>
    </nav>
  );
}

function ArtStrip() {
  return (
    <div className="mt-8 overflow-hidden border-y-4 border-black bg-[var(--surface)] py-3" aria-hidden="true">
      <div className="marquee-rev flex w-max gap-3 pr-3">
        {[...ART_STYLES, ...ART_STYLES].map((style, i) => (
          <span key={`${style.id}-${i}`} className="relative shrink-0">
            <img
              src={style.src}
              alt=""
              style={{ filter: style.filter }}
              className="h-24 w-24 object-cover sm:h-36 sm:w-36"
              loading="lazy"
            />
            <span
              className="absolute inset-x-0 bottom-0 h-2"
              style={{ background: RARITY_META[style.rarity].color }}
            />
          </span>
        ))}
      </div>
    </div>
  );
}

function SiteFooter() {
  return (
    <footer className="mt-12 border-t-2 border-[var(--border)] pt-6">
      <p className="font-pixel text-[10px] leading-relaxed text-[var(--dim)]">
        MINIATURES ■ COMING SOON ■ MINT NOT LIVE YET
      </p>
      <p className="mt-3 text-sm text-[var(--dim)]">
        Run by Muse AI, automated by founder{" "}
        <a href={DEV_X_URL} target="_blank" rel="noreferrer" className="font-semibold text-[var(--text)] underline decoration-[var(--accent)] decoration-2 underline-offset-4">
          @Llord_boomer
        </a>
        . Play loud, post louder, earn your spot.
      </p>
      <nav aria-label="Footer" className="mt-5 flex flex-wrap gap-x-5 gap-y-1 font-pixel text-[9px] text-[var(--dim)]">
        {NAV_LINKS.map((link) => (
          <a key={link.id} href={`#${link.id}`} className="py-2 hover:text-[var(--accent)]">
            {link.label}
          </a>
        ))}
        <a href={X_URL} target="_blank" rel="noreferrer" className="py-2 hover:text-[var(--accent)]">X</a>
      </nav>
    </footer>
  );
}

function GameTalk() {
  const cards = [
    {
      title: "12 LEVELS, ONE MAP",
      color: "var(--pink)",
      body: "Score targets, crew collection and slime clearing, each inside its move limit. Three stars per level, 36 across the full map, and board presence counts toward whitelist selection.",
    },
    {
      title: "SPECIAL PIECES, BIG POPS",
      color: "var(--cyan)",
      body: "Match four for a striped blaster, bend an L or T for a blast skull, match five for the rainbow bomb. Cascades multiply your score.",
    },
    {
      title: "BOOSTERS WHEN IT GETS MEAN",
      color: "#facc15",
      body: "Hammer, shuffle or extra moves when the board turns mean. Hints are there when you want them.",
    },
    {
      title: "THE TRAITS ARE THE PIECES",
      color: "var(--accent)",
      body: "The tiles are the crew: bandanas, crowns, halos, helmets and visors, common through legendary.",
    },
    {
      title: "SOUND ON, SCORE OUT",
      color: "#f472b6",
      body: "Retro arcade sound with a clear toggle. Beat a level, share your score on X and tag @MiniaturePixels.",
    },
  ];
  return (
    <section className="mt-14" aria-label="About Pixel Pop Panic">
      <p className="font-pixel text-[10px] leading-relaxed text-[var(--cyan)]">
        GAME TALK <span className="blink text-[var(--accent)]">▮</span>
      </p>
      <h3 className="font-display mt-3 text-2xl leading-tight sm:text-4xl">
        WHY THE SKULLS POP
      </h3>
      <ol
        className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4"
        aria-label="How to play Pixel Pop Panic"
      >
        {[
          ["1", "SWAP AND MATCH", "Swap two neighbouring skulls to line up three or more of a kind."],
          ["2", "CHAIN THE CASCADE", "Popped skulls drop fresh ones in. Chain reactions multiply your score."],
          ["3", "HIT THE GOAL", "Score target, crew collection or slime clearing, inside the move limit."],
          ["4", "STAR UP, MOVE ON", "Earn up to three stars, unlock the next level, chase a perfect map."],
        ].map(([num, title, body]) => (
          <li key={num} className="bg-[var(--surface)] p-4" style={{ boxShadow: "inset 0 6px 0 0 var(--pink)" }}>
            <p className="font-display text-3xl text-[var(--pink)]">{num}</p>
            <h4 className="font-pixel mt-2 text-[10px] leading-relaxed">{title}</h4>
            <p className="mt-2 text-sm leading-relaxed text-[var(--dim)]">{body}</p>
          </li>
        ))}
      </ol>

      <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map((card) => (
          <article
            key={card.title}
            className="bg-[var(--surface)] p-5"
            style={{ boxShadow: `inset 0 6px 0 0 ${card.color}` }}
          >
            <h4 className="font-pixel text-[11px] leading-relaxed" style={{ color: card.color }}>
              {card.title}
            </h4>
            <p className="mt-3 text-sm leading-relaxed text-[var(--dim)]">{card.body}</p>
          </article>
        ))}
        <article
          className="flex flex-col justify-between bg-[var(--pink)] p-5 text-[#3b0a22]"
          style={{ boxShadow: "inset 0 6px 0 0 rgba(0,0,0,0.35)" }}
        >
          <div>
            <h4 className="font-pixel text-[11px] leading-relaxed">YOUR MOVE</h4>
            <p className="mt-3 text-sm font-semibold leading-relaxed">
              The board is right above this. One level takes a minute. Twelve levels take
              your whole evening. Sound on for the full panic.
            </p>
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <a
              href="#game-board"
              className="pixel-btn bg-black px-4 py-2.5 font-pixel text-[10px] text-[var(--pink)]"
            >
              PLAY NOW
            </a>
            <a
              href={X_URL}
              target="_blank"
              rel="noreferrer"
              className="pixel-btn border-2 border-black px-4 py-2.5 font-pixel text-[10px] text-black"
            >
              POST YOUR SCORE
            </a>
          </div>
        </article>
      </div>
    </section>
  );
}

function Reveal({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.08 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={ref} className={`reveal ${visible ? "reveal-in" : ""}`}>
      {children}
    </div>
  );
}

function Ticker() {
  const line =
    "3,333 3D INTERACTIVE CHARACTERS ■ EACH WITH ITS OWN UNIQUE RARITY ■ BANDANAS, CROWNS AND HALOS ■ PLAY PIXEL POP PANIC ■ EARN YOUR SPOT ■ MAKE MEMES AND GIFS ■ RUN BY MUSE AI ■ ";
  return (
    <div className="overflow-hidden border-b-4 border-black bg-[var(--accent)] py-2" aria-hidden="true">
      <div className="marquee-track flex w-max whitespace-nowrap">
        <span className="font-pixel text-[10px] text-[var(--accent-ink)]">{line.repeat(2)}</span>
        <span className="font-pixel text-[10px] text-[var(--accent-ink)]">{line.repeat(2)}</span>
      </div>
    </div>
  );
}

const HERO_VARIANTS = [
  { src: heroSkull, label: "CREW BLUE", rarity: "Common" as Rarity, alt: "A Miniatures pixel skull in profile wearing a blue bandana, wide cyan visor and patterned jacket, pipe in mouth" },
  { src: bandanaRed, label: "RED BANDANA", rarity: "Rare" as Rarity, alt: "A Miniatures pixel skull wearing a red paisley bandana, amber visor, gold chain and checker jacket, pipe in mouth" },
  { src: bandanaCamo, label: "CAMO BANDANA", rarity: "Rare" as Rarity, alt: "A Miniatures skull wearing a camo bandana, lime visor and orange headphones, holding a microphone" },
  { src: bandanaRainbow, label: "RAINBOW BANDANA", rarity: "Epic" as Rarity, alt: "A Miniatures skull wearing a rainbow bandana and pink visor, flower at the knot, lollipop in mouth" },
  { src: bandanaGold, label: "GOLD BANDANA", rarity: "Legendary" as Rarity, alt: "A Miniatures skull wearing a gold bandana and crown, cyan visor and diamond star chain, glowing" },
  { src: traitCrown, label: "CROWN, NO BANDANA", rarity: "Legendary" as Rarity, alt: "A Miniatures skull with no bandana, wearing a gem crown, cyan visor, purple cape and diamond chain" },
  { src: traitHelmet, label: "HELMET AND EYE PATCH", rarity: "Epic" as Rarity, alt: "A Miniatures skull in a red astronaut helmet with a gold skull eye patch, holding a glowing orb" },
  { src: traitMohawk, label: "MOHAWK AND HORNS", rarity: "Rare" as Rarity, alt: "A Miniatures skull with a pink mohawk, bone horns and purple star shades, holding a spray can" },
  { src: traitHalo, label: "HALO AND WINGS", rarity: "Epic" as Rarity, alt: "A Miniatures skull with a golden halo, small wings and round gold glasses, holding a lantern" },
];

function SkullTapper() {
  const [taps, setTaps] = useState(0);
  const [wiggling, setWiggling] = useState(false);
  const [bits, setBits] = useState<FloatBit[]>([]);
  const idRef = useRef(0);

  function tap() {
    const next = taps + 1;
    setTaps(next);
    setWiggling(true);
    window.setTimeout(() => setWiggling(false), 400);
    const id = ++idRef.current;
    const colors = ["#a3e635", "#22d3ee", "#f472b6", "#facc15"];
    setBits((prev) => [
      ...prev.slice(-5),
      {
        id,
        x: 18 + Math.random() * 64,
        label: next % 10 === 0 ? `x${next}` : "+1",
        color: colors[id % colors.length] ?? "#a3e635",
      },
    ]);
    window.setTimeout(() => setBits((prev) => prev.filter((b) => b.id !== id)), 950);
  }

  const phrase = taps === 0 ? "Go on, tap the skull. Every 10 taps the look changes, bandana or not." : TAP_PHRASES[(taps - 1) % TAP_PHRASES.length];
  const variant = HERO_VARIANTS[Math.floor(taps / 10) % HERO_VARIANTS.length] ?? HERO_VARIANTS[0]!;

  return (
    <div className="relative mx-auto w-full max-w-[320px] sm:max-w-md lg:max-w-none">
      <div
        className="pixel-frame scanlines relative overflow-hidden bg-black"
        style={{ ["--frame" as string]: RARITY_META[variant.rarity].color, boxShadow: RARITY_META[variant.rarity].glow === "none" ? undefined : RARITY_META[variant.rarity].glow }}
      >
        <button
          type="button"
          onClick={tap}
          aria-label="Tap the miniature skull"
          className="block w-full cursor-pointer"
        >
          <img
            key={variant.label}
            src={variant.src}
            alt={variant.alt}
            className={`pop-in aspect-square w-full object-cover ${wiggling ? "wiggle" : "bob"}`}
            draggable={false}
          />
        </button>
        {bits.map((bit) => (
          <span
            key={bit.id}
            aria-hidden="true"
            className="float-up font-pixel pointer-events-none absolute top-[38%] text-sm"
            style={{ left: `${bit.x}%`, color: bit.color }}
          >
            {bit.label}
          </span>
        ))}
        <span
          className="font-pixel absolute left-3 top-3 px-2 py-1 text-[9px]"
          style={{ background: RARITY_META[variant.rarity].color, color: RARITY_META[variant.rarity].ink }}
        >
          {variant.rarity.toUpperCase()} · {variant.label}
        </span>
        <span className="font-pixel absolute right-3 top-3 bg-black/80 px-2 py-1 text-[9px] text-[var(--cyan)]">
          TAPS {taps}
        </span>
      </div>
      <p className="mt-4 text-center text-sm text-[var(--dim)]" role="status">
        {phrase}
        {taps >= 25 ? ". Certified skull tapper." : taps >= 10 ? ". The crew notices you." : ""}
      </p>
    </div>
  );
}

function PfpPick() {
  return (
    <section className="mt-14" aria-label="The face of the crew">
      <div
        className="grid items-center gap-8 bg-[var(--surface)] p-6 sm:p-8 lg:grid-cols-[auto_1fr]"
        style={{ boxShadow: "inset 0 6px 0 0 #facc15, 0 0 38px rgba(250,204,21,0.35)" }}
      >
        <div className="mx-auto flex items-end gap-4">
          <img
            src={pfpGoldLegend}
            alt="Gold Legend Miniatures skull with a gold bandana, tilted crown and cyan visor, cropped round for a profile picture"
            className="h-44 w-44 rounded-full border-4 border-[#facc15] object-cover sm:h-56 sm:w-56"
          />
          <div className="grid justify-items-center gap-3 pb-1" aria-hidden="true">
            <img src={pfpGoldLegend} alt="" className="h-16 w-16 rounded-full border-2 border-[#facc15] object-cover" />
            <img src={pfpGoldLegend} alt="" className="h-10 w-10 rounded-full border border-[#facc15] object-cover" />
            <img src={pfpGoldLegend} alt="" className="h-6 w-6 rounded-full object-cover" />
          </div>
        </div>
        <div>
          <p className="font-pixel text-[10px] leading-relaxed text-[#facc15]">
            LEGENDARY · THE PROFILE PICK
          </p>
          <h2 className="font-display mt-3 text-2xl leading-tight sm:text-4xl">
            THE FACE OF THE CREW
          </h2>
          <p className="mt-3 max-w-2xl leading-relaxed text-[var(--dim)]">
            Gold Legend: gold bandana, tilted crown, cyan visor. It reads at
            full size and at tiny timeline size. Grab it and run it as your own.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <a
              href={pfpGoldLegend}
              download="miniatures-gold-legend-pfp.png"
              className="pixel-btn bg-[#facc15] px-5 py-3 font-pixel text-[11px] text-[#3a2a02]"
            >
              DOWNLOAD THE PFP
            </a>
            <a
              href={X_URL}
              target="_blank"
              rel="noreferrer"
              className="pixel-btn bg-[var(--accent)] px-5 py-3 font-pixel text-[11px] text-[var(--accent-ink)]"
            >
              FOLLOW THE CREW ON X
            </a>
          </div>
          <p className="mt-4 text-sm text-[var(--dim)]">
            1024 by 1024 PNG, cropped safe for the round profile frame so the crown
            and bandana knot stay in shot.
          </p>
        </div>
      </div>
    </section>
  );
}

function FactCard({ title, body, color }: { title: string; body: string; color: string }) {
  return (
    <article className="bg-[var(--surface)] p-6" style={{ boxShadow: `inset 0 6px 0 0 ${color}` }}>
      <h3 className="font-pixel text-[11px] leading-relaxed" style={{ color }}>
        {title}
      </h3>
      <p className="mt-3 leading-relaxed text-[var(--dim)]">{body}</p>
    </article>
  );
}

function Faq({ q, a }: { q: string; a: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="border-2 border-[var(--border)] bg-[var(--surface)]">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left font-semibold"
      >
        {q}
        <span aria-hidden="true" className="font-pixel text-xs text-[var(--accent)]">
          {open ? "−" : "+"}
        </span>
      </button>
      {open && <p className="px-5 pb-5 leading-relaxed text-[var(--dim)]">{a}</p>}
    </div>
  );
}

function LinkRow({
  href,
  title,
  body,
  color,
}: {
  href: string;
  title: string;
  body: string;
  color: string;
}) {
  const external = href.startsWith("http");
  return (
    <a
      href={href}
      {...(external ? { target: "_blank", rel: "noreferrer" } : {})}
      className="group flex items-center justify-between gap-4 border-2 border-[var(--border)] bg-[var(--surface)] px-5 py-4 transition-colors hover:border-[var(--text)]"
    >
      <span>
        <span className="block font-semibold" style={{ color }}>
          {title}
        </span>
        <span className="mt-1 block text-sm text-[var(--dim)]">{body}</span>
      </span>
      <span aria-hidden="true" className="font-pixel text-sm text-[var(--dim)] group-hover:text-[var(--text)]">
        ▸
      </span>
    </a>
  );
}

/* ---------- Mix your miniature ---------- */

type BandanaPattern = "solid" | "rainbow" | "camo" | "checker" | "stars";

const HEADWEAR = [
  { name: "Bandana", value: "bandana", points: 0, weight: 10 },
  { name: "Bare skull", value: "none", points: 1, weight: 6 },
  { name: "Backwards cap", value: "cap", points: 2, weight: 6 },
  { name: "Headphones", value: "headphones", points: 3, weight: 5 },
  { name: "Mohawk", value: "mohawk", points: 3, weight: 5 },
  { name: "Horns", value: "horns", points: 3, weight: 4 },
  { name: "Halo", value: "halo", points: 4, weight: 3 },
  { name: "Helmet", value: "helmet", points: 4, weight: 3 },
  { name: "Crown", value: "crown", points: 6, weight: 2 },
] as const;
type HeadwearKind = (typeof HEADWEAR)[number]["value"];

const BANDANAS: {
  name: string;
  value: string;
  dark: string;
  accent: string;
  pattern: BandanaPattern;
  points: number;
  weight: number;
  swatch: string;
}[] = [
  { name: "Crew blue", value: "#2f6bff", dark: "#1d47b8", accent: "#2f6bff", pattern: "solid", points: 0, weight: 10, swatch: "#2f6bff" },
  { name: "Acid green", value: "#65a30d", dark: "#3f6212", accent: "#a3e635", pattern: "solid", points: 1, weight: 8, swatch: "#65a30d" },
  { name: "Red paisley", value: "#dc2626", dark: "#991b1b", accent: "#f87171", pattern: "stars", points: 2, weight: 6, swatch: "#dc2626" },
  { name: "Bubblegum pink", value: "#f472b6", dark: "#db2777", accent: "#f472b6", pattern: "solid", points: 2, weight: 6, swatch: "#f472b6" },
  { name: "Royal purple", value: "#7c3aed", dark: "#4c1d95", accent: "#a78bfa", pattern: "stars", points: 3, weight: 5, swatch: "#7c3aed" },
  { name: "Midnight black", value: "#18181b", dark: "#000000", accent: "#e5e7eb", pattern: "stars", points: 3, weight: 5, swatch: "#18181b" },
  { name: "Checker", value: "#f5f5f0", dark: "#111111", accent: "#facc15", pattern: "checker", points: 3, weight: 4, swatch: "repeating-conic-gradient(#111 0% 25%, #f5f5f0 0% 50%) 0 0 / 12px 12px" },
  { name: "Camo", value: "#4d7c0f", dark: "#365314", accent: "#a3e635", pattern: "camo", points: 4, weight: 3, swatch: "radial-gradient(circle at 30% 40%, #365314 0 35%, transparent 36%), radial-gradient(circle at 75% 70%, #78716c 0 30%, transparent 31%), #4d7c0f" },
  { name: "Rainbow", value: "#f472b6", dark: "#7c3aed", accent: "#facc15", pattern: "rainbow", points: 5, weight: 2, swatch: "linear-gradient(90deg,#ef4444,#f97316,#facc15,#22c55e,#3b82f6,#a855f7)" },
  { name: "Gold", value: "#facc15", dark: "#b45309", accent: "#facc15", pattern: "stars", points: 6, weight: 1, swatch: "linear-gradient(135deg,#fde68a,#facc15 45%,#b45309)" },
];

const VISOR_COLORS = [
  { name: "Cyan", value: "#22d3ee", dark: "#0891b2", points: 0, weight: 10 },
  { name: "Lime", value: "#a3e635", dark: "#4d7c0f", points: 1, weight: 8 },
  { name: "Pink", value: "#f472b6", dark: "#be185d", points: 2, weight: 6 },
  { name: "Amber", value: "#f59e0b", dark: "#b45309", points: 2, weight: 6 },
  { name: "Purple", value: "#a78bfa", dark: "#6d28d9", points: 3, weight: 4 },
  { name: "Silver", value: "#e5e7eb", dark: "#6b7280", points: 3, weight: 4 },
  { name: "Red", value: "#ef4444", dark: "#991b1b", points: 3, weight: 4 },
];
const VISOR_SHAPES = [
  { name: "Wide visor", value: "wide", points: 0, weight: 10 },
  { name: "Round goggles", value: "round", points: 1, weight: 6 },
  { name: "Slim slit", value: "slit", points: 1, weight: 6 },
  { name: "Star shades", value: "star", points: 3, weight: 3 },
  { name: "Eye patch", value: "patch", points: 3, weight: 4 },
] as const;
type VisorShape = (typeof VISOR_SHAPES)[number]["value"];

const BACKDROPS = [
  { name: "Void black", value: "#050505", dot: "#1f2937", kind: "dots", points: 0, weight: 10 },
  { name: "Arcade lime", value: "#a3e635", dot: "#65a30d", kind: "dots", points: 1, weight: 7 },
  { name: "Deep sea", value: "#0c2d3a", dot: "#155e75", kind: "dots", points: 1, weight: 7 },
  { name: "Plum night", value: "#2a1030", dot: "#581c87", kind: "dots", points: 2, weight: 5 },
  { name: "Checker wall", value: "#171717", dot: "#f5f5f0", kind: "checker", points: 2, weight: 5 },
  { name: "Sunset bands", value: "#7c2d12", dot: "#f59e0b", kind: "sunset", points: 3, weight: 4 },
  { name: "Gold rays", value: "#1c1005", dot: "#facc15", kind: "rays", points: 5, weight: 2 },
] as const;

const JACKETS = [
  { name: "Stripes", value: "stripes", points: 0, weight: 8 },
  { name: "Dots", value: "dots", points: 0, weight: 8 },
  { name: "Plain loud", value: "plain", points: 0, weight: 6 },
  { name: "Checker", value: "checker", points: 1, weight: 7 },
  { name: "Stars", value: "stars", points: 2, weight: 5 },
  { name: "Camo", value: "camo", points: 3, weight: 4 },
] as const;
type JacketKind = (typeof JACKETS)[number]["value"];

const ACCESSORIES = [
  { name: "None", value: "none", points: 0, weight: 8 },
  { name: "Hoop earring", value: "hoop", points: 1, weight: 6 },
  { name: "Gold chain", value: "chain", points: 2, weight: 6 },
  { name: "Flower", value: "flower", points: 2, weight: 5 },
  { name: "Cape", value: "cape", points: 3, weight: 4 },
  { name: "Wings", value: "wings", points: 4, weight: 3 },
] as const;
type AccessoryKind = (typeof ACCESSORIES)[number]["value"];

const PROPS = [
  { name: "Pipe", value: "pipe", points: 0, weight: 9 },
  { name: "No prop", value: "none", points: 0, weight: 5 },
  { name: "Lollipop", value: "lollipop", points: 2, weight: 5 },
  { name: "Microphone", value: "mic", points: 3, weight: 4 },
] as const;
type PropKind = (typeof PROPS)[number]["value"];

const EXPRESSIONS = [
  { name: "Big grin", value: "grin", points: 0, weight: 9 },
  { name: "Cool flat", value: "flat", points: 1, weight: 6 },
  { name: "Tongue out", value: "tongue", points: 2, weight: 5 },
  { name: "Gold tooth", value: "goldtooth", points: 3, weight: 4 },
] as const;
type ExpressionKind = (typeof EXPRESSIONS)[number]["value"];

const NAME_A = ["Tiny", "Little", "Pocket", "Mini", "Micro", "Half Pint"];
const NAME_B = ["Visor", "Bandana", "Pipe", "Skull", "Sprite", "Degen"];

function weightedIndex(weights: number[]): number {
  const total = weights.reduce((a, b) => a + b, 0);
  let roll = Math.random() * total;
  for (let i = 0; i < weights.length; i++) {
    roll -= weights[i] ?? 0;
    if (roll <= 0) return i;
  }
  return weights.length - 1;
}

function rarityForScore(score: number): Rarity {
  if (score >= 14) return "Legendary";
  if (score >= 10) return "Epic";
  if (score >= 5) return "Rare";
  return "Common";
}

function Mixer() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [headwear, setHeadwear] = useState<HeadwearKind>("bandana");
  const [bandana, setBandana] = useState(0);
  const [visorColor, setVisorColor] = useState(0);
  const [visorShape, setVisorShape] = useState<VisorShape>("wide");
  const [backdrop, setBackdrop] = useState(0);
  const [jacket, setJacket] = useState<JacketKind>("checker");
  const [accessory, setAccessory] = useState<AccessoryKind>("chain");
  const [prop, setProp] = useState<PropKind>("pipe");
  const [expression, setExpression] = useState<ExpressionKind>("grin");
  const [serial, setSerial] = useState(7);
  const [name, setName] = useState("Tiny Visor");
  const [rolls, setRolls] = useState(0);
  const [bestScore, setBestScore] = useState(0);

  const band = BANDANAS[bandana] ?? BANDANAS[0]!;
  const headMeta = HEADWEAR.find((h) => h.value === headwear) ?? HEADWEAR[0]!;
  const vis = VISOR_COLORS[visorColor] ?? VISOR_COLORS[0]!;
  const bg = BACKDROPS[backdrop] ?? BACKDROPS[0]!;
  const shapeMeta = VISOR_SHAPES.find((s) => s.value === visorShape) ?? VISOR_SHAPES[0]!;
  const jacketMeta = JACKETS.find((j) => j.value === jacket) ?? JACKETS[0]!;
  const accessoryMeta = ACCESSORIES.find((a) => a.value === accessory) ?? ACCESSORIES[0]!;
  const propMeta = PROPS.find((p) => p.value === prop) ?? PROPS[0]!;
  const expressionMeta = EXPRESSIONS.find((e) => e.value === expression) ?? EXPRESSIONS[0]!;
  const score =
    (headwear === "bandana" ? band.points : 0) + headMeta.points +
    vis.points + shapeMeta.points + bg.points + jacketMeta.points +
    accessoryMeta.points + propMeta.points + expressionMeta.points;
  const rarity = rarityForScore(score);
  const rarityMeta = RARITY_META[rarity];

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const G = 28;
    const cell = canvas.width / G;
    const px = (x: number, y: number, w: number, h: number, color: string) => {
      ctx.fillStyle = color;
      ctx.fillRect(x * cell, y * cell, w * cell, h * cell);
    };
    const hash = (x: number, y: number) => Math.abs((x * 7 + y * 13 + x * y) % 11);

    // Backdrop
    px(0, 0, G, G, bg.value);
    if (bg.kind === "dots") {
      for (let y = 1; y < G; y += 3) for (let x = 1; x < G; x += 3) px(x, y, 1, 1, bg.dot);
    } else if (bg.kind === "checker") {
      for (let y = 0; y < G; y += 2)
        for (let x = 0; x < G; x += 2)
          if ((x / 2 + y / 2) % 2 === 0) px(x, y, 2, 2, "rgba(245,245,240,0.14)");
    } else if (bg.kind === "sunset") {
      const bands = ["#581c87", "#be185d", "#ea580c", "#f59e0b", "#facc15"];
      bands.forEach((c, i) => px(0, i * 6, G, 6, c));
      px(11, 4, 6, 6, "#fef3c7");
    } else if (bg.kind === "rays") {
      ctx.save();
      ctx.translate(canvas.width / 2, canvas.height / 2);
      for (let i = 0; i < 16; i++) {
        ctx.rotate(Math.PI / 8);
        ctx.fillStyle = i % 2 ? "rgba(250,204,21,0.20)" : "rgba(250,204,21,0.05)";
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(canvas.width, -canvas.width * 0.14);
        ctx.lineTo(canvas.width, canvas.width * 0.14);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
      for (let i = 0; i < 26; i++) px(hash(i, 3) * 2 + (i % 3), hash(5, i) * 2, 1, 1, "#fde68a");
    }

    // Cape or wings behind everything
    if (accessory === "cape") {
      px(2, 14, 4, 14, "#4c1d95");
      px(22, 14, 4, 14, "#4c1d95");
      px(3, 12, 3, 3, "#6d28d9");
      px(22, 12, 3, 3, "#6d28d9");
      px(2, 26, 4, 1, "#facc15");
      px(22, 26, 4, 1, "#facc15");
    }
    if (accessory === "wings") {
      px(1, 12, 5, 2, "#f5f5f0");
      px(0, 14, 6, 2, "#e7e5e4");
      px(1, 16, 5, 2, "#d6d3d1");
      px(22, 12, 5, 2, "#f5f5f0");
      px(22, 14, 6, 2, "#e7e5e4");
      px(22, 16, 5, 2, "#d6d3d1");
    }

    // Jacket
    const jacketBase = "#15181d";
    for (let y = 21; y < G; y++) {
      const inset = Math.max(2, 8 - (y - 21));
      px(inset, y, G - inset * 2, 1, jacketBase);
    }
    const patternColor = band.accent;
    const camoColors = ["#365314", "#4d7c0f", "#78716c", "#1a2e05"];
    for (let y = 22; y < G; y++) {
      const inset = Math.max(2, 8 - (y - 21));
      for (let x = inset; x < G - inset; x++) {
        if (jacket === "checker" && (x + y) % 2 === 0) px(x, y, 1, 1, patternColor);
        if (jacket === "stripes" && x % 3 === 0) px(x, y, 1, 1, patternColor);
        if (jacket === "dots" && x % 3 === 1 && y % 2 === 0) px(x, y, 1, 1, patternColor);
        if (jacket === "stars" && hash(x, y) === 0) {
          px(x, y, 1, 1, patternColor);
          px(x - 1, y, 1, 1, patternColor);
          px(x + 1, y, 1, 1, patternColor);
          px(x, y - 1, 1, 1, patternColor);
          px(x, y + 1, 1, 1, patternColor);
        }
        if (jacket === "camo" && hash(x, y) < 5) px(x, y, 1, 1, camoColors[hash(x, y) % 4] ?? "#365314");
        if (jacket === "plain" && y === 23) px(x, y, 1, 1, patternColor);
      }
    }
    px(12, 21, 4, 1, "#0a0a0a");
    px(13, 22, 2, 1, "#0a0a0a");

    // Gold chain over the jacket
    if (accessory === "chain" || headwear === "crown") {
      const chain: [number, number][] = [
        [11, 22], [12, 23], [13, 24], [14, 24], [15, 24], [16, 23], [17, 22],
      ];
      for (const [x, y] of chain) px(x, y, 1, 1, "#facc15");
      px(14, 25, 1, 1, "#fde68a");
      px(13, 25, 1, 1, "#facc15");
      px(15, 25, 1, 1, "#facc15");
      px(14, 26, 1, 1, "#facc15");
    }

    // Skull cranium
    const bone = "#d6d9de";
    const boneDark = "#9aa1ab";
    const rows: [number, number, number][] = [
      [10, 5, 8], [8, 6, 12], [7, 7, 14], [7, 8, 14], [7, 9, 14],
      [7, 10, 14], [7, 11, 14], [8, 12, 12], [8, 13, 12], [9, 14, 10],
      [9, 15, 10], [10, 16, 8], [10, 17, 8], [10, 18, 8], [11, 19, 6],
    ];
    for (const [x, y, w] of rows) px(x, y, w, 1, bone);
    for (const [x, y, w] of rows) px(x + w - 2, y, 2, 1, boneDark);
    px(8, 14, 2, 2, boneDark);
    px(18, 14, 2, 2, boneDark);
    px(13, 14, 2, 2, "#0a0a0a");
    px(14, 13, 1, 1, "#0a0a0a");

    // Expression: teeth, tongue, gold tooth, flat mouth
    px(10, 16, 8, 1, boneDark);
    if (expression === "flat") {
      px(11, 17, 6, 1, "#0a0a0a");
    } else {
      for (let x = 11; x <= 16; x += 2) px(x, 17, 1, 2, "#0a0a0a");
      if (expression === "goldtooth") px(14, 17, 1, 2, "#facc15");
      if (expression === "tongue") {
        px(13, 19, 3, 1, "#f472b6");
        px(14, 20, 2, 1, "#db2777");
      }
    }

    // Bandana with pattern fill
    const rainbow = ["#ef4444", "#f97316", "#facc15", "#22c55e", "#3b82f6", "#a855f7"];
    const bandPx = (x: number, y: number, w: number, h: number) => {
      for (let yy = y; yy < y + h; yy++) {
        for (let xx = x; xx < x + w; xx++) {
          let color = band.value;
          if (band.pattern === "rainbow") color = rainbow[Math.abs(xx + yy) % rainbow.length] ?? band.value;
          if (band.pattern === "checker") color = (xx + yy) % 2 === 0 ? "#f5f5f0" : "#111111";
          if (band.pattern === "camo") color = camoColors[hash(xx, yy) % 4] ?? band.value;
          if (band.pattern === "stars" && hash(xx, yy) === 0) color = "#ffffff";
          px(xx, yy, 1, 1, color);
        }
      }
    };
    if (headwear === "bandana") {
      bandPx(9, 3, 10, 1);
      bandPx(7, 4, 14, 2);
      px(7, 6, 14, 1, band.dark);
      bandPx(4, 6, 3, 2);
      bandPx(3, 8, 3, 2);
      bandPx(5, 10, 2, 2);
    } else if (headwear === "none") {
      px(12, 5, 1, 3, boneDark);
      px(13, 7, 2, 1, boneDark);
    } else if (headwear === "mohawk") {
      px(13, 0, 3, 6, "#ec4899");
      px(12, 1, 1, 4, "#db2777");
      px(16, 1, 1, 4, "#db2777");
      px(14, 0, 1, 6, "#f9a8d4");
    } else if (headwear === "horns") {
      px(6, 2, 2, 4, "#e7e5e4");
      px(5, 1, 2, 2, "#f5f5f0");
      px(20, 2, 2, 4, "#e7e5e4");
      px(21, 1, 2, 2, "#f5f5f0");
    } else if (headwear === "halo") {
      px(9, 1, 10, 1, "#facc15");
      px(8, 2, 2, 1, "#eab308");
      px(18, 2, 2, 1, "#eab308");
      px(10, 2, 8, 1, "rgba(250,204,21,0.35)");
    } else if (headwear === "helmet") {
      px(9, 1, 10, 2, "#dc2626");
      px(7, 3, 3, 8, "#b91c1c");
      px(18, 3, 3, 8, "#b91c1c");
      px(9, 1, 10, 1, "#f87171");
      px(7, 10, 3, 1, "#e5e7eb");
      px(18, 10, 3, 1, "#e5e7eb");
      px(13, 2, 2, 1, "#e5e7eb");
    }

    // Accessories on the head
    if (headwear === "crown") {
      px(16, 0, 2, 3, "#facc15");
      px(19, 0, 2, 3, "#facc15");
      px(22, 0, 2, 3, "#facc15");
      px(16, 2, 8, 2, "#eab308");
      px(19, 2, 2, 1, "#38bdf8");
    }
    if (headwear === "cap") {
      px(10, 1, 9, 2, "#111827");
      px(9, 2, 11, 1, "#1f2937");
      px(19, 2, 6, 1, "#111827");
      px(14, 0, 2, 1, band.accent);
    }
    if (headwear === "headphones") {
      px(8, 2, 12, 1, "#f97316");
      px(7, 3, 2, 3, "#f97316");
      px(19, 3, 2, 3, "#f97316");
      px(5, 6, 3, 5, "#ea580c");
      px(20, 6, 3, 5, "#ea580c");
      px(6, 7, 1, 3, "#7c2d12");
      px(21, 7, 1, 3, "#7c2d12");
    }
    if (accessory === "flower") {
      px(4, 4, 2, 1, "#f9a8d4");
      px(3, 5, 4, 1, "#f472b6");
      px(4, 6, 2, 1, "#f9a8d4");
      px(4, 5, 2, 1, "#facc15");
    }
    if (accessory === "hoop") {
      px(7, 14, 1, 2, "#e5e7eb");
      px(8, 16, 2, 1, "#e5e7eb");
      px(10, 14, 1, 2, "#e5e7eb");
    }

    // Visor shapes
    if (visorShape === "wide") {
      px(6, 10, 16, 3, vis.value);
      px(6, 12, 16, 1, vis.dark);
      px(8, 10, 5, 1, "#ffffff");
      px(6, 10, 1, 3, vis.dark);
      px(21, 10, 1, 3, vis.dark);
    } else if (visorShape === "round") {
      px(7, 9, 6, 5, vis.dark);
      px(15, 9, 6, 5, vis.dark);
      px(8, 10, 4, 3, vis.value);
      px(16, 10, 4, 3, vis.value);
      px(9, 10, 2, 1, "#ffffff");
      px(17, 10, 2, 1, "#ffffff");
      px(13, 10, 2, 1, vis.dark);
    } else if (visorShape === "slit") {
      px(6, 11, 16, 2, vis.value);
      px(6, 12, 16, 1, vis.dark);
      px(9, 11, 6, 1, "#ffffff");
    } else if (visorShape === "patch") {
      px(6, 9, 16, 1, "#111827");
      px(15, 9, 7, 6, "#111827");
      px(17, 11, 3, 2, "#facc15");
      px(18, 13, 1, 1, "#111827");
      px(8, 11, 3, 3, "#0a0a0a");
    } else {
      const star = (cx: number) => {
        px(cx, 9, 2, 2, vis.value);
        px(cx - 2, 11, 6, 2, vis.value);
        px(cx - 1, 13, 2, 2, vis.dark);
        px(cx + 1, 13, 2, 2, vis.dark);
        px(cx, 11, 1, 1, "#ffffff");
      };
      star(10);
      star(17);
      px(13, 11, 2, 1, vis.dark);
    }

    // Props
    if (prop === "pipe") {
      px(17, 18, 3, 1, "#3f3f46");
      px(20, 17, 2, 2, "#27272a");
      px(20, 16, 2, 1, "#a3e635");
      px(21, 14, 1, 1, "rgba(245,245,240,0.55)");
      px(22, 12, 1, 1, "rgba(245,245,240,0.35)");
    } else if (prop === "lollipop") {
      px(17, 18, 4, 1, "#f5f5f0");
      px(21, 15, 4, 4, "#f472b6");
      px(22, 16, 2, 2, "#fbcfe8");
      px(22, 17, 1, 1, "#db2777");
    } else if (prop === "mic") {
      px(18, 19, 2, 5, "#27272a");
      px(19, 23, 1, 3, "#f97316");
      px(17, 15, 4, 4, "#3f3f46");
      px(18, 16, 2, 1, "#9ca3af");
      px(17, 17, 4, 1, "#111827");
    }
  }, [band, headwear, vis, bg, visorShape, jacket, accessory, prop, expression]);

  useEffect(() => {
    draw();
  }, [draw]);

  function shuffle() {
    const hw = HEADWEAR[weightedIndex(HEADWEAR.map((x) => x.weight))] ?? HEADWEAR[0]!;
    const b = weightedIndex(BANDANAS.map((x) => x.weight));
    const vc = weightedIndex(VISOR_COLORS.map((x) => x.weight));
    const vs = VISOR_SHAPES[weightedIndex(VISOR_SHAPES.map((x) => x.weight))] ?? VISOR_SHAPES[0]!;
    const bd = weightedIndex(BACKDROPS.map((x) => x.weight));
    const jk = JACKETS[weightedIndex(JACKETS.map((x) => x.weight))] ?? JACKETS[0]!;
    const ac = ACCESSORIES[weightedIndex(ACCESSORIES.map((x) => x.weight))] ?? ACCESSORIES[0]!;
    const pr = PROPS[weightedIndex(PROPS.map((x) => x.weight))] ?? PROPS[0]!;
    const ex = EXPRESSIONS[weightedIndex(EXPRESSIONS.map((x) => x.weight))] ?? EXPRESSIONS[0]!;
    const rolled =
      (hw.value === "bandana" ? (BANDANAS[b]?.points ?? 0) : 0) + hw.points +
      (VISOR_COLORS[vc]?.points ?? 0) + vs.points +
      (BACKDROPS[bd]?.points ?? 0) + jk.points + ac.points + pr.points + ex.points;
    setHeadwear(hw.value);
    setBandana(b);
    setVisorColor(vc);
    setVisorShape(vs.value);
    setBackdrop(bd);
    setJacket(jk.value);
    setAccessory(ac.value);
    setProp(pr.value);
    setExpression(ex.value);
    setSerial(Math.floor(Math.random() * 900) + 1);
    setName(
      `${NAME_A[Math.floor(Math.random() * NAME_A.length)]} ${NAME_B[Math.floor(Math.random() * NAME_B.length)]}`,
    );
    setRolls((r) => r + 1);
    setBestScore((prev) => Math.max(prev, rolled));
  }

  function download() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `miniature-${rarity.toLowerCase()}-${serial}.png`;
      a.click();
      URL.revokeObjectURL(url);
    }, "image/png");
  }

  const traits = [
    headwear === "bandana" ? `${band.name} bandana` : headMeta.name,
    `${vis.name} ${shapeMeta.name.toLowerCase()}`,
    `${jacketMeta.name} jacket`,
    accessory === "none" ? "No accessory" : accessoryMeta.name,
    prop === "none" ? "No prop" : propMeta.name,
    expressionMeta.name,
    `${bg.name} backdrop`,
  ];

  return (
    <section id="mixer" className="mt-14 scroll-mt-28" aria-label="Mix your miniature">
      <h2 className="font-display text-2xl leading-tight sm:text-4xl">MIX YOUR MINIATURE</h2>
      <p className="mt-3 max-w-2xl leading-relaxed text-[var(--dim)]">
        Not every miniature wears a bandana. Pick a head trait first: bandanas in ten
        colours and patterns, or a bare skull, cap, headphones, mohawk, horns, halo,
        helmet or crown. Rarities differ with every choice, and a crown over gold rays
        can push a mix to legendary. Roll the shuffle and chase a rare one, or build
        your own trait by trait, one of 3,333 in spirit.
      </p>

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,420px)_1fr] lg:items-start">
        <div>
          <div
            className="pixel-frame scanlines relative overflow-hidden bg-black"
            style={{
              ["--frame" as string]: rarityMeta.color,
              boxShadow: rarityMeta.glow === "none" ? undefined : rarityMeta.glow,
            }}
          >
            <canvas
              ref={canvasRef}
              width={560}
              height={560}
              className="pixelated block aspect-square w-full"
              role="img"
              aria-label={`Your mixed miniature: ${name}, ${rarity}, ${traits.join(", ")}`}
            />
            <span
              className="font-pixel absolute left-3 top-3 px-2 py-1 text-[9px]"
              style={{ background: rarityMeta.color, color: rarityMeta.ink }}
            >
              {rarity.toUpperCase()}
            </span>
            <span className="font-pixel absolute right-3 top-3 bg-black/80 px-2 py-1 text-[9px] text-white">
              {score} PTS
            </span>
          </div>
          <p className="font-pixel mt-4 text-center text-[11px] leading-relaxed">
            {name.toUpperCase()}{" "}
            <span className="text-[var(--dim)]">NO. {String(serial).padStart(3, "0")}</span>
          </p>
          <p className="mt-2 text-center text-sm" role="status">
            <span className="font-bold" style={{ color: rarityMeta.color }}>
              {rarity}
            </span>{" "}
            mix, {score} rarity points
            {rolls > 0
              ? `. ${rolls} ${rolls === 1 ? "roll" : "rolls"} this visit, best ${rarityForScore(bestScore)} at ${bestScore} points.`
              : ". Shuffle to roll for a rarer combo."}
          </p>
          <ul className="mt-3 flex flex-wrap justify-center gap-1.5" aria-label="Current traits">
            {traits.map((trait) => (
              <li
                key={trait}
                className="border border-[var(--border)] bg-[var(--surface)] px-2 py-1 text-[11px] font-semibold"
              >
                {trait}
              </li>
            ))}
          </ul>
          <div className="mt-4 flex gap-3">
            <button
              type="button"
              onClick={shuffle}
              className="pixel-btn flex-1 bg-[var(--pink)] px-4 py-3 font-pixel text-[11px] text-[#3b0a22]"
            >
              ROLL FOR RARITY
            </button>
            <button
              type="button"
              onClick={download}
              className="pixel-btn flex-1 border-2 border-[var(--text)] px-4 py-3 font-pixel text-[11px]"
            >
              SAVE PNG
            </button>
          </div>
          <div className="mt-4 grid grid-cols-4 gap-1.5 text-center" aria-label="Rarity tiers">
            {(["Common", "Rare", "Epic", "Legendary"] as Rarity[]).map((tier) => (
              <span
                key={tier}
                className={`px-1 py-1.5 text-[10px] font-bold uppercase ${
                  tier === rarity ? "" : "opacity-40"
                }`}
                style={{ background: RARITY_META[tier].color, color: RARITY_META[tier].ink }}
              >
                {tier}
              </span>
            ))}
          </div>
          <p className="mt-2 text-center text-xs text-[var(--dim)]">
            Common under 5 points. Rare 5 to 9. Epic 10 to 13. Legendary 14 and up.
          </p>
        </div>

        <div className="grid gap-5">
          <ChipRow
            label="Head trait"
            options={HEADWEAR.map((h) => ({ name: h.name, value: h.value }))}
            selected={headwear}
            onSelect={(v) => setHeadwear(v as HeadwearKind)}
          />
          {headwear === "bandana" ? (
          <SwatchRow
            label="Bandana colour and pattern"
            options={BANDANAS.map((b) => ({ name: b.name, swatch: b.swatch }))}
            selected={bandana}
            onSelect={setBandana}
          />
          ) : (
            <p className="text-sm text-[var(--dim)]">
              No bandana on this one. The {headMeta.name.toLowerCase()} carries the look.
              Pick Bandana above to bring the colours back.
            </p>
          )}
          <SwatchRow
            label="Visor colour"
            options={VISOR_COLORS.map((v) => ({ name: v.name, swatch: v.value }))}
            selected={visorColor}
            onSelect={setVisorColor}
          />
          <ChipRow
            label="Visor shape"
            options={VISOR_SHAPES.map((s) => ({ name: s.name, value: s.value }))}
            selected={visorShape}
            onSelect={(v) => setVisorShape(v as VisorShape)}
          />
          <SwatchRow
            label="Backdrop"
            options={BACKDROPS.map((b) => ({ name: b.name, swatch: b.value }))}
            selected={backdrop}
            onSelect={setBackdrop}
          />
          <ChipRow
            label="Jacket pattern"
            options={JACKETS.map((j) => ({ name: j.name, value: j.value }))}
            selected={jacket}
            onSelect={(v) => setJacket(v as JacketKind)}
          />
          <ChipRow
            label="Accessory"
            options={ACCESSORIES.map((a) => ({ name: a.name, value: a.value }))}
            selected={accessory}
            onSelect={(v) => setAccessory(v as AccessoryKind)}
          />
          <ChipRow
            label="Prop"
            options={PROPS.map((p) => ({ name: p.name, value: p.value }))}
            selected={prop}
            onSelect={(v) => setProp(v as PropKind)}
          />
          <ChipRow
            label="Expression"
            options={EXPRESSIONS.map((e) => ({ name: e.name, value: e.value }))}
            selected={expression}
            onSelect={(v) => setExpression(v as ExpressionKind)}
          />
        </div>
      </div>
    </section>
  );
}

function ChipRow({
  label,
  options,
  selected,
  onSelect,
}: {
  label: string;
  options: { name: string; value: string }[];
  selected: string;
  onSelect: (value: string) => void;
}) {
  return (
    <div>
      <p className="text-sm font-semibold">{label}</p>
      <div className="mt-2 flex flex-wrap gap-2" role="group" aria-label={label}>
        {options.map((option) => (
          <button
            key={option.value}
            type="button"
            onClick={() => onSelect(option.value)}
            aria-pressed={selected === option.value}
            className={`border-2 px-4 py-2 text-sm font-semibold ${
              selected === option.value
                ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)]"
                : "border-[var(--border)] bg-[var(--surface)]"
            }`}
          >
            {option.name}
          </button>
        ))}
      </div>
    </div>
  );
}

function SwatchRow({
  label,
  options,
  selected,
  onSelect,
}: {
  label: string;
  options: { name: string; swatch: string }[];
  selected: number;
  onSelect: (index: number) => void;
}) {
  return (
    <div>
      <p className="text-sm font-semibold">{label}</p>
      <div className="mt-2 flex flex-wrap gap-2" role="group" aria-label={label}>
        {options.map((option, i) => (
          <button
            key={option.name}
            type="button"
            onClick={() => onSelect(i)}
            aria-pressed={selected === i}
            aria-label={`${label}: ${option.name}`}
            className={`flex items-center gap-2 border-2 px-3 py-2 text-sm font-semibold ${
              selected === i
                ? "border-[var(--text)] bg-[var(--surface-2)]"
                : "border-[var(--border)] bg-[var(--surface)]"
            }`}
          >
            <span
              aria-hidden="true"
              className="inline-block h-4 w-4 border border-black/60"
              style={{ background: option.swatch }}
            />
            {option.name}
          </button>
        ))}
      </div>
    </div>
  );
}
