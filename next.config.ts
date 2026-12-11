import path from "node:path";
import type { NextConfig } from "next";

// Le projet commence ici (un package-lock.json traîne dans le dossier personnel).
const racine = path.resolve(".");

const nextConfig: NextConfig = {
  poweredByHeader: false,
  outputFileTracingRoot: racine,
  turbopack: { root: racine },
  experimental: { serverActions: { bodySizeLimit: "6mb" } },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "same-origin" },
        ],
      },
    ];
  },
};

export default nextConfig;
