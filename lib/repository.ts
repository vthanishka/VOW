import type { Library } from "./types.ts";
import { DEFAULT_BACKGROUND } from "./boards.ts";
import { emptyLibrary } from "./workspaces.ts";

/**
 * Reads and writes the library in the browser's storage. To move to a cloud
 * database later, replace this file and the hook that uses it, not the pages.
 */

export const STORAGE_KEY = "vow:library";
/** Where data was kept before the product was renamed. It's still read, and never deleted. */
export const OLD_STORAGE_KEY = "visync:workspaces";
/** Raise this if the saved shape changes, and convert older data in parse(). */
const VERSION = 3;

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
const flag: Check = (v) => typeof v === "boolean";
const oneOf = (...allowed: unknown[]): Check => (v) => allowed.includes(v);
const isPlaced = shape({
  id, x: number, y: number, width: size, height: size, rotation: number, opacity: number, locked: flag, hidden: flag,
});
const kinds: Record<string, Check> = {
  image: shape({ imageId: id }),
  text: shape({
    text, font: oneOf("serif", "sans"), fontSize: size, italic: flag, align: oneOf("left", "center", "right"), color: text,
  }),
  note: shape({ text, color: text }),
  shape: shape({ shape: oneOf("rectangle", "ellipse"), color: text }),
  sticker: shape({ sticker: text, color: text }),
};
const isElement: Check = (v) => {
  const type = (v as { type?: string } | null)?.type ?? "";
  return isPlaced(v) && Object.hasOwn(kinds, type) && kinds[type](v);
};
const isDate: Check = (v) => text(v) && /^\d{4}-\d{2}-\d{2}$/.test(v as string);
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
    background: shape({ color: text, pattern: oneOf("plain", "dots") }),
  })),
  yearbooks: list(shape({ id, year: number, title: text, closing: text, createdAt: text })),
  memories: list(shape({
    id, yearbookId: id, date: isDate, title: text, note: text, category: text,
    imageId: textOrNull, boardId: textOrNull, highlight: flag, createdAt: text,
  })),
});

/** Brings data from earlier versions up to today's shape. */
function upgrade(version: number, data: Record<string, unknown>): unknown {
  const upgraded = { ...emptyLibrary(), ...data };
  if (version < 3 && Array.isArray(upgraded.boards)) {
    upgraded.boards = upgraded.boards.map((board) => ({
      ...board,
      background: DEFAULT_BACKGROUND,
      elements: board.elements.map((e) => ({ ...e, opacity: 1, locked: false, hidden: false })),
    }));
  }
  return upgraded;
}

/** Returns null if the saved text is damaged or in a format we don't know. */
export function parse(raw: string): Library | null {
  try {
    const saved = JSON.parse(raw);
    const version = saved?.version;
    if (![1, 2, VERSION].includes(version)) return null;
    const data = version < VERSION ? upgrade(version, saved.data) : saved.data;
    if (!isLibrary(data)) return null;
    const library = data as Library;
    const { workspaces, images, groups, yearbooks, boards } = library;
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
      boards: library.boards.map((b) => ({ ...b, elements: b.elements.filter((e) => e.type !== "image" || known(e)) })),
      memories: library.memories
        .filter((m) => yearbooks.some((y) => y.id === m.yearbookId))
        .map((m) => ({
          ...m,
          imageId: m.imageId && known({ imageId: m.imageId }) ? m.imageId : null,
          boardId: boards.some((b) => b.id === m.boardId) ? m.boardId : null,
        })),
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
    ...library.boards.flatMap((b) => b.elements.map((e) => (e.type === "image" ? e.imageId : ""))),
    ...library.memories.map((m) => m.imageId ?? ""),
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
