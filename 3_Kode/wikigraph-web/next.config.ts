import type { NextConfig } from "next";

// Static export: the whole dashboard is plain HTML/JS, so it can be hosted for free on
// Cloudflare Pages. Live data comes straight from Wikimedia EventStreams in the browser.
const nextConfig: NextConfig = {
  output: "export",
  trailingSlash: true,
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
