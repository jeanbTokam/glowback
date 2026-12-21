import "server-only";
import ms from "ms";
import { after } from "next/server";
import { APIError, Sandbox } from "@vercel/sandbox";
import type { JavaFile } from "../harness";
import { COMPILE_TIMEOUT_SECONDS, JAVA_FLAGS, RUN_TIMEOUT_SECONDS, type JavaRunner, type RawRun } from "./types";

/**
 * Runs code in Vercel Sandbox microVMs. A persistent "base" sandbox holds a JDK
 * (see scripts/setup-sandbox.mjs); every judge run forks it into a fresh,
 * non-persistent VM with no network access, then deletes the fork.
 */

export const BASE_SANDBOX = process.env.JAVA_SANDBOX_BASE ?? "javaladder-jdk";
const JOB_DIR = "/vercel/sandbox/job";
const COMPILE_FAILED = "__JL_COMPILE_FAILED__";

const SCRIPT = `#!/bin/bash
cd ${JOB_DIR}
if ! timeout -k 2 ${COMPILE_TIMEOUT_SECONDS} javac -encoding UTF-8 -nowarn -d out *.java > compile.txt 2>&1; then
  echo "${COMPILE_FAILED}"
  cat compile.txt
  exit 3
fi
exec timeout -k 1 ${RUN_TIMEOUT_SECONDS} java ${JAVA_FLAGS.join(" ")} -cp out Main "$1"
`;

/** Creates the base sandbox with a JDK and stops it so its snapshot can be forked. */
export async function ensureBaseSandbox(log: (line: string) => void = () => {}) {
  try {
    await Sandbox.get({ name: BASE_SANDBOX });
    return;
  } catch (error) {
    if (!(error instanceof APIError) || error.response.status !== 404) throw error;
  }
  log(`Creating base sandbox ${BASE_SANDBOX} with a JDK (takes a minute)…`);
  const base = await Sandbox.create({
    name: BASE_SANDBOX,
    persistent: true,
    snapshotExpiration: 0,
    keepLastSnapshots: { count: 1 },
    timeout: ms("15m"),
  });
  const install = await base.runCommand({
    cmd: "bash",
    args: ["-c", "apt-get update -qq && DEBIAN_FRONTEND=noninteractive apt-get install -y -qq default-jdk-headless"],
    sudo: true,
  });
  if (install.exitCode !== 0) throw new Error(`JDK install failed: ${await install.stderr()}`);
  const check = await base.runCommand("javac", ["-version"]);
  log(`Installed ${(await check.stdout()).trim() || (await check.stderr()).trim()}`);
  await base.stop();
  log("Base sandbox ready.");
}

export const vercelSandboxRunner: JavaRunner = {
  name: "vercel-sandbox",
  async run(files: JavaFile[], tag: string): Promise<RawRun> {
    let sandbox: Sandbox;
    try {
      sandbox = await forkBase();
    } catch (error) {
      if (error instanceof APIError && error.response.status === 404) {
        await ensureBaseSandbox();
        sandbox = await forkBase();
      } else {
        throw error;
      }
    }
    try {
      await sandbox.writeFiles([
        ...files.map((f) => ({ path: `${JOB_DIR}/${f.name}`, content: Buffer.from(f.content) })),
        { path: `${JOB_DIR}/run.sh`, content: Buffer.from(SCRIPT), mode: 0o755 },
      ]);
      const result = await sandbox.runCommand("bash", [`${JOB_DIR}/run.sh`, tag], {
        timeoutMs: (COMPILE_TIMEOUT_SECONDS + RUN_TIMEOUT_SECONDS + 10) * 1000,
      });
      const stdout = await result.stdout();
      const stderr = await result.stderr();
      if (result.exitCode === 3 && stdout.startsWith(COMPILE_FAILED)) {
        return {
          compiled: false,
          compileOutput: stdout.slice(COMPILE_FAILED.length).trim(),
          stdout: "",
          stderr,
          timedOut: false,
          exitCode: 3,
        };
      }
      return { compiled: true, compileOutput: "", stdout, stderr, timedOut: result.exitCode === 124 || result.exitCode === 137, exitCode: result.exitCode };
    } finally {
      // Tear down after the response is sent; the fork's short timeout is the backstop.
      const teardown = () => sandbox.delete().catch(() => sandbox.stop().catch(() => {}));
      try {
        after(teardown);
      } catch {
        void teardown();
      }
    }
  },
};

function forkBase() {
  return Sandbox.fork({
    sourceSandbox: BASE_SANDBOX,
    persistent: false,
    networkPolicy: "deny-all",
    timeout: ms("2m"),
    resources: { vcpus: 2 },
  });
}
