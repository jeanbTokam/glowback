import Link from "next/link";
import { DifficultyBadge, Notice } from "@/components/ui";
import { aiConfigured } from "@/lib/ai";
import { buildLadder } from "@/lib/ladder";
import { PROBLEMS } from "@/lib/problems";
import { solvedSet } from "@/lib/progress";
import { requireUser } from "@/lib/session";

export const metadata = { title: "Your ladder · JavaLadder" };

export default async function PracticePage({ searchParams }: PageProps<"/practice">) {
  const user = await requireUser();
  const { welcome } = await searchParams;
  const solved = await solvedSet(user.id);
  const ladder = buildLadder(solved);
  const pct = Math.round((solved.size / PROBLEMS.length) * 100);

  return (
    <main className="mx-auto w-full max-w-4xl flex-1 px-6 py-10">
      {welcome && (
        <div className="mb-6">
          <Notice kind="success">Welcome, {user.name.split(" ")[0]}! Start with Two Sum. Solve each problem to unlock the next one.</Notice>
        </div>
      )}
      {!aiConfigured() && (
        <div className="mb-6">
          <Notice kind="warning">
            Claude isn&apos;t connected yet, so hints and solutions come from the built-in bank and assessments are off. Set
            ANTHROPIC_API_KEY to turn on the AI coach.
          </Notice>
        </div>
      )}

      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">Your ladder</h1>
          <p className="mt-1 text-sm text-slate-400">
            {solved.size} of {PROBLEMS.length} solved
          </p>
        </div>
        <div className="w-full max-w-xs">
          <div className="h-2 overflow-hidden rounded-full bg-slate-800">
            <div className="h-full rounded-full bg-orange-500 transition-all" style={{ width: `${pct}%` }} />
          </div>
        </div>
      </div>

      <div className="space-y-8">
        {ladder.map((stage) => (
          <section key={stage.difficulty} className={stage.unlocked ? "" : "opacity-60"}>
            <div className="mb-3 flex items-center justify-between">
              <div>
                <h2 className="text-lg font-semibold text-white">
                  {stage.title} {stage.complete && <span className="ml-1 text-sm text-emerald-300">✓ complete</span>}
                </h2>
                <p className="text-sm text-slate-400">
                  {stage.unlocked ? stage.blurb : "Locked. Finish the previous stage to unlock it."}
                </p>
              </div>
              <span className="text-sm text-slate-500">
                {stage.entries.filter((e) => e.state === "solved").length}/{stage.entries.length}
              </span>
            </div>
            <ol className="divide-y divide-slate-800 overflow-hidden rounded-xl border border-slate-800 bg-slate-900/60">
              {stage.entries.map(({ problem, state }, i) => {
                const row = (
                  <div className="flex items-center gap-4 px-4 py-3">
                    <span
                      className={`grid h-7 w-7 shrink-0 place-items-center rounded-full text-xs font-bold ${
                        state === "solved"
                          ? "bg-emerald-500/20 text-emerald-300"
                          : state === "open"
                            ? "bg-orange-500 text-slate-950"
                            : "bg-slate-800 text-slate-500"
                      }`}
                    >
                      {state === "solved" ? "✓" : state === "locked" ? "🔒" : i + 1}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className={`font-medium ${state === "locked" ? "text-slate-500" : "text-slate-100"}`}>{problem.title}</p>
                      <p className="truncate text-xs text-slate-500">{problem.tags.join(" · ")}</p>
                    </div>
                    <DifficultyBadge difficulty={problem.difficulty} />
                    {state === "open" && <span className="text-sm font-semibold text-orange-300">Solve →</span>}
                    {state === "solved" && <span className="text-sm text-slate-400">Review</span>}
                  </div>
                );
                return (
                  <li key={problem.slug}>
                    {state === "locked" ? (
                      row
                    ) : (
                      <Link href={`/practice/${problem.slug}`} className="block transition hover:bg-slate-800/50">
                        {row}
                      </Link>
                    )}
                  </li>
                );
              })}
            </ol>
          </section>
        ))}
      </div>
    </main>
  );
}
