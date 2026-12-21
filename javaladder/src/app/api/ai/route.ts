import { z } from "zod";
import {
  AiError,
  aiConfigured,
  assessCode,
  fixCode,
  getHint,
  offlineHint,
  offlineSolution,
  writeSolution,
} from "@/lib/ai";
import type { JudgeResult } from "@/lib/judge";
import { MAX_CODE_LENGTH } from "@/lib/judge";
import { problemState } from "@/lib/ladder";
import { getProblem } from "@/lib/problems";
import { AI_DAILY_LIMIT, solvedSet, takeAiCredit, updateProgress } from "@/lib/progress";
import { getUserId } from "@/lib/session";

export const maxDuration = 120;

const TestResult = z.object({
  index: z.number(),
  hidden: z.boolean(),
  input: z.string().max(500),
  pass: z.boolean(),
  expected: z.string().max(1000).optional(),
  actual: z.string().max(1000).optional(),
  error: z.string().max(2000).nullable().optional(),
  stdout: z.string().max(3000).optional(),
  ms: z.number().optional(),
  skipped: z.boolean().optional(),
});

const LastRun = z.object({
  mode: z.enum(["run", "submit"]),
  status: z.enum(["accepted", "wrong_answer", "compile_error", "runtime_error", "time_limit"]),
  passed: z.number(),
  total: z.number(),
  runtimeMs: z.number(),
  compileOutput: z.string().max(10000).optional(),
  tests: z.array(TestResult).max(50),
  stderr: z.string().max(5000).optional(),
});

const Body = z.object({
  slug: z.string(),
  action: z.enum(["hint", "assess", "fix", "solution"]),
  code: z.string().max(MAX_CODE_LENGTH, "Your code is too long."),
  level: z.number().int().min(1).max(3).optional(),
  last: LastRun.nullable().optional(),
});

export async function POST(request: Request) {
  const userId = await getUserId();
  if (!userId) return Response.json({ error: "Please log in again." }, { status: 401 });

  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: parsed.error.issues[0]?.message ?? "Bad request" }, { status: 400 });
  const { slug, action, code, level = 1 } = parsed.data;
  const last = (parsed.data.last ?? null) as JudgeResult | null;

  const problem = getProblem(slug);
  if (!problem) return Response.json({ error: "Unknown problem" }, { status: 404 });
  if (problemState(slug, await solvedSet(userId)) === "locked") {
    return Response.json({ error: "Solve the earlier problems to unlock this one." }, { status: 403 });
  }

  if (action === "hint") await updateProgress(userId, slug, { addHint: true });
  if (action === "solution") await updateProgress(userId, slug, { solutionViewed: true });

  if (!aiConfigured()) {
    if (action === "hint") return Response.json({ action, offline: true, data: offlineHint(problem, level) });
    if (action === "solution") return Response.json({ action, offline: true, data: offlineSolution(problem) });
    return Response.json(
      { error: "Claude isn't connected yet. Add ANTHROPIC_API_KEY to the app's environment to turn on assessments and fixes." },
      { status: 503 },
    );
  }

  if (!(await takeAiCredit(userId))) {
    return Response.json({ error: `You've used today's ${AI_DAILY_LIMIT} Claude requests. They reset at midnight UTC.` }, { status: 429 });
  }

  try {
    if (action === "hint") return Response.json({ action, data: await getHint(problem, code, level, last) });
    if (action === "fix") return Response.json({ action, data: await fixCode(problem, code, last) });
    if (action === "solution") return Response.json({ action, data: await writeSolution(problem) });
    const data = await assessCode(problem, code, last);
    await updateProgress(userId, slug, { bestScore: Math.max(0, Math.min(100, Math.round(data.score))) });
    return Response.json({ action, data });
  } catch (error) {
    if (error instanceof AiError) return Response.json({ error: error.message }, { status: 502 });
    console.error("Claude request failed", error);
    return Response.json({ error: "Claude couldn't answer right now. Please try again." }, { status: 502 });
  }
}
