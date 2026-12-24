import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The parent folder has its own package-lock.json, so say which folder is the app.
  outputFileTracingRoot: process.cwd(),
  // One page holds both, so either address finds it.
  redirects: async () => ["/profile", "/settings"].map((source) => ({ source, destination: "/account", permanent: false })),
};

export default nextConfig;
