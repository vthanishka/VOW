import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The parent folder has its own package-lock.json, so say which folder is the app.
  outputFileTracingRoot: process.cwd(),
};

export default nextConfig;
