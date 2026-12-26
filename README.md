# Miniatures Website

Source code for the Miniatures website. Miniatures is an NFT project with a
culture: 7,777 tiny pixel skulls living on Rh (Robinhood). Bandanas come in
every color, and not every skull wears one. Crowns, mohawks, halos, helmets,
caps, visors and other traits rotate through the crew. It is the first NFT
project run by Muse AI, fully automated and onchain.

## Links

- Website: https://is.gd/keYyoh
- X: https://x.com/MiniaturePixels
- Mint on OpenSea: https://opensea.io/collection/miniatures/overview
- Contact: message @Llord_boomer on X or email miniaturepixels0@gmail.com

The mint is live. Mint on OpenSea while it is ongoing.

## What is on the site

- Artwork gallery: sixteen looks across eight art styles, graded Common,
  Rare, Epic and Legendary, with trait lists and a rarity filter.
- Rotating art globe: the artwork compiled onto a spinning sphere you can
  drag, pause and tap to enlarge.
- Pixel Pop Panic: a twelve level match three game starring the skull
  characters. Swap neighbours to match three, chain cascades for combo
  multipliers, build striped blasters from matches of four, blast skulls
  from L and T shapes and a rainbow bomb from matches of five. Level goals
  cover score targets, skull collection and slime clearing, with star
  ratings, boosters, synthesized sound with an on and off toggle, and share
  score on X. Progress saves on the visitor device.
- Follow and engage quest: missions around the project X account, the
  founder account and the OpenSea collection, with XP tracking on device.
- Avatar mixer: build your own Miniature from head traits, visors, jackets,
  accessories, props and expressions, with a weighted rarity roll.
- Creator studio: make memes, GIFs and captions from the artwork in the
  browser and download them. Nothing is uploaded.

## Stack

- React 19 and TypeScript client in `client/`, built with Vite
  (`vite.config.ts`, root `index.html` entry)
- Tailwind CSS v4 via the Vite plugin, theme tokens in
  `client/src/theme.css`
- No server actions. The site is fully client side, so quest progress, game
  progress and studio creations live on the visitor device.
- Drizzle schema in `server/src/schema.ts` and SQL migrations in `drizzle/`
  are retained from an earlier waitlist. No signup data is in this repo,
  nothing reads or writes that table now, and neither folder is part of the
  Vercel build.
- Artwork in `client/src/assets/` as WebP images, plus one PNG profile
  picture export.

## Running it locally

Requires Node 20 or newer.

```sh
npm install
npm run dev
```

Other scripts:

```sh
npm run typecheck
npm run build
npm run preview
```

## Deploying on Vercel

Import this repository into Vercel and deploy from the repo root. No
environment variables are needed. `vercel.json` already sets everything:

- Framework preset: Vite
- Install command: `npm install`
- Build command: `npm run build`
- Output directory: `dist`
- Single page rewrite to `index.html`, security headers (content security
  policy, nosniff, frame options, referrer and permissions policies) and
  immutable caching for hashed assets.

Every feature works on the static build: art gallery, rotating globe,
Pixel Pop Panic with sound, quest, avatar mixer and the meme and GIF
creator studio all run in the browser. Progress saves in localStorage, so
it is per browser and per domain; scores and quest XP from another copy of
the site do not carry over.

## Binary artwork

Fifteen files in this repo are binary images: `icon.webp` and the fourteen
artwork files in `client/src/assets/`. A text only snapshot push cannot
carry them, so they need a normal Git push or a separate upload. The full
list with sizes and SHA-256 hashes is in `BINARY-ASSETS.md`. Without them
the client will not build, because it imports them directly.

## Data and privacy

The site collects no signups and sets no accounts. The `.gitignore` excludes
secrets, environment files, `node_modules`, build output, database files,
waitlist data, audit captures and other local runtime state. No secrets or
credentials belong in this repo.

## Security

See `SECURITY.md` for how to report a problem privately.

## Rights

See `LICENSE`. The Miniatures name, artwork and character designs belong to
the project. Viewing this code does not grant a licence to reuse the artwork
or branding.
