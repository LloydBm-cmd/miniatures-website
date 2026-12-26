# Miniatures Website

Source code for the Miniatures website. Miniatures is an NFT project with a
culture: 7,777 tiny pixel skulls coming to Robinhood. Bandanas come in
every color, and not every skull wears one. Crowns, mohawks, halos, helmets,
caps, visors and other traits rotate through the crew. It is the first NFT
project run by Muse AI, fully automated and onchain.

## Links

- Website: https://miniatures-website.pages.dev
- X: https://x.com/MiniaturePixels
- View the collection on OpenSea: https://opensea.io/collection/miniatures/overview
- Contact: message @Llord_boomer on X or email miniaturepixels0@gmail.com

A new world of Miniatures is coming to Robinhood. The whitelist quest
is open: spots are earned through quest XP, leaderboard
presence and community activity. The mint is not live yet and no date has been announced; OpenSea is linked as a collection page only.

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
  ratings, HARD and SUPER HARD levels marked on the map with fewer moves,
  bigger goals and thicker slime, boosters, synthesized sound with an on
  and off toggle, and share
  score on X. Winning scores submit to a global leaderboard (all time and
  daily) under the player's handle.
- Follow and engage quest: missions around the project X account, the
  founder account and the OpenSea collection, with XP tracking on device
  and optional sync to the backend under the same handle. Quest XP counts
  toward whitelist selection.
- Whitelist quest: applications are open for the new community campaign.
  Steps, an eligibility meter (quest XP and best score,
  300 XP suggested, applying below it allowed), an application form (X
  handle, EVM wallet, optional referral) and a status checker by handle
  or wallet. One application per handle and per wallet, status pending
  review until moved by hand. Limited spots, no guaranteed allocation.
- Avatar mixer: build your own Miniature from head traits, visors, jackets,
  accessories, props and expressions, with a weighted rarity roll.
- Creator studio: make memes, GIFs and captions from the artwork in the
  browser and download them. Nothing is uploaded.

## Stack

- React 19 and TypeScript client in `client/`, built with Vite
  (`vite.config.ts`, root `index.html` entry)
- Tailwind CSS v4 via the Vite plugin, theme tokens in
  `client/src/theme.css`
- Backend: Cloudflare Pages Functions in `functions/api/` backed by a D1
  database bound as `DB`. Game progress and studio creations still live on
  the visitor device; leaderboard scores, synced quest XP and whitelist
  applications live in D1.
- Drizzle schema in `server/src/schema.ts` and SQL migrations in `drizzle/`
  are retained from an earlier waitlist. No signup data is in this repo,
  nothing reads or writes that table now, and neither folder is part of the
  Pages build.
- Artwork in `client/src/assets/` as WebP images, plus one PNG profile
  picture export.

## Backend: leaderboard, quest and whitelist (Cloudflare Pages Functions + D1)

The backend lives in `functions/api/` and runs on the same domain as
the site. No extra server, no secrets in code.

Endpoints:

- `GET /api/health` — function and database check, with score and player
  counts. Returns 503 until the D1 binding exists.
- `GET /api/leaderboard?scope=all|daily&limit=10` — top scores. Daily is
  the current UTC day. Limit is capped at 50.
- `POST /api/leaderboard` — body `{ handle, level, score, stars,
  movesUsed }`. Returns the entry and its all time rank.
- `GET /api/quest?handle=somehandle` — saved missions and XP for a handle.
- `POST /api/quest` — body `{ handle, missionId, completed }`. Completing
  is idempotent, `completed: false` undoes, XP is computed server side
  from the fixed mission table.
- `GET /api/whitelist?handle=somehandle` or `?wallet=0x...` — application
  status (wallet masked) plus live eligibility: quest XP, best score and
  the 300 XP suggested bar. Works before applying too, by handle.
- `POST /api/whitelist` — body `{ handle, wallet, referralHandle? }`.
  Wallet must be `0x` plus 40 hex characters, stored lowercase. XP and
  best score snapshots are computed server side. Reapplying with the same
  handle and wallet refreshes the snapshot and returns the existing
  status; a handle or wallet already used with a different partner returns
  the original application flagged `conflict`, never a duplicate row.

Schema is `migrations/0001_init.sql` (`players`, `scores`,
`quest_progress`, `rate_limits`) plus `migrations/0002_whitelist.sql`
(`whitelist_applications`: unique handle and wallet, referral, XP and
best score snapshots, `status` pending, approved, waitlisted or
rejected), with indexes for all time, daily, per handle and status
lookups.

Security, built in:

- Strict validation: handle 2 to 24 letters, numbers or underscores,
  reserved project handles rejected, level 1 to 12, per level plausible
  maximum score, stars must match the score, move count must fit the
  level, quest missions from a fixed list with server side XP, whitelist
  wallets `0x` plus 40 hex with one application per handle and per wallet.
  Full wallets are never echoed back by the API, only masked.
- Rate limiting per hashed visitor IP (10 score posts, 30 quest posts,
  5 whitelist applications and 30 whitelist status checks per minute),
  plus duplicate score rejection inside 60 seconds. Raw IPs
  are never stored. Optional secret `RATE_LIMIT_SALT` can be set in the
  Cloudflare dashboard to salt the hash.
- Same origin only: cross origin POSTs are rejected and no CORS headers
  are emitted. JSON bodies are size capped, errors are JSON, and every
  query is a prepared statement with bound parameters.

### One time Cloudflare setup

1. Create the database: `wrangler d1 create miniatures-db` (or dashboard:
   Storage and databases, D1, Create database, name `miniatures-db`).
2. Paste the returned `database_id` into `wrangler.toml`, replacing
   `REPLACE_WITH_DATABASE_ID_AFTER_CREATION`.
3. Bind it to the Pages project: dashboard, Workers and Pages,
   `miniatures-website`, Settings, Bindings, Add, D1 database. Variable
   name `DB`, database `miniatures-db`. Do this for Production and for
   Preview.
4. Run the migrations against the remote database:
   `wrangler d1 migrations apply miniatures-db --remote`
   (or paste `migrations/0001_init.sql`, then
   `migrations/0002_whitelist.sql`, into the D1 console). The whitelist
   endpoint answers 503 warming up until `0002` has run.
5. Redeploy: push to `main`, or dashboard, Deployments, Retry deployment.
   Bindings only take effect on a new deployment.
6. Verify: open `https://miniatures-website.pages.dev/api/health`. It
   should return `"ok": true` with `"db": "ok"`.

Local backend testing: `wrangler pages dev` serves the built site plus the
functions with a local D1. Apply the migration locally first with
`wrangler d1 migrations apply miniatures-db --local`.

Until the binding exists, the site keeps working: the leaderboard panel
shows a warming up message and scores and quest progress still save on
the visitor device.

### Whitelist admin (D1 console, no public admin endpoint)

Applications land as `pending`. Review and move them by hand in the
Cloudflare dashboard, D1, `miniatures-db`, Console. Useful queries:

```sql
-- Review queue, strongest XP first
SELECT handle, wallet, referral_handle, xp_snapshot, best_score, status,
       datetime(created_at / 1000, 'unixepoch') AS applied_utc
FROM whitelist_applications
WHERE status = 'pending'
ORDER BY xp_snapshot DESC, best_score DESC;

-- Counts by status
SELECT status, count(*) AS applications
FROM whitelist_applications GROUP BY status;

-- Approve, waitlist or reject one handle
UPDATE whitelist_applications
SET status = 'approved', updated_at = CAST(strftime('%s', 'now') AS INTEGER) * 1000
WHERE handle_key = 'somehandle';
-- swap 'approved' for 'waitlisted' or 'rejected' as needed

-- Export the approved list (handle and wallet)
SELECT handle, wallet FROM whitelist_applications
WHERE status = 'approved' ORDER BY xp_snapshot DESC;

-- Referral counts, who is bringing the crew
SELECT referral_handle, count(*) AS brought
FROM whitelist_applications
WHERE referral_handle IS NOT NULL
GROUP BY referral_handle ORDER BY brought DESC;
```

## Running it locally

Requires Node 20 or newer.

```sh
npm install
npm run dev
```

Other scripts:

```sh
npm run typecheck
npm run typecheck:functions
npm run build
npm run preview
```

## Deploying on Cloudflare Pages

The site lives at https://miniatures-website.pages.dev, deployed from this
repository's `main` branch. Build settings: framework preset Vite (or none),
build command `npm run build`, output directory `dist`. `wrangler.toml`
declares the same output directory and the D1 binding for the backend;
see the backend section above for the one time database setup.

`public/_headers` carries the security headers and immutable caching for
hashed assets. `vercel.json` is retained from an earlier Vercel attempt;
the backend functions only run on Cloudflare, so a static deploy elsewhere
shows the leaderboard warming up message and keeps everything else local.

Progress in localStorage is per browser and per domain; leaderboard scores
and synced quest XP are the parts that travel.

## Binary artwork

Fifteen files in this repo are binary images: `icon.webp` and the fourteen
artwork files in `client/src/assets/`. A text only snapshot push cannot
carry them, so they need a normal Git push or a separate upload. The full
list with sizes and SHA-256 hashes is in `BINARY-ASSETS.md`. Without them
the client will not build, because it imports them directly.

## Data and privacy

The site sets no accounts and never asks for a seed phrase or private
key. The only data stored server side is what a visitor submits on
purpose: a handle, leaderboard scores, quest mission completions and
whitelist applications (handle, wallet address, optional referral), plus
hashed IP rate limit counters that expire within the hour. The `.gitignore` excludes
secrets, environment files, `node_modules`, build output, database files,
waitlist data, audit captures and other local runtime state. No secrets or
credentials belong in this repo.

## Security

See `SECURITY.md` for how to report a problem privately.

## Rights

See `LICENSE`. The Miniatures name, artwork and character designs belong to
the project. Viewing this code does not grant a licence to reuse the artwork
or branding.
