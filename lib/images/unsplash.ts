import type { ImageAsset } from "../types.ts";
import { CATEGORIES, ProviderError, type ImageProvider } from "./search.ts";

/** https://unsplash.com/documentation. Photos are shown from Unsplash's own addresses, credited, and counted when someone keeps one. */

const PAGE_SIZE = 30;
const FROM = "utm_source=vow&utm_medium=referral";
/** With fewer photos than this, a search is tried again with fewer words. */
const ENOUGH = 10;

/** What the front page and each category look for, a few at a time, so every page is a mix. */
const FEED = [
  "aesthetic outfit", "pastel sky", "cozy bedroom aesthetic", "matcha latte", "paris street", "flower bouquet pink", "best friends laughing", "study desk aesthetic", "gold jewelry",
  "beach sunset girl", "makeup vanity", "minimal apartment", "city lights night", "journal coffee", "pilates", "dream house", "concert lights", "croissant breakfast", "convertible car", "silk dress",
  "travel window plane", "vinyl records", "skincare flatlay", "graduation", "picnic aesthetic", "disco ball", "mountain lake", "indian wedding", "new york skyline", "strawberry dessert",
];
const CATEGORY_WORDS: Record<string, string[]> = {
  fashion: ["outfit aesthetic", "street style women", "handbag heels"], beauty: ["makeup aesthetic", "skincare flatlay", "long hair woman"], wellness: ["pilates", "yoga morning", "healthy breakfast"],
  love: ["best friends laughing", "couple sunset", "holding hands"], study: ["study desk aesthetic", "library books", "handwritten notes"], lifestyle: ["slow morning coffee", "picnic aesthetic", "journal coffee"],
  travel: ["travel aesthetic", "european summer", "airplane window"], interiors: ["cozy bedroom aesthetic", "minimal apartment", "living room sofa"], art: ["art studio", "ceramics", "gallery paintings"],
  photography: ["vintage camera", "film photography portrait", "polaroid"], movies: ["cinema", "movie projector", "popcorn theatre"], music: ["concert lights", "vinyl records", "guitar aesthetic"],
  technology: ["laptop desk setup", "iphone aesthetic", "headphones"], food: ["dessert aesthetic", "brunch table", "matcha latte"], nature: ["wildflowers", "ocean waves", "mountain lake"],
  architecture: ["european architecture", "modern architecture", "arches building"],
};

type UnsplashPhoto = {
  id: string;
  width: number;
  height: number;
  color: string | null;
  description: string | null;
  alt_description: string | null;
  urls: { raw: string };
  links: { html: string; download_location: string };
  likes?: number;
  user: { name: string; links: { html: string } };
};
type Found = { total: number; total_pages: number; results: UnsplashPhoto[] };

const credited = (url: string) => `${url}${url.includes("?") ? "&" : "?"}${FROM}`;
// The address already carries a code that must stay, so the size is added to the end.
const sized = (url: string, width: number) => `${url}${url.includes("?") ? "&" : "?"}w=${width}&q=80&auto=format&fit=max`;

function toAsset(photo: UnsplashPhoto): ImageAsset {
  const words = (photo.alt_description ?? photo.description ?? "").trim();
  return {
    id: `unsplash:${photo.id}`,
    provider: "unsplash",
    title: words.charAt(0).toUpperCase() + words.slice(1, 100),
    thumbUrl: sized(photo.urls.raw, 640),
    fullUrl: sized(photo.urls.raw, 1600),
    sourceUrl: credited(photo.links.html),
    creator: photo.user.name,
    creatorUrl: credited(photo.user.links.html),
    width: photo.width,
    height: photo.height,
    color: photo.color ?? "#d3e2fc",
    downloadUrl: photo.links.download_location,
  };
}

async function ask(url: string, key: string, fetcher: typeof fetch, keepFor: number): Promise<Response> {
  let response: Response;
  try {
    response = await fetcher(url, {
      headers: { Authorization: `Client-ID ${key}`, "Accept-Version": "v1" },
      signal: AbortSignal.timeout(10_000),
      // Repeating a search doesn't use up the hourly limit.
      ...(keepFor && { next: { revalidate: keepFor } }),
    } as RequestInit);
  } catch {
    throw new ProviderError(504, "Unsplash didn't respond. Check your connection and try again.");
  }
  if (response.status === 401) throw new ProviderError(502, "Unsplash didn't accept the key. Check UNSPLASH_ACCESS_KEY, then restart the site.");
  if (response.status === 403 || response.status === 429) throw new ProviderError(429, "You've reached the Unsplash limit for this hour.");
  if (!response.ok) throw new ProviderError(502, "Unsplash had a problem. Try again in a moment.");
  return response;
}

/** Unsplash puts the closest photos first. Well-loved ones move up a few places, but never past clearly closer ones. */
function lovedFirst(photos: UnsplashPhoto[]): UnsplashPhoto[] {
  return photos.map((photo, i) => ({ photo, place: i - Math.min(8, Math.log2((photo.likes ?? 0) + 1)) })).sort((a, b) => a.place - b.place).map((p) => p.photo);
}

/** One from each list in turn, each photo once. */
function mix(lists: UnsplashPhoto[][]): UnsplashPhoto[] {
  const mixed = new Map<string, UnsplashPhoto>();
  for (let i = 0; i < PAGE_SIZE; i++) for (const list of lists) if (list[i]) mixed.set(list[i].id, mixed.get(list[i].id) ?? list[i]);
  return [...mixed.values()];
}

export function unsplashProvider(accessKey: string, fetcher: typeof fetch = fetch): ImageProvider {
  async function find(query: string, page: number, orientation: string): Promise<Found> {
    const params = new URLSearchParams({ query, page: String(page), per_page: String(PAGE_SIZE), content_filter: "high" });
    if (orientation) params.set("orientation", orientation === "square" ? "squarish" : orientation);
    const body = await (await ask(`https://api.unsplash.com/search/photos?${params}`, accessKey, fetcher, 24 * 3600)).json().catch(() => null);
    if (!Array.isArray(body?.results)) throw new ProviderError(502, "Unsplash sent something unexpected. Try again in a moment.");
    return body;
  }

  return {
    id: "unsplash",
    async search({ query, category, orientation, page }) {
      const words = CATEGORIES.find((c) => c.id === category)?.term;
      if (query) {
        // Someone who types "paris" inside Food wants food in Paris. If that finds little, what they typed matters more.
        const tries = [...new Set([[query, words].filter(Boolean).join(" "), query, query.split(/\s+/).slice(-2).join(" "), query.split(/\s+/).at(-1)!])];
        for (const [i, wanted] of tries.entries()) {
          const found = await find(wanted, page, orientation);
          if (found.total >= ENOUGH || i === tries.length - 1) {
            return { images: lovedFirst(found.results).map(toAsset), total: found.total, nextPage: page < found.total_pages ? page + 1 : null };
          }
        }
      }
      // Tall photos make the prettiest wall. Three searches make one page, and the next page moves on to the next three.
      const list = CATEGORY_WORDS[category] ?? FEED, turns = Math.ceil(list.length / 3), turn = (page - 1) % turns;
      const found = await Promise.all(list.slice(turn * 3, turn * 3 + 3).map((wanted) => find(wanted, Math.floor((page - 1) / turns) + 1, orientation || "portrait")));
      const images = mix(found.map((f) => f.results)).map(toAsset);
      return { images, total: found.reduce((sum, f) => sum + f.total, 0), nextPage: images.length ? page + 1 : null };
    },
  };
}

const COUNT_ADDRESS = /^https:\/\/api\.unsplash\.com\/photos\/[\w-]+\/download(\?[\w=&%.-]*)?$/;
/** Unsplash asks to be told when someone chooses a photo, so its photographer gets the credit. */
export async function countUse(address: string, accessKey: string, fetcher: typeof fetch = fetch): Promise<boolean> {
  // The key only ever goes to Unsplash itself.
  if (!COUNT_ADDRESS.test(address)) return false;
  await ask(address, accessKey, fetcher, 0);
  return true;
}
