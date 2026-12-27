import type { MetadataRoute } from "next";
import { SITE } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  return ["", "/discover", "/signup", "/privacy", "/terms"].map((path) => ({ url: SITE + path }));
}
