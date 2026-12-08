import type { NextConfig } from "next";

/**
 * The app is fully client-side (invoice data never leaves the browser), so it is exported
 * as static files and served from Firebase Hosting. Security headers live in firebase.json.
 * Cache Components / Partial Prefetching are not supported with static export.
 */
const nextConfig: NextConfig = {
  output: "export",
  poweredByHeader: false,
  reactStrictMode: true,
  cacheComponents: false,
  partialPrefetching: false,
  images: { unoptimized: true },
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
