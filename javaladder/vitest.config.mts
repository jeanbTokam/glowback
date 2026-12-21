import { defineConfig } from "vitest/config";
import path from "node:path";

export default defineConfig({
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "src"),
      "server-only": path.resolve(import.meta.dirname, "tests/server-only-stub.ts"),
      "next/server": path.resolve(import.meta.dirname, "tests/next-server-stub.ts"),
    },
  },
  test: { testTimeout: 120_000, hookTimeout: 60_000 },
});
