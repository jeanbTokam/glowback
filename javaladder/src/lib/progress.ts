import "server-only";
import { and, eq, isNotNull, sql } from "drizzle-orm";
import { aiUsage, db, progress } from "@/db";

export async function solvedSet(userId: string) {
  const rows = await db
    .select({ slug: progress.problemSlug })
    .from(progress)
    .where(and(eq(progress.userId, userId), isNotNull(progress.solvedAt)));
  return new Set(rows.map((r) => r.slug));
}

export async function getProgress(userId: string, slug: string) {
  return db.query.progress.findFirst({ where: and(eq(progress.userId, userId), eq(progress.problemSlug, slug)) });
}

type ProgressUpdate = Partial<Pick<typeof progress.$inferInsert, "solvedAt" | "lastCode" | "bestScore" | "solutionViewed">> & {
  addAttempt?: boolean;
  addHint?: boolean;
};

export async function updateProgress(userId: string, slug: string, update: ProgressUpdate) {
  const { addAttempt, addHint, ...fields } = update;
  const now = new Date();
  await db
    .insert(progress)
    .values({ userId, problemSlug: slug, ...fields, attempts: addAttempt ? 1 : 0, hintsUsed: addHint ? 1 : 0, updatedAt: now })
    .onConflictDoUpdate({
      target: [progress.userId, progress.problemSlug],
      set: {
        ...fields,
        // Once solved, stay solved: keep the first solve time.
        ...(fields.solvedAt ? { solvedAt: sql`coalesce(${progress.solvedAt}, ${fields.solvedAt.getTime()})` } : {}),
        ...(fields.bestScore != null ? { bestScore: sql`max(coalesce(${progress.bestScore}, 0), ${fields.bestScore})` } : {}),
        ...(addAttempt ? { attempts: sql`${progress.attempts} + 1` } : {}),
        ...(addHint ? { hintsUsed: sql`${progress.hintsUsed} + 1` } : {}),
        updatedAt: now,
      },
    });
}

export const AI_DAILY_LIMIT = Number(process.env.AI_DAILY_LIMIT ?? 40);

/** Counts one Claude request. Returns false when the user is over today's limit. */
export async function takeAiCredit(userId: string) {
  const day = new Date().toISOString().slice(0, 10);
  const [row] = await db
    .insert(aiUsage)
    .values({ userId, day, count: 1 })
    .onConflictDoUpdate({ target: [aiUsage.userId, aiUsage.day], set: { count: sql`${aiUsage.count} + 1` } })
    .returning();
  return row.count <= AI_DAILY_LIMIT;
}

export async function aiUsedToday(userId: string) {
  const day = new Date().toISOString().slice(0, 10);
  const row = await db.query.aiUsage.findFirst({ where: and(eq(aiUsage.userId, userId), eq(aiUsage.day, day)) });
  return row?.count ?? 0;
}
