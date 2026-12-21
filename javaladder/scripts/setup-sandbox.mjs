// Creates the Vercel Sandbox that every judge run forks: an Ubuntu VM with a JDK.
// Run once per Vercel project (the app also does this lazily on its first run):
//   vercel link && vercel env pull .env.local && node --env-file=.env.local scripts/setup-sandbox.mjs
import { APIError, Sandbox } from "@vercel/sandbox";

const name = process.env.JAVA_SANDBOX_BASE ?? "javaladder-jdk";

try {
  await Sandbox.get({ name });
  console.log(`Base sandbox "${name}" already exists. Nothing to do.`);
  process.exit(0);
} catch (error) {
  if (!(error instanceof APIError) || error.response.status !== 404) throw error;
}

console.log(`Creating base sandbox "${name}"…`);
const sandbox = await Sandbox.create({
  name,
  persistent: true,
  snapshotExpiration: 0,
  keepLastSnapshots: { count: 1 },
  timeout: 15 * 60 * 1000,
});
console.log("Installing the JDK (about a minute)…");
const install = await sandbox.runCommand({
  cmd: "bash",
  args: ["-c", "apt-get update -qq && DEBIAN_FRONTEND=noninteractive apt-get install -y -qq default-jdk-headless"],
  sudo: true,
  stdout: process.stdout,
  stderr: process.stderr,
});
if (install.exitCode !== 0) {
  console.error("JDK install failed.");
  process.exit(1);
}
const version = await sandbox.runCommand("javac", ["-version"]);
console.log((await version.stdout()) || (await version.stderr()));
await sandbox.stop();
console.log(`Done. Base sandbox "${name}" is ready to fork.`);
