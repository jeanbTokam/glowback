import { PROBLEMS, STAGES, type Difficulty, type Problem } from "./problems";

/**
 * The unlock rules. Stage 1 is open from the start. Inside a stage, each problem opens
 * once the one before it is solved, and a stage opens once every problem in the
 * previous stage is solved.
 */

export type ProblemState = "locked" | "open" | "solved";

export type LadderEntry = { problem: Problem; state: ProblemState };
export type LadderStage = { difficulty: Difficulty; title: string; blurb: string; unlocked: boolean; complete: boolean; entries: LadderEntry[] };

export function buildLadder(solved: Set<string>): LadderStage[] {
  let previousComplete = true;
  return STAGES.map((stage) => {
    const problems = PROBLEMS.filter((p) => p.difficulty === stage.difficulty);
    const unlocked = previousComplete;
    let previousSolved = true;
    const entries = problems.map((problem) => {
      const state: ProblemState = solved.has(problem.slug) ? "solved" : unlocked && previousSolved ? "open" : "locked";
      previousSolved = solved.has(problem.slug);
      return { problem, state };
    });
    const complete = problems.every((p) => solved.has(p.slug));
    previousComplete = unlocked && complete;
    return { ...stage, unlocked, complete, entries };
  });
}

export function problemState(slug: string, solved: Set<string>): ProblemState {
  for (const stage of buildLadder(solved)) {
    const entry = stage.entries.find((e) => e.problem.slug === slug);
    if (entry) return entry.state;
  }
  return "locked";
}

/** The next problem to work on after `slug`, once it is solved. */
export function nextProblem(slug: string, solved: Set<string>): Problem | null {
  const ladder = buildLadder(solved).flatMap((s) => s.entries);
  const at = ladder.findIndex((e) => e.problem.slug === slug);
  const after = ladder.slice(at + 1).find((e) => e.state === "open");
  return after?.problem ?? ladder.find((e) => e.state === "open")?.problem ?? null;
}

/** The stage that `slug` completed, if solving it finished that stage. */
export function completedStage(slug: string, before: Set<string>, after: Set<string>) {
  const was = buildLadder(before);
  const now = buildLadder(after);
  const index = now.findIndex((s) => s.entries.some((e) => e.problem.slug === slug));
  if (index < 0 || was[index].complete || !now[index].complete) return null;
  return { completed: now[index].title, unlocked: now[index + 1]?.title ?? null };
}
