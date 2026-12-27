import type { ImageAsset } from "../types.ts";
import { nearWords } from "./near.ts";
import { CATEGORIES, type ImageProvider } from "./search.ts";
import { STARTER_PHOTOS, type StarterPhoto } from "./starter-photos.ts";

/**
 * Searches the photos that come with VOW. Used without a photo key, and whenever the photo source is resting.
 * Photos that fit the words and the category come first, then the closest ones when few fit, then the rest,
 * so a page is always full. `matches` counts the first group and `close` the second.
 */

const PAGE_SIZE = 40;
/** With fewer real matches than this, the closest photos follow them. */
const ENOUGH = 14, MOST_CLOSE = 24;
const FILLER = new Set(["a", "an", "and", "the", "of", "in", "on", "at", "for", "with", "to", "my", "photo", "photos", "picture", "pictures", "image", "images", "aesthetic", "ideas", "inspo", "inspiration", "vision", "board", "dream"]);

/** Lower case, no accents, and "berries", "dresses" and "books" in the singular. */
function wordsIn(text: string): string[] {
  const words = text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];
  return words.map((word) => {
    if (word.length < 4 || word.endsWith("ss")) return word;
    if (word.endsWith("ies")) return `${word.slice(0, -3)}y`;
    return word.replace(/(?<=ss|sh|ch|x)es$|s$/, "");
  });
}

const labelOf = (category: string) => CATEGORIES.find((c) => c.id === category)?.label ?? "";

// One from each category in turn, so the first page is a mix.
const seen: Record<string, number> = {};
const PHOTOS = STARTER_PHOTOS.map((photo) => ({
  photo,
  turn: (seen[photo.category] = (seen[photo.category] ?? 0) + 1),
  words: wordsIn(`${photo.title} ${photo.words} ${photo.color} ${photo.category} ${labelOf(photo.category)}`),
})).sort((a, b) => a.turn - b.turn);

function toAsset(photo: StarterPhoto): ImageAsset {
  const url = `/photos/starter/${photo.id}.webp`;
  return {
    id: `starter:${photo.id}`,
    provider: "starter",
    title: photo.title,
    thumbUrl: url,
    fullUrl: url,
    sourceUrl: photo.page,
    creator: photo.artist,
    creatorUrl: photo.page,
    width: photo.width,
    height: photo.height,
    color: photo.hex,
  };
}

function orientationOf({ width, height }: StarterPhoto) {
  return width === height ? "square" : width > height ? "landscape" : "portrait";
}

export const starterProvider: ImageProvider = {
  id: "starter",
  async search({ query, category, orientation, color, page }) {
    const asked = wordsIn(query).filter((word) => !FILLER.has(word));
    const fits = (word: string, words: string[]) => words.some((w) => w === word || (word.length > 3 && w.startsWith(word)));
    const near = query ? [...new Set(wordsIn(nearWords(query)))] : [];
    const ranked = PHOTOS
      .filter(({ photo }) =>
        (!orientation || orientationOf(photo) === orientation) &&
        (!color || photo.color === color))
      .map(({ photo, words }) => {
        const score = asked.filter((word) => fits(word, words)).length, inside = !category || photo.category === category;
        // Earlier words in the list suit the search better.
        const nearness = near.reduce((sum, word, i) => sum + (fits(word, words) ? 1 / (i + 2) : 0), 0);
        return { photo, score, inside, nearness, matches: inside && (score > 0 || !query) };
      })
      .sort((a, b) => Number(b.matches) - Number(a.matches) || b.score - a.score || (b.matches ? 0 : b.nearness - a.nearness) || Number(b.inside) - Number(a.inside));
    const matches = ranked.filter((r) => r.matches).length;
    const close = matches >= ENOUGH ? 0 : Math.min(MOST_CLOSE, ranked.filter((r) => !r.matches && r.nearness > 0).length);
    const end = page * PAGE_SIZE;
    return {
      images: ranked.slice(end - PAGE_SIZE, end).map(({ photo }) => toAsset(photo)),
      total: ranked.length,
      nextPage: end < ranked.length ? page + 1 : null,
      ...((query || category) && { matches, close }),
    };
  },
};
