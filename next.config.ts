import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["node:sqlite"],
  outputFileTracingIncludes: {
    "/**": ["./data/axiom-oa.db"],
  },
  images: {
    unoptimized: true,
  },
};

export default nextConfig;
