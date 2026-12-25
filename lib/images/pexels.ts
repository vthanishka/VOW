import type { ImageAsset } from "../types.ts";
import { CATEGORIES, ProviderError, type ImageProvider } from "./search.ts";

/** https://www.pexels.com/api/documentation/ */

const PAGE_SIZE = 40;

type PexelsPhoto = {
  id: number;
  width: number;
  height: number;
  url: string;
  photographer: string;
  photographer_url: string;
  avg_color: string | null;
  alt: string | null;
  src: { original: string };
};

const resized = (url: string, width: number) => `${url}?auto=compress&cs=tinysrgb&w=${width}`;

function toAsset(photo: PexelsPhoto): ImageAsset {
  return {
    id: `pexels:${photo.id}`,
    provider: "pexels",
    title: photo.alt?.trim() ?? "",
    thumbUrl: resized(photo.src.original, 500),
    fullUrl: resized(photo.src.original, 1600),
    sourceUrl: photo.url,
    creator: photo.photographer,
    creatorUrl: photo.photographer_url,
    width: photo.width,
    height: photo.height,
    color: photo.avg_color ?? "#dddddd",
  };
}

export function pexelsProvider(apiKey: string, fetcher: typeof fetch = fetch): ImageProvider {
  return {
    id: "pexels",
    async search({ query, category, orientation, color, page }) {
      const term = CATEGORIES.find((c) => c.id === category)?.term;
      let words = [query, term].filter(Boolean).join(" ");
      // The hand-picked feed can't be filtered, so filters alone need a search word.
      if (!words && (orientation || color)) words = "aesthetic";

      const params = new URLSearchParams({ page: String(page), per_page: String(PAGE_SIZE) });
      if (words) params.set("query", words);
      if (orientation) params.set("orientation", orientation);
      if (color) params.set("color", color);

      let response: Response;
      try {
        response = await fetcher(`https://api.pexels.com/v1/${words ? "search" : "curated"}?${params}`, {
          headers: { Authorization: apiKey },
          signal: AbortSignal.timeout(10_000),
          // Repeating a search within the hour doesn't use up the request limit.
          next: { revalidate: 3600 },
        } as RequestInit);
      } catch {
        throw new ProviderError(504, "Pexels didn't respond. Check your connection and try again.");
      }
      if (response.status === 401 || response.status === 403) {
        throw new ProviderError(502, "Pexels didn't accept the API key. Check PEXELS_API_KEY in .env.local, then restart the site.");
      }
      if (response.status === 429) {
        throw new ProviderError(429, "You've reached the Pexels search limit for now. Try again later.");
      }
      if (!response.ok) throw new ProviderError(502, "Pexels had a problem. Try again in a moment.");

      const body = await response.json().catch(() => null);
      if (!Array.isArray(body?.photos)) throw new ProviderError(502, "Pexels sent something unexpected. Try again in a moment.");
      return {
        images: body.photos.map(toAsset),
        total: body.total_results ?? body.photos.length,
        nextPage: body.next_page ? page + 1 : null,
      };
    },
  };
}
