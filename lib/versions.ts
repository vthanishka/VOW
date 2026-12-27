import { isElement } from "./repository.ts";
import type { Board, BoardBackground, BoardElement, ImageAsset } from "./types.ts";

/**
 * How your boards looked before. Kept only in this browser's database, apart from
 * everything else, so a full history can never get in the way of saving a board.
 */

export type Version = {
  boardId: string;
  /** When the board stopped looking like this, in milliseconds. */
  at: number;
  elements: BoardElement[];
  background: BoardBackground;
  /** The details of its pictures, as the library forgets pictures nothing uses. */
  images: ImageAsset[];
};
type Look = { elements: BoardElement[]; background: BoardBackground };

const MINUTE = 60_000, HOUR = 60 * MINUTE, DAY = 24 * HOUR;
export const GAP = 4 * MINUTE;
export const MOST_VERSIONS = 30;

/** Enough time has gone by, or a lot was just taken away. */
export function worthKeeping(before: Look, after: Look, sinceLast: number): boolean {
  if (!before.elements.length) return false;
  if (sinceLast >= GAP) return true;
  const left = new Set(after.elements.map((e) => e.id)), gone = before.elements.filter((e) => !left.has(e.id)).length;
  return gone >= 3 || (gone > 0 && gone === before.elements.length);
}

/** Which versions to let go: the older they are, the fewer are kept. Takes and gives times. */
export function tooMany(times: number[], now: number): number[] {
  const newest = [...times].sort((a, b) => b - a), kept: number[] = [];
  const seen = new Set<string>();
  for (const at of newest) {
    const age = now - at;
    // Everything from the last hour, then one every two hours, then one a day.
    const slot = age < HOUR ? `${at}` : age < DAY ? `h${Math.floor(at / (2 * HOUR))}` : `d${Math.floor(at / DAY)}`;
    if (seen.has(slot) || kept.length >= MOST_VERSIONS) continue;
    seen.add(slot);
    kept.push(at);
  }
  return times.filter((at) => !kept.includes(at));
}

/** "Today, 15:04" */
export function versionTime(at: number, now = new Date()): string {
  const date = new Date(at), day = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const days = Math.round((day(now) - day(date)) / DAY);
  const name = days === 0 ? "Today" : days === 1 ? "Yesterday" : date.toLocaleDateString("en-GB", { day: "numeric", month: "long", ...(date.getFullYear() !== now.getFullYear() && { year: "numeric" }) });
  return `${name}, ${date.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}`;
}

let opening: Promise<IDBDatabase> | null = null;
function open(): Promise<IDBDatabase> {
  opening ??= new Promise((resolve, reject) => {
    const request = indexedDB.open("vow-versions", 1);
    request.onupgradeneeded = () => request.result.createObjectStore("versions", { keyPath: ["boardId", "at"] });
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  opening.catch(() => (opening = null));
  return opening;
}

/** Runs one piece of work and waits until it's really written. */
async function versions<T>(mode: IDBTransactionMode, work: (store: IDBObjectStore, done: (value: T) => void) => void): Promise<T | undefined> {
  const database = await open();
  return new Promise((resolve, reject) => {
    const transaction = database.transaction("versions", mode);
    let result: T | undefined;
    transaction.oncomplete = () => resolve(result);
    transaction.onabort = transaction.onerror = () => reject(transaction.error);
    work(transaction.objectStore("versions"), (value) => { result = value; });
  });
}
const ofBoard = (boardId: string) => IDBKeyRange.bound([boardId, 0], [boardId, Infinity]);

/**
 * Keeps how a board looked, when it's worth keeping. `after` is what it's about to become,
 * or null to keep it whatever happens. Fails only when the browser can't store it.
 */
export async function keepVersion(boardId: string, before: Look, after: Look | null, images: Record<string, ImageAsset>): Promise<void> {
  if (!before.elements.length) return;
  const now = Date.now();
  await versions("readwrite", (store) => {
    const keys = store.getAllKeys(ofBoard(boardId));
    keys.onsuccess = () => {
      const times = keys.result.map((key) => (key as [string, number])[1]), last = times.at(-1) ?? 0;
      if (after && !worthKeeping(before, after, now - last)) return;
      const look = JSON.stringify([before.elements, before.background]);
      const put = () => {
        const used = new Set(before.elements.flatMap((e) => (e.type === "image" ? [e.imageId] : [])));
        store.put({
          boardId, at: Math.max(now, last + 1), elements: before.elements, background: before.background,
          images: [...used].flatMap((id) => (images[id] ? [images[id]] : [])),
        } satisfies Version);
        for (const at of tooMany([...times, now], now)) if (at !== now) store.delete([boardId, at]);
      };
      if (!last) return put();
      const newest = store.get([boardId, last]);
      // The same look isn't kept twice.
      newest.onsuccess = () => { if (JSON.stringify([newest.result?.elements, newest.result?.background]) !== look) put(); };
    };
  });
}

/** Newest first. Anything damaged is left out. */
export async function versionsOf(boardId: string): Promise<Version[]> {
  const found = await versions<Version[]>("readonly", (store, done) => {
    const all = store.getAll(ofBoard(boardId));
    all.onsuccess = () => done(all.result);
  });
  return (found ?? []).filter((v) => Array.isArray(v.elements) && v.elements.every(isElement) && Array.isArray(v.images) && v.background).reverse();
}

export const forgetVersions = (boardId: string) => versions("readwrite", (store) => { store.delete(ofBoard(boardId)); });

/**
 * Lets go of the history of boards that are gone, such as ones deleted on another device.
 * `isKept` says whether a board is still in any library here. The rest get a day, in case their library is only on its way.
 * Gives back the photos of your own that older versions still need.
 */
export async function tidyVersions(isKept: (boardId: string) => boolean, prefix: string): Promise<Set<string>> {
  const needed = new Set<string>();
  await versions("readwrite", (store) => {
    const all = store.getAll();
    all.onsuccess = () => {
      const list = all.result as Version[], newest = new Map<string, number>();
      for (const v of list) newest.set(v.boardId, Math.max(newest.get(v.boardId) ?? 0, v.at));
      for (const v of list) {
        if (!isKept(v.boardId) && Date.now() - newest.get(v.boardId)! > DAY) store.delete([v.boardId, v.at]);
        else for (const image of v.images ?? []) if (image.id.startsWith(prefix)) needed.add(image.id);
      }
    };
  });
  return needed;
}

/** What the board list and previews need to draw one. */
export const versionBoard = (board: Board, version: Version): Board => ({ ...board, elements: version.elements, background: version.background });
