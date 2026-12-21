import "server-only";
import { execFile } from "node:child_process";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import type { JavaFile } from "../harness";
import { COMPILE_TIMEOUT_SECONDS, JAVA_FLAGS, MAX_OUTPUT, RUN_TIMEOUT_SECONDS, type JavaRunner, type RawRun } from "./types";

type ExecResult = { code: number | null; stdout: string; stderr: string; timedOut: boolean };

function exec(cmd: string, args: string[], cwd: string, timeoutSec: number): Promise<ExecResult> {
  return new Promise((resolve) => {
    execFile(
      cmd,
      args,
      { cwd, timeout: timeoutSec * 1000, maxBuffer: MAX_OUTPUT, killSignal: "SIGKILL", env: { PATH: process.env.PATH ?? "", NODE_ENV: process.env.NODE_ENV }, encoding: "utf8" },
      (error: Error | null, stdout: string, stderr: string) => {
        const err = error as (NodeJS.ErrnoException & { killed?: boolean; code?: number | string }) | null;
        resolve({
          code: err ? (typeof err.code === "number" ? err.code : null) : 0,
          stdout: String(stdout),
          stderr: String(stderr),
          timedOut: Boolean(err?.killed),
        });
      },
    );
  });
}

/**
 * Runs javac/java on this machine. Only for local development and tests: it has no
 * sandbox, so it refuses to run in production unless ALLOW_LOCAL_RUNNER=1 is set on a
 * host that is itself an isolated container.
 */
export const localRunner: JavaRunner = {
  name: "local",
  async run(files: JavaFile[], tag: string): Promise<RawRun> {
    if (process.env.NODE_ENV === "production" && process.env.ALLOW_LOCAL_RUNNER !== "1") {
      throw new Error("The local Java runner is disabled in production. Set JAVA_RUNNER=vercel-sandbox.");
    }
    const dir = await mkdtemp(path.join(tmpdir(), "javaladder-"));
    try {
      for (const f of files) await writeFile(path.join(dir, f.name), f.content);
      const javac = await exec(
        "javac",
        ["-encoding", "UTF-8", "-nowarn", "-d", "out", ...files.map((f) => f.name)],
        dir,
        COMPILE_TIMEOUT_SECONDS,
      );
      if (javac.code !== 0) {
        return { compiled: false, compileOutput: javac.stderr + javac.stdout, stdout: "", stderr: "", timedOut: javac.timedOut, exitCode: javac.code };
      }
      const java = await exec("java", [...JAVA_FLAGS, "-cp", "out", "Main", tag], dir, RUN_TIMEOUT_SECONDS);
      return { compiled: true, compileOutput: "", stdout: java.stdout, stderr: java.stderr, timedOut: java.timedOut, exitCode: java.code };
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  },
};
