import { useCallback, useEffect, useRef, useState } from "react";
import heroSkull from "./assets/hero-skull.webp";
import styleClay from "./assets/style-clay.webp";
import styleWatercolor from "./assets/style-watercolor.webp";
import styleAnime from "./assets/style-anime.webp";
import styleGraffiti from "./assets/style-graffiti.webp";
import bandanaRed from "./assets/bandana-red.webp";
import bandanaGold from "./assets/bandana-gold.webp";
import bandanaRainbow from "./assets/bandana-rainbow.webp";
import bandanaCamo from "./assets/bandana-camo.webp";
import traitCrown from "./assets/trait-crown.webp";
import traitHelmet from "./assets/trait-helmet.webp";
import traitMohawk from "./assets/trait-mohawk.webp";
import traitHalo from "./assets/trait-halo.webp";

export type Rarity = "Common" | "Rare" | "Epic" | "Legendary";

export const RARITY_META: Record<Rarity, { color: string; ink: string; glow: string }> = {
  Common: { color: "#a8b09e", ink: "#141812", glow: "none" },
  Rare: { color: "#38bdf8", ink: "#062a33", glow: "0 0 22px rgba(56,189,248,0.45)" },
  Epic: { color: "#e879f9", ink: "#3b0a33", glow: "0 0 28px rgba(232,121,249,0.55)" },
  Legendary: { color: "#facc15", ink: "#3a2a02", glow: "0 0 38px rgba(250,204,21,0.75)" },
};

export type ArtStyle = {
  id: string;
  name: string;
  src: string;
  blurb: string;
  color: string;
  filter: string;
  rarity: Rarity;
  bandana: string;
  visor: string;
  extra: string;
};

export const ART_STYLES: ArtStyle[] = [
  {
    id: "pixel",
    name: "Chunky Pixel",
    src: heroSkull,
    blurb: "The original crew look. Low resolution, high attitude, straight from the arcade floor.",
    color: "#a3e635",
    filter: "none",
    rarity: "Common",
    bandana: "Crew blue bandana",
    visor: "Cyan wide visor",
    extra: "Pipe and patterned jacket",
  },
  {
    id: "red-bandana",
    name: "Red Bandana",
    src: bandanaRed,
    blurb: "Red paisley, amber visor, checker jacket and a gold chain doing the talking.",
    color: "#f87171",
    filter: "none",
    rarity: "Rare",
    bandana: "Red paisley bandana",
    visor: "Amber wide visor",
    extra: "Gold chain, checker jacket",
  },
  {
    id: "gold-legend",
    name: "Gold Legend",
    src: bandanaGold,
    blurb: "Gold bandana, tilted crown, diamond star chain and a glow you can see from the timeline.",
    color: "#facc15",
    filter: "none",
    rarity: "Legendary",
    bandana: "Gold bandana",
    visor: "Cyan wide visor",
    extra: "Crown and diamond chain",
  },
  {
    id: "rainbow",
    name: "Rainbow Dream",
    src: bandanaRainbow,
    blurb: "Every color on one bandana, pink visor, flower at the knot and a lollipop in place of the pipe.",
    color: "#f472b6",
    filter: "none",
    rarity: "Epic",
    bandana: "Rainbow bandana",
    visor: "Pink wide visor",
    extra: "Flower, hoop earring, lollipop",
  },
  {
    id: "camo",
    name: "Camo Street",
    src: bandanaCamo,
    blurb: "Camo bandana under orange headphones, lime visor, mic in hand, brick wall behind.",
    color: "#a3e635",
    filter: "none",
    rarity: "Rare",
    bandana: "Camo bandana",
    visor: "Lime wide visor",
    extra: "Headphones and microphone",
  },
  {
    id: "clay",
    name: "3D Clay",
    src: styleClay,
    blurb: "Sculpted in plasticine with a pink bandana and purple visor. Soft edges, hard stare.",
    color: "#fb7185",
    filter: "hue-rotate(85deg) saturate(1.15)",
    rarity: "Rare",
    bandana: "Pink bandana",
    visor: "Purple goggle visor",
    extra: "Star chain and sneakers",
  },
  {
    id: "watercolor",
    name: "Watercolor",
    src: styleWatercolor,
    blurb: "Green bandana in teal and lavender washes, paint splashes everywhere. The gallery skull.",
    color: "#2dd4bf",
    filter: "hue-rotate(-75deg)",
    rarity: "Common",
    bandana: "Green bandana",
    visor: "Lime wide visor",
    extra: "Coin chain and floral jacket",
  },
  {
    id: "anime",
    name: "Anime Sunset",
    src: styleAnime,
    blurb: "Purple bandana, violet visor, cel shaded against a burning sky. Main character energy.",
    color: "#fb923c",
    filter: "hue-rotate(45deg)",
    rarity: "Epic",
    bandana: "Purple bandana",
    visor: "Violet wide visor",
    extra: "Star jacket and bead bracelet",
  },
  {
    id: "graffiti",
    name: "Graffiti Wall",
    src: styleGraffiti,
    blurb: "Hot pink bandana and magenta visor sprayed over brick, drips and all.",
    color: "#f472b6",
    filter: "hue-rotate(95deg) saturate(1.1)",
    rarity: "Epic",
    bandana: "Hot pink bandana",
    visor: "Magenta wide visor",
    extra: "Star chain, spray jacket",
  },
  {
    id: "sunset-pixel",
    name: "Sunset Pixel",
    src: heroSkull,
    blurb: "The pixel skull at golden hour. Orange bandana, pink visor, same pipe, new mood.",
    color: "#fb923c",
    filter: "hue-rotate(165deg) saturate(1.2)",
    rarity: "Rare",
    bandana: "Orange bandana",
    visor: "Pink wide visor",
    extra: "Pipe and patterned jacket",
  },
  {
    id: "pop",
    name: "Pop Art",
    src: styleClay,
    blurb: "Clay skull in poster colors. Green bandana, yellow visor, loud on purpose.",
    color: "#facc15",
    filter: "hue-rotate(-140deg) saturate(2) contrast(1.2)",
    rarity: "Rare",
    bandana: "Green bandana",
    visor: "Yellow goggle visor",
    extra: "Star chain and sneakers",
  },
  {
    id: "noir",
    name: "Comic Noir",
    src: styleGraffiti,
    blurb: "Black bandana, silver visor, ink and shadow. The quiet one in the crew.",
    color: "#e5e7eb",
    filter: "grayscale(0.9) contrast(1.35) brightness(0.95)",
    rarity: "Epic",
    bandana: "Black bandana",
    visor: "Silver wide visor",
    extra: "Chain and smoke curl",
  },
  {
    id: "crown-royal",
    name: "Crown Royal",
    src: traitCrown,
    blurb: "No bandana at all. A gem crown, purple cape and diamond chain do the whole job.",
    color: "#facc15",
    filter: "none",
    rarity: "Legendary",
    bandana: "Gold crown, no bandana",
    visor: "Cyan wide visor",
    extra: "Purple cape, diamond chain, pipe",
  },
  {
    id: "astro-helmet",
    name: "Astro Helmet",
    src: traitHelmet,
    blurb: "Red astronaut helmet, gold skull eye patch and a glowing orb, planet watching from behind.",
    color: "#f87171",
    filter: "none",
    rarity: "Epic",
    bandana: "Astronaut helmet, no bandana",
    visor: "Gold skull eye patch",
    extra: "Bomber jacket, chain, glowing orb",
  },
  {
    id: "mohawk-punk",
    name: "Mohawk Punk",
    src: traitMohawk,
    blurb: "Pink mohawk, bone horns, star shades and a spray can. The loudest skull on the wall.",
    color: "#e879f9",
    filter: "none",
    rarity: "Rare",
    bandana: "Pink mohawk and horns, no bandana",
    visor: "Purple star shades",
    extra: "Hoop earrings, studded jacket, spray can",
  },
  {
    id: "halo-wings",
    name: "Halo Wings",
    src: traitHalo,
    blurb: "Golden halo, little wings, round gold glasses and a lantern. Soft skull, big glow.",
    color: "#fde68a",
    filter: "none",
    rarity: "Epic",
    bandana: "Golden halo, no bandana",
    visor: "Round gold glasses",
    extra: "Wings, patch hoodie, lantern",
  },
];

export type Creation = { id: number; kind: string; url: string; label: string };

/* ---------------- canvas helpers ---------------- */

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

function drawCover(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  size: number,
  filter: string,
  scale = 1,
  dx = 0,
  dy = 0,
  rotate = 0,
) {
  ctx.save();
  ctx.filter = filter === "none" ? "none" : filter;
  ctx.translate(size / 2 + dx, size / 2 + dy);
  ctx.rotate(rotate);
  ctx.scale(scale, scale);
  const side = Math.max(img.width, img.height);
  const ratio = size / Math.min(img.width, img.height);
  void side;
  const w = img.width * ratio;
  const h = img.height * ratio;
  ctx.drawImage(img, -w / 2, -h / 2, w, h);
  ctx.restore();
  ctx.filter = "none";
}

function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const words = text.toUpperCase().split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines.slice(0, 3);
}

function drawMemeText(
  ctx: CanvasRenderingContext2D,
  text: string,
  size: number,
  fontPx: number,
  color: string,
  position: "top" | "bottom",
) {
  if (!text.trim()) return;
  ctx.save();
  ctx.font = `900 ${fontPx}px "Arial Black", Arial, sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const lines = wrapLines(ctx, text, size - 48);
  const lineHeight = fontPx * 1.12;
  const startY =
    position === "top"
      ? 28 + lineHeight / 2
      : size - 28 - lineHeight * (lines.length - 0.5);
  lines.forEach((line, i) => {
    const y = startY + i * lineHeight;
    ctx.lineWidth = Math.max(4, fontPx / 7);
    ctx.strokeStyle = "rgba(0,0,0,0.9)";
    ctx.lineJoin = "round";
    ctx.strokeText(line, size / 2, y);
    ctx.fillStyle = color;
    ctx.fillText(line, size / 2, y);
  });
  ctx.restore();
}

function drawRarityBadge(ctx: CanvasRenderingContext2D, size: number, art: ArtStyle, corner: "top" | "bottom" = "bottom") {
  const meta = RARITY_META[art.rarity];
  const unit = size / 800;
  const label = art.rarity.toUpperCase();
  ctx.save();
  ctx.font = `900 ${Math.round(30 * unit)}px "Arial Black", Arial, sans-serif`;
  const w = ctx.measureText(label).width + 44 * unit;
  const h = 52 * unit;
  const x = 24 * unit;
  const y = corner === "top" ? 24 * unit : size - h - 24 * unit;
  ctx.shadowColor = meta.color;
  ctx.shadowBlur = art.rarity === "Common" ? 0 : 26 * unit;
  ctx.fillStyle = meta.color;
  ctx.fillRect(x, y, w, h);
  ctx.shadowBlur = 0;
  ctx.fillStyle = meta.ink;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(label, x + w / 2, y + h / 2 + 2 * unit);
  ctx.strokeStyle = meta.color;
  ctx.lineWidth = Math.max(4, 10 * unit);
  ctx.strokeRect(ctx.lineWidth / 2, ctx.lineWidth / 2, size - ctx.lineWidth, size - ctx.lineWidth);
  ctx.restore();
}

function downloadUrl(url: string, filename: string) {
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
}

/* ---------------- GIF encoder (GIF89a, 256 color palette) ---------------- */

function encodeGif(frames: ImageData[], width: number, height: number, delayCs: number): Blob {
  const bytes: number[] = [];
  const push = (...vals: number[]) => {
    for (const v of vals) bytes.push(v & 0xff);
  };
  const pushStr = (s: string) => {
    for (let i = 0; i < s.length; i++) bytes.push(s.charCodeAt(i));
  };

  pushStr("GIF89a");
  push(width & 0xff, width >> 8, height & 0xff, height >> 8, 0xf7, 0, 0);
  // 3-3-2 palette
  for (let i = 0; i < 256; i++) {
    const r = Math.round((((i >> 5) & 7) * 255) / 7);
    const g = Math.round((((i >> 2) & 7) * 255) / 7);
    const b = Math.round(((i & 3) * 255) / 3);
    push(r, g, b);
  }
  // Loop forever
  push(0x21, 0xff, 0x0b);
  pushStr("NETSCAPE2.0");
  push(0x03, 0x01, 0x00, 0x00, 0x00);

  for (const frame of frames) {
    push(0x21, 0xf9, 0x04, 0x00, delayCs & 0xff, delayCs >> 8, 0x00, 0x00);
    push(0x2c, 0, 0, 0, 0, width & 0xff, width >> 8, height & 0xff, height >> 8, 0x00);

    const pixels = new Uint8Array(width * height);
    const data = frame.data;
    for (let i = 0, j = 0; i < data.length; i += 4, j++) {
      pixels[j] = (((data[i] ?? 0) >> 5) << 5) | (((data[i + 1] ?? 0) >> 5) << 2) | ((data[i + 2] ?? 0) >> 6);
    }

    const compressed = lzwCompress(pixels, 8);
    push(8);
    for (let i = 0; i < compressed.length; i += 255) {
      const chunk = compressed.slice(i, i + 255);
      push(chunk.length);
      for (const b of chunk) bytes.push(b);
    }
    push(0x00);
  }
  push(0x3b);
  return new Blob([new Uint8Array(bytes)], { type: "image/gif" });
}

function lzwCompress(pixels: Uint8Array, minCodeSize: number): number[] {
  const clearCode = 1 << minCodeSize;
  const eofCode = clearCode + 1;
  let codeSize = minCodeSize + 1;
  let maxCode = (1 << codeSize) - 1;
  let freeEnt = clearCode + 2;
  const dict = new Map<number, number>();
  const out: number[] = [];
  let cur = 0;
  let curBits = 0;

  const output = (code: number) => {
    cur |= code << curBits;
    curBits += codeSize;
    while (curBits >= 8) {
      out.push(cur & 0xff);
      cur >>= 8;
      curBits -= 8;
    }
  };

  output(clearCode);
  let ent = pixels[0] ?? 0;
  for (let i = 1; i < pixels.length; i++) {
    const c = pixels[i] ?? 0;
    const key = ent * 256 + c;
    const existing = dict.get(key);
    if (existing !== undefined) {
      ent = existing;
    } else {
      output(ent);
      ent = c;
      if (freeEnt < 4096) {
        dict.set(key, freeEnt);
        freeEnt++;
        if (freeEnt > maxCode) {
          codeSize++;
          maxCode = codeSize === 12 ? 4096 : (1 << codeSize) - 1;
        }
      } else {
        dict.clear();
        freeEnt = clearCode + 2;
        output(clearCode);
        codeSize = minCodeSize + 1;
        maxCode = (1 << codeSize) - 1;
      }
    }
  }
  output(ent);
  output(eofCode);
  if (curBits > 0) out.push(cur & 0xff);
  return out;
}

/* ---------------- captions ---------------- */

const CAPTIONS: Record<string, string[]> = {
  Funny: [
    "POV: the visor has seen things",
    "Tiny skull, big main character energy",
    "Bandana on. Worries off.",
    "Red bandana today. Tomorrow, who knows.",
    "Gold bandana energy, tiny skull budget",
    "No bandana. Crown only. Royal tiny.",
    "Halo on, worries off",
    "I came, I saw, I stayed miniature",
    "Pipe lit, timeline quiet",
    "Small sprite, loud jacket, zero regrets",
    "Certified pocket sized menace",
    "The culture fits in one pocket",
  ],
  Degen: [
    "Still tiny, still here, still loud",
    "Mint energy detected, visor locked",
    "Onchain and unbothered",
    "The floor is lava, the visor is cyan",
    "Woke up and chose miniature",
    "Diamond chain, paper hands nowhere",
    "Rarity differs. Culture stays.",
    "Rainbow bandana, legendary attitude",
    "Culture first, charts second",
    "Run by Muse AI, raised by the timeline",
  ],
  Wholesome: [
    "Small skull, warm heart",
    "Every crew starts with one tiny friend",
    "Bandana buddies forever",
    "Tiny steps, big culture",
    "You are never too small to shine",
    "Pipe smoke and good company",
    "Miniature in size, massive in spirit",
    "The smallest skulls carry the biggest culture",
  ],
  Savage: [
    "Your PFP could never",
    "Visor down, standards up",
    "Tiny skull, towering aura",
    "I do not chase, I get collected",
    "Bandana tighter than your roadmap",
    "Small frame, final boss energy",
    "The jacket alone clears your whole feed",
    "Miniature by name, monument by presence",
  ],
};

const MEME_PRESETS: [string, string][] = [
  ["NOBODY:", "the tiny skull at 3am posting culture"],
  ["WHEN THE VISOR", "FINALLY FITS THE VIBE"],
  ["SMALL SKULL", "BIG CULTURE"],
  ["POV:", "you found the crew"],
  ["BANDANA ON", "WORRIES OFF"],
  ["RED BANDANA", "RARE ENERGY"],
  ["GOLD BANDANA", "LEGENDARY TINY"],
  ["EVERY BANDANA", "A DIFFERENT COLOR"],
  ["NO BANDANA", "JUST A CROWN"],
  ["7,777 TINY SKULLS", "ONE BIG CULTURE"],
  ["RUN BY MUSE AI", "RAISED BY THE TIMELINE"],
];

const TEXT_COLORS = ["#ffffff", "#a3e635", "#22d3ee", "#f472b6", "#facc15"];

/* ---------------- studio ---------------- */

type StudioProps = {
  artIndex: number;
  setArtIndex: (i: number) => void;
  onCreate: (creation: Creation) => void;
};

export function Studio({ artIndex, setArtIndex, onCreate }: StudioProps) {
  const [tab, setTab] = useState<"meme" | "gif" | "caption">("meme");
  const [captionSeed, setCaptionSeed] = useState("");
  const art = ART_STYLES[artIndex] ?? ART_STYLES[0]!;

  return (
    <section id="studio" className="mt-20 scroll-mt-24" aria-label="Creator studio">
      <h2 className="font-display text-2xl leading-tight sm:text-4xl">THE CREATOR STUDIO</h2>
      <p className="mt-3 max-w-2xl leading-relaxed text-[var(--dim)]">
        Make something with the skulls right now. Memes, animated GIFs and captions,
        in every look on this page, bandanas in every color plus crowns, helmets,
        mohawks and halos, from common crew blue to legendary gold. Save your work,
        post it, tag the crew.
      </p>

      <div className="mt-6 flex flex-wrap gap-2" role="tablist" aria-label="Studio tools">
        {(
          [
            ["meme", "MEME MAKER"],
            ["gif", "GIF MAKER"],
            ["caption", "CAPTION MACHINE"],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={tab === id}
            onClick={() => setTab(id)}
            className={`pixel-btn px-4 py-3 font-pixel text-[10px] ${
              tab === id
                ? "bg-[var(--accent)] text-[var(--accent-ink)]"
                : "border-2 border-[var(--border)] bg-[var(--surface)]"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="mt-5">
        <p className="text-sm font-semibold">Pick your skull style</p>
        <div className="no-scrollbar -mx-4 mt-2 flex gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:px-0">
          {ART_STYLES.map((style, i) => (
            <button
              key={style.id}
              type="button"
              onClick={() => setArtIndex(i)}
              aria-pressed={artIndex === i}
              aria-label={`Use ${style.name} style, ${style.rarity}, ${style.bandana}`}
              className="w-20 shrink-0 text-center"
            >
              <img
                src={style.src}
                alt=""
                style={{ filter: style.filter }}
                className={`aspect-square w-20 object-cover ${
                  artIndex === i ? "outline-4 outline-[var(--accent)]" : "outline-2 outline-[var(--border)]"
                }`}
                loading="lazy"
              />
              <span className="mt-1 block text-[11px] font-semibold leading-tight">{style.name}</span>
              <span
                className="mt-1 inline-block px-1.5 py-0.5 text-[9px] font-bold uppercase"
                style={{ background: RARITY_META[style.rarity].color, color: RARITY_META[style.rarity].ink }}
              >
                {style.rarity}
              </span>
            </button>
          ))}
        </div>
      </div>

      {tab === "meme" && (
        <MemeMaker art={art} seed={captionSeed} onCreate={onCreate} />
      )}
      {tab === "gif" && <GifMaker art={art} onCreate={onCreate} />}
      {tab === "caption" && (
        <CaptionMachine
          onUse={(text) => {
            setCaptionSeed(text);
            setTab("meme");
          }}
        />
      )}
    </section>
  );
}

function MemeMaker({
  art,
  seed,
  onCreate,
}: {
  art: ArtStyle;
  seed: string;
  onCreate: (c: Creation) => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [top, setTop] = useState("SMALL SKULL");
  const [bottom, setBottom] = useState("BIG CULTURE");
  const [color, setColor] = useState("#ffffff");
  const [fontPx, setFontPx] = useState(64);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    if (seed) setBottom(seed);
  }, [seed]);

  const draw = useCallback(async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const img = await loadImage(art.src);
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, 800, 800);
    drawCover(ctx, img, 800, art.filter);
    drawRarityBadge(ctx, 800, art);
    drawMemeText(ctx, top, 800, fontPx, color, "top");
    drawMemeText(ctx, bottom, 800, fontPx, color, "bottom");
  }, [art, top, bottom, color, fontPx]);

  useEffect(() => {
    void draw();
  }, [draw]);

  function shufflePreset() {
    const preset = MEME_PRESETS[Math.floor(Math.random() * MEME_PRESETS.length)] ?? MEME_PRESETS[0]!;
    setTop(preset[0]);
    setBottom(preset[1]);
  }

  function save() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      downloadUrl(url, `miniatures-meme-${art.id}.png`);
      onCreate({ id: Date.now(), kind: "Meme", url, label: `${art.name} ${art.rarity} meme` });
      setNotice("Meme saved. Post it and tag @MiniaturePixels.");
    }, "image/png");
  }

  async function share() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.toBlob(async (blob) => {
      if (!blob) return;
      const file = new File([blob], `miniatures-meme-${art.id}.png`, { type: "image/png" });
      const nav = navigator as Navigator & {
        canShare?: (data: { files: File[] }) => boolean;
      };
      if (nav.canShare?.({ files: [file] })) {
        try {
          await navigator.share({ files: [file], title: "Miniatures meme" });
          onCreate({
            id: Date.now(),
            kind: "Meme",
            url: URL.createObjectURL(blob),
            label: `${art.name} ${art.rarity} meme`,
          });
          setNotice("Shared. The crew thanks you.");
          return;
        } catch {
          /* fall through to download */
        }
      }
      save();
    }, "image/png");
  }

  return (
    <div className="mt-4 grid gap-6 lg:grid-cols-[minmax(0,440px)_1fr] lg:items-start">
      <div>
        <div className="pixel-frame overflow-hidden bg-black" style={{ ["--frame" as string]: art.color }}>
          <canvas
            ref={canvasRef}
            width={800}
            height={800}
            className="block aspect-square w-full"
            role="img"
            aria-label={`Meme preview in ${art.name} style: ${top} ${bottom}`}
          />
        </div>
        <div className="mt-4 flex gap-3">
          <button type="button" onClick={save} className="pixel-btn flex-1 bg-[var(--accent)] px-4 py-3 font-pixel text-[11px] text-[var(--accent-ink)]">
            SAVE MEME
          </button>
          <button type="button" onClick={() => void share()} className="pixel-btn flex-1 bg-[var(--cyan)] px-4 py-3 font-pixel text-[11px] text-[#062a33]">
            SHARE IT
          </button>
        </div>
        {notice && (
          <p className="mt-3 text-sm font-semibold text-[var(--accent)]" role="status">
            {notice}
          </p>
        )}
      </div>

      <div className="grid gap-4">
        <div>
          <label htmlFor="meme-top" className="text-sm font-semibold">Top text</label>
          <input
            id="meme-top"
            type="text"
            maxLength={60}
            value={top}
            onChange={(e) => setTop(e.target.value)}
            className="mt-2 w-full border-2 border-[var(--border)] bg-black/60 px-4 py-3 text-base outline-none focus:border-[var(--accent)]"
          />
        </div>
        <div>
          <label htmlFor="meme-bottom" className="text-sm font-semibold">Bottom text</label>
          <input
            id="meme-bottom"
            type="text"
            maxLength={60}
            value={bottom}
            onChange={(e) => setBottom(e.target.value)}
            className="mt-2 w-full border-2 border-[var(--border)] bg-black/60 px-4 py-3 text-base outline-none focus:border-[var(--cyan)]"
          />
        </div>
        <div>
          <label htmlFor="meme-size" className="text-sm font-semibold">
            Text size: {fontPx}
          </label>
          <input
            id="meme-size"
            type="range"
            min={36}
            max={96}
            step={4}
            value={fontPx}
            onChange={(e) => setFontPx(Number(e.target.value))}
            className="mt-2 w-full accent-[#a3e635]"
          />
        </div>
        <div>
          <p className="text-sm font-semibold">Text color</p>
          <div className="mt-2 flex gap-2" role="group" aria-label="Text color">
            {TEXT_COLORS.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setColor(c)}
                aria-pressed={color === c}
                aria-label={`Text color ${c}`}
                className={`h-10 w-10 border-2 ${color === c ? "border-white" : "border-[var(--border)]"}`}
                style={{ background: c }}
              />
            ))}
          </div>
        </div>
        <button type="button" onClick={shufflePreset} className="pixel-btn border-2 border-[var(--text)] px-4 py-3 font-pixel text-[11px]">
          SHUFFLE A CAPTION FOR ME
        </button>
      </div>
    </div>
  );
}

const MOTIONS = ["Bounce", "Spin", "Zoom pulse", "Wiggle", "Slide"] as const;
type Motion = (typeof MOTIONS)[number];

function motionTransform(motion: Motion, t: number) {
  const wave = Math.sin(t * Math.PI * 2);
  switch (motion) {
    case "Bounce":
      return { scale: 1.12, dx: 0, dy: -Math.abs(wave) * 46, rotate: 0 };
    case "Spin":
      return { scale: 1.25, dx: 0, dy: 0, rotate: t * Math.PI * 2 };
    case "Zoom pulse":
      return { scale: 1.05 + Math.abs(wave) * 0.28, dx: 0, dy: 0, rotate: 0 };
    case "Wiggle":
      return { scale: 1.12, dx: wave * 14, dy: 0, rotate: wave * 0.09 };
    case "Slide":
      return { scale: 1.15, dx: wave * 60, dy: 0, rotate: 0 };
  }
}

function GifMaker({ art, onCreate }: { art: ArtStyle; onCreate: (c: Creation) => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [motion, setMotion] = useState<Motion>("Bounce");
  const [caption, setCaption] = useState("tiny but loud");
  const [playing, setPlaying] = useState(true);
  const [speed, setSpeed] = useState(1);
  const [building, setBuilding] = useState(false);
  const [notice, setNotice] = useState("");
  const stateRef = useRef({ motion, caption, playing, speed, art });
  stateRef.current = { motion, caption, playing, speed, art };

  useEffect(() => {
    let cancelled = false;
    loadImage(art.src).then((img) => {
      if (!cancelled) imgRef.current = img;
    });
    return () => {
      cancelled = true;
    };
  }, [art]);

  const drawFrame = useCallback(
    (ctx: CanvasRenderingContext2D, size: number, t: number, img: HTMLImageElement) => {
      const { motion: m, caption: cap, art: a } = stateRef.current;
      ctx.fillStyle = "#000";
      ctx.fillRect(0, 0, size, size);
      const tr = motionTransform(m, t);
      const unit = size / 560;
      drawCover(ctx, img, size, a.filter, tr.scale, tr.dx * unit, tr.dy * unit, tr.rotate);
      if (cap.trim()) {
        ctx.fillStyle = "rgba(0,0,0,0.72)";
        ctx.fillRect(0, size - 64 * unit, size, 64 * unit);
        drawMemeText(ctx, cap, size, Math.round(34 * unit), "#ffffff", "bottom");
      }
      drawRarityBadge(ctx, size, a, "top");
    },
    [],
  );

  useEffect(() => {
    let raf = 0;
    const start = performance.now();
    const loop = (now: number) => {
      const canvas = canvasRef.current;
      const img = imgRef.current;
      if (canvas && img) {
        const ctx = canvas.getContext("2d");
        if (ctx) {
          const elapsed = stateRef.current.playing ? (now - start) / 1000 : 0.35;
          const t = (elapsed * stateRef.current.speed * 0.7) % 1;
          drawFrame(ctx, 560, t, img);
        }
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [drawFrame]);

  function buildGif() {
    const img = imgRef.current;
    if (!img || building) return;
    setBuilding(true);
    setNotice("Building your GIF, frame by frame…");
    window.setTimeout(() => {
      try {
        const size = 420;
        const frameCount = 14;
        const off = document.createElement("canvas");
        off.width = size;
        off.height = size;
        const ctx = off.getContext("2d");
        if (!ctx) throw new Error("no canvas");
        const frames: ImageData[] = [];
        for (let i = 0; i < frameCount; i++) {
          drawFrame(ctx, size, i / frameCount, img);
          frames.push(ctx.getImageData(0, 0, size, size));
        }
        const delay = Math.max(4, Math.round(10 / speed));
        const blob = encodeGif(frames, size, size, delay);
        const url = URL.createObjectURL(blob);
        downloadUrl(url, `miniatures-${motion.toLowerCase().replace(/\s+/g, "-")}.gif`);
        onCreate({ id: Date.now(), kind: "GIF", url, label: `${art.name} ${art.rarity} ${motion} GIF` });
        setNotice("GIF saved. Drop it in the replies and watch the crew react.");
      } catch {
        setNotice("That GIF did not build. Try again in a moment.");
      } finally {
        setBuilding(false);
      }
    }, 60);
  }

  function saveFrame() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      downloadUrl(url, `miniatures-frame-${art.id}.png`);
      onCreate({ id: Date.now(), kind: "Frame", url, label: `${art.name} ${art.rarity} still frame` });
      setNotice("Frame saved as a PNG.");
    }, "image/png");
  }

  return (
    <div className="mt-4 grid gap-6 lg:grid-cols-[minmax(0,440px)_1fr] lg:items-start">
      <div>
        <div className="pixel-frame overflow-hidden bg-black" style={{ ["--frame" as string]: art.color }}>
          <canvas
            ref={canvasRef}
            width={560}
            height={560}
            className="block aspect-square w-full"
            role="img"
            aria-label={`Animated GIF preview: ${art.name} skull, ${motion} motion`}
          />
        </div>
        <div className="mt-4 flex gap-3">
          <button
            type="button"
            onClick={buildGif}
            disabled={building}
            className="pixel-btn flex-1 bg-[var(--pink)] px-4 py-3 font-pixel text-[11px] text-[#3b0a22] disabled:opacity-60"
          >
            {building ? "BUILDING…" : "SAVE GIF"}
          </button>
          <button type="button" onClick={saveFrame} className="pixel-btn flex-1 border-2 border-[var(--text)] px-4 py-3 font-pixel text-[11px]">
            SAVE FRAME
          </button>
        </div>
        {notice && (
          <p className="mt-3 text-sm font-semibold text-[var(--accent)]" role="status">
            {notice}
          </p>
        )}
      </div>

      <div className="grid gap-4">
        <div>
          <p className="text-sm font-semibold">Motion</p>
          <div className="mt-2 flex flex-wrap gap-2" role="group" aria-label="GIF motion">
            {MOTIONS.map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMotion(m)}
                aria-pressed={motion === m}
                className={`border-2 px-4 py-2 text-sm font-semibold ${
                  motion === m
                    ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)]"
                    : "border-[var(--border)] bg-[var(--surface)]"
                }`}
              >
                {m}
              </button>
            ))}
          </div>
        </div>
        <div>
          <label htmlFor="gif-caption" className="text-sm font-semibold">Caption strip</label>
          <input
            id="gif-caption"
            type="text"
            maxLength={42}
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            className="mt-2 w-full border-2 border-[var(--border)] bg-black/60 px-4 py-3 text-base outline-none focus:border-[var(--pink)]"
          />
        </div>
        <div>
          <label htmlFor="gif-speed" className="text-sm font-semibold">
            Speed: {speed.toFixed(1)}x
          </label>
          <input
            id="gif-speed"
            type="range"
            min={0.5}
            max={2.5}
            step={0.5}
            value={speed}
            onChange={(e) => setSpeed(Number(e.target.value))}
            className="mt-2 w-full accent-[#f472b6]"
          />
        </div>
        <button
          type="button"
          onClick={() => setPlaying((v) => !v)}
          aria-pressed={playing}
          className="pixel-btn border-2 border-[var(--text)] px-4 py-3 font-pixel text-[11px]"
        >
          {playing ? "PAUSE PREVIEW" : "PLAY PREVIEW"}
        </button>
        <p className="text-sm leading-relaxed text-[var(--dim)]">
          Fourteen frames, looping forever, sized for the timeline. Pick a motion, write
          a caption, save the GIF and post it under the pinned post.
        </p>
      </div>
    </div>
  );
}

function CaptionMachine({ onUse }: { onUse: (text: string) => void }) {
  const categories = Object.keys(CAPTIONS);
  const [category, setCategory] = useState("Funny");
  const [caption, setCaption] = useState(CAPTIONS.Funny?.[0] ?? "");
  const [favorites, setFavorites] = useState<string[]>([]);
  const [copied, setCopied] = useState(false);
  const [spins, setSpins] = useState(0);

  function generate(cat = category) {
    const pool = CAPTIONS[cat] ?? [];
    let next = pool[Math.floor(Math.random() * pool.length)] ?? "";
    if (next === caption && pool.length > 1) {
      next = pool[(pool.indexOf(next) + 1) % pool.length] ?? next;
    }
    setCaption(next);
    setSpins((s) => s + 1);
    setCopied(false);
  }

  async function copy(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="mt-4 grid gap-6 lg:grid-cols-2 lg:items-start">
      <div className="pixel-frame bg-[var(--surface)] p-6" style={{ ["--frame" as string]: "var(--cyan)" }}>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Caption mood">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => {
                setCategory(cat);
                generate(cat);
              }}
              aria-pressed={category === cat}
              className={`border-2 px-4 py-2 text-sm font-semibold ${
                category === cat
                  ? "border-[var(--cyan)] bg-[var(--cyan)] text-[#062a33]"
                  : "border-[var(--border)] bg-black/40"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <p key={`${caption}-${spins}`} className="pop-in mt-6 min-h-20 text-2xl font-bold leading-snug" role="status">
          {caption}
        </p>

        <div className="mt-6 flex flex-wrap gap-3">
          <button type="button" onClick={() => generate()} className="pixel-btn bg-[var(--accent)] px-4 py-3 font-pixel text-[11px] text-[var(--accent-ink)]">
            SPIN AGAIN
          </button>
          <button type="button" onClick={() => void copy(caption)} className="pixel-btn bg-[var(--cyan)] px-4 py-3 font-pixel text-[11px] text-[#062a33]">
            {copied ? "COPIED" : "COPY CAPTION"}
          </button>
          <button type="button" onClick={() => onUse(caption)} className="pixel-btn border-2 border-[var(--text)] px-4 py-3 font-pixel text-[11px]">
            PUT IT ON A MEME
          </button>
          <button
            type="button"
            onClick={() =>
              setFavorites((prev) => (prev.includes(caption) ? prev : [caption, ...prev].slice(0, 8)))
            }
            className="pixel-btn border-2 border-[var(--border)] px-4 py-3 font-pixel text-[11px]"
          >
            KEEP THIS ONE
          </button>
        </div>
      </div>

      <div>
        <h3 className="font-pixel text-[11px] leading-relaxed">YOUR KEPT CAPTIONS</h3>
        {favorites.length === 0 ? (
          <p className="mt-3 leading-relaxed text-[var(--dim)]">
            Spin the machine, keep the lines that land, then paste them under your memes
            and GIFs when you post. A good caption does half the work.
          </p>
        ) : (
          <ul className="mt-3 grid gap-2">
            {favorites.map((fav) => (
              <li key={fav} className="flex items-center justify-between gap-3 bg-[var(--surface)] px-4 py-3">
                <span className="font-semibold">{fav}</span>
                <span className="flex shrink-0 gap-2">
                  <button
                    type="button"
                    onClick={() => void copy(fav)}
                    aria-label={`Copy caption: ${fav}`}
                    className="border-2 border-[var(--border)] px-3 py-1 text-sm font-semibold"
                  >
                    Copy
                  </button>
                  <button
                    type="button"
                    onClick={() => setFavorites((prev) => prev.filter((f) => f !== fav))}
                    aria-label={`Remove caption: ${fav}`}
                    className="border-2 border-[var(--border)] px-3 py-1 text-sm font-semibold text-[#fda4af]"
                  >
                    Drop
                  </button>
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
