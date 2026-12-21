import { z } from "zod";
import { db, submissions } from "@/db";
import { getProblem } from "@/lib/problems";
import { judge, MAX_CODE_LENGTH } from "@/lib/judge";
import { completedStage, nextProblem, problemState } from "@/lib/ladder";
import { solvedSet, updateProgress } from "@/lib/progress";
import { getUserId } from "@/lib/session";

// Usually a few seconds. The very first run on a new deployment also installs the JDK
// into the base sandbox, which takes a minute or two.
export const maxDuration = 300;

const Body = z.object({
  slug: z.string(),
  code: z.string().max(MAX_CODE_LENGTH, "Your code is too long."),
  mode: z.enum(["run", "submit"]),
});

export async function POST(request: Request) {
  const userId = await getUserId();
  if (!userId) return Response.json({ error: "Please log in again." }, { status: 401 });

  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: parsed.error.issues[0]?.message ?? "Bad request" }, { status: 400 });
  const { slug, code, mode } = parsed.data;

  const problem = getProblem(slug);
  if (!problem) return Response.json({ error: "Unknown problem" }, { status: 404 });
  const before = await solvedSet(userId);
  if (problemState(slug, before) === "locked") {
    return Response.json({ error: "Solve the earlier problems to unlock this one." }, { status: 403 });
  }

  let result;
  try {
    result = await judge(problem, code, mode);
  } catch (error) {
    console.error("judge failed", error);
    return Response.json({ error: "The code runner is unavailable right now. Please try again in a minute." }, { status: 503 });
  }

  if (mode === "run") {
    await updateProgress(userId, slug, { lastCode: code });
    return Response.json({ result });
  }

  const accepted = result.status === "accepted";
  await db.insert(submissions).values({
    userId,
    problemSlug: slug,
    code,
    status: result.status,
    passed: result.passed,
    total: result.total,
    runtimeMs: result.runtimeMs,
  });
  await updateProgress(userId, slug, { lastCode: code, addAttempt: true, ...(accepted ? { solvedAt: new Date() } : {}) });

  if (!accepted) return Response.json({ result });
  const after = new Set(before).add(slug);
  const next = nextProblem(slug, after);
  return Response.json({
    result,
    next: next ? { slug: next.slug, title: next.title, difficulty: next.difficulty } : null,
    stage: completedStage(slug, before, after),
  });
}
