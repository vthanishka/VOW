import {
  forgetUnusedImages, isAchievement, isBoard, isCollection, isEntry, isGroup, isIds, isImage, isMemory, isVow, isWorkspace, isYearbook,
} from "./repository.ts";
import type { ImageAsset, Library } from "./types.ts";
import { emptyLibrary } from "./workspaces.ts";

/**
 * The library cut into records, one for each thing someone made, so that two
 * devices changing different things never undo each other's work. This file only
 * holds the rules. lib/cloud.ts does the talking to the database.
 */

/** Parents come first, so nothing ever arrives before the thing it belongs to. */
export const TYPES = ["workspace", "group", "board", "yearbook", "collection", "saved", "stickers", "memory", "achievement", "vow"] as const;
export type RecordType = (typeof TYPES)[number];
/** A record carries the details of its own pictures, so it never depends on another one arriving. */
export type Item = { type: RecordType; value: unknown; images: ImageAsset[] };
/** Null means it was deleted. */
export type Incoming = [key: string, item: Item | null];
/** What the account is known to hold: each record's key, and a fingerprint of what's in it. */
export type Known = Record<string, string>;

const LISTS = {
  workspace: ["workspaces", isWorkspace], group: ["groups", isGroup], board: ["boards", isBoard], yearbook: ["yearbooks", isYearbook],
  collection: ["collections", isCollection], memory: ["memories", isMemory], achievement: ["achievements", isAchievement], vow: ["vows", isVow],
} as const;
type ListType = keyof typeof LISTS;
const isListType = (type: string): type is ListType => Object.hasOwn(LISTS, type);
export const typeOf = (key: string) => key.slice(0, key.indexOf(":")) as RecordType;
const idOf = (key: string) => key.slice(key.indexOf(":") + 1);
const STICKERS = "stickers:all";

/** The same things in the same order always read the same, however an object was put together. */
function steady(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(steady).join()}]`;
  if (typeof value !== "object" || value === null) return JSON.stringify(value) ?? "null";
  return `{${Object.entries(value).filter(([, v]) => v !== undefined).sort(([a], [b]) => (a < b ? -1 : 1)).map(([k, v]) => `${JSON.stringify(k)}:${steady(v)}`).join()}}`;
}
/** A short fingerprint. Picture details are left out, as sources reword those by themselves. */
export function fingerprint(value: unknown): string {
  const text = steady(value);
  let a = 0xdeadbeef, b = 0x41c6ce57;
  for (let i = 0; i < text.length; i++) {
    const c = text.charCodeAt(i);
    a = Math.imul(a ^ c, 2654435761);
    b = Math.imul(b ^ c, 1597334677);
  }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
  b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
  return (b >>> 0).toString(36) + (a >>> 0).toString(36);
}

function picturesIn(type: RecordType, value: any): string[] {
  switch (type) {
    case "board": return value.elements.flatMap((e: any) => (e.type === "image" ? [e.imageId] : []));
    case "yearbook": return [value.coverId, ...value.review.map((r: any) => r.imageId), ...value.chapters.flatMap((c: any) => c.stickers.map((s: any) => s.sticker))];
    case "collection": case "memory": return value.imageIds;
    case "saved": case "achievement": return [value.imageId];
    case "stickers": return value;
    default: return [];
  }
}

export function toRecords(library: Library): Map<string, Item> {
  const records = new Map<string, Item>();
  const put = (type: RecordType, id: string, value: unknown) => {
    const images = [...new Set(picturesIn(type, value))].flatMap((i) => (i && library.images[i] ? [library.images[i]] : []));
    records.set(`${type}:${id}`, { type, value, images });
  };
  for (const type of TYPES) {
    if (isListType(type)) for (const value of library[LISTS[type][0]] ?? []) put(type, value.id, value);
    else if (type === "saved") for (const entry of library.saved) put("saved", entry.imageId, entry);
    else if (library.stickers?.length) put("stickers", "all", library.stickers);
  }
  return records;
}

/** Reads a record that came over the internet. Null for anything damaged. */
export function readItem(key: string, data: unknown): Item | null {
  const type = typeOf(key), { value, images } = (data ?? {}) as { value?: any; images?: unknown };
  const fine = isListType(type) ? LISTS[type][1](value) && value.id === idOf(key)
    : type === "saved" ? isEntry(value) && value.imageId === idOf(key)
    : key === STICKERS && isIds(value);
  if (!fine) return null;
  return { type, value, images: Array.isArray(images) ? images.filter((i): i is ImageAsset => isImage(i)) : [] };
}

export type Changes = { put: [key: string, item: Item, print: string][]; gone: string[] };
/** What this browser has that the account doesn't yet, worked out by comparing, so nothing is forgotten when a tab closes. */
export function changesSince(library: Library, known: Known): Changes {
  const records = toRecords(library), put: Changes["put"] = [];
  for (const [key, item] of records) {
    const print = fingerprint(item.value);
    if (known[key] !== print) put.push([key, item, print]);
  }
  // Children go before their parents, the other way round from adding.
  const gone = Object.keys(known).filter((key) => !records.has(key)).sort((a, b) => TYPES.indexOf(typeOf(b)) - TYPES.indexOf(typeOf(a)));
  return { put, gone };
}

/** Puts records into a library, and makes sure everything still has a place to live. */
export function applyRecords(library: Library, changes: Incoming[]): Library {
  if (!changes.length && library.workspaces.length) return library;
  const next: Library = { ...library, images: { ...library.images } };
  const byType = new Map<RecordType, Map<string, Item | null>>();
  for (const [key, item] of changes) {
    const type = typeOf(key);
    if (!byType.has(type)) byType.set(type, new Map());
    byType.get(type)!.set(idOf(key), item);
    for (const image of item?.images ?? []) next.images[image.id] = image;
  }
  const merge = <T,>(list: T[], id: (value: T) => string, incoming: Map<string, Item | null>): T[] => {
    const left = new Map(incoming), merged: T[] = [];
    for (const old of list) {
      const change = left.get(id(old));
      left.delete(id(old));
      if (change !== null) merged.push(change ? (change.value as T) : old);
    }
    return [...merged, ...[...left.values()].flatMap((item) => (item ? [item.value as T] : []))];
  };
  for (const [type, incoming] of byType) {
    if (isListType(type)) (next as any)[LISTS[type][0]] = merge<{ id: string }>(library[LISTS[type][0]] ?? [], (v) => v.id, incoming);
    else if (type === "saved") next.saved = merge(library.saved, (e) => e.imageId, incoming).sort((a, b) => b.addedAt.localeCompare(a.addedAt));
    else if (type === "stickers") next.stickers = (incoming.get("all")?.value as string[] | undefined) ?? [];
  }
  if (byType.has("vow")) next.vows = [...next.vows!].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  next.yearbooks = [...next.yearbooks].sort((a, b) => b.year - a.year);
  if (!next.workspaces.length) next.workspaces = emptyLibrary().workspaces;
  if (!next.workspaces.some((w) => w.id === next.activeId)) next.activeId = next.workspaces[0].id;
  // Something made here while its workspace was deleted elsewhere moves to one that's left.
  const homes = new Set(next.workspaces.map((w) => w.id));
  const rehome = <T extends { workspaceId: string }>(list: T[]) => (list.every((i) => homes.has(i.workspaceId)) ? list : list.map((i) => (homes.has(i.workspaceId) ? i : { ...i, workspaceId: next.workspaces[0].id })));
  next.groups = rehome(next.groups);
  next.collections = rehome(next.collections);
  next.boards = rehome(next.boards);
  return forgetUnusedImages(next);
}

const editedAt = (value: unknown) => String((value as { updatedAt?: string } | undefined)?.updatedAt ?? "");

/**
 * Brings in what other devices changed. The newest edit of a thing wins, an edit
 * beats a deletion, and anything changed here but not sent yet is kept and sent next.
 */
export function receive(library: Library, known: Known, incoming: Incoming[]): { library: Library; known: Known } {
  const mine = toRecords(library), next = { ...known }, take: Incoming[] = [];
  for (const [key, item] of new Map(incoming)) {
    const here = mine.get(key), print = here && fingerprint(here.value), before = known[key];
    if (!item) {
      delete next[key];
      if (here && print === before) take.push([key, null]);
      continue;
    }
    const theirs = fingerprint(item.value);
    next[key] = theirs;
    // Nothing new from the other side: either we're the same, or only we changed it.
    if (theirs === print || theirs === before) continue;
    const onlyTheirs = !here || print === before;
    if (onlyTheirs || editedAt(item.value) > editedAt(here.value)) take.push([key, item]);
  }
  return { library: applyRecords(library, take), known: next };
}

/** After a very long time away, deletions are no longer listed. Whatever the account no longer has was deleted. */
export const missingFrom = (known: Known, incoming: Incoming[]): Incoming[] => {
  const there = new Set(incoming.map(([key]) => key));
  return Object.keys(known).filter((key) => !there.has(key)).map((key) => [key, null]);
};

const joined = (a: string, b: string) => (!a || a === b ? b || a : b ? `${a}\n\n${b}` : a);
const both = <T,>(mine: T[], theirs: T[], id: (value: T) => string) => {
  const have = new Set(mine.map(id));
  return [...mine, ...theirs.filter((v) => !have.has(id(v)))];
};
/** Whether there's anything in it that someone would miss. */
export const hasThings = (l: Library) =>
  l.saved.length + l.boards.length + l.collections.length + l.groups.length + l.yearbooks.length + (l.stickers?.length ?? 0) + (l.vows?.length ?? 0) > 0 || l.workspaces.length > 1;

/**
 * Adds what was made before accounts to someone's own library. Doing it twice
 * changes nothing. Two yearbooks for one year become one, with everything from both.
 */
export function addOldLibrary(library: Library, old: Library): Library {
  const sameId = (v: { id: string }) => v.id;
  const fresh = !hasThings(library);
  const yearOf = new Map(library.yearbooks.map((y) => [y.year, y]));
  const bookId = new Map(old.yearbooks.map((y) => [y.id, yearOf.get(y.year)?.id ?? y.id]));
  const yearbooks = library.yearbooks.map((mine) => {
    const other = old.yearbooks.find((y) => y.year === mine.year);
    if (!other || other.id === mine.id) return mine;
    return {
      ...mine, subtitle: mine.subtitle || other.subtitle, coverId: mine.coverId ?? other.coverId, review: both(mine.review, other.review, sameId),
      closing: mine.closing.includes(other.closing) ? mine.closing : joined(mine.closing, other.closing),
      chapters: [
        ...mine.chapters.map((c) => {
          const theirs = other.chapters.find((o) => o.month === c.month);
          return theirs ? {
            ...c, title: c.title || theirs.title, subtitle: c.subtitle || theirs.subtitle,
            reflection: c.reflection.includes(theirs.reflection) ? c.reflection : joined(c.reflection, theirs.reflection),
            stickers: both(c.stickers, theirs.stickers, sameId), ink: both(c.ink ?? [], theirs.ink ?? [], sameId), places: both(c.places ?? [], theirs.places ?? [], sameId),
          } : c;
        }),
        ...other.chapters.filter((o) => !mine.chapters.some((c) => c.month === o.month)),
      ],
    };
  });
  const stickers = [...new Set([...(library.stickers ?? []), ...(old.stickers ?? [])])];
  const moved = <T extends { yearbookId: string }>(list: T[]) => list.map((v) => ({ ...v, yearbookId: bookId.get(v.yearbookId) ?? v.yearbookId }));
  return forgetUnusedImages({
    ...library,
    images: { ...old.images, ...library.images },
    // A brand new account takes the old names too, in case the first workspace was renamed.
    workspaces: fresh ? both(old.workspaces, library.workspaces, sameId) : both(library.workspaces, old.workspaces, sameId),
    activeId: fresh ? old.activeId : library.activeId,
    saved: both(library.saved, old.saved, (e) => e.imageId).sort((a, b) => b.addedAt.localeCompare(a.addedAt)),
    ...(stickers.length && { stickers }),
    groups: both(library.groups, old.groups, sameId),
    collections: both(library.collections, old.collections, sameId),
    boards: both(library.boards, old.boards, sameId),
    yearbooks: [...yearbooks, ...old.yearbooks.filter((y) => !yearOf.has(y.year))].sort((a, b) => b.year - a.year),
    memories: both(library.memories, moved(old.memories), sameId),
    achievements: both(library.achievements, moved(old.achievements), sameId),
    ...((library.vows ?? old.vows) && { vows: both(library.vows ?? [], old.vows ?? [], sameId) }),
  });
}
