import type { MetadataRoute } from "next";
import { SITE } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  return ["", "/signup", "/privacy", "/terms"].map((path) => ({ url: SITE + path }));
}
