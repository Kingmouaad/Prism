import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  // The art rarely changes: let browsers keep it for a week instead of asking on every visit.
  headers: async () => [{ source: "/art/:file*", headers: [{ key: "cache-control", value: "public, max-age=604800, stale-while-revalidate=86400" }] }],
};

export default nextConfig;
