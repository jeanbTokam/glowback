import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The dashboard is per-user and fully dynamic, so we use classic dynamic rendering.
  cacheComponents: false,
  serverExternalPackages: ["@libsql/client", "twilio"],
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
