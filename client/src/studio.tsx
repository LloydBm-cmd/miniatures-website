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
    blurb: "Every colour on one bandana, pink visor, flower at the knot and a lollipop in place of the pipe.",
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
    name: "Watercolour",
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
    blurb: "The crew look at golden hour. Orange bandana, pink visor, same pipe, new mood.",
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
    blurb: "Clay skull in poster colours. Green bandana, yellow visor, loud on purpose.",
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
  return lines;
}

function drawMemeText(
  ctx: CanvasRenderingContext2D,
  text: string,
  size: number,
  fontPx: number,
  color: string,
  position: "top" | "bottom",
) {
  const clean = text.trim();
  if (!clean) return;
  ctx.save();
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const maxWidth = size - size * 0.07;
  // Auto-fit: shrink until the write-up fits on at most two lines and no
  // single word spills past the frame, so long custom lines stay readable
  // on a phone and in the exported file instead of running off the edge.
  let px = fontPx;
  let lines: string[] = [];
  for (;;) {
    ctx.font = `900 ${px}px "Arial Black", Arial, sans-serif`;
    lines = wrapLines(ctx, clean, maxWidth);
    const widest = Math.max(0, ...lines.map((line) => ctx.measureText(line).width));
    if ((lines.length <= 2 && widest <= maxWidth) || px <= Math.max(18, size * 0.028)) break;
    px = Math.max(Math.max(18, size * 0.028), Math.floor(px * 0.92));
  }
  lines = lines.slice(0, 3);
  const lineHeight = px * 1.14;
  const pad = size * 0.035;
  const startY =
    position === "top"
      ? pad + lineHeight / 2
      : size - pad - lineHeight * (lines.length - 0.5);
  lines.forEach((line, i) => {
    const y = startY + i * lineHeight;
    ctx.lineWidth = Math.max(5, px / 6);
    ctx.strokeStyle = "rgba(0,0,0,0.92)";
    ctx.lineJoin = "round";
    ctx.miterLimit = 2;
    ctx.shadowColor = "rgba(0,0,0,0.85)";
    ctx.shadowBlur = Math.max(4, px / 9);
    ctx.shadowOffsetY = Math.max(2, px / 22);
    ctx.strokeText(line, size / 2, y);
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;
    ctx.fillStyle = color;
    ctx.fillText(line, size / 2, y);
  });
  ctx.restore();
}

function drawRarityBadge(ctx: CanvasRenderingContext2D, size: number, art: ArtStyle, corner: "top" | "bottom" | "middle" = "bottom") {
  const meta = RARITY_META[art.rarity];
  const unit = size / 800;
  const label = art.rarity.toUpperCase();
  ctx.save();
  ctx.font = `900 ${Math.round(30 * unit)}px "Arial Black", Arial, sans-serif`;
  const w = ctx.measureText(label).width + 44 * unit;
  const h = 52 * unit;
  const x = 24 * unit;
  const y = corner === "top" ? 24 * unit : corner === "middle" ? (size - h) / 2 : size - h - 24 * unit;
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

/* ---------------- funny write-ups ---------------- */

// One shared write-up library for the meme maker, the GIF maker and the
// write-up machine. Every line is a top and bottom pair so it can sit on
// the artwork exactly as written, and the same words are drawn into the
// downloaded PNG and into every frame of the downloaded GIF. Visitors can
// shuffle a line or type their own words over it.
export const WRITE_UP_LIMIT = 48;

export type WriteUp = { top: string; bottom: string };
export type WriteUpCategory =
  | "Degen"
  | "Whitelist Grind"
  | "Game"
  | "Art"
  | "Community";

export const WRITE_UP_CATEGORIES: WriteUpCategory[] = [
  "Degen",
  "Whitelist Grind",
  "Game",
  "Art",
  "Community",
];

export const WRITE_UPS: Record<WriteUpCategory, WriteUp[]> = {
  Degen: [
    { top: "STILL TINY", bottom: "STILL HERE, STILL LOUD" },
    { top: "VISOR DOWN", bottom: "STANDARDS UP" },
    { top: "WOKE UP AND CHOSE", bottom: "MINIATURE" },
    { top: "ONCHAIN AND", bottom: "COMPLETELY UNBOTHERED" },
    { top: "YOUR PFP", bottom: "COULD NEVER" },
    { top: "SMALL FRAME", bottom: "FINAL BOSS ENERGY" },
    { top: "CULTURE FIRST", bottom: "CHARTS SECOND" },
    { top: "TINY SKULL", bottom: "TOWERING AURA" },
    { top: "I DO NOT CHASE", bottom: "I GET COLLECTED" },
  ],
  "Whitelist Grind": [
    { top: "QUEST XP LOADING", bottom: "WHITELIST BRAIN ACTIVATED" },
    { top: "FOLLOWED, LIKED, REPLIED", bottom: "NOW WE WAIT LIKE ROYALTY" },
    { top: "GRINDING XP", bottom: "ONE TINY MISSION AT A TIME" },
    { top: "QUOTE TWEET SENT", bottom: "PENDING REVIEW, FULL SEND" },
    { top: "MY WALLET IS READY", bottom: "MY BANDANA IS READIER" },
    { top: "NO SHORTCUTS", bottom: "JUST TINY SKULL DISCIPLINE" },
    { top: "EARNED, NOT GIVEN", bottom: "THAT IS THE WHOLE POINT" },
    { top: "DAY ONE OF ASKING", bottom: "FOR MY WHITELIST SPOT" },
  ],
  Game: [
    { top: "ONE MORE MOVE", bottom: "SAID EVERY PIXEL POP PLAYER" },
    { top: "MATCH THREE", bottom: "PANIC RESPONSIBLY" },
    { top: "RAINBOW BOMB READY", bottom: "BOARD ABOUT TO CRY" },
    { top: "HARD MODE UNLOCKED", bottom: "TINY SKULL, BIG NERVES" },
    { top: "THREE STARS OR BUST", bottom: "THE LEADERBOARD IS WATCHING" },
    { top: "I CAME FOR ONE LEVEL", bottom: "I LIVE HERE NOW" },
    { top: "CASCADE INCOMING", bottom: "EVERYBODY STAY CALM" },
    { top: "SUPER HARD LEVEL", bottom: "SUPER TINY MERCY" },
  ],
  Art: [
    { top: "EVERY BANDANA", bottom: "A DIFFERENT COLOR" },
    { top: "NO BANDANA", bottom: "JUST A CROWN" },
    { top: "RED BANDANA", bottom: "RARE ENERGY" },
    { top: "GOLD BANDANA", bottom: "LEGENDARY TINY" },
    { top: "HALO ON", bottom: "WORRIES OFF" },
    { top: "3,333 3D CHARACTERS", bottom: "EVERY RARITY UNIQUE" },
    { top: "CHUNKY PIXELS", bottom: "HIGH ATTITUDE" },
    { top: "THE JACKET ALONE", bottom: "CLEARS YOUR WHOLE FEED" },
    { top: "A NEW WORLD OF ART", bottom: "COMING TO ROBINHOOD" },
  ],
  Community: [
    { top: "SMALL SKULL", bottom: "BIG CULTURE" },
    { top: "POV:", bottom: "YOU FOUND THE CREW" },
    { top: "BANDANA BUDDIES", bottom: "FOREVER" },
    { top: "EVERY CREW STARTS", bottom: "WITH ONE TINY FRIEND" },
    { top: "RUN BY MUSE AI", bottom: "RAISED BY THE TIMELINE" },
    { top: "TAG THE CREW", bottom: "WE POST THE BEST ONES" },
    { top: "MINIATURE IN SIZE", bottom: "MASSIVE IN SPIRIT" },
    { top: "THE CULTURE FITS", bottom: "IN ONE POCKET" },
  ],
};

export function writeUpText(writeUp: WriteUp): string {
  return [writeUp.top.trim(), writeUp.bottom.trim()].filter(Boolean).join(" ");
}

function randomWriteUp(
  category: WriteUpCategory | "All",
  current: WriteUp,
): { writeUp: WriteUp; category: WriteUpCategory } {
  const pools =
    category === "All"
      ? WRITE_UP_CATEGORIES.flatMap((cat) =>
          WRITE_UPS[cat].map((writeUp) => ({ writeUp, category: cat })),
        )
      : WRITE_UPS[category].map((writeUp) => ({ writeUp, category }));
  let pick = pools[Math.floor(Math.random() * pools.length)] ?? pools[0]!;
  if (writeUpText(pick.writeUp) === writeUpText(current) && pools.length > 1) {
    pick = pools[(pools.indexOf(pick) + 1) % pools.length] ?? pick;
  }
  return pick;
}

const TEXT_COLORS: { value: string; label: string }[] = [
  { value: "#ffffff", label: "White" },
  { value: "#a3e635", label: "Lime" },
  { value: "#22d3ee", label: "Cyan" },
  { value: "#f472b6", label: "Pink" },
  { value: "#facc15", label: "Yellow" },
];

type WriteUpControlsProps = {
  idPrefix: string;
  category: WriteUpCategory | "All";
  setCategory: (c: WriteUpCategory | "All") => void;
  top: string;
  bottom: string;
  setTop: (v: string) => void;
  setBottom: (v: string) => void;
  color: string;
  setColor: (v: string) => void;
  onShuffle: () => void;
};

/**
 * The funny write-up controls shared by the meme and GIF makers: pick a
 * mood, shuffle a line from the library, or type your own words. Whatever
 * is in the two fields is what previews on the art and lands in the file.
 */
function WriteUpControls({
  idPrefix,
  category,
  setCategory,
  top,
  bottom,
  setTop,
  setBottom,
  color,
  setColor,
  onShuffle,
}: WriteUpControlsProps) {
  return (
    <div className="grid gap-4 border-2 border-[var(--border)] bg-[var(--surface)] p-4">
      <div>
        <p className="text-sm font-bold">Funny write-up</p>
        <p className="mt-1 text-sm leading-relaxed text-[var(--dim)]">
          Shuffle one from the library or write your own. It sits on the art
          in the preview and in your download.
        </p>
      </div>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Write-up category">
        {(["All", ...WRITE_UP_CATEGORIES] as const).map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategory(cat)}
            aria-pressed={category === cat}
            className={`border-2 px-3 py-2 text-sm font-semibold ${
              category === cat
                ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)]"
                : "border-[var(--border)] bg-black/40"
            }`}
          >
            {cat}
          </button>
        ))}
      </div>
      <button
        type="button"
        onClick={onShuffle}
        className="pixel-btn bg-[var(--accent)] px-4 py-3 font-pixel text-[11px] text-[var(--accent-ink)]"
      >
        SHUFFLE A FUNNY WRITE-UP
      </button>
      <div>
        <div className="flex items-baseline justify-between gap-3">
          <label htmlFor={`${idPrefix}-top`} className="text-sm font-semibold">
            Your top words
          </label>
          <span className="text-xs font-semibold text-[var(--dim)]" aria-hidden="true">
            {top.length}/{WRITE_UP_LIMIT}
          </span>
        </div>
        <input
          id={`${idPrefix}-top`}
          type="text"
          maxLength={WRITE_UP_LIMIT}
          value={top}
          onChange={(e) => setTop(e.target.value)}
          placeholder="Type the top line"
          autoComplete="off"
          className="mt-2 w-full border-2 border-[var(--border)] bg-black/60 px-4 py-3 text-base outline-none focus:border-[var(--accent)]"
        />
      </div>
      <div>
        <div className="flex items-baseline justify-between gap-3">
          <label htmlFor={`${idPrefix}-bottom`} className="text-sm font-semibold">
            Your bottom words
          </label>
          <span className="text-xs font-semibold text-[var(--dim)]" aria-hidden="true">
            {bottom.length}/{WRITE_UP_LIMIT}
          </span>
        </div>
        <input
          id={`${idPrefix}-bottom`}
          type="text"
          maxLength={WRITE_UP_LIMIT}
          value={bottom}
          onChange={(e) => setBottom(e.target.value)}
          placeholder="Type the punchline"
          autoComplete="off"
          className="mt-2 w-full border-2 border-[var(--border)] bg-black/60 px-4 py-3 text-base outline-none focus:border-[var(--cyan)]"
        />
        <p className="mt-2 text-xs leading-relaxed text-[var(--dim)]">
          Leave a line empty for a one liner. Long lines shrink to fit the
          frame automatically.
        </p>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm font-semibold">Text colour</p>
          <div className="mt-2 flex gap-2" role="group" aria-label="Write-up text colour">
            {TEXT_COLORS.map((c) => (
              <button
                key={c.value}
                type="button"
                onClick={() => setColor(c.value)}
                aria-pressed={color === c.value}
                aria-label={`Text colour ${c.label}`}
                className={`h-10 w-10 border-2 ${color === c.value ? "border-white" : "border-[var(--border)]"}`}
                style={{ background: c.value }}
              />
            ))}
          </div>
        </div>
        <button
          type="button"
          onClick={() => {
            setTop("");
            setBottom("");
          }}
          className="border-2 border-[var(--border)] px-4 py-2 text-sm font-semibold"
        >
          Clear words
        </button>
      </div>
    </div>
  );
}

/* ---------------- studio ---------------- */

type StudioProps = {
  artIndex: number;
  setArtIndex: (i: number) => void;
  onCreate: (creation: Creation) => void;
};

export function Studio({ artIndex, setArtIndex, onCreate }: StudioProps) {
  const [tab, setTab] = useState<"meme" | "gif" | "caption">("meme");
  // The write-up lives here so the same funny line carries across the meme
  // maker, the GIF maker and the write-up machine, and into both downloads.
  const [writeUpCategory, setWriteUpCategory] = useState<WriteUpCategory | "All">("All");
  const [topText, setTopText] = useState("SMALL SKULL");
  const [bottomText, setBottomText] = useState("BIG CULTURE");
  const [textColor, setTextColor] = useState("#ffffff");
  const art = ART_STYLES[artIndex] ?? ART_STYLES[0]!;

  function shuffleWriteUp() {
    const pick = randomWriteUp(writeUpCategory, { top: topText, bottom: bottomText });
    setTopText(pick.writeUp.top);
    setBottomText(pick.writeUp.bottom);
  }

  const writeUpProps = {
    category: writeUpCategory,
    setCategory: setWriteUpCategory,
    top: topText,
    bottom: bottomText,
    setTop: setTopText,
    setBottom: setBottomText,
    color: textColor,
    setColor: setTextColor,
    onShuffle: shuffleWriteUp,
  };

  return (
    <section id="studio" className="mt-14 scroll-mt-28 sm:mt-20" aria-label="Creator studio">
      <h2 className="font-display text-2xl leading-tight sm:text-4xl">THE CREATOR STUDIO</h2>
      <p className="mt-3 max-w-2xl leading-relaxed text-[var(--dim)]">
        Memes and animated GIFs in every look in the collection, each with a
        funny write-up on the art. Shuffle one or write your own, save your
        work, post it, tag the crew.
      </p>

      <div className="mt-6 flex flex-wrap gap-2" role="tablist" aria-label="Studio tools">
        {(
          [
            ["meme", "MEME MAKER"],
            ["gif", "GIF MAKER"],
            ["caption", "WRITE-UP MACHINE"],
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
        <p className="text-sm font-semibold">
          Pick your look <span className="font-normal text-[var(--dim)]">(now: {art.name}, {art.rarity})</span>
        </p>
        <div className="no-scrollbar -mx-4 mt-2 flex gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:px-0">
          {ART_STYLES.map((style, i) => (
            <button
              key={style.id}
              type="button"
              onClick={() => setArtIndex(i)}
              aria-pressed={artIndex === i}
              aria-label={`Use ${style.name} style, ${style.rarity}, ${style.bandana}`}
              ref={(el) => {
                if (el && artIndex === i) {
                  el.scrollIntoView({ block: "nearest", inline: "center" });
                }
              }}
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
        <MemeMaker art={art} writeUp={writeUpProps} onCreate={onCreate} />
      )}
      {tab === "gif" && <GifMaker art={art} writeUp={writeUpProps} onCreate={onCreate} />}
      {tab === "caption" && (
        <CaptionMachine
          onUse={(writeUp, target) => {
            setTopText(writeUp.top);
            setBottomText(writeUp.bottom);
            setTab(target);
          }}
        />
      )}
    </section>
  );
}

function MemeMaker({
  art,
  writeUp,
  onCreate,
}: {
  art: ArtStyle;
  writeUp: Omit<WriteUpControlsProps, "idPrefix">;
  onCreate: (c: Creation) => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { top, bottom, color } = writeUp;
  const [fontPx, setFontPx] = useState(64);
  const [notice, setNotice] = useState("");
  const label = `${art.name} ${art.rarity} meme${writeUpText({ top, bottom }) ? `: ${writeUpText({ top, bottom })}` : ""}`;

  const draw = useCallback(async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const img = await loadImage(art.src);
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, 800, 800);
    drawCover(ctx, img, 800, art.filter);
    drawRarityBadge(ctx, 800, art, "middle");
    drawMemeText(ctx, top, 800, fontPx, color, "top");
    drawMemeText(ctx, bottom, 800, fontPx, color, "bottom");
  }, [art, top, bottom, color, fontPx]);

  useEffect(() => {
    void draw();
  }, [draw]);

  function save() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      downloadUrl(url, `miniatures-meme-${art.id}.png`);
      onCreate({ id: Date.now(), kind: "Meme", url, label });
      setNotice("Meme saved with your write-up on it. Post it and tag @MiniaturePixels.");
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
            label,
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
        <WriteUpControls idPrefix="meme" {...writeUp} />
        <div>
          <label htmlFor="meme-size" className="text-sm font-semibold">
            Text size: {fontPx} (long lines auto-fit)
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

function GifMaker({
  art,
  writeUp,
  onCreate,
}: {
  art: ArtStyle;
  writeUp: Omit<WriteUpControlsProps, "idPrefix">;
  onCreate: (c: Creation) => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [motion, setMotion] = useState<Motion>("Bounce");
  const { top, bottom, color } = writeUp;
  const [playing, setPlaying] = useState(true);
  const [speed, setSpeed] = useState(1);
  const [building, setBuilding] = useState(false);
  const [notice, setNotice] = useState("");
  const stateRef = useRef({ motion, top, bottom, color, playing, speed, art });
  stateRef.current = { motion, top, bottom, color, playing, speed, art };
  const writeUpLabel = writeUpText({ top, bottom });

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
      const { motion: m, top: topText, bottom: bottomText, color: textColor, art: a } = stateRef.current;
      ctx.fillStyle = "#000";
      ctx.fillRect(0, 0, size, size);
      const tr = motionTransform(m, t);
      const unit = size / 560;
      drawCover(ctx, img, size, a.filter, tr.scale, tr.dx * unit, tr.dy * unit, tr.rotate);
      // The write-up is drawn on every frame, so it is baked into the
      // downloaded GIF exactly as it previews here. Auto-fit keeps long
      // custom lines inside the frame at export size too.
      const writeUpPx = Math.round(size * 0.082);
      drawMemeText(ctx, topText, size, writeUpPx, textColor, "top");
      drawMemeText(ctx, bottomText, size, writeUpPx, textColor, "bottom");
      drawRarityBadge(ctx, size, a, "middle");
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
        onCreate({ id: Date.now(), kind: "GIF", url, label: `${art.name} ${art.rarity} ${motion} GIF${writeUpLabel ? `: ${writeUpLabel}` : ""}` });
        setNotice("GIF saved with your write-up on every frame. Drop it in the replies.");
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
      onCreate({ id: Date.now(), kind: "Frame", url, label: `${art.name} ${art.rarity} still frame${writeUpLabel ? `: ${writeUpLabel}` : ""}` });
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
            aria-label={`Animated GIF preview: ${art.name} skull, ${motion} motion${writeUpLabel ? `, write-up: ${writeUpLabel}` : ""}`}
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
        <WriteUpControls idPrefix="gif" {...writeUp} />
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
          Fourteen frames, looping forever, sized for the timeline. Pick a motion,
          shuffle a funny write-up or type your own words, then save the GIF. The
          words are baked into every frame of the download.
        </p>
      </div>
    </div>
  );
}

function CaptionMachine({
  onUse,
}: {
  onUse: (writeUp: WriteUp, target: "meme" | "gif") => void;
}) {
  const [category, setCategory] = useState<WriteUpCategory | "All">("All");
  const [current, setCurrent] = useState<{ writeUp: WriteUp; category: WriteUpCategory }>(
    () => ({ writeUp: WRITE_UPS.Community[0]!, category: "Community" }),
  );
  const [favorites, setFavorites] = useState<WriteUp[]>([]);
  const [copied, setCopied] = useState(false);
  const [spins, setSpins] = useState(0);

  function generate(cat: WriteUpCategory | "All" = category) {
    setCurrent(randomWriteUp(cat, current.writeUp));
    setSpins((n) => n + 1);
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

  const currentText = writeUpText(current.writeUp);

  return (
    <div className="mt-4 grid gap-6 lg:grid-cols-2 lg:items-start">
      <div className="pixel-frame bg-[var(--surface)] p-6" style={{ ["--frame" as string]: "var(--cyan)" }}>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Write-up category">
          {(["All", ...WRITE_UP_CATEGORIES] as const).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => {
                setCategory(cat);
                generate(cat);
              }}
              aria-pressed={category === cat}
              className={`border-2 px-3 py-2 text-sm font-semibold ${
                category === cat
                  ? "border-[var(--cyan)] bg-[var(--cyan)] text-[#062a33]"
                  : "border-[var(--border)] bg-black/40"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div key={`${currentText}-${spins}`} className="pop-in mt-6 min-h-24" role="status">
          <p className="text-xs font-bold uppercase tracking-wide text-[var(--cyan)]">
            {current.category}
          </p>
          <p className="mt-2 text-2xl font-bold leading-snug">{current.writeUp.top}</p>
          <p className="text-2xl font-bold leading-snug text-[var(--accent)]">
            {current.writeUp.bottom}
          </p>
        </div>

        <div className="mt-6 flex flex-wrap gap-3">
          <button type="button" onClick={() => generate()} className="pixel-btn bg-[var(--accent)] px-4 py-3 font-pixel text-[11px] text-[var(--accent-ink)]">
            SHUFFLE WRITE-UP
          </button>
          <button type="button" onClick={() => onUse(current.writeUp, "meme")} className="pixel-btn bg-[var(--cyan)] px-4 py-3 font-pixel text-[11px] text-[#062a33]">
            PUT IT ON A MEME
          </button>
          <button type="button" onClick={() => onUse(current.writeUp, "gif")} className="pixel-btn bg-[var(--pink)] px-4 py-3 font-pixel text-[11px] text-[#3b0a22]">
            PUT IT ON A GIF
          </button>
          <button type="button" onClick={() => void copy(currentText)} className="pixel-btn border-2 border-[var(--text)] px-4 py-3 font-pixel text-[11px]">
            {copied ? "COPIED" : "COPY WORDS"}
          </button>
          <button
            type="button"
            onClick={() =>
              setFavorites((prev) =>
                prev.some((fav) => writeUpText(fav) === currentText)
                  ? prev
                  : [current.writeUp, ...prev].slice(0, 8),
              )
            }
            className="pixel-btn border-2 border-[var(--border)] px-4 py-3 font-pixel text-[11px]"
          >
            KEEP THIS ONE
          </button>
        </div>
      </div>

      <div>
        <h3 className="font-pixel text-[11px] leading-relaxed">YOUR KEPT WRITE-UPS</h3>
        {favorites.length === 0 ? (
          <p className="mt-3 leading-relaxed text-[var(--dim)]">
            Shuffle the machine by mood, degen, whitelist grind, game, art or
            community, keep the lines that land, then drop one straight onto a
            meme or a GIF. Or skip the library and type your own words in
            either maker.
          </p>
        ) : (
          <ul className="mt-3 grid gap-2">
            {favorites.map((fav) => (
              <li key={writeUpText(fav)} className="flex items-center justify-between gap-3 bg-[var(--surface)] px-4 py-3">
                <span className="font-semibold">
                  {fav.top} <span className="text-[var(--accent)]">{fav.bottom}</span>
                </span>
                <span className="flex shrink-0 flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => onUse(fav, "meme")}
                    aria-label={`Put write-up on a meme: ${writeUpText(fav)}`}
                    className="border-2 border-[var(--border)] px-3 py-1 text-sm font-semibold"
                  >
                    Meme
                  </button>
                  <button
                    type="button"
                    onClick={() => onUse(fav, "gif")}
                    aria-label={`Put write-up on a GIF: ${writeUpText(fav)}`}
                    className="border-2 border-[var(--border)] px-3 py-1 text-sm font-semibold"
                  >
                    GIF
                  </button>
                  <button
                    type="button"
                    onClick={() => void copy(writeUpText(fav))}
                    aria-label={`Copy write-up: ${writeUpText(fav)}`}
                    className="border-2 border-[var(--border)] px-3 py-1 text-sm font-semibold"
                  >
                    Copy
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setFavorites((prev) =>
                        prev.filter((f) => writeUpText(f) !== writeUpText(fav)),
                      )
                    }
                    aria-label={`Remove write-up: ${writeUpText(fav)}`}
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
