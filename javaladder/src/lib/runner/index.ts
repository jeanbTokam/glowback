import "server-only";
import { localRunner } from "./local";
import { vercelSandboxRunner } from "./vercel-sandbox";
import type { JavaRunner } from "./types";

/**
 * JAVA_RUNNER picks where code runs: "vercel-sandbox" (default on Vercel) or "local"
 * (default elsewhere; needs a JDK on PATH and is for development only).
 */
export function getRunner(): JavaRunner {
  const choice = process.env.JAVA_RUNNER ?? (process.env.VERCEL ? "vercel-sandbox" : "local");
  return choice === "vercel-sandbox" ? vercelSandboxRunner : localRunner;
}
