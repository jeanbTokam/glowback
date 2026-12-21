"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import CodeMirror from "@uiw/react-codemirror";
import { java } from "@codemirror/lang-java";
import { DifficultyBadge } from "@/components/ui";
import { Markdown } from "@/components/markdown";
import type { PublicProblem } from "@/lib/problems";
import type { JudgeResult, JudgeStatus, TestResult } from "@/lib/judge";
import type { Assessment, Fix, Hint, SolutionWriteup } from "@/lib/ai";

type Accepted = {
  next: { slug: string; title: string; difficulty: string } | null;
  stage: { completed: string; unlocked: string | null } | null;
};

type CoachItem =
  | { id: number; kind: "hint"; level: number; data: Hint; offline?: boolean }
  | { id: number; kind: "assess"; data: Assessment }
  | { id: number; kind: "fix"; data: Fix }
  | { id: number; kind: "solution"; data: SolutionWriteup; offline?: boolean }
  | { id: number; kind: "error"; message: string }
  | { id: number; kind: "pending"; action: AiAction };

type AiAction = "hint" | "assess" | "fix" | "solution";

const STATUS_LABEL: Record<JudgeStatus, string> = {
  accepted: "Accepted",
  wrong_answer: "Wrong Answer",
  compile_error: "Compile Error",
  runtime_error: "Runtime Error",
  time_limit: "Time Limit Exceeded",
};

const ACTION_LABEL: Record<AiAction, string> = {
  hint: "Thinking of a hint",
  assess: "Reviewing your code",
  fix: "Correcting your code",
  solution: "Writing the solution",
};

let nextId = 1;

export function Workspace({
  problem,
  initialCode,
  solved: initiallySolved,
  hintsUsed: initialHints,
  bestScore,
  ai,
}: {
  problem: PublicProblem;
  initialCode: string;
  solved: boolean;
  hintsUsed: number;
  bestScore: number | null;
  ai: { configured: boolean; remaining: number };
}) {
  const draftKey = `javaladder:code:${problem.slug}`;
  // The editor only mounts in the browser, so reading a saved draft here is safe.
  const [code, setCode] = useState(() =>
    typeof window === "undefined" ? initialCode : (localStorage.getItem(draftKey) ?? initialCode),
  );
  const [running, setRunning] = useState<null | "run" | "submit">(null);
  const [result, setResult] = useState<JudgeResult | null>(null);
  const [accepted, setAccepted] = useState<Accepted | null>(null);
  const [runError, setRunError] = useState<string | null>(null);
  const [selectedTest, setSelectedTest] = useState(0);
  const [leftTab, setLeftTab] = useState<"problem" | "coach">("problem");
  const [coach, setCoach] = useState<CoachItem[]>([]);
  const [aiBusy, setAiBusy] = useState<AiAction | null>(null);
  const [hintsUsed, setHintsUsed] = useState(initialHints);
  const [solved, setSolved] = useState(initiallySolved);
  const [confirmSolution, setConfirmSolution] = useState(false);
  const coachEnd = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const t = setTimeout(() => localStorage.setItem(draftKey, code), 400);
    return () => clearTimeout(t);
  }, [code, draftKey]);

  useEffect(() => {
    coachEnd.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [coach]);

  const askClaude = useCallback(
    async (action: AiAction, last: JudgeResult | null) => {
      setLeftTab("coach");
      setAiBusy(action);
      const pendingId = nextId++;
      setCoach((items) => [...items, { id: pendingId, kind: "pending", action }]);
      const level = Math.min(3, hintsUsed + 1);
      let item: CoachItem;
      try {
        const res = await fetch("/api/ai", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ slug: problem.slug, action, code, level, last }),
        });
        const body = await res.json();
        if (!res.ok) item = { id: nextId++, kind: "error", message: body.error ?? "Something went wrong." };
        else if (action === "hint") {
          item = { id: nextId++, kind: "hint", level, data: body.data, offline: body.offline };
          setHintsUsed((n) => n + 1);
        } else if (action === "solution") item = { id: nextId++, kind: "solution", data: body.data, offline: body.offline };
        else if (action === "fix") item = { id: nextId++, kind: "fix", data: body.data };
        else item = { id: nextId++, kind: "assess", data: body.data };
      } catch {
        item = { id: nextId++, kind: "error", message: "Couldn't reach the server. Check your connection and try again." };
      }
      setCoach((items) => items.map((i) => (i.id === pendingId ? item : i)));
      setAiBusy(null);
    },
    [code, hintsUsed, problem.slug],
  );

  const judge = useCallback(
    async (mode: "run" | "submit") => {
      if (running) return;
      setRunning(mode);
      setRunError(null);
      setAccepted(null);
      try {
        const res = await fetch("/api/judge", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ slug: problem.slug, code, mode }),
        });
        const body = await res.json();
        if (!res.ok) {
          setRunError(body.error ?? "Something went wrong.");
          return;
        }
        const r: JudgeResult = body.result;
        setResult(r);
        const firstFail = r.tests.findIndex((t) => !t.pass);
        setSelectedTest(firstFail >= 0 ? firstFail : 0);
        if (mode === "submit") {
          if (r.status === "accepted") {
            setSolved(true);
            setAccepted({ next: body.next, stage: body.stage });
          }
          if (ai.configured) void askClaude("assess", r);
        }
      } catch {
        setRunError("Couldn't reach the server. Check your connection and try again.");
      } finally {
        setRunning(null);
      }
    },
    [ai.configured, askClaude, code, problem.slug, running],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
        e.preventDefault();
        void judge(e.shiftKey ? "submit" : "run");
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [judge]);

  const applyCode = (next: string) => {
    setCode(next);
    setResult(null);
    setAccepted(null);
  };

  const nextHintLevel = Math.min(3, hintsUsed + 1);

  return (
    <div className="grid min-h-0 flex-1 grid-cols-1 lg:h-[calc(100vh-53px)] lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
      {/* Left: problem and coach */}
      <section className="flex min-h-0 flex-col border-slate-800 lg:border-r">
        <div className="flex items-center gap-1 border-b border-slate-800 px-3 py-1.5">
          <TabButton active={leftTab === "problem"} onClick={() => setLeftTab("problem")}>Problem</TabButton>
          <TabButton active={leftTab === "coach"} onClick={() => setLeftTab("coach")}>
            Claude coach {coach.length > 0 && <span className="ml-1 rounded-full bg-orange-500/20 px-1.5 text-xs text-orange-300">{coach.filter((c) => c.kind !== "pending").length}</span>}
          </TabButton>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
          {leftTab === "problem" ? (
            <ProblemPanel problem={problem} solved={solved} bestScore={bestScore} />
          ) : (
            <div className="space-y-4">
              {coach.length === 0 && (
                <div className="rounded-xl border border-dashed border-slate-700 p-6 text-center text-sm text-slate-400">
                  <p className="font-medium text-slate-200">Your coach is ready.</p>
                  <p className="mt-1">
                    Ask for a hint, get your code assessed, have Claude correct it, or reveal the full solution. Every submission
                    is assessed automatically.
                  </p>
                </div>
              )}
              {coach.map((item) => (
                <CoachCard key={item.id} item={item} onApply={applyCode} />
              ))}
              <div ref={coachEnd} />
            </div>
          )}
        </div>

        <div className="border-t border-slate-800 bg-slate-950/60 px-3 py-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <button className="btn-secondary btn-sm" disabled={!!aiBusy} onClick={() => askClaude("hint", result)}>
              💡 Hint {nextHintLevel}/3
            </button>
            <button
              className="btn-secondary btn-sm"
              disabled={!!aiBusy || !ai.configured}
              title={ai.configured ? "" : "Needs ANTHROPIC_API_KEY"}
              onClick={() => askClaude("assess", result)}
            >
              📝 Assess my code
            </button>
            <button
              className="btn-secondary btn-sm"
              disabled={!!aiBusy || !ai.configured}
              title={ai.configured ? "" : "Needs ANTHROPIC_API_KEY"}
              onClick={() => askClaude("fix", result)}
            >
              🛠 Fix my code
            </button>
            {confirmSolution ? (
              <span className="flex items-center gap-1 text-xs text-slate-400">
                Reveal it?
                <button
                  className="btn-secondary btn-sm"
                  disabled={!!aiBusy}
                  onClick={() => {
                    setConfirmSolution(false);
                    void askClaude("solution", result);
                  }}
                >
                  Yes, show me
                </button>
                <button className="btn-ghost btn-sm" onClick={() => setConfirmSolution(false)}>Not yet</button>
              </span>
            ) : (
              <button className="btn-ghost btn-sm" disabled={!!aiBusy} onClick={() => setConfirmSolution(true)}>
                🔓 Solution
              </button>
            )}
            {ai.configured && <span className="ml-auto text-xs text-slate-500">{ai.remaining} AI requests left today</span>}
          </div>
        </div>
      </section>

      {/* Right: editor and console */}
      <section className="flex min-h-[80vh] flex-col lg:min-h-0">
        <div className="flex items-center justify-between gap-2 border-b border-slate-800 px-3 py-1.5">
          <div className="flex items-center gap-3 text-xs text-slate-400">
            <span className="rounded bg-slate-800 px-2 py-1 font-mono text-slate-300">Java 21</span>
            <span className="hidden font-mono sm:inline">Solution.java</span>
          </div>
          <div className="flex items-center gap-2">
            <button className="btn-ghost btn-sm" onClick={() => applyCode(problem.starter)} disabled={!!running}>
              Reset
            </button>
            <button className="btn-secondary btn-sm" onClick={() => judge("run")} disabled={!!running} title="Ctrl/⌘ + Enter">
              {running === "run" ? "Running…" : "▶ Run"}
            </button>
            <button className="btn btn-sm" onClick={() => judge("submit")} disabled={!!running} title="Ctrl/⌘ + Shift + Enter">
              {running === "submit" ? "Judging…" : "Submit"}
            </button>
          </div>
        </div>

        <div className="min-h-[320px] flex-1 overflow-hidden bg-[#282c34]">
          <CodeMirror
            value={code}
            onChange={setCode}
            height="100%"
            className="h-full text-[13.5px]"
            theme="dark"
            extensions={[java()]}
            basicSetup={{ tabSize: 4, indentOnInput: true }}
            aria-label="Java code editor"
          />
        </div>

        <ConsolePanel
          running={running}
          result={result}
          error={runError}
          accepted={accepted}
          selected={selectedTest}
          onSelect={setSelectedTest}
          onFix={ai.configured && result && result.status !== "accepted" ? () => askClaude("fix", result) : null}
          aiBusy={!!aiBusy}
        />
      </section>
    </div>
  );
}

function TabButton({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      onClick={onClick}
      className={`rounded-md px-3 py-1.5 text-sm font-medium transition ${active ? "bg-slate-800 text-white" : "text-slate-400 hover:text-slate-200"}`}
    >
      {children}
    </button>
  );
}

function ProblemPanel({ problem, solved, bestScore }: { problem: PublicProblem; solved: boolean; bestScore: number | null }) {
  return (
    <article>
      <div className="flex flex-wrap items-center gap-2">
        <h1 className="text-xl font-bold text-white">{problem.title}</h1>
        <DifficultyBadge difficulty={problem.difficulty} />
        {solved && <span className="badge bg-emerald-500/15 text-emerald-300">✓ Solved</span>}
        {bestScore != null && <span className="badge bg-slate-800 text-slate-300">Best score {bestScore}</span>}
      </div>
      <p className="mt-1 text-xs text-slate-500">{problem.tags.join(" · ")}</p>
      <Markdown text={problem.description} className="mt-4 text-[15px] leading-relaxed text-slate-300" />

      <h2 className="mt-6 text-sm font-semibold text-white">Examples</h2>
      <div className="mt-2 space-y-2">
        {problem.examples.map((ex, i) => (
          <div key={i} className="rounded-lg border border-slate-800 bg-slate-950/60 px-3 py-2 font-mono text-[13px] text-slate-300">
            <span className="text-slate-500">Example {i + 1}: </span>
            {ex.input}
          </div>
        ))}
      </div>
      <p className="mt-2 text-xs text-slate-500">Press Run to see the expected output for each example.</p>

      <h2 className="mt-6 text-sm font-semibold text-white">Constraints</h2>
      <ul className="mt-2 list-disc space-y-1 pl-5 font-mono text-[13px] text-slate-400">
        {problem.constraints.map((c) => (
          <li key={c}>{c}</li>
        ))}
      </ul>

      <h2 className="mt-6 text-sm font-semibold text-white">Method</h2>
      <pre className="mt-2 overflow-x-auto rounded-lg border border-slate-800 bg-slate-950/60 px-3 py-2 font-mono text-[13px] text-orange-200">
        {problem.signature}
      </pre>
    </article>
  );
}

function ConsolePanel({
  running,
  result,
  error,
  accepted,
  selected,
  onSelect,
  onFix,
  aiBusy,
}: {
  running: null | "run" | "submit";
  result: JudgeResult | null;
  error: string | null;
  accepted: Accepted | null;
  selected: number;
  onSelect: (i: number) => void;
  onFix: (() => void) | null;
  aiBusy: boolean;
}) {
  const test: TestResult | undefined = result?.tests[selected];
  return (
    <div className="flex h-[42%] min-h-[220px] flex-col border-t border-slate-800 bg-slate-950">
      <div className="flex items-center justify-between border-b border-slate-800 px-4 py-2">
        <span className="text-sm font-semibold text-slate-200">Test results</span>
        {result && result.status !== "compile_error" && (
          <span className="text-xs text-slate-500">
            {result.mode === "submit" ? "All tests" : "Sample tests"} · {result.runtimeMs} ms
          </span>
        )}
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto px-4 py-3 text-sm">
        {running ? (
          <p className="animate-pulse text-slate-400">
            {running === "submit" ? "Compiling and running every test…" : "Compiling and running the sample tests…"}
          </p>
        ) : error ? (
          <p className="text-rose-300">{error}</p>
        ) : !result ? (
          <p className="text-slate-500">Run your code to test it on the examples, then Submit to run the hidden tests too.</p>
        ) : (
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <span className={`text-lg font-bold ${result.status === "accepted" ? "text-emerald-400" : "text-rose-400"}`}>
                {result.mode === "run" && result.status === "accepted" ? "Samples passed" : STATUS_LABEL[result.status]}
              </span>
              {result.status !== "compile_error" && (
                <span className="text-slate-400">
                  {result.passed}/{result.total} tests passed
                </span>
              )}
              {onFix && (
                <button className="btn-secondary btn-sm ml-auto" disabled={aiBusy} onClick={onFix}>
                  🛠 Ask Claude to fix it
                </button>
              )}
            </div>

            {accepted && (
              <div className="mt-3 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-emerald-100">
                {accepted.stage ? (
                  <p className="font-semibold">
                    🎉 {accepted.stage.completed} complete!{" "}
                    {accepted.stage.unlocked ? `${accepted.stage.unlocked} is now unlocked.` : "You've finished the whole ladder."}
                  </p>
                ) : (
                  <p className="font-semibold">✅ Problem solved. The next problem is unlocked.</p>
                )}
                {accepted.next && (
                  <Link href={`/practice/${accepted.next.slug}`} className="btn btn-sm mt-2">
                    Next: {accepted.next.title} →
                  </Link>
                )}
              </div>
            )}

            {result.status === "compile_error" ? (
              <pre className="mt-3 overflow-x-auto whitespace-pre-wrap rounded-lg bg-rose-500/10 p-3 font-mono text-xs text-rose-200">
                {result.compileOutput}
              </pre>
            ) : (
              <>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {result.tests.map((t, i) => (
                    <button
                      key={t.index}
                      onClick={() => onSelect(i)}
                      className={`rounded-md px-2.5 py-1 text-xs font-medium ${
                        i === selected ? "ring-1 ring-slate-400" : ""
                      } ${t.pass ? "bg-emerald-500/15 text-emerald-300" : "bg-rose-500/15 text-rose-300"}`}
                    >
                      {t.pass ? "✓" : "✗"} {t.hidden ? "Hidden" : "Case"} {t.index + 1}
                    </button>
                  ))}
                </div>
                {test && <TestDetail test={test} />}
                {result.stderr && (
                  <pre className="mt-3 overflow-x-auto whitespace-pre-wrap rounded-lg bg-slate-900 p-3 font-mono text-xs text-amber-200">
                    {result.stderr}
                  </pre>
                )}
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function TestDetail({ test }: { test: TestResult }) {
  if (test.hidden && test.pass) {
    return <p className="mt-3 text-slate-400">Hidden test passed in {test.ms} ms.</p>;
  }
  const row = (label: string, value: React.ReactNode, tone = "text-slate-200") => (
    <div className="mt-2">
      <p className="text-xs font-medium text-slate-500">{label}</p>
      <pre className={`mt-1 overflow-x-auto whitespace-pre-wrap rounded-md bg-slate-900 px-3 py-2 font-mono text-[13px] ${tone}`}>{value}</pre>
    </div>
  );
  return (
    <div className="mt-2">
      {row("Input", test.input)}
      {test.skipped ? (
        row("Result", "Did not finish: the time limit was reached or the program exited early.", "text-amber-200")
      ) : (
        <>
          {test.error ? row("Exception", test.error, "text-rose-200") : row("Your output", test.actual, test.pass ? "text-emerald-200" : "text-rose-200")}
          {row("Expected", test.expected)}
          {test.stdout && row("Stdout", test.stdout, "text-slate-400")}
        </>
      )}
    </div>
  );
}

function CoachCard({ item, onApply }: { item: CoachItem; onApply: (code: string) => void }) {
  if (item.kind === "pending") {
    return (
      <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4 text-sm text-slate-400">
        <span className="animate-pulse">✦ {ACTION_LABEL[item.action]}…</span>
      </div>
    );
  }
  if (item.kind === "error") {
    return <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-200">{item.message}</div>;
  }
  if (item.kind === "hint") {
    return (
      <Card title={`💡 Hint ${item.level} of 3`}>
        <Markdown text={item.data.hint} />
      </Card>
    );
  }
  if (item.kind === "assess") {
    const a = item.data;
    const tone = a.score >= 80 ? "text-emerald-300" : a.score >= 50 ? "text-amber-300" : "text-rose-300";
    return (
      <Card title="📝 Assessment">
        <div className="flex items-baseline gap-3">
          <span className={`text-3xl font-bold ${tone}`}>{a.score}</span>
          <span className="text-slate-500">/ 100</span>
          <span className="badge ml-auto bg-slate-800 capitalize text-slate-300">{a.verdict.replace("_", " ")}</span>
        </div>
        <Markdown text={a.summary} />
        <div className="mt-2 grid gap-2 sm:grid-cols-2">
          <Stat label="Time" value={a.timeComplexity} />
          <Stat label="Space" value={a.spaceComplexity} />
        </div>
        <h4 className="mt-3 text-xs font-semibold uppercase tracking-wide text-slate-500">Correctness</h4>
        <Markdown text={a.correctness} />
        {a.strengths.length > 0 && (
          <>
            <h4 className="mt-3 text-xs font-semibold uppercase tracking-wide text-emerald-400/80">Strengths</h4>
            <Markdown text={a.strengths.map((s) => `- ${s}`).join("\n")} />
          </>
        )}
        {a.improvements.length > 0 && (
          <>
            <h4 className="mt-3 text-xs font-semibold uppercase tracking-wide text-amber-400/80">Improve</h4>
            <Markdown text={a.improvements.map((s) => `- ${s}`).join("\n")} />
          </>
        )}
      </Card>
    );
  }
  if (item.kind === "fix") {
    const f = item.data;
    return (
      <Card title="🛠 Corrected code">
        <Markdown text={f.diagnosis} />
        {f.changes.length > 0 && <Markdown text={f.changes.map((c) => `- ${c}`).join("\n")} />}
        <CodeBlock code={f.fixedCode} onApply={onApply} applyLabel="Apply fix to editor" />
      </Card>
    );
  }
  const s = item.data;
  return (
    <Card title="🔓 Solution">
      <Markdown text={s.approach} />
      {(s.timeComplexity || s.spaceComplexity) && (
        <div className="mt-2 grid gap-2 sm:grid-cols-2">
          <Stat label="Time" value={s.timeComplexity} />
          <Stat label="Space" value={s.spaceComplexity} />
        </div>
      )}
      <CodeBlock code={s.code} onApply={onApply} applyLabel="Copy to editor" />
      {s.walkthrough && (
        <>
          <h4 className="mt-3 text-xs font-semibold uppercase tracking-wide text-slate-500">Walkthrough</h4>
          <Markdown text={s.walkthrough} />
        </>
      )}
      <p className="mt-3 text-xs text-slate-500">To pass this stage you still need to submit code that passes every test.</p>
    </Card>
  );
}

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4 text-sm leading-relaxed text-slate-300">
      <h3 className="mb-1 font-semibold text-white">{title}</h3>
      {children}
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg bg-slate-950/70 px-3 py-2">
      <p className="text-xs text-slate-500">{label}</p>
      <p className="font-mono text-[13px] text-slate-200">{value}</p>
    </div>
  );
}

function CodeBlock({ code, onApply, applyLabel }: { code: string; onApply: (code: string) => void; applyLabel: string }) {
  const clean = code.replace(/^```[a-z]*\n/, "").replace(/\n?```\s*$/, "");
  return (
    <div className="mt-3 overflow-hidden rounded-lg border border-slate-800">
      <div className="flex items-center justify-between border-b border-slate-800 bg-slate-950 px-3 py-1.5">
        <span className="font-mono text-xs text-slate-500">Solution.java</span>
        <button className="btn btn-sm" onClick={() => onApply(clean)}>{applyLabel}</button>
      </div>
      <pre className="max-h-96 overflow-auto bg-slate-950/80 p-3 font-mono text-xs leading-relaxed text-slate-200">{clean}</pre>
    </div>
  );
}
