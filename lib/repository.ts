import type { Library } from "./types.ts";
import { DEFAULT_BACKGROUND } from "./boards.ts";
import { FONTS } from "./fonts.ts";
import { SHAPES } from "./shapes.ts";
import { emptyLibrary } from "./workspaces.ts";
import { reviewItemFrom } from "./yearbooks.ts";

/**
 * Reads and writes the library in the browser's storage. To move to a cloud
 * database later, replace this file and the hook that uses it, not the pages.
 */

export const STORAGE_KEY = "vow:library";
/** Where data was kept before the product was renamed. It's still read, and never deleted. */
export const OLD_STORAGE_KEY = "visync:workspaces";
/** Raise this if the saved shape changes, and convert older data in parse(). */
const VERSION = 4;

type TextStorage = Pick<Storage, "getItem" | "setItem">;

type Check = (value: unknown) => boolean;
const text: Check = (v) => typeof v === "string";
const textOrNull: Check = (v) => v === null || text(v);
const optional = (check: Check): Check => (v) => v === undefined || check(v);
const id: Check = (v) => text(v) && v !== "";
const number: Check = (v) => Number.isFinite(v);
const size: Check = (v) => number(v) && (v as number) > 0;
const list = (check: Check): Check => (v) => Array.isArray(v) && v.every(check);
const shape = (fields: Record<string, Check>): Check => (v) =>
  typeof v === "object" && v !== null &&
  Object.entries(fields).every(([key, check]) => check((v as Record<string, unknown>)[key]));

export const isImage = shape({
  id, provider: text, title: text, thumbUrl: text, fullUrl: text, sourceUrl: textOrNull,
  creator: textOrNull, creatorUrl: textOrNull, width: size, height: size, color: text, downloadUrl: optional(text),
});
const isEntries = list(shape({ imageId: id, addedAt: text }));
const isWorkspaces = list(shape({ id, name: id, createdAt: id, updatedAt: id }));
const flag: Check = (v) => typeof v === "boolean";
const oneOf = (...allowed: unknown[]): Check => (v) => allowed.includes(v);
const isPlaced = shape({
  id, x: number, y: number, width: size, height: size, rotation: number, opacity: number, locked: flag, hidden: flag, name: optional(text),
});
const isFont = oneOf(...FONTS.map((f) => f.id));
const isPaper = oneOf("plain", "dots", "lined", "grid", "speckled");
const kinds: Record<string, Check> = {
  image: shape({
    imageId: id, frame: optional(oneOf("none", "print", "polaroid", "thin", "arch", "oval")), fit: optional(oneOf("fill", "fit")),
    crop: optional(shape({ x: number, y: number, zoom: size })),
  }),
  text: shape({
    text, font: isFont, fontSize: size, italic: flag, align: oneOf("left", "center", "right"), color: text,
    weight: optional(oneOf(400, 600, 700)), lineHeight: optional(size),
  }),
  note: shape({ text, color: text, paper: optional(isPaper), font: optional(isFont) }),
  shape: shape({
    shape: oneOf(...SHAPES.map((s) => s.id)), color: text, radius: optional(number), border: optional(shape({ color: text, width: number })),
  }),
  sticker: shape({ sticker: text, color: text }),
  material: shape({ material: text, color: text }),
};
export const isElement: Check = (v) => {
  const type = (v as { type?: string } | null)?.type ?? "";
  return isPlaced(v) && Object.hasOwn(kinds, type) && kinds[type](v);
};
const isDate: Check = (v) => text(v) && /^\d{4}-\d{2}-\d{2}$/.test(v as string);
const isMonth: Check = (v) => Number.isInteger(v) && (v as number) >= 0 && (v as number) <= 11;
const isChapter = shape({
  month: isMonth, title: text, subtitle: text, reflection: text, paper: isPaper,
  stickers: list(shape({ id, sticker: text, color: text, x: number, y: number, rotation: number })),
  look: optional(text),
  places: optional(list(shape({ id, x: number, y: number, width: size, rotation: number }))),
  ink: optional(list(shape({ id, color: text, size, points: list(number) }))),
});
const isReviewItem = shape({ id, section: text, title: text, text, memoryId: textOrNull, imageId: textOrNull });
const isLibrary = shape({
  workspaces: isWorkspaces,
  images: (v) => typeof v === "object" && v !== null && Object.values(v).every(isImage),
  saved: isEntries,
  stickers: optional(list(id)),
  groups: list(shape({ id, workspaceId: id, name: id })),
  collections: list(shape({
    id, workspaceId: id, groupId: textOrNull, name: id, description: text, createdAt: text, updatedAt: text, imageIds: list(id), color: optional(text),
  })),
  boards: list(shape({
    id, workspaceId: id, name: id, width: size, height: size, createdAt: text, updatedAt: text, elements: list(isElement),
    background: shape({ color: text, pattern: isPaper }),
  })),
  yearbooks: list(shape({
    id, year: number, title: text, subtitle: text, coverId: textOrNull, closing: text, createdAt: text,
    chapters: list(isChapter), review: list(isReviewItem),
  })),
  memories: list(shape({
    id, yearbookId: id, date: isDate, title: text, note: text, category: text,
    tags: list(text), location: text, imageIds: list(id), boardId: textOrNull, elementId: textOrNull, highlight: flag, createdAt: text,
  })),
  achievements: list(shape({
    id, yearbookId: id, month: isMonth, category: text, title: text, note: text, date: (v) => v === "" || isDate(v),
    imageId: textOrNull, memoryId: textOrNull, createdAt: text, updatedAt: text,
  })),
});

/** Brings data from earlier versions up to today's shape. */
// Old data has old shapes, so it isn't typed here. isLibrary() checks the result.
function upgrade(version: number, { basket, ...data }: Record<string, any>): unknown {
  const upgraded: Record<string, any> = { ...emptyLibrary(), ...data };
  if (version < 3 && Array.isArray(upgraded.boards)) {
    upgraded.boards = upgraded.boards.map((board: any) => ({
      ...board,
      background: DEFAULT_BACKGROUND,
      elements: board.elements.map((e: any) => ({ ...e, opacity: 1, locked: false, hidden: false })),
    }));
  }
  if (version < 4) {
    // The Basket is gone. Whatever was in it moves to Saved, so nothing is lost.
    if (Array.isArray(basket)) {
      const kept = new Set(upgraded.saved.map((e: any) => e.imageId));
      upgraded.saved = [...upgraded.saved, ...basket.filter((e) => !kept.has(e.imageId))]
        .sort((a, b) => String(b.addedAt).localeCompare(String(a.addedAt)));
    }
    upgraded.collections = upgraded.collections.map((c: any) => ({ description: "", ...c }));
    upgraded.memories = upgraded.memories.map(({ imageId, ...m }: any) => ({
      tags: [], location: "", elementId: null, imageIds: imageId ? [imageId] : [], ...m,
    }));
    upgraded.yearbooks = upgraded.yearbooks.map((y: any) => ({
      subtitle: "", coverId: null, chapters: [],
      review: upgraded.memories.filter((m: any) => m.yearbookId === y.id && m.highlight).map(reviewItemFrom),
      ...y,
    }));
  }
  return upgraded;
}

/** Returns null if the saved text is damaged or in a format we don't know. */
export function parse(raw: string): Library | null {
  try {
    const saved = JSON.parse(raw);
    const version = saved?.version;
    if (![1, 2, 3, VERSION].includes(version)) return null;
    const data = version < VERSION ? upgrade(version, saved.data) : saved.data;
    if (!isLibrary(data)) return null;
    const library = data as Library;
    const { workspaces, images, groups, yearbooks, boards } = library;
    if (!workspaces.length || new Set(workspaces.map((w) => w.id)).size !== workspaces.length) return null;
    // Drop links to anything missing, so pages never meet a broken one.
    const known = (e: { imageId: string }) => Object.hasOwn(images, e.imageId);
    const knownOrNull = (imageId: string | null) => (imageId && known({ imageId }) ? imageId : null);
    return {
      ...library,
      activeId: workspaces.some((w) => w.id === library.activeId) ? library.activeId : workspaces[0].id,
      saved: library.saved.filter(known),
      ...(library.stickers && { stickers: library.stickers.filter((imageId) => known({ imageId })) }),
      collections: library.collections.map((c) => ({
        ...c,
        groupId: groups.some((g) => g.id === c.groupId) ? c.groupId : null,
        imageIds: c.imageIds.filter((imageId) => known({ imageId })),
      })),
      boards: library.boards.map((b) => ({ ...b, elements: b.elements.filter((e) => e.type !== "image" || known(e)) })),
      memories: library.memories
        .filter((m) => yearbooks.some((y) => y.id === m.yearbookId))
        .map((m) => ({
          ...m,
          imageIds: m.imageIds.filter((imageId) => known({ imageId })),
          boardId: boards.some((b) => b.id === m.boardId) ? m.boardId : null,
        })),
      yearbooks: yearbooks.map((y) => ({
        ...y,
        coverId: knownOrNull(y.coverId),
        review: y.review.map((r) => ({ ...r, imageId: knownOrNull(r.imageId) })),
      })),
      achievements: library.achievements
        .filter((a) => yearbooks.some((y) => y.id === a.yearbookId))
        .map((a) => ({ ...a, imageId: knownOrNull(a.imageId) })),
    };
  } catch {
    return null;
  }
}

export function read(raw: string | null): { library: Library; damaged: boolean } {
  if (raw === null) return { library: emptyLibrary(), damaged: false };
  const library = parse(raw);
  return library ? { library, damaged: false } : { library: emptyLibrary(), damaged: true };
}

/** The newest saved text: under today's name, or the old one if nothing has been saved since. */
export function load(storage: Pick<Storage, "getItem">): string | null {
  return storage.getItem(STORAGE_KEY) ?? storage.getItem(OLD_STORAGE_KEY);
}

/** Forgets image details nothing uses any more, to save space. */
function forgetUnusedImages(library: Library): Library {
  const used = new Set([
    ...library.saved.map((e) => e.imageId),
    ...(library.stickers ?? []),
    ...library.collections.flatMap((c) => c.imageIds),
    ...library.boards.flatMap((b) => b.elements.map((e) => (e.type === "image" ? e.imageId : ""))),
    ...library.memories.flatMap((m) => m.imageIds),
    ...library.achievements.map((a) => a.imageId ?? ""),
    ...library.yearbooks.flatMap((y) => y.chapters.flatMap((c) => c.stickers.map((s) => s.sticker))),
    ...library.yearbooks.flatMap((y) => [y.coverId ?? "", ...y.review.map((r) => r.imageId ?? "")]),
  ]);
  return { ...library, images: Object.fromEntries(Object.entries(library.images).filter(([key]) => used.has(key))) };
}

/**
 * Applies a change to the newest saved data, so a second open tab isn't
 * overwritten. Damaged data is copied to a backup key before being replaced.
 */
export function update(storage: TextStorage, change: (library: Library) => Library) {
  const raw = load(storage);
  const { library, damaged } = read(raw);
  const next = forgetUnusedImages(change(library));
  if (damaged && raw !== null) storage.setItem(`${STORAGE_KEY}:backup-${Date.now()}`, raw);
  storage.setItem(STORAGE_KEY, JSON.stringify({ version: VERSION, data: next }));
}
