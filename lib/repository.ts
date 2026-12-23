import type { Library } from "./types.ts";
import { emptyLibrary } from "./workspaces.ts";

/**
 * Reads and writes the library in the browser's storage. To move to a cloud
 * database later, replace this file and the hook that uses it, not the pages.
 */

export const STORAGE_KEY = "vow:library";
/** Where data was kept before the product was renamed. It's still read, and never deleted. */
export const OLD_STORAGE_KEY = "visync:workspaces";
/** Raise this if the saved shape changes, and convert older data in parse(). */
const VERSION = 2;

type TextStorage = Pick<Storage, "getItem" | "setItem">;

type Check = (value: unknown) => boolean;
const text: Check = (v) => typeof v === "string";
const textOrNull: Check = (v) => v === null || text(v);
const id: Check = (v) => text(v) && v !== "";
const number: Check = (v) => Number.isFinite(v);
const size: Check = (v) => number(v) && (v as number) > 0;
const list = (check: Check): Check => (v) => Array.isArray(v) && v.every(check);
const shape = (fields: Record<string, Check>): Check => (v) =>
  typeof v === "object" && v !== null &&
  Object.entries(fields).every(([key, check]) => check((v as Record<string, unknown>)[key]));

const isImage = shape({
  id, provider: text, title: text, thumbUrl: text, fullUrl: text, sourceUrl: textOrNull,
  creator: textOrNull, creatorUrl: textOrNull, width: size, height: size, color: text,
});
const isEntries = list(shape({ imageId: id, addedAt: text }));
const isWorkspaces = list(shape({ id, name: id, createdAt: id, updatedAt: id }));
const isElement = shape({
  id, type: (v) => v === "image", imageId: id, x: number, y: number, width: size, height: size, rotation: number,
});
const isLibrary = shape({
  workspaces: isWorkspaces,
  images: (v) => typeof v === "object" && v !== null && Object.values(v).every(isImage),
  saved: isEntries,
  basket: isEntries,
  groups: list(shape({ id, workspaceId: id, name: id })),
  collections: list(shape({
    id, workspaceId: id, groupId: textOrNull, name: id, createdAt: text, updatedAt: text, imageIds: list(id),
  })),
  boards: list(shape({
    id, workspaceId: id, name: id, width: size, height: size, createdAt: text, updatedAt: text, elements: list(isElement),
  })),
});

/** Returns null if the saved text is damaged or in a format we don't know. */
export function parse(raw: string): Library | null {
  try {
    const saved = JSON.parse(raw);
    let data = saved?.data;
    if (saved?.version === 1) data = { ...emptyLibrary(), ...data };
    else if (saved?.version !== VERSION) return null;
    if (!isLibrary(data)) return null;
    const library = data as Library;
    const { workspaces, images, groups } = library;
    if (!workspaces.length || new Set(workspaces.map((w) => w.id)).size !== workspaces.length) return null;
    // Drop links to anything missing, so pages never meet a broken one.
    const known = (e: { imageId: string }) => Object.hasOwn(images, e.imageId);
    return {
      ...library,
      activeId: workspaces.some((w) => w.id === library.activeId) ? library.activeId : workspaces[0].id,
      saved: library.saved.filter(known),
      basket: library.basket.filter(known),
      collections: library.collections.map((c) => ({
        ...c,
        groupId: groups.some((g) => g.id === c.groupId) ? c.groupId : null,
        imageIds: c.imageIds.filter((imageId) => known({ imageId })),
      })),
      boards: library.boards.map((b) => ({ ...b, elements: b.elements.filter(known) })),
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
    ...library.basket.map((e) => e.imageId),
    ...library.collections.flatMap((c) => c.imageIds),
    ...library.boards.flatMap((b) => b.elements.map((e) => e.imageId)),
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
