import "server-only";
import { buildFiles } from "./harness";
import { SAMPLE_COUNT, type Problem } from "./problems";
import { getRunner } from "./runner";
import type { JavaRunner, RawRun } from "./runner/types";
import { RUN_TIMEOUT_SECONDS } from "./runner/types";

export type TestResult = {
  index: number;
  hidden: boolean;
  input: string;
  pass: boolean;
  expected?: string;
  actual?: string;
  error?: string | null;
  stdout?: string;
  ms?: number;
  /** The test never finished (time limit, crash or System.exit). */
  skipped?: boolean;
};

export type JudgeStatus = "accepted" | "wrong_answer" | "compile_error" | "runtime_error" | "time_limit";

export type JudgeResult = {
  mode: "run" | "submit";
  status: JudgeStatus;
  passed: number;
  total: number;
  runtimeMs: number;
  compileOutput?: string;
  tests: TestResult[];
  /** stderr outside of any test, e.g. a JVM crash. */
  stderr?: string;
};

type Line = { i: number; pass: boolean; ms: number; actual: string; expected: string; error: string | null; stdout: string };

export const MAX_CODE_LENGTH = 50_000;

/** Rewrites javac output so line references point into the learner's file. */
function cleanCompileOutput(output: string, problem: Problem) {
  const text = output
    .split("\n")
    .filter((l) => !l.startsWith("Picked up "))
    .join("\n")
    .trim();
  if (/^Main\.java:/m.test(text) && !/^Solution\.java:/m.test(text)) {
    return `Your code compiled, but the judge couldn't call it. Keep this exact method inside class Solution:\n\n    ${problem.signature}\n\n${text}`;
  }
  return text;
}

export function parseRun(raw: RawRun, problem: Problem, indexes: number[], tag: string, mode: "run" | "submit"): JudgeResult {
  const tests = indexes.map((i) => problem.tests[i]);
  if (!raw.compiled) {
    return {
      mode,
      status: "compile_error",
      passed: 0,
      total: tests.length,
      runtimeMs: 0,
      compileOutput: raw.timedOut ? "Compilation timed out." : cleanCompileOutput(raw.compileOutput, problem),
      tests: [],
    };
  }

  const byIndex = new Map<number, Line>();
  let done = false;
  for (const line of raw.stdout.split("\n")) {
    if (!line.startsWith(tag)) continue;
    try {
      const data = JSON.parse(line.slice(tag.length));
      if (data.done) done = true;
      else if (typeof data.i === "number") byIndex.set(data.i, data as Line);
    } catch {
      // ignore malformed lines
    }
  }

  const results: TestResult[] = indexes.map((i) => {
    const hidden = i >= SAMPLE_COUNT;
    const line = byIndex.get(i);
    const input = problem.tests[i].display;
    if (!line) return { index: i, hidden, input, pass: false, skipped: true };
    return {
      index: i,
      hidden,
      input,
      pass: line.pass,
      expected: line.expected,
      actual: line.error ? undefined : line.actual,
      error: line.error,
      stdout: line.stdout || undefined,
      ms: line.ms,
    };
  });

  const passed = results.filter((r) => r.pass).length;
  let status: JudgeStatus = "accepted";
  if (!done && (raw.timedOut || results.some((r) => r.skipped))) status = raw.timedOut ? "time_limit" : "runtime_error";
  else if (results.some((r) => r.error)) status = "runtime_error";
  else if (passed < results.length) status = "wrong_answer";

  const stderr = raw.stderr
    .split("\n")
    .filter((l) => l.trim() && !l.startsWith("Picked up "))
    .join("\n")
    .slice(0, 4000);

  return {
    mode,
    status,
    passed,
    total: results.length,
    runtimeMs: results.reduce((sum, r) => sum + (r.ms ?? 0), 0),
    tests: results,
    stderr: stderr || (status === "time_limit" ? `Stopped after ${RUN_TIMEOUT_SECONDS} seconds.` : undefined),
  };
}

export async function judge(problem: Problem, code: string, mode: "run" | "submit", runner: JavaRunner = getRunner()) {
  const indexes = problem.tests.map((_, i) => i).filter((i) => mode === "submit" || i < SAMPLE_COUNT);
  const tests = indexes.map((i) => problem.tests[i]);
  const tag = `@@${crypto.randomUUID().replaceAll("-", "")}@@`;
  const raw = await runner.run(buildFiles(problem, code, tests, indexes), tag);
  return parseRun(raw, problem, indexes, tag, mode);
}
