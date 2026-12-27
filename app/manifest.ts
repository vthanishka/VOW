import type { MetadataRoute } from "next";

/** Lets phones and computers keep VOW like an app. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/", name: "VOW, a space to manifest", short_name: "VOW", description: "Vision boards, alone or live with friends.",
    start_url: "/discover", scope: "/", display: "standalone", background_color: "#b4cdf6", theme_color: "#b4cdf6",
    icons: [
      { src: "/icons/vow-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/vow-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/vow-maskable.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [{ name: "My boards", url: "/boards" }, { name: "Rooms", url: "/rooms" }, { name: "Yearbook", url: "/yearbook" }],
  };
}
