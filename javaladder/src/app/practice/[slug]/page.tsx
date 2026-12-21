import { notFound, redirect } from "next/navigation";
import { aiConfigured } from "@/lib/ai";
import { problemState } from "@/lib/ladder";
import { getProblem, publicProblem } from "@/lib/problems";
import { AI_DAILY_LIMIT, aiUsedToday, getProgress, solvedSet } from "@/lib/progress";
import { requireUser } from "@/lib/session";
import { Workspace } from "./workspace";

export async function generateMetadata({ params }: PageProps<"/practice/[slug]">) {
  const { slug } = await params;
  return { title: `${getProblem(slug)?.title ?? "Problem"} · JavaLadder` };
}

export default async function ProblemPage({ params }: PageProps<"/practice/[slug]">) {
  const { slug } = await params;
  const user = await requireUser();
  const problem = getProblem(slug);
  if (!problem) notFound();
  const solved = await solvedSet(user.id);
  const state = problemState(slug, solved);
  if (state === "locked") redirect("/practice");
  const progress = await getProgress(user.id, slug);

  return (
    <Workspace
      problem={publicProblem(problem)}
      initialCode={progress?.lastCode ?? problem.starter}
      solved={state === "solved"}
      hintsUsed={progress?.hintsUsed ?? 0}
      bestScore={progress?.bestScore ?? null}
      ai={{ configured: aiConfigured(), remaining: Math.max(0, AI_DAILY_LIMIT - (await aiUsedToday(user.id))) }}
    />
  );
}
