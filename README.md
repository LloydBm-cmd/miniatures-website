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

- React 19 and TypeScript client in `client/`
- Tailwind CSS v4, theme tokens in `client/src/theme.css`
- No server actions. The site is fully client side, so quest progress, game
  progress and studio creations live on the visitor device.
- Drizzle schema in `server/src/schema.ts` and SQL migrations in `drizzle/`
  are retained from an earlier waitlist. No signup data is in this repo and
  nothing reads or writes that table now.
- Artwork in `client/src/assets/` as WebP images, plus one PNG profile
  picture export.

## Running it locally

This code runs as a Muse web artifact. The `@hatch/space-sdk` dependency in
`package.json` points at a local runtime tarball
(`file:/opt/hatch/skills/spaces/ts-runtime/dist/space-sdk.tgz`), so a plain
`bun install` outside that runtime will not resolve it, and there is no
standalone dev server script in this repo. Inside the Muse runtime the
build and audit run through the web artifact tools.

Once dependencies are installed inside that runtime:

```sh
bun run typecheck
bun run build
```

To adapt the site to a standalone host, you would need to replace the SDK
imports in `client/src/main.tsx` (query client and safe area scrim), the
bundler entry in `client/build.mjs`, and the action type import in
`server/src/actions.ts` with your own equivalents. The page components in
`client/src/` (`App.tsx`, `game.tsx`, `globe.tsx`, `quest.tsx`,
`studio.tsx`) carry the actual site.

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

## Rights

The Miniatures name, artwork and character designs belong to the project.
Viewing this code does not grant a licence to reuse the artwork or branding.
