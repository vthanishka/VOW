import type { ImageAsset } from "../types.ts";

/** What every image source must offer. Add a source by writing another one of these. */
export interface ImageProvider {
  id: string;
  search(search: ImageSearch): Promise<ImagePage>;
}

export type ImageSearch = {
  query: string;
  category: string;
  orientation: string;
  color: string;
  page: number;
};

export type ImagePage = {
  images: ImageAsset[];
  total: number;
  nextPage: number | null;
  /** Set when a source adds other photos after the real matches: how many really match. */
  matches?: number;
  /** How many of the ones after those are close to what was asked for. */
  close?: number;
};

/** What /api/images sends to the browser. */
export type ImageResponse = ImagePage & {
  provider: string;
  /** Set when the photo source couldn't answer, so VOW's own photos are standing in. */
  resting?: boolean;
};

export class ProviderError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

/** `term` is added to the search words. "For you" is simply no category. */
export const CATEGORIES = [
  { id: "", label: "For you", term: "" },
  { id: "fashion", label: "Fashion", term: "fashion" },
  { id: "beauty", label: "Beauty", term: "beauty" },
  { id: "wellness", label: "Wellness", term: "wellness" },
  { id: "love", label: "Love & friends", term: "together" },
  { id: "study", label: "Study", term: "studying" },
  { id: "lifestyle", label: "Lifestyle", term: "lifestyle" },
  { id: "travel", label: "Travel", term: "travel" },
  { id: "interiors", label: "Interiors", term: "interior" },
  { id: "art", label: "Art & objects", term: "art" },
  { id: "photography", label: "Photography", term: "photography" },
  { id: "movies", label: "Movies", term: "cinema" },
  { id: "music", label: "Music", term: "music" },
  { id: "technology", label: "Technology", term: "technology" },
  { id: "food", label: "Food", term: "food" },
  { id: "nature", label: "Nature", term: "nature" },
  { id: "architecture", label: "Architecture", term: "architecture" },
];

export const ORIENTATIONS = ["portrait", "landscape", "square"];
export const COLORS = ["red", "orange", "yellow", "green", "turquoise", "blue", "violet", "pink", "brown", "black", "gray", "white"];

/** Reads a search from a web address, ignoring anything we don't recognise. */
export function parseSearch(params: Pick<URLSearchParams, "get">): ImageSearch {
  const oneOf = (name: string, allowed: string[]) => {
    const value = params.get(name) ?? "";
    return allowed.includes(value) ? value : "";
  };
  const page = Number(params.get("page"));
  return {
    query: (params.get("q") ?? "").trim().slice(0, 100),
    category: oneOf("category", CATEGORIES.map((c) => c.id)),
    orientation: oneOf("orientation", ORIENTATIONS),
    color: oneOf("color", COLORS),
    page: Number.isInteger(page) && page >= 1 && page <= 1000 ? page : 1,
  };
}

/** Typing something new looks everywhere. Keeping the old category would turn "India" into "India food". Clicking a category afterwards narrows it. */
export function newSearch(before: ImageSearch, query: string): ImageSearch {
  return { ...before, query, category: query.trim() && query.trim() !== before.query ? "" : before.category, page: 1 };
}

/** The opposite of parseSearch, without the page number. */
export function searchToQuery({ query, category, orientation, color }: ImageSearch): string {
  const entries = Object.entries({ q: query, category, orientation, color }).filter(([, value]) => value);
  return new URLSearchParams(entries).toString();
}
