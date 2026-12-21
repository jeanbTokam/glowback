import type { JavaFile } from "../harness";

export type RawRun = {
  compiled: boolean;
  /** javac output when compilation failed. */
  compileOutput: string;
  /** stdout of `java Main <tag>`. */
  stdout: string;
  stderr: string;
  timedOut: boolean;
  exitCode: number | null;
};

export interface JavaRunner {
  name: string;
  run(files: JavaFile[], tag: string): Promise<RawRun>;
}

/** Wall-clock limit for running the tests (compilation has its own). */
export const RUN_TIMEOUT_SECONDS = 10;
export const COMPILE_TIMEOUT_SECONDS = 30;
export const JAVA_FLAGS = ["-Xmx256m", "-Xss64m", "-XX:+UseSerialGC", "-XX:TieredStopAtLevel=1"];
export const MAX_OUTPUT = 1_000_000;
