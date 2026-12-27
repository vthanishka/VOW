import { UserError } from "./names.ts";
import type { Library, Vow } from "./types.ts";

/**
 * Promises to yourself. A vow typed on the home page waits in this browser until
 * someone is logged in, then joins their things. Each comes back after a year.
 */

/** The most that still reads well behind the plane on the home page. */
export const LONGEST = 80;
const MOST = 300;
const WAITING = "vow:waiting-vows";
const WEEK = 7 * 86_400_000, YEAR = 365 * 86_400_000;

export function makeVow(library: Library, input: string, now = new Date(), id: string = crypto.randomUUID()): Library {
  const text = input.trim().replace(/\s+/g, " ").slice(0, LONGEST);
  if (!text) throw new UserError("Write your vow first.");
  const vows = library.vows ?? [];
  if (vows.length >= MOST) throw new UserError(`You can keep ${MOST} vows. Delete one you don’t need.`);
  return { ...library, vows: [{ id, text, createdAt: now.toISOString() }, ...vows] };
}
const change = (library: Library, id: string, with_: Partial<Vow>): Library =>
  ({ ...library, vows: (library.vows ?? []).map((v) => (v.id === id ? { ...v, ...with_ } : v)) });
/** Marks a vow as kept, or takes that back. */
export const keepVow = (library: Library, id: string, on: string | undefined) => change(library, id, { kept: on });
/** Not to be asked about again until next year. */
export const askedAbout = (library: Library, id: string, now = new Date()) => change(library, id, { asked: now.toISOString() });
export const deleteVow = (library: Library, id: string): Library => ({ ...library, vows: (library.vows ?? []).filter((v) => v.id !== id) });

/** One to look back at: a year or more old, not kept yet, and not asked about in the last year. */
export function yearOldVow(library: Library, now = Date.now()): Vow | null {
  const longAgo = (date: string) => now - Date.parse(date) >= YEAR;
  return (library.vows ?? []).findLast((v) => !v.kept && longAgo(v.createdAt) && (!v.asked || longAgo(v.asked))) ?? null;
}

type Waiting = { id: string; text: string; at: number; /** Who wrote it. Null if nobody was logged in. */ by: string | null };
type Store = Pick<Storage, "getItem" | "setItem" | "removeItem">;
function waiting(storage: Store): Waiting[] {
  try {
    const list = JSON.parse(storage.getItem(WAITING) ?? "[]");
    return Array.isArray(list) ? list.filter((w) => w && typeof w.id === "string" && typeof w.text === "string" && Number.isFinite(w.at)) : [];
  } catch {
    return [];
  }
}
/** False if this browser won't store anything. */
export function holdVow(storage: Store, text: string, by: string | null, now = Date.now()): boolean {
  try {
    storage.setItem(WAITING, JSON.stringify([...waiting(storage), { id: crypto.randomUUID(), text, at: now, by }].slice(-20)));
    return true;
  } catch {
    return false;
  }
}
/** The ones for this person: their own, and any from the last week that nobody was logged in for. */
export const waitingFor = (storage: Store, id: string | null, now = Date.now()) => waiting(storage).filter((w) => (w.by === null ? now - w.at < WEEK : w.by === id));
export function letGo(storage: Store, ids: string[], now = Date.now()) {
  const left = waiting(storage).filter((w) => !ids.includes(w.id) && now - w.at < 60 * WEEK && (w.by !== null || now - w.at < WEEK));
  if (left.length) storage.setItem(WAITING, JSON.stringify(left));
  else storage.removeItem(WAITING);
}
/** Adding the same one twice changes nothing, so two tabs can't double it. */
export const addVows = (library: Library, list: Waiting[]) =>
  list.reduce((l, w) => ((l.vows ?? []).some((v) => v.id === w.id) || !w.text.trim() ? l : makeVow(l, w.text, new Date(w.at), w.id)), library);
