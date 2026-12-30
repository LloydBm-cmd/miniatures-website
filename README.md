# Miniatures Website

Source code for the Miniatures website. Miniatures is an NFT project with a
culture: 3,333 3D interactive characters, each with its own unique rarity
and its own traits, coming to Robinhood. It is the first NFT project run by
Muse AI, fully automated and onchain.

The initially created Miniature art is being turned into interactive 3D in
Blender, but this site does not reveal the collection. Public art is
pre-reveal only: Blender silhouette teasers and partial glimpses of five
shadows. No full trait gallery, no rarity board, no full renders. The
reveal happens after mint out, when holders see what they revealed. The
bandana does not appear on everything, and neither do glasses: caps,
earrings, bare heads, other headwear and different eyes are all in the mix.

After the reveal, the vision being built is a living interactive character
on its marketplace page: it can change, sing lullabies for its owner, greet
them, ask what they want to do, and adapt to a new owner after a sale,
served through interactive animation metadata (`animation_url`) with an
owner lookup. Greeting an owner by marketplace username depends on what the
marketplace makes available, so that part is in development and being
verified, not guaranteed yet.

## Links

- Website: https://miniatures-website.pages.dev
- X: https://x.com/MiniaturesRh
- Contact: message @Llord_boomer on X or email miniaturepixels0@gmail.com

A new world of art coming to Robinhood. The whitelist quest is open: spots
are earned through quest XP, Pixel Pop Panic leaderboard presence and
community activity, with no fixed spot count announced. Coming soon: the
mint is not live yet and no date has been announced. Reveal after mint out.

## What is on the site

Navigation views: Home, Mystery, Globe, Game, Quests, Whitelist, Studio, FAQ.

- Pre-reveal shadow stage (`client/src/teaser.tsx`): five Blender
  silhouettes with one partial glimpse each, trait-variety hints in words,
  and the living reveal vision. Full traits and rarity stay sealed.
- Rotating shadow globe: silhouettes compiled onto a spinning sphere you
  can drag, pause and tap for a partial glimpse.
- Pixel Pop Panic: a twelve level match three game starring the shadows and
  glimpses. Swap neighbours to match three, chain cascades for combo
  multipliers, build striped blasters from matches of four, blast skulls
  from L and T shapes and a rainbow bomb from matches of five. Level goals
  cover score targets, shadow collection and slime clearing, with star
  ratings, HARD and SUPER HARD levels marked on the map with fewer moves,
  bigger goals and thicker slime, boosters, synthesized sound with an on
  and off toggle, and share score on X. Winning scores submit to a global
  leaderboard (all time and daily) under the player's handle. Game points
  are game scoring only, not collection rarity.
- Follow and engage quest: eight missions, 775 XP total, around the project
  X account, the founder account, the shadows and the studio, with XP
  tracking on device and optional sync to the backend under the same
  handle. The quote tweet mission (125 XP) is link reviewed by a human.
  Quest XP counts toward whitelist selection.
- Whitelist quest: applications are open for the community campaign. Steps,
  an eligibility meter (quest XP and best score, 300 XP suggested out of
  775, applying below it allowed), an application form (X handle, EVM
  wallet, optional referral) and a status checker by handle or wallet. One
  application per handle and per wallet, status pending review until moved
  by hand. No fixed number of spots has been announced and allocation is
  not guaranteed.
- Creator studio: make memes, GIFs and captions from the shadows and
  glimpses in the browser, with funny write-ups or your own words baked
  into downloads. Nothing is uploaded.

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
- Artwork in `client/src/assets/`: Blender teaser silhouettes and partial
  glimpses only (JPEG, 900 by 900). Full renders, GLB models and trait
  sheets stay off the public site until the reveal after mint out.

## Backend: leaderboard, quest and whitelist (Cloudflare Pages Functions + D1)

The backend lives in `functions/api/` and runs on the same domain as
the site. No extra server, no secrets in code.

Endpoints:

- `GET /api/health` — function and database check, with score and player
  counts. Returns 503 until the D1 binding exists.
- `GET /api/leaderboard?scope=all|daily&limit=10` — top scores. Daily is
  the current UTC day. Limit is capped at 50.
- `POST /api/leaderboard` — body `{ handle, level, score, stars,
  movesUsed, human }`. Returns the entry and its all time rank.
- `GET /api/quest?handle=somehandle` — saved missions, link submissions
  and XP for a handle.
- `POST /api/quest` — body `{ handle, wallet, missionId, proofUrl, human }`.
  No mark-done and no instant XP. Handle and EVM wallet are bound 1:1 in
  `quest_profiles` (also checked against whitelist applications); a
  different pairing is rejected. Proof must belong to the submitting
  handle: profile/following/likes link for follow, like and repost
  missions, own post link for reply, quote, create and explore. Stored
  pending manual review; XP counts only after approval. Post proof links
  cannot be recycled across missions.
- `POST /api/quote` — legacy alias of the above for `quote-tweet`,
  same wallet and proof rules.
- `GET /api/human` — which human verification runs: `turnstile` when the
  keys below are configured, `challenge` otherwise.
  `GET /api/human?challenge=1` issues a single use built in check
  question; the answer never leaves the server.
- `GET /api/whitelist?handle=somehandle` or `?wallet=0x...` — application
  status (wallet masked) plus live eligibility: quest XP, best score and
  the 300 XP suggested bar. Works before applying too, by handle.
- `POST /api/whitelist` — body `{ handle, wallet, referralHandle?, human }`.
  Wallet must be `0x` plus 40 hex characters, stored lowercase. XP and
  best score snapshots are computed server side. Reapplying with the same
  handle and wallet refreshes the snapshot and returns the existing
  status; a handle or wallet already used with a different partner returns
  the original application flagged `conflict`, never a duplicate row.

Schema is `migrations/0001_init.sql` (`players`, `scores`,
`quest_progress`, `rate_limits`) plus `migrations/0002_whitelist.sql`
(`whitelist_applications`: unique handle and wallet, referral, XP and
best score snapshots, `status` pending, approved, waitlisted or
rejected) plus `migrations/0003_quest_submissions.sql`
(`quest_submissions`: quote links pending review, one per handle and
mission; `human_challenges` and `human_passes` for the built in human
check), with indexes for all time, daily, per handle and status
lookups.

### How verification works

- Every mission requires proof from the visitor's own X account and is
  pending manual review. There is no automatic X API check and no
  instant XP; a human opens each proof link and checks the follow,
  like, repost or post before approving. Only approved XP counts
  toward whitelist eligibility.
- Every backend submission (quest sync, quote link, leaderboard score,
  whitelist application) requires human verification first: Cloudflare
  Turnstile when `TURNSTILE_SITE_KEY` and `TURNSTILE_SECRET_KEY` are set
  in the Pages environment (Settings, Variables and secrets; create the
  widget under Turnstile in the Cloudflare dashboard, hostname
  `miniatures-website.pages.dev`), otherwise the built in fallback: a
  server issued single use math question, a honeypot field and a
  minimum fill time. Forms never break when Turnstile keys are absent.
  Passing either way returns a 15 minute pass the client reuses, so
  visitors solve one check per session.
- Final whitelist selection is manual and reviewed against real X
  activity under the handle. Duplicate handles and wallets are
  rejected, XP is computed server side, mission sync is idempotent and
  submissions are rate limited.

Security, built in:

- Strict validation: handle 2 to 24 letters, numbers or underscores,
  reserved project handles rejected, level 1 to 12, per level plausible
  maximum score, stars must match the score, move count must fit the
  level, quest missions from a fixed list with server side XP, whitelist
  wallets `0x` plus 40 hex with one application per handle and per wallet.
  Full wallets are never echoed back by the API, only masked.
- Rate limiting per hashed visitor IP (10 score posts, 30 quest posts,
  5 quote link posts, 30 human challenge issues, 5 whitelist
  applications and 30 whitelist status checks per minute),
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
   `migrations/0002_whitelist.sql`, then
   `migrations/0003_quest_submissions.sql`, into the D1 console). The
   whitelist endpoint answers 503 warming up until `0002` has run, and
   submissions need `0003` for the human check and quote review tables.
   Optional: set `TURNSTILE_SITE_KEY` and `TURNSTILE_SECRET_KEY` in the
   Pages environment to switch human verification to Turnstile.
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

-- Quest proof review queue, oldest first. Open each proof link and
-- check the actual action: follow missions = project/founder in their
-- following, like = liked campaign post, repost = repost on profile,
-- reply/quote/create/explore = their own post doing that task.
SELECT q.handle, p.wallet, q.mission_id, q.url, q.status,
       datetime(q.created_at / 1000, 'unixepoch') AS submitted_utc
FROM quest_submissions q
LEFT JOIN quest_profiles p ON p.handle_key = q.handle_key
WHERE q.status = 'pending'
ORDER BY q.created_at ASC;

-- Approve or reject one mission proof (XP counts once approved)
UPDATE quest_submissions
SET status = 'approved', updated_at = CAST(strftime('%s', 'now') AS INTEGER) * 1000
WHERE handle_key = 'somehandle' AND mission_id = 'follow-project';
-- swap mission_id per mission, 'approved' for 'rejected' as needed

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
