import redBandanaTeaser from "./assets/miniature-red-bandana-teaser.svg";
import redBandanaGlimpse from "./assets/miniature-red-bandana-glimpse.svg";
import blueCapTeaser from "./assets/miniature-blue-cap-teaser.svg";
import blueCapGlimpse from "./assets/miniature-blue-cap-glimpse.svg";
import goldCrownTeaser from "./assets/miniature-gold-crown-teaser.svg";
import goldCrownGlimpse from "./assets/miniature-gold-crown-glimpse.svg";
import purpleMohawkTeaser from "./assets/miniature-purple-mohawk-teaser.svg";
import purpleMohawkGlimpse from "./assets/miniature-purple-mohawk-glimpse.svg";
import haloWingsTeaser from "./assets/miniature-halo-wings-teaser.svg";
import haloWingsGlimpse from "./assets/miniature-halo-wings-glimpse.svg";
import cowboyHatTeaser from "./assets/miniature-cowboy-hat-teaser.svg";
import cowboyHatGlimpse from "./assets/miniature-cowboy-hat-glimpse.svg";
import topHatTeaser from "./assets/miniature-top-hat-teaser.svg";
import topHatGlimpse from "./assets/miniature-top-hat-glimpse.svg";

/* Pre-reveal art only. Blender prototypes based on the initially created
   Miniature identity, shown as silhouettes with partial glimpses. The full
   characters, their traits and their rarity stay sealed until the reveal
   after mint out, so nothing here is a trait or rarity gallery. Bandana and
   glasses appear on some shadows, never on everything: caps, earrings, bare
   heads and other headwear are all in the mix. */
export type ArtStyle = {
  id: string;
  name: string;
  /** Partial glimpse, dimmed on purpose. */
  src: string;
  /** Silhouette teaser. */
  teaser: string;
  blurb: string;
  hint: string;
  color: string;
  ink: string;
  filter: string;
};

export const ART_STYLES: ArtStyle[] = [
  {
    id: "shadow-01",
    name: "Shadow 01",
    src: redBandanaGlimpse,
    teaser: redBandanaTeaser,
    blurb: "A familiar silhouette, mostly in the dark. One glimpse, then the lights go back out.",
    hint: "Something red up top, drawn bold, eyes in shadow.",
    color: "#f87171",
    ink: "#3a0a0a",
    filter: "none",
  },
  {
    id: "shadow-02",
    name: "Shadow 02",
    src: blueCapGlimpse,
    teaser: blueCapTeaser,
    blurb: "No bandana on this one, and no glasses either. The eyes do the talking.",
    hint: "A cap brim, gold at the ears, eyes wide open.",
    color: "#38bdf8",
    ink: "#062a33",
    filter: "none",
  },
  {
    id: "shadow-03",
    name: "Shadow 03",
    src: goldCrownGlimpse,
    teaser: goldCrownTeaser,
    blurb: "Something heavy sits on this head. That is all you get before the reveal.",
    hint: "A golden shine up top, one eye covered.",
    color: "#facc15",
    ink: "#3a2a02",
    filter: "none",
  },
  {
    id: "shadow-04",
    name: "Shadow 04",
    src: purpleMohawkGlimpse,
    teaser: purpleMohawkTeaser,
    blurb: "Loud hair, louder silence. The rest stays sealed until mint out.",
    hint: "Purple spikes and something over the ears.",
    color: "#c084fc",
    ink: "#2a0a3a",
    filter: "none",
  },
  {
    id: "shadow-05",
    name: "Shadow 05",
    src: haloWingsGlimpse,
    teaser: haloWingsTeaser,
    blurb: "A soft glow and a shape behind the shoulders. Bare head, no glasses.",
    hint: "A ring of light and the edge of wings.",
    color: "#fde68a",
    ink: "#3a2a02",
    filter: "none",
  },
  {
    id: "shadow-06",
    name: "Shadow 06",
    src: cowboyHatGlimpse,
    teaser: cowboyHatTeaser,
    blurb: "A wide brim and a quiet stare. The rest stays sealed until mint out.",
    hint: "A cowboy hat silhouette against a simple spot.",
    color: "#fb923c",
    ink: "#3a1a02",
    filter: "none",
  },
  {
    id: "shadow-07",
    name: "Shadow 07",
    src: topHatGlimpse,
    teaser: topHatTeaser,
    blurb: "Tall hat, handsome shadow, no two alike. One glimpse only.",
    hint: "A top hat outline, clean clothes, simple background.",
    color: "#4ade80",
    ink: "#052e12",
    filter: "none",
  },
];

export type Creation = { id: number; kind: string; url: string; label: string };

