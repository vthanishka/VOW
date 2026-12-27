import { boxAround, turnedBox } from "./arrange.ts";
import { keepOnBoard } from "./boards.ts";
import { isElement, isImage } from "./repository.ts";
import type { BoardElement, ImageAsset } from "./types.ts";

/**
 * Copying things from one board to another. They travel on the ordinary clipboard
 * under a name of their own, so whatever was copied last is always what's pasted.
 */

export const CLIP_TYPE = "application/x-vow-items";
const MOST = 200;

export type Clip = {
  /** The board they came from. */
  from: string;
  width: number;
  height: number;
  cut: boolean;
  elements: BoardElement[];
  images: ImageAsset[];
};

export function writeClip(board: { id: string; width: number; height: number }, elements: BoardElement[], images: Record<string, ImageAsset>, cut: boolean): string {
  const used = new Set(elements.flatMap((e) => (e.type === "image" ? [e.imageId] : [])));
  const clip: Clip = { from: board.id, width: board.width, height: board.height, cut, elements, images: [...used].flatMap((id) => (images[id] ? [images[id]] : [])) };
  return JSON.stringify(clip);
}

const safeAddress = (url: string) => /^(https:\/\/|\/(?!\/)|upload:|data:image\/)/.test(url);

/** Any website can put things on the clipboard, so nothing is taken on trust. Null when there's nothing usable. */
export function readClip(text: string): Clip | null {
  try {
    const clip = JSON.parse(text);
    if (typeof clip?.from !== "string" || !Array.isArray(clip.elements) || !Array.isArray(clip.images)) return null;
    if (![clip.width, clip.height].every((n) => Number.isFinite(n) && n > 0)) return null;
    const images: ImageAsset[] = clip.images.filter((i: unknown) => isImage(i) && safeAddress((i as ImageAsset).fullUrl) && safeAddress((i as ImageAsset).thumbUrl));
    const known = new Set(images.map((i) => i.id));
    const elements: BoardElement[] = clip.elements.filter((e: BoardElement) => isElement(e) && (e.type !== "image" || known.has(e.imageId))).slice(0, MOST);
    return elements.length ? { from: clip.from, width: clip.width, height: clip.height, cut: clip.cut === true, elements, images } : null;
  } catch {
    return null;
  }
}

/** What other apps get when these are pasted there: the words. */
export const clipWords = (elements: BoardElement[]) =>
  elements.flatMap((e) => ((e.type === "text" || e.type === "note") && e.text.trim() ? [e.text.trim()] : [])).join("\n\n");

const scaled = (e: BoardElement, by: number): BoardElement => {
  const placed = { ...e, x: e.x * by, y: e.y * by, width: e.width * by, height: e.height * by };
  if (placed.type === "text") return { ...placed, fontSize: Math.max(6, placed.fontSize * by) };
  if (placed.type === "shape") return { ...placed, ...(placed.radius && { radius: placed.radius * by }), ...(placed.border && { border: { ...placed.border, width: placed.border.width * by } }) };
  return placed;
};

/**
 * Where pasted things go. On their own board each paste lands a little further along.
 * On another they keep their places if those exist there, and otherwise sit in the middle, smaller if they must.
 * Something cut and put back is the same thing, so its stamp and its memory stay with it.
 */
export function placeClip(clip: Clip, board: { id: string; width: number; height: number }, here: string[], times: number): BoardElement[] {
  const taken = new Set(here), home = clip.from === board.id;
  if (home && clip.cut && clip.elements.every((e) => !taken.has(e.id))) return clip.elements.map((e) => keepOnBoard(e, board));
  let elements = clip.elements;
  let by = { x: 0, y: 0 };
  if (home) {
    const step = Math.round(Math.min(board.width, board.height) * 0.03) * (((times - 1) % 8) + 1);
    by = { x: step, y: step };
  } else {
    const wide = boxAround(elements.map(turnedBox)), scale = Math.min(1, (board.width * 0.92) / wide.width, (board.height * 0.92) / wide.height);
    if (scale < 1) elements = elements.map((e) => scaled(e, scale));
    const box = boxAround(elements.map(turnedBox));
    if (scale < 1 || times > 1 || box.x < 0 || box.y < 0 || box.x + box.width > board.width || box.y + box.height > board.height) {
      const step = Math.round(Math.min(board.width, board.height) * 0.03) * ((times - 1) % 8);
      by = { x: (board.width - box.width) / 2 - box.x + step, y: (board.height - box.height) / 2 - box.y + step };
    }
  }
  return elements.map((e) => keepOnBoard({ ...e, id: crypto.randomUUID(), x: e.x + by.x, y: e.y + by.y, locked: false, hidden: false, cameTrue: undefined }, board));
}

/** Words from another app, tidied up. Empty when there's nothing worth adding. */
export const pastedWords = (text: string) => text.replace(/\r\n?/g, "\n").replace(/[\u0000-\u0008\u000b-\u001f]/g, "").replace(/\n{3,}/g, "\n\n").trim().slice(0, 1000);
