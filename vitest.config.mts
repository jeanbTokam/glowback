import { configDefaults, defineConfig } from "vitest/config";

export default defineConfig({
  // JavaLadder (./javaladder) is a separate app with its own tests.
  test: { exclude: [...configDefaults.exclude, "javaladder/**"] },
});
