import { isElement, isImage } from "./repository.ts";
import type { BoardBackground, BoardElement, ImageAsset } from "./types.ts";

/**
 * A board several people change at once. Each item is saved on its own, so two
 * people moving different things never undo each other's work. This file only
 * holds the rules. lib/rooms-store.ts does the talking to the database.
 */

export type Page = { width: number; height: number; background: BoardBackground };
export type Content = { elements: BoardElement[]; background: BoardBackground };
/** One saved thing: an item with its place in the stack, or the page itself. */
export type Entry = { item: BoardElement; z: number } | { item: Page; z: 0 };
export type Change = [id: string, entry: Entry | null];

/** The page is saved among the items, under this name. */
export const PAGE = "page";
/** The name of the room's live channel is kept here. It isn't part of the picture. */
export const LIVE = "live";
export const BLANK: Page = { width: 1920, height: 1080, background: { color: "#ffffff", pattern: "plain" } };

const PATTERNS = ["plain", "dots", "lined", "grid", "speckled"];
const isSide = (v: unknown) => typeof v === "number" && v >= 200 && v <= 4000;
const isPage = (v: Partial<Page> | null) =>
  isSide(v?.width) && isSide(v?.height) && typeof v?.background?.color === "string" && PATTERNS.includes(v.background.pattern);

/** Reads what someone else's browser sent. Null for anything damaged. */
export function readEntry(id: string, data: Record<string, unknown>): Entry | null {
  try {
    const item = JSON.parse(String(data.content));
    if (id === PAGE) return isPage(item) ? { item, z: 0 } : null;
    return isElement(item) && item.id === id && Number.isFinite(data.z) ? { item, z: data.z as number } : null;
  } catch {
    return null;
  }
}

const PICTURE = /^(https:\/\/|\/(?!\/)|data:image\/(webp|jpeg|png);base64,)/;
const webLink = (url: string | null) => (url && /^https:\/\//.test(url) ? url : null);
/** A link that isn't an ordinary web address is dropped, and so is a picture from an odd place. */
export function readImage(data: Record<string, unknown>): ImageAsset | null {
  try {
    const image = JSON.parse(String(data.content));
    if (!isImage(image) || !PICTURE.test(image.thumbUrl) || !PICTURE.test(image.fullUrl)) return null;
    return { ...image, sourceUrl: webLink(image.sourceUrl), creatorUrl: webLink(image.creatorUrl) };
  } catch {
    return null;
  }
}

/**
 * New stacking numbers for the fewest items. Whatever is already in the right
 * order keeps its number, and what moved gets one in between its neighbours.
 */
export function orderKeys(ids: string[], zOf: (id: string) => number | undefined): Map<string, number> {
  const before = (a: string, b: string) => zOf(a)! < zOf(b)! || (zOf(a) === zOf(b) && a < b);
  const known = ids.filter((id) => zOf(id) !== undefined);
  // The longest run that already goes upwards.
  const ends: number[] = [], previous: number[] = [];
  known.forEach((id, i) => {
    let low = 0, high = ends.length;
    while (low < high) {
      const middle = (low + high) >> 1;
      if (before(known[ends[middle]], id)) low = middle + 1;
      else high = middle;
    }
    previous[i] = low ? ends[low - 1] : -1;
    ends[low] = i;
  });
  const keep = new Set<string>();
  for (let i = ends.at(-1) ?? -1; i >= 0; i = previous[i]) keep.add(known[i]);

  const changed = new Map<string, number>();
  for (let i = 0; i < ids.length; i++) {
    if (keep.has(ids[i])) continue;
    let end = i;
    while (end < ids.length && !keep.has(ids[end])) end++;
    const low = i ? zOf(ids[i - 1])! : undefined, high = end < ids.length ? zOf(ids[end])! : undefined;
    const count = end - i;
    const step = low !== undefined && high !== undefined ? (high - low) / (count + 1) : 1;
    if (step < 1e-6) return new Map(ids.map((id, n) => [id, n + 1] as const).filter(([id, z]) => zOf(id) !== z));
    const start = low ?? (high === undefined ? 0 : high - count - 1);
    for (let n = 0; n < count; n++) changed.set(ids[i + n], start + step * (n + 1));
    i = end - 1;
  }
  return changed;
}

/** What one edit did to each thing it touched, so it can be put back. */
type Patch = Map<string, { before: Entry | null; after: Entry | null }>;
type Step = { patch: Patch; name: string | null };

const MAX_STEPS = 100;
const same = (a: Entry | null | undefined, b: Entry | null | undefined) =>
  a === b || (a ? Boolean(b) && JSON.stringify(a.item) === JSON.stringify(b!.item) : !b);

export class SharedBoard {
  /** What the database says. */
  private saved = new Map<string, Entry>();
  /** What you changed that the database hasn't confirmed yet. It shows on top. Null means removed. */
  private mine = new Map<string, Entry | null>();
  private toSend = new Set<string>();
  private past: Step[] = [];
  private future: Step[] = [];
  now: Content = { elements: [], background: BLANK.background };

  get page(): Page {
    return (this.entry(PAGE)?.item as Page | undefined) ?? BLANK;
  }
  get canUndo() { return this.past.length > 0; }
  get canRedo() { return this.future.length > 0; }
  get waiting() { return this.mine.size > 0; }
  get hasUnsent() { return this.toSend.size > 0; }

  /** An item as it is now. */
  at(id: string) { return id === PAGE ? null : (this.entry(id) as { item: BoardElement; z: number } | null); }

  private entry(id: string): Entry | null {
    const mine = this.mine.get(id);
    return mine !== undefined ? mine : this.saved.get(id) ?? null;
  }

  private refresh() {
    const all: { item: BoardElement; z: number }[] = [];
    for (const id of new Set([...this.saved.keys(), ...this.mine.keys()])) {
      const entry = id === PAGE ? null : this.entry(id);
      if (entry) all.push(entry as { item: BoardElement; z: number });
    }
    all.sort((a, b) => a.z - b.z || (a.item.id < b.item.id ? -1 : 1));
    this.now = { elements: all.map((e) => e.item), background: this.page.background };
  }

  /** Something arrived from the database. */
  receive(changes: Change[]) {
    for (const [id, entry] of changes) {
      const old = this.saved.get(id);
      if (!entry) this.saved.delete(id);
      // Keeping the same object when nothing changed saves the canvas from drawing it again.
      else this.saved.set(id, old && same(old, entry) ? ({ item: old.item, z: entry.z } as Entry) : entry);
    }
    this.refresh();
  }

  private put(id: string, entry: Entry | null) {
    this.mine.set(id, entry);
    this.toSend.add(id);
  }

  /** Edits that share a step, such as one drag or one burst of typing, undo together. */
  edit(change: (content: Content) => Content, step: string | null = null): boolean {
    const before = this.now, after = change(before);
    if (after === before) return false;
    const patch: Patch = new Map();
    const old = new Map(before.elements.map((e) => [e.id, e]));
    const zs = orderKeys(after.elements.map((e) => e.id), (id) => (old.has(id) ? this.entry(id)?.z : undefined));
    for (const item of after.elements) {
      const known = old.get(item.id) ? this.entry(item.id) : null;
      if (old.get(item.id) !== item || zs.has(item.id)) patch.set(item.id, { before: known, after: { item, z: zs.get(item.id) ?? known!.z } });
      old.delete(item.id);
    }
    for (const id of old.keys()) patch.set(id, { before: this.entry(id), after: null });
    if (after.background !== before.background) {
      patch.set(PAGE, { before: this.entry(PAGE) ?? { item: BLANK, z: 0 }, after: { item: { ...this.page, background: after.background }, z: 0 } });
    }
    if (!patch.size) return false;
    for (const [id, { after: entry }] of patch) this.put(id, entry);

    const last = this.past.at(-1);
    if (last && step !== null && last.name === step) {
      for (const [id, { before: was, after: is }] of patch) last.patch.set(id, { before: last.patch.has(id) ? last.patch.get(id)!.before : was, after: is });
    } else {
      this.past = [...this.past, { patch, name: step }].slice(-MAX_STEPS);
    }
    this.future = [];
    this.refresh();
    return true;
  }

  /** Puts back only what you did. Anything a friend has changed since is left the way they made it. */
  private go(from: Step[], to: Step[], back: boolean): boolean {
    const step = from.pop();
    if (!step) return false;
    const other: Patch = new Map();
    for (const [id, { before, after }] of step.patch) {
      const now = this.entry(id);
      if (!same(now, back ? after : before)) continue;
      const next = back ? before : after;
      this.put(id, next);
      other.set(id, back ? { before: next, after: now } : { before: now, after: next });
    }
    // The next edit starts a step of its own.
    if (other.size) to.push({ patch: other, name: null });
    if (from.length) from[from.length - 1] = { ...from[from.length - 1], name: null };
    this.refresh();
    return true;
  }
  undo() { return this.go(this.past, this.future, true); }
  redo() { return this.go(this.future, this.past, false); }

  /** Everything that still has to be sent. Call sent() or failed() with the same list afterwards. */
  take(): Change[] {
    const list = [...this.toSend].map((id): Change => [id, this.mine.get(id) ?? null]);
    this.toSend.clear();
    return list;
  }
  sent(list: Change[]) {
    // Something changed again in the meantime is still on its way.
    for (const [id, entry] of list) if (!this.toSend.has(id) && (this.mine.get(id) ?? null) === entry) this.mine.delete(id);
    this.refresh();
  }
  failed(list: Change[]) {
    for (const [id] of list) if (this.mine.has(id)) this.toSend.add(id);
  }
}
