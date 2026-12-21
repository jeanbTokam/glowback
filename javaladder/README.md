# JavaLadder

A LeetCode-style SaaS for practicing **Java only**. Learners climb a ladder of 15 problems
(5 Easy → 5 Medium → 5 Hard), write code in the browser, and run it against sample and
hidden tests. Claude coaches them along the way.

## What it does

- **Online Java judge.** Code compiles and runs in an isolated Vercel Sandbox microVM (no
  network, fresh VM per run). Results show per-test input, expected vs. actual output,
  stdout, exceptions with the line number in `Solution.java`, compile errors and a 10 s
  time limit. Hard problems include large hidden tests, so brute-force solutions time out.
- **Claude coach** (`claude-opus-5-5`, structured outputs, automatic model fallback):
  - **Hint**: three levels, from a nudge to a plan mapped onto the learner's code.
  - **Assess**: score out of 100, correctness, Big-O time and space, strengths, improvements.
    Runs automatically after every submission.
  - **Fix my code**: corrects the learner's own code with minimal changes; one click applies it.
  - **Solution**: explained optimal solution with a walkthrough.
- **Stages.** Each problem unlocks when the previous one is accepted; each stage unlocks when
  the previous stage is complete. Enforced on the server.
- **Accounts and progress.** Email/password sign-up, saved code, attempts, hints used, best
  score. A daily Claude request limit per user (`AI_DAILY_LIMIT`, default 40).

Without `ANTHROPIC_API_KEY` the app still works: hints and solutions come from a built-in
bank and assessments/fixes are turned off.

## Stack

Next.js 16 (App Router) · Tailwind 4 · CodeMirror 6 · Drizzle ORM on SQLite/Turso ·
`@anthropic-ai/sdk` · `@vercel/sandbox`.

| Path | What |
| --- | --- |
| `src/lib/problems.ts` | Problem bank: statements, starter code, tests, reference solutions, hints |
| `src/lib/harness.ts` | Generates `Main.java` that calls `Solution` once per test |
| `src/lib/judge.ts` | Runs a judge and parses results |
| `src/lib/runner/` | `vercel-sandbox` runner (production) and `local` runner (dev/tests) |
| `src/lib/ai.ts` | Claude prompts and schemas for hint, assess, fix, solution |
| `src/lib/ladder.ts` | Unlock rules |
| `src/app/api/judge`, `src/app/api/ai` | Route handlers used by the workspace |
| `src/app/practice/[slug]/workspace.tsx` | The editor, console and coach UI |

## Run locally

Needs Node 22+ and a JDK 17+ (`javac` on `PATH`).

```bash
cd javaladder
npm install
cp .env.example .env.local   # add ANTHROPIC_API_KEY if you have one
npm run db:migrate
npm run dev                  # http://localhost:3000
```

Tests (compile and run every reference solution through the real judge):

```bash
npm test
```

## Deploy to Vercel

1. In Vercel, **Add New → Project** and import this GitHub repository.
2. Set **Root Directory** to `javaladder` (the repository root is a different app).
3. Add a database: **Storage → Marketplace → Turso** (it sets `TURSO_DATABASE_URL` and
   `TURSO_AUTH_TOKEN`). Migrations run automatically during each build.
4. Add environment variables:
   - `ANTHROPIC_API_KEY`: from https://platform.claude.com
   - `SESSION_SECRET`: any random string of 32+ characters (`openssl rand -base64 32`)
   - optional: `AI_DAILY_LIMIT`
5. Deploy. Vercel Sandbox authenticates with the project's OIDC token automatically.

The first code run on a new project creates the base sandbox (`javaladder-jdk`) and installs
the JDK, which takes a minute or two. To do it ahead of time:

```bash
cd javaladder
vercel link
vercel env pull .env.local
node --env-file=.env.local scripts/setup-sandbox.mjs
```

Each run forks that base into a throwaway VM with networking disabled, so learner code
never runs inside your web app.

## Adding problems

Add an entry to `PROBLEMS` in `src/lib/problems.ts`. Test `args` and `expected` are Java
expressions; `Gen` in `harness.ts` builds large inputs. The first three tests are the visible
examples. Run `npm test`: it checks that the reference solution passes and the starter fails.
