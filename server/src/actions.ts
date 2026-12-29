import { defineAction, z, type ActionsModule, type Ctx } from "@hatch/space-sdk";
import { and, asc, desc, eq, gt, or, sql } from "drizzle-orm";
import * as schema from "./schema";

// Leaderboard and quest backend for the Muse copy of the site. The public
// Cloudflare site runs the same rules in functions/api/ against D1; keep the
// validation constants below in sync with that copy.

const HANDLE_PATTERN = /^@?[A-Za-z0-9_]{2,24}$/;
const RESERVED_HANDLES = new Set([
  "miniaturepixels",
  "llord_boomer",
  "museai",
  "admin",
  "official",
  "miniatures",
]);

// Per level: score target, moves on the board, plausible maximum score.
// The maximum is generous for cascades and rainbow bombs, and still far
// below anything a script would post to top the board.
const LEVELS: { target: number; moves: number; maxScore: number }[] = [
  { target: 1000, moves: 16, maxScore: 8000 },
  { target: 1500, moves: 16, maxScore: 9000 },
  { target: 2400, moves: 20, maxScore: 12000 },
  { target: 2000, moves: 18, maxScore: 11000 },
  { target: 2400, moves: 20, maxScore: 12000 },
  { target: 2200, moves: 18, maxScore: 11000 },
  { target: 2400, moves: 20, maxScore: 12000 },
  { target: 2400, moves: 20, maxScore: 12000 },
  { target: 3600, moves: 18, maxScore: 14000 },
  { target: 2400, moves: 20, maxScore: 12000 },
  { target: 2600, moves: 22, maxScore: 13000 },
  { target: 2600, moves: 22, maxScore: 13000 },
];

// Fixed quest missions, matching client/src/quest.tsx. XP is computed here,
// never trusted from the client.
const QUEST_XP: Record<string, number> = {
  "follow-project": 100,
  "follow-founder": 100,
  "like-pinned": 50,
  "repost-pinned": 75,
  reply: 75,
  create: 150,
  "explore-art": 100,
};
const QUEST_TOTAL_XP = Object.values(QUEST_XP).reduce((sum, xp) => sum + xp, 0);

// Whitelist campaign. Suggested XP is a guide shown in the UI, not a gate:
// applications below it are accepted and selection weighs XP, leaderboard
// score and community activity. Keep in sync with the Cloudflare copy.
const WL_SUGGESTED_XP = 300;
const WALLET_PATTERN = /^0x[0-9a-fA-F]{40}$/;

const handleSchema = z
  .string()
  .trim()
  .min(2)
  .max(25)
  .regex(HANDLE_PATTERN, "Use 2 to 24 letters, numbers or underscores.");

function cleanHandle(raw: string): { handle: string; handleKey: string } {
  const handle = raw.trim().replace(/^@/, "");
  const handleKey = handle.toLowerCase();
  if (RESERVED_HANDLES.has(handleKey)) {
    throw new Error("That handle is reserved for the project. Use your own.");
  }
  return { handle, handleKey };
}

function utcDay(now: number): string {
  return new Date(now).toISOString().slice(0, 10);
}

async function ensurePlayer(
  ctx: Ctx,
  handle: string,
  handleKey: string,
  now: number,
) {
  const db = ctx.db<typeof schema>();
  await db
    .insert(schema.players)
    .values({ handleKey, handle, createdAt: now, updatedAt: now })
    .onConflictDoUpdate({
      target: schema.players.handleKey,
      set: { handle, updatedAt: now },
    });
}

// Fixed window rate limit keyed by handle. The Cloudflare copy keys by a
// hash of the visitor IP instead; the limits are the same.
async function rateLimit(
  ctx: Ctx,
  handleKey: string,
  bucket: string,
  limit: number,
  now: number,
) {
  const db = ctx.db<typeof schema>();
  const windowStart = Math.floor(now / 60000) * 60000;
  const rows = await db
    .insert(schema.rateLimits)
    .values({ bucketKey: handleKey, bucket, windowStart, count: 1 })
    .onConflictDoUpdate({
      target: [
        schema.rateLimits.bucketKey,
        schema.rateLimits.bucket,
        schema.rateLimits.windowStart,
      ],
      set: { count: sql`${schema.rateLimits.count} + 1` },
    })
    .returning({ count: schema.rateLimits.count });
  const count = rows[0]?.count ?? 1;
  if (count > limit) {
    throw new Error("Slow down a touch. Too many submissions in a minute.");
  }
}

const entrySchema = z.object({
  rank: z.number(),
  handle: z.string(),
  score: z.number(),
  level: z.number(),
  stars: z.number(),
  createdAt: z.number(),
});

const leaderboardResponse = z.object({
  scope: z.enum(["all", "daily"]),
  entries: z.array(entrySchema),
});

const questResponse = z.object({
  handle: z.string(),
  missions: z.record(z.string(), z.boolean()),
  xp: z.number(),
  totalXp: z.number(),
});

const whitelistApplicationSchema = z.object({
  handle: z.string(),
  walletMasked: z.string(),
  referralHandle: z.string().nullable(),
  xpSnapshot: z.number(),
  bestScore: z.number(),
  status: z.enum(["pending", "approved", "rejected", "waitlisted"]),
  createdAt: z.number(),
  updatedAt: z.number(),
});

const whitelistEligibilitySchema = z.object({
  handle: z.string(),
  xp: z.number(),
  totalXp: z.number(),
  bestScore: z.number(),
  suggestedXp: z.number(),
  meetsSuggested: z.boolean(),
});

const whitelistStatusResponse = z.object({
  ok: z.literal(true),
  found: z.boolean(),
  application: whitelistApplicationSchema.nullable(),
  eligibility: whitelistEligibilitySchema,
});

const applyWhitelistResponse = whitelistStatusResponse.extend({
  alreadyApplied: z.boolean(),
  conflict: z.enum(["handle", "wallet"]).nullable(),
});

type WhitelistRow = typeof schema.whitelistApplications.$inferSelect;

function maskWallet(wallet: string): string {
  return `${wallet.slice(0, 6)}…${wallet.slice(-4)}`;
}

function publicApplication(row: WhitelistRow): z.infer<typeof whitelistApplicationSchema> {
  return {
    handle: row.handle,
    walletMasked: maskWallet(row.wallet),
    referralHandle: row.referralHandle,
    xpSnapshot: row.xpSnapshot,
    bestScore: row.bestScore,
    status: row.status,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

async function eligibilityFor(
  ctx: Ctx,
  handle: string,
  handleKey: string,
): Promise<z.infer<typeof whitelistEligibilitySchema>> {
  const db = ctx.db<typeof schema>();
  const quest = await questState(ctx, handle, handleKey);
  const best = await db
    .select({ best: sql<number>`coalesce(max(${schema.scores.score}), 0)` })
    .from(schema.scores)
    .where(eq(schema.scores.handleKey, handleKey));
  return {
    handle,
    xp: quest.xp,
    totalXp: QUEST_TOTAL_XP,
    bestScore: best[0]?.best ?? 0,
    suggestedXp: WL_SUGGESTED_XP,
    meetsSuggested: quest.xp >= WL_SUGGESTED_XP,
  };
}

function cleanWallet(raw: string): string {
  const wallet = raw.trim();
  if (!WALLET_PATTERN.test(wallet)) {
    throw new Error(
      "Use a full EVM wallet address: 0x followed by 40 hex characters.",
    );
  }
  return wallet.toLowerCase();
}

async function questState(
  ctx: Ctx,
  handle: string,
  handleKey: string,
): Promise<z.infer<typeof questResponse>> {
  const db = ctx.db<typeof schema>();
  const rows = await db
    .select()
    .from(schema.questProgress)
    .where(eq(schema.questProgress.handleKey, handleKey));
  const missions: Record<string, boolean> = {};
  let xp = 0;
  for (const missionId of Object.keys(QUEST_XP)) missions[missionId] = false;
  for (const row of rows) {
    if (row.missionId in QUEST_XP) {
      missions[row.missionId] = true;
      xp += QUEST_XP[row.missionId] ?? 0;
    }
  }
  return { handle, missions, xp, totalXp: QUEST_TOTAL_XP };
}

export const Actions = {
  leaderboard: defineAction({
    description: "List the top Pixel Pop Panic scores, all time or today (UTC).",
    request: z.object({
      scope: z.enum(["all", "daily"]).default("all"),
      limit: z.number().int().min(1).max(50).default(10),
    }),
    response: leaderboardResponse,
    handler: async (ctx, args): Promise<z.infer<typeof leaderboardResponse>> => {
      const db = ctx.db<typeof schema>();
      const base = db.select().from(schema.scores);
      const rows =
        args.scope === "daily"
          ? await base
              .where(eq(schema.scores.day, utcDay(Date.now())))
              .orderBy(desc(schema.scores.score), asc(schema.scores.createdAt))
              .limit(args.limit)
          : await base
              .orderBy(desc(schema.scores.score), asc(schema.scores.createdAt))
              .limit(args.limit);
      return {
        scope: args.scope,
        entries: rows.map((row, i) => ({
          rank: i + 1,
          handle: row.handle,
          score: row.score,
          level: row.level,
          stars: row.stars,
          createdAt: row.createdAt,
        })),
      };
    },
  }),

  submitScore: defineAction({
    description: "Submit a Pixel Pop Panic winning score to the leaderboard under a handle.",
    request: z.object({
      handle: handleSchema,
      level: z.number().int().min(1).max(12),
      score: z.number().int().min(0).max(25000),
      stars: z.number().int().min(0).max(3),
      movesUsed: z.number().int().min(1).max(60),
    }),
    response: z.object({
      ok: z.literal(true),
      rank: z.number(),
      entry: entrySchema,
    }),
    handler: async (ctx, args) => {
      const { handle, handleKey } = cleanHandle(args.handle);
      const level = LEVELS[args.level - 1];
      if (!level) throw new Error("That level does not exist.");
      if (args.score > level.maxScore) {
        throw new Error(
          `That score is beyond what level ${args.level} can produce. Nice try though.`,
        );
      }
      if (args.movesUsed > level.moves + 15) {
        throw new Error("That move count does not fit this level.");
      }
      const earnedStars =
        args.score >= level.target * 1.7
          ? 3
          : args.score >= level.target * 1.35
            ? 2
            : args.score >= level.target
              ? 1
              : 0;
      if (args.stars > Math.max(1, earnedStars)) {
        throw new Error("Those stars do not match that score.");
      }

      const now = Date.now();
      await rateLimit(ctx, handleKey, "leaderboard-post", 10, now);

      const db = ctx.db<typeof schema>();
      // Reject the same score replayed in quick succession.
      const duplicate = await db
        .select({ id: schema.scores.id })
        .from(schema.scores)
        .where(
          and(
            eq(schema.scores.handleKey, handleKey),
            eq(schema.scores.level, args.level),
            eq(schema.scores.score, args.score),
            gt(schema.scores.createdAt, now - 60000),
          ),
        )
        .limit(1);
      if (duplicate.length > 0) {
        throw new Error("That exact score just went in. Play another level.");
      }

      await ensurePlayer(ctx, handle, handleKey, now);
      const inserted = await db
        .insert(schema.scores)
        .values({
          handleKey,
          handle,
          level: args.level,
          score: args.score,
          stars: args.stars,
          movesUsed: args.movesUsed,
          day: utcDay(now),
          createdAt: now,
        })
        .returning({ id: schema.scores.id });

      const ahead = await db
        .select({ count: sql<number>`count(*)` })
        .from(schema.scores)
        .where(
          sql`${schema.scores.score} > ${args.score} OR (${schema.scores.score} = ${args.score} AND ${schema.scores.createdAt} < ${now})`,
        );
      const rank = (ahead[0]?.count ?? 0) + 1;
      void inserted;
      ctx.invalidateQueries();
      return {
        ok: true as const,
        rank,
        entry: {
          rank,
          handle,
          score: args.score,
          level: args.level,
          stars: args.stars,
          createdAt: now,
        },
      };
    },
  }),

  questProgress: defineAction({
    description: "Read saved quest missions and XP for a handle.",
    request: z.object({ handle: handleSchema }),
    response: questResponse,
    handler: async (ctx, args) => {
      const { handle, handleKey } = cleanHandle(args.handle);
      return questState(ctx, handle, handleKey);
    },
  }),

  setQuestMission: defineAction({
    description: "Mark a quest mission complete or incomplete for a handle. Idempotent; XP is computed server side.",
    request: z.object({
      handle: handleSchema,
      missionId: z.string().min(1).max(40),
      completed: z.boolean().default(true),
    }),
    response: questResponse,
    handler: async (ctx, args) => {
      const { handle, handleKey } = cleanHandle(args.handle);
      const xp = QUEST_XP[args.missionId];
      if (xp === undefined) throw new Error("That mission does not exist.");
      const now = Date.now();
      await rateLimit(ctx, handleKey, "quest-post", 30, now);
      await ensurePlayer(ctx, handle, handleKey, now);
      const db = ctx.db<typeof schema>();
      if (args.completed) {
        await db
          .insert(schema.questProgress)
          .values({ handleKey, missionId: args.missionId, xp, completedAt: now })
          .onConflictDoNothing();
      } else {
        await db
          .delete(schema.questProgress)
          .where(
            and(
              eq(schema.questProgress.handleKey, handleKey),
              eq(schema.questProgress.missionId, args.missionId),
            ),
          );
      }
      ctx.invalidateQueries();
      return questState(ctx, handle, handleKey);
    },
  }),

  whitelistStatus: defineAction({
    description:
      "Check a whitelist application by X handle or wallet, with quest XP and best score eligibility.",
    request: z.object({
      handle: handleSchema.optional(),
      wallet: z.string().trim().max(42).optional(),
    }),
    response: whitelistStatusResponse,
    handler: async (ctx, args): Promise<z.infer<typeof whitelistStatusResponse>> => {
      if (!args.handle && !args.wallet) {
        throw new Error("Enter a handle or a wallet address.");
      }
      const db = ctx.db<typeof schema>();
      let row: WhitelistRow | undefined;
      let handle = "";
      let handleKey = "";
      if (args.handle) {
        ({ handle, handleKey } = cleanHandle(args.handle));
        const rows = await db
          .select()
          .from(schema.whitelistApplications)
          .where(eq(schema.whitelistApplications.handleKey, handleKey))
          .limit(1);
        row = rows[0];
      } else if (args.wallet) {
        const wallet = cleanWallet(args.wallet);
        const rows = await db
          .select()
          .from(schema.whitelistApplications)
          .where(eq(schema.whitelistApplications.wallet, wallet))
          .limit(1);
        row = rows[0];
        if (row) {
          handle = row.handle;
          handleKey = row.handleKey;
        }
      }
      const eligibility = handleKey
        ? await eligibilityFor(ctx, handle, handleKey)
        : {
            handle: "",
            xp: 0,
            totalXp: QUEST_TOTAL_XP,
            bestScore: 0,
            suggestedXp: WL_SUGGESTED_XP,
            meetsSuggested: false,
          };
      return {
        ok: true as const,
        found: !!row,
        application: row ? publicApplication(row) : null,
        eligibility,
      };
    },
  }),

  applyWhitelist: defineAction({
    description:
      "Apply for a Miniatures whitelist spot with an X handle and wallet. One application per handle and per wallet; duplicates return the existing status.",
    request: z.object({
      handle: handleSchema,
      wallet: z.string().trim().min(42).max(42),
      referralHandle: handleSchema.optional(),
    }),
    response: applyWhitelistResponse,
    handler: async (ctx, args): Promise<z.infer<typeof applyWhitelistResponse>> => {
      const { handle, handleKey } = cleanHandle(args.handle);
      const wallet = cleanWallet(args.wallet);
      let referralHandle: string | null = null;
      if (args.referralHandle) {
        // Referrals may name the project accounts, so pattern only, no
        // reserved check. Self referral is rejected.
        const referral = args.referralHandle.trim().replace(/^@/, "");
        if (!HANDLE_PATTERN.test(referral)) {
          throw new Error("Referral handle: use 2 to 24 letters, numbers or underscores.");
        }
        if (referral.toLowerCase() === handleKey) {
          throw new Error("Your referral cannot be yourself. Bring a friend instead.");
        }
        referralHandle = referral;
      }

      const now = Date.now();
      await rateLimit(ctx, handleKey, "whitelist-post", 5, now);
      await ensurePlayer(ctx, handle, handleKey, now);
      const eligibility = await eligibilityFor(ctx, handle, handleKey);

      const db = ctx.db<typeof schema>();
      const existing = await db
        .select()
        .from(schema.whitelistApplications)
        .where(
          or(
            eq(schema.whitelistApplications.handleKey, handleKey),
            eq(schema.whitelistApplications.wallet, wallet),
          ),
        )
        .limit(2);
      const byHandle = existing.find((row) => row.handleKey === handleKey);
      const byWallet = existing.find((row) => row.wallet === wallet);

      if (byHandle && byWallet && byHandle.id === byWallet.id) {
        // Same person applying again: refresh the snapshot, keep status.
        const updated = await db
          .update(schema.whitelistApplications)
          .set({
            handle,
            referralHandle: referralHandle ?? byHandle.referralHandle,
            xpSnapshot: eligibility.xp,
            bestScore: eligibility.bestScore,
            updatedAt: now,
          })
          .where(eq(schema.whitelistApplications.id, byHandle.id))
          .returning();
        ctx.invalidateQueries();
        return {
          ok: true as const,
          found: true,
          alreadyApplied: true,
          conflict: null,
          application: publicApplication(updated[0] ?? byHandle),
          eligibility,
        };
      }
      if (byHandle || byWallet) {
        const row = (byHandle ?? byWallet) as WhitelistRow;
        return {
          ok: true as const,
          found: true,
          alreadyApplied: true,
          conflict: byHandle ? ("handle" as const) : ("wallet" as const),
          application: publicApplication(row),
          eligibility,
        };
      }

      const inserted = await db
        .insert(schema.whitelistApplications)
        .values({
          handleKey,
          handle,
          wallet,
          referralHandle,
          xpSnapshot: eligibility.xp,
          bestScore: eligibility.bestScore,
          status: "pending",
          createdAt: now,
          updatedAt: now,
        })
        .returning();
      const row = inserted[0];
      if (!row) throw new Error("Application did not save. Try again in a bit.");
      ctx.invalidateQueries();
      return {
        ok: true as const,
        found: true,
        alreadyApplied: false,
        conflict: null,
        application: publicApplication(row),
        eligibility,
      };
    },
  }),
} satisfies ActionsModule;
