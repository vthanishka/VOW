import type { NextConfig } from "next";

const FIREBASE = "https://*.googleapis.com https://*.firebaseio.com https://*.firebasedatabase.app wss://*.firebaseio.com wss://*.firebasedatabase.app";
/** What pages may load, and from where. It stops a stranger's script from running here. "wasm-unsafe-eval" is for the background remover. */
const POLICY = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval' https://apis.google.com https://*.firebaseio.com https://*.firebasedatabase.app",
  "style-src 'self' 'unsafe-inline'",
  // Only the places VOW's photos come from, so a picture someone else put in a room can't report who looked at it.
  "img-src 'self' data: blob: https://images.unsplash.com https://plus.unsplash.com https://images.pexels.com",
  "font-src 'self' data:",
  `connect-src 'self' data: blob: https://images.unsplash.com https://images.pexels.com ${FIREBASE}`,
  "worker-src 'self' blob:",
  // Google's login window talks to the page through a hidden frame of Firebase's.
  `frame-src 'self' https://${process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN || "vow.invalid"} https://*.firebaseio.com https://*.firebasedatabase.app`,
  "object-src 'none'", "base-uri 'self'", "form-action 'self'", "frame-ancestors 'none'",
].join("; ");
const HEADERS = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin-allow-popups" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  // The development server needs looser rules, and so do the test emulators.
  ...(process.env.NODE_ENV === "production" && process.env.NEXT_PUBLIC_FIREBASE_EMULATORS !== "1" ? [{ key: "Content-Security-Policy", value: POLICY }] : []),
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  headers: async () => [{ source: "/:path*", headers: HEADERS }],
  // The parent folder has its own package-lock.json, so say which folder is the app.
  outputFileTracingRoot: process.cwd(),
  // Pages that were joined together. Old addresses still find them, and keep anything after the "?".
  redirects: async () => [["/profile", "/account"], ["/settings", "/account"], ["/collections", "/saved"]]
    .map(([source, destination]) => ({ source, destination, permanent: false })),
};

export default nextConfig;
