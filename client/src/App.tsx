import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { ART_STYLES, Studio, type Creation } from "./studio";
import { ArtGlobe } from "./globe";
import { Quest, type QuestState } from "./quest";
import { PixelPopPanic } from "./game";
import { Leaderboard } from "./leaderboard";
import { Whitelist } from "./whitelist";
import { HumanGate } from "./human-check";
import { LivingReveal, ShadowGrid, TeaserStage, TraitVariety } from "./teaser";

const X_URL = "https://x.com/MiniaturePixels";
const DEV_X_URL = "https://x.com/Llord_boomer";
const CONTACT_EMAIL = "miniaturepixels0@gmail.com";
const QUEST_KEY = "miniatures-quest-v1";

const LETTER_COLORS = [
  "#a3e635", "#22d3ee", "#f472b6", "#facc15", "#2f6bff",
  "#a3e635", "#22d3ee", "#f472b6", "#facc15", "#2f6bff", "#a3e635",
];


/* Local safe-area scrim for the public build (the Muse copy imports the
   same component from the space SDK). */
function SafeAreaTopScrim({ backgroundColor }: { backgroundColor: string }) {
  return (
    <div
      aria-hidden="true"
      style={{
        backgroundColor,
        height: "env(safe-area-inset-top)",
        left: 0,
        pointerEvents: "none",
        position: "fixed",
        right: 0,
        top: 0,
        zIndex: 40,
      }}
    />
  );
}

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
   In-view anchors (the game board, form fields) map back to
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
  "quest-task-follow-project": "quest",
  "quest-task-follow-founder": "quest",
  "quest-task-like-pinned": "quest",
  "quest-task-repost-pinned": "quest",
  "quest-task-reply": "quest",
  "quest-task-quote-tweet": "quest",
  "quest-task-create": "quest",
  "quest-task-explore-art": "quest",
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
  const [artIndex, setArtIndex] = useState(() => {
    try {
      const saved = Number(window.localStorage.getItem("miniatures-studio-art-v1"));
      return Number.isInteger(saved) && saved >= 0 && saved < ART_STYLES.length ? saved : 0;
    } catch {
      return 0;
    }
  });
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
    try {
      window.localStorage.setItem("miniatures-studio-art-v1", String(index));
    } catch {
      /* storage unavailable */
    }
    navigate("studio");
  }

  function pickStudioArt(index: number) {
    setArtIndex(index);
    try {
      window.localStorage.setItem("miniatures-studio-art-v1", String(index));
    } catch {
      /* storage unavailable */
    }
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
                  3,333 3D interactive characters, each with its own unique
                  rarity. For now they stay in shadow: silhouettes and partial
                  glimpses only. The reveal happens after mint out, when
                  holders meet who they got.
                </p>
                <div className="mt-6 grid grid-cols-2 gap-3 sm:flex sm:flex-wrap">
                  <a
                    href="#art"
                    className="pixel-btn bg-[var(--accent)] px-4 py-4 text-center font-pixel text-[11px] text-[var(--accent-ink)] sm:px-7"
                  >
                    EXPLORE THE MYSTERY
                  </a>
                  <a
                    href="#quest"
                    className="pixel-btn bg-[var(--cyan)] px-4 py-4 text-center font-pixel text-[11px] text-[#062a33] sm:px-7"
                  >
                    JOIN THE COMMUNITY
                  </a>
                </div>
              </div>

              <TeaserStage variant="hero" />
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
        <main className="mx-auto w-full max-w-6xl px-4 pb-10 sm:px-6">
          <section id="art" className="scroll-mt-28 pt-6 sm:pt-10" aria-label="Pre-reveal shadows">
            <p className="inline-flex items-center gap-2 border-2 border-[var(--pink)] bg-[var(--surface)] px-3 py-2 font-pixel text-[10px] leading-relaxed text-[var(--pink)]">
              <span aria-hidden="true" className="blink">▮</span> PRE-REVEAL
            </p>
            <h2 className="font-display mt-4 text-2xl leading-tight sm:text-4xl">
              3,333 CHARACTERS, STILL IN SHADOW
            </h2>
            <p className="mt-3 max-w-2xl leading-relaxed text-[var(--dim)]">
              The collection is 3,333 3D interactive characters coming to
              Robinhood, each with its own unique rarity. This site does not
              reveal them. No full trait gallery, no rarity board, no
              showing everything early. Five shadows, one partial glimpse
              each, and the rest stays sealed until the reveal after mint
              out.
            </p>
            <div className="mt-6 grid items-start gap-6 lg:grid-cols-2">
              <TeaserStage variant="full" onPick={useStyleInStudio} />
              <div className="grid gap-4">
                <article className="bg-[var(--surface)] p-5" style={{ boxShadow: "inset 0 6px 0 0 var(--pink)" }}>
                  <h3 className="font-pixel text-[11px] leading-relaxed text-[var(--pink)]">WHY SO DARK</h3>
                  <p className="mt-3 text-sm leading-relaxed text-[var(--dim)]">
                    The initially created Miniature art is being turned into
                    interactive 3D, modelled and rendered in Blender. Until
                    mint out, the public gets silhouettes and glimpses.
                    Holders get the reveal.
                  </p>
                </article>
                <article className="bg-[var(--surface)] p-5" style={{ boxShadow: "inset 0 6px 0 0 var(--cyan)" }}>
                  <h3 className="font-pixel text-[11px] leading-relaxed text-[var(--cyan)]">REVEAL AFTER MINT OUT</h3>
                  <p className="mt-3 text-sm leading-relaxed text-[var(--dim)]">
                    Mint is not live yet and no date has been announced.
                    When the collection mints out, each holder sees what
                    they revealed: their character, its traits and its own
                    unique rarity.
                  </p>
                </article>
                <article className="bg-[var(--surface)] p-5" style={{ boxShadow: "inset 0 6px 0 0 var(--accent)" }}>
                  <h3 className="font-pixel text-[11px] leading-relaxed text-[var(--accent)]">MAKE SOMETHING ANYWAY</h3>
                  <p className="mt-3 text-sm leading-relaxed text-[var(--dim)]">
                    Shadows make great memes. Take one into the Studio, add
                    your words, post it and tag @MiniaturePixels.
                  </p>
                  <a href="#studio" className="pixel-btn mt-4 inline-block bg-[var(--accent)] px-4 py-3 font-pixel text-[10px] text-[var(--accent-ink)]">
                    OPEN THE STUDIO
                  </a>
                </article>
              </div>
            </div>

            <h3 className="font-display mt-12 text-xl leading-tight sm:text-3xl">
              FIVE SHADOWS
            </h3>
            <p className="mt-2 max-w-2xl leading-relaxed text-[var(--dim)]">
              Steal a glimpse of each one. That is all anyone gets before the
              reveal.
            </p>
            <ShadowGrid onPick={useStyleInStudio} />

            <TraitVariety />
            <LivingReveal />
          </section>
          <SiteFooter />
        </main>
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
          <Studio artIndex={artIndex} setArtIndex={pickStudioArt} onCreate={handleCreate} />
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
        <>
          <section className="mt-6 sm:mt-10">
            <h2 className="font-display text-2xl leading-tight sm:text-4xl">WHAT IS THIS, EXACTLY</h2>
            <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <FactCard
                title="THE CHARACTERS"
                color="#f472b6"
                body="3,333 3D interactive characters, each with its own unique rarity and its own traits. They stay in shadow before the reveal: silhouettes and partial glimpses only, full characters after mint out."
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
                body="The mint is not live yet and no date has been announced. Follow the crew, run the quest and earn your place before it lands on Robinhood. Reveal happens after mint out."
              />
            </div>
          </section>
        </>

        {/* FAQ */}
        <>
          <section id="faq" className="mt-14 grid scroll-mt-28 gap-10 lg:grid-cols-2">
            <div>
              <h2 className="font-display text-2xl leading-tight sm:text-4xl">QUESTIONS</h2>
              <div className="mt-6 grid gap-3">
                <Faq
                  q="When is the mint?"
                  a="The mint is not live yet and no date has been announced. Follow @MiniaturePixels on X for official updates. In the meantime, meet the shadows, play Pixel Pop Panic and complete quests to earn your place in the community."
                />
                <Faq
                  q="How do I get whitelist?"
                  a="Earn it. Run the follow and engage quest and sync your handle so your XP counts, play Pixel Pop Panic and put scores on the leaderboard under the same handle, get loud in the replies, then apply in the Whitelist view with your X handle and wallet address. 300 quest XP is the suggested bar out of 775 XP total, applying below it is allowed, no fixed number of spots has been announced, and allocation is not guaranteed."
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
                  a="Not in full, not yet, and that is deliberate. The Art view shows five shadows with one partial glimpse each, and the Globe view spins silhouettes. The full characters, traits and rarity reveal after mint out, when holders see what they got. Day-to-day life of the project happens on X at @MiniaturePixels."
                />
                <Faq
                  q="When is the reveal?"
                  a="After mint out. The website teases with silhouettes and partial glimpses, and nobody sees the whole collection early. Once the collection has minted out, holders discover their revealed character, its traits and its own unique rarity."
                />
                <Faq
                  q="What does 3D interactive mean?"
                  a="Every Miniature is a 3D character you can play with, not a flat picture. The initially created Miniature art is being turned into interactive 3D in Blender. Before the reveal this site only shows shadows and glimpses. After mint out, the vision is a living character on its marketplace page that can change, sing lullabies for its owner, greet them, ask what they want to do, and adapt to a new owner after a sale. Each of the 3,333 carries its own traits and its own unique rarity."
                />
                <Faq
                  q="Do they all wear bandanas and glasses?"
                  a="No, and neither appears on everything. Some Miniatures wear a bandana, some wear caps, some wear earrings, some go bare-headed with other headwear, and the eyes and eyewear change from character to character. Each one has its own combination of traits. The full trait list stays sealed until the reveal after mint out."
                />
                <Faq
                  q="Will my Miniature know my name?"
                  a="That is the vision being built: an interactive character, served through animation_url with an owner lookup, that greets its current owner, sings for them, asks what they want to do, and adapts when it is sold to someone new. Greeting you by your marketplace username depends on what the marketplace makes available to the artwork, so that part is in development and being verified, not guaranteed yet. Where a username is not available, it falls back gracefully instead of guessing."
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
                  body="Shadows, glimpses, replies and campaign updates from the crew."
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
                  title="Meet the shadows"
                  body="Five silhouettes, one partial glimpse each. Full reveal after mint out."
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
        </>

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
  { id: "art", label: "MYSTERY", color: "#f472b6" },
  { id: "globe", label: "GLOBE", color: "#22d3ee" },
  { id: "game", label: "GAME", color: "#facc15" },
  { id: "quest", label: "QUESTS", color: "#a3e635" },
  { id: "whitelist", label: "WHITELIST", color: "#22d3ee" },
  { id: "studio", label: "STUDIO", color: "#f472b6" },
  { id: "faq", label: "FAQ", color: "#facc15" },
];

const HOME_CARDS: { id: ViewId; label: string; line: string; color: string }[] = [
  { id: "art", label: "MYSTERY", line: "Five shadows. Reveal after mint out.", color: "#f472b6" },
  { id: "globe", label: "GLOBE", line: "Spin the shadow globe.", color: "#22d3ee" },
  { id: "game", label: "GAME", line: "Pixel Pop Panic. Twelve levels.", color: "#facc15" },
  { id: "quest", label: "QUESTS", line: "Follow, engage, earn XP.", color: "#a3e635" },
  { id: "whitelist", label: "WHITELIST", line: "Apply with handle and wallet.", color: "#22d3ee" },
  { id: "studio", label: "STUDIO", line: "Shadow memes, GIFs, write-ups.", color: "#f472b6" },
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
  const looped = [...ART_STYLES, ...ART_STYLES, ...ART_STYLES, ...ART_STYLES];
  return (
    <div className="mt-8 overflow-hidden border-y-4 border-black bg-[var(--surface)] py-3" aria-hidden="true">
      <div className="marquee-rev flex w-max gap-3 pr-3">
        {looped.map((style, i) => (
          <span key={`${style.id}-${i}`} className="relative shrink-0">
            <img
              src={style.teaser}
              alt=""
              className="h-24 w-24 object-cover sm:h-36 sm:w-36"
              loading="lazy"
            />
            <span
              className="absolute inset-x-0 bottom-0 h-2"
              style={{ background: style.color }}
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
        MINIATURES ■ 3,333 3D CHARACTERS IN SHADOW ■ COMING SOON ■ MINT NOT LIVE YET ■ REVEAL AFTER MINT OUT
      </p>
      <p className="mt-3 text-sm text-[var(--dim)]">
        Run by Muse AI and automated by its founder,{" "}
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
      title: "THE SHADOWS ARE THE PIECES",
      color: "var(--accent)",
      body: "The tiles are the pre-reveal shadows and glimpses. Game points are just game points: collection traits and rarity stay sealed until the reveal after mint out.",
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


function Ticker() {
  const line =
    "3,333 3D CHARACTERS IN SHADOW ■ EVERY RARITY UNIQUE ■ REVEAL AFTER MINT OUT ■ BANDANA SOMETIMES, CAPS AND EARRINGS TOO ■ PLAY PIXEL POP PANIC ■ EARN YOUR SPOT ■ RUN BY MUSE AI ■ ";
  return (
    <div className="overflow-hidden border-b-4 border-black bg-[var(--accent)] py-2" aria-hidden="true">
      <div className="marquee-track flex w-max whitespace-nowrap">
        <span className="font-pixel text-[10px] text-[var(--accent-ink)]">{line.repeat(2)}</span>
        <span className="font-pixel text-[10px] text-[var(--accent-ink)]">{line.repeat(2)}</span>
      </div>
    </div>
  );
}

function FactCard({ title, body, color }: { title: string; body: string; color: string }) {
  return (
    <article className="bg-[var(--surface)] p-6" style={{ boxShadow: `inset 0 6px 0 0 ${color}` }}>
      <h3 className="font-pixel text-[11px] leading-relaxed" style={{ color }}>
        {title}
      </h3>
      <p className="mt-3 font-medium leading-relaxed text-[#dde5d2]">{body}</p>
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
        className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left font-bold text-[var(--text)]"
      >
        {q}
        <span aria-hidden="true" className="font-pixel text-xs text-[var(--accent)]">
          {open ? "−" : "+"}
        </span>
      </button>
      {open && <p className="px-5 pb-5 text-[15px] font-medium leading-relaxed text-[#dde5d2]">{a}</p>}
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
        <span className="mt-1 block text-sm font-medium text-[#cbd5bd]">{body}</span>
      </span>
      <span aria-hidden="true" className="font-pixel text-sm text-[var(--dim)] group-hover:text-[var(--text)]">
        ▸
      </span>
    </a>
  );
}
