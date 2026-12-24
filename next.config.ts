import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The parent folder has its own package-lock.json, so say which folder is the app.
  outputFileTracingRoot: process.cwd(),
  // Pages that were joined together. Old addresses still find them, and keep anything after the "?".
  redirects: async () => [["/profile", "/account"], ["/settings", "/account"], ["/collections", "/saved"]]
    .map(([source, destination]) => ({ source, destination, permanent: false })),
};

export default nextConfig;
