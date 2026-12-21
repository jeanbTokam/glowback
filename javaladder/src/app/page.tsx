import Link from "next/link";
import { Logo } from "@/components/ui";
import { getUserId } from "@/lib/session";
import { PROBLEMS } from "@/lib/problems";

const FEATURES = [
  {
    title: "Real Java, judged online",
    body: "Write code in a proper editor and run it against sample and hidden tests in an isolated sandbox. Compile errors, exceptions and time limits are reported like a real judge.",
  },
  {
    title: "Hints that build on your code",
    body: "Stuck? Claude reads what you've written and gives three levels of hints, from a gentle nudge to a step-by-step plan, without spoiling the answer.",
  },
  {
    title: "An honest code review",
    body: "Every submission gets an assessment: a score, correctness, Big-O time and space, strengths, and what to improve, like a senior interviewer would give.",
  },
  {
    title: "Fix my code",
    body: "Claude corrects your own solution with the smallest changes that make it pass, explains each bug, and lets you apply the fix to the editor in one click.",
  },
  {
    title: "Climb the ladder",
    body: "Pass every test to unlock the next problem. Finish a stage to move up from Easy to Medium to Hard. Your progress is saved to your account.",
  },
  {
    title: "Full solutions when you need them",
    body: "Reveal an explained, optimal solution with a walkthrough. You still have to submit working code yourself to move on.",
  },
];

const SAMPLE = `class Solution {
    public int[] twoSum(int[] nums, int target) {
        Map<Integer, Integer> seen = new HashMap<>();
        for (int i = 0; i < nums.length; i++) {
            Integer j = seen.get(target - nums[i]);
            if (j != null) return new int[]{j, i};
            seen.put(nums[i], i);
        }
        return new int[0];
    }
}`;

export default async function Home() {
  const signedIn = Boolean(await getUserId());
  return (
    <div className="flex flex-1 flex-col">
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-6 py-5">
        <Logo />
        <nav className="flex items-center gap-3">
          {signedIn ? (
            <Link className="btn" href="/practice">Go to my ladder</Link>
          ) : (
            <>
              <Link className="btn-ghost" href="/login">Log in</Link>
              <Link className="btn" href="/signup">Start free</Link>
            </>
          )}
        </nav>
      </header>

      <main className="flex-1">
        <section className="mx-auto grid max-w-6xl items-center gap-12 px-6 py-16 lg:grid-cols-2">
          <div>
            <p className="mb-4 inline-flex rounded-full border border-orange-400/30 bg-orange-400/10 px-3 py-1 text-xs font-semibold text-orange-300">
              Java only · Easy → Medium → Hard · Coached by Claude
            </p>
            <h1 className="text-4xl font-bold tracking-tight text-white sm:text-5xl">
              Get good at Java coding interviews, one rung at a time.
            </h1>
            <p className="mt-5 text-lg text-slate-300">
              {PROBLEMS.length} hand-picked problems, an online Java judge, and an AI coach that gives you hints, grades your
              solutions and helps you correct your code until it passes.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link className="btn px-6 py-3 text-base" href={signedIn ? "/practice" : "/signup"}>
                Start practicing
              </Link>
              <a className="btn-secondary px-6 py-3 text-base" href="#how">How it works</a>
            </div>
          </div>
          <div className="overflow-hidden rounded-xl border border-slate-800 bg-slate-950 shadow-2xl shadow-orange-500/5">
            <div className="flex items-center gap-2 border-b border-slate-800 px-4 py-2 text-xs text-slate-400">
              <span className="h-2.5 w-2.5 rounded-full bg-rose-400/70" />
              <span className="h-2.5 w-2.5 rounded-full bg-amber-400/70" />
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-400/70" />
              <span className="ml-2 font-mono">Solution.java</span>
            </div>
            <pre className="overflow-x-auto p-4 font-mono text-[13px] leading-relaxed text-slate-200">{SAMPLE}</pre>
            <div className="border-t border-slate-800 bg-slate-900/60 px-4 py-3 text-sm">
              <p className="font-semibold text-emerald-300">Accepted · 6/6 tests passed</p>
              <p className="mt-1 text-slate-400">
                Claude: <span className="text-slate-200">94/100. O(n) time with a single HashMap pass. Clean and idiomatic.</span>
              </p>
            </div>
          </div>
        </section>

        <section id="how" className="mx-auto max-w-6xl px-6 pb-20">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((f) => (
              <div key={f.title} className="card">
                <h2 className="font-semibold text-white">{f.title}</h2>
                <p className="mt-2 text-sm text-slate-400">{f.body}</p>
              </div>
            ))}
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-800 py-6 text-center text-xs text-slate-500">
        JavaLadder · AI coaching by Claude · Code runs in isolated sandboxes
      </footer>
    </div>
  );
}
