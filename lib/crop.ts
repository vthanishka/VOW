import { cropBox, photoBox, type Box } from "./frames.ts";
import type { BoardElement, Cut, FrameName } from "./types.ts";

/** Cropping. Nothing is ever thrown away: an item only remembers which part of its picture to show. */

export type Size = { width: number; height: number };
export type CroppedElement = Extract<BoardElement, { type: "image" | "sticker" }>;
export const WHOLE: Cut = { x: 0, y: 0, width: 1, height: 1 };
/** The smallest part worth keeping, as a share of the picture. */
const LEAST = 0.05;

const clamp = (value: number, low: number, high: number) => Math.max(low, Math.min(high, value));

/** The part of the picture inside its cut, in the picture's own pixels. */
export const cutPart = (photo: Size, cut: Cut = WHOLE): Box => ({
  x: cut.x * photo.width, y: cut.y * photo.height, width: cut.width * photo.width, height: cut.height * photo.height,
});

/** What a photo really shows once its box has trimmed it too. */
export function shownPart(photo: Size, box: Size, e: Pick<Extract<BoardElement, { type: "image" }>, "cut" | "crop">): Box {
  const part = cutPart(photo, e.cut), inside = cropBox(part, box, e.crop);
  return { ...inside, x: part.x + inside.x, y: part.y + inside.y };
}

/** The same, as shares of the picture. This is where the crop window starts. */
export function currentCut(e: CroppedElement, photo: Size): Cut {
  if (e.type === "sticker" || e.fit === "fit") return e.cut ?? WHOLE;
  const part = shownPart(photo, photoBox(e.frame, e.width, e.height), e);
  return { x: part.x / photo.width, y: part.y / photo.height, width: part.width / photo.width, height: part.height / photo.height };
}

/** The opposite of photoBox: how big an item must be for its photo to be this big. */
function framed(frame: FrameName | undefined, { width, height }: Size): Size {
  const below = frame === "polaroid" ? 4.4 : 2;
  if (frame !== "print" && frame !== "thin" && frame !== "polaroid") return { width, height };
  const wide = width / 0.9, tall = height + wide * 0.05 * below;
  if (wide <= tall) return { width: wide, height: tall };
  const short = height / (1 - 0.05 * below);
  return { width: width + short * 0.1, height: short };
}

/** Shows only this part. The picture keeps its scale, and the item keeps its middle. */
export function applyCut(e: CroppedElement, photo: Size, next: Cut): CroppedElement {
  const now = currentCut(e, photo);
  const cut = next.width > 0.999 && next.height > 0.999 ? undefined : next;
  let size: Size;
  if (e.type === "sticker") size = { width: (e.width * next.width) / now.width, height: (e.height * next.height) / now.height };
  else {
    const box = photoBox(e.frame, e.width, e.height);
    const scale = Math.min(box.width / (now.width * photo.width), box.height / (now.height * photo.height));
    size = framed(e.frame, { width: next.width * photo.width * scale, height: next.height * photo.height * scale });
  }
  const placed = { ...size, x: e.x + (e.width - size.width) / 2, y: e.y + (e.height - size.height) / 2 };
  const { cut: _, ...rest } = e;
  if (rest.type === "sticker") return { ...rest, ...placed, ...(cut && { cut }) };
  const { crop: __, ...plain } = rest;
  return { ...plain, ...placed, ...(cut && { cut }) };
}

/** Slides the crop box, without letting it leave the picture. */
export const slideCut = (cut: Cut, dx: number, dy: number): Cut => ({
  ...cut, x: clamp(cut.x + dx, 0, 1 - cut.width), y: clamp(cut.y + dy, 0, 1 - cut.height),
});

export type Handle = "n" | "ne" | "e" | "se" | "s" | "sw" | "w" | "nw";

/** Pulls one handle. `ratio` is width over height in pixels, or null for any shape. The opposite side stays put. */
export function pullCut(cut: Cut, handle: Handle, dx: number, dy: number, ratio: number | null, photo: Size): Cut {
  const has = (side: string) => handle.includes(side);
  let { x: left, y: top } = cut, right = cut.x + cut.width, bottom = cut.y + cut.height;
  if (has("w")) left = clamp(left + dx, 0, right - LEAST);
  if (has("e")) right = clamp(right + dx, left + LEAST, 1);
  if (has("n")) top = clamp(top + dy, 0, bottom - LEAST);
  if (has("s")) bottom = clamp(bottom + dy, top + LEAST, 1);
  if (ratio === null) return { x: left, y: top, width: right - left, height: bottom - top };

  // In shares of the picture, the shape also depends on the picture's own shape.
  const share = ratio * (photo.height / photo.width);
  const across = has("w") || has("e"), down = has("n") || has("s");
  const middle = { x: cut.x + cut.width / 2, y: cut.y + cut.height / 2 };
  const roomX = has("w") ? right : has("e") ? 1 - left : 2 * Math.min(middle.x, 1 - middle.x);
  const roomY = has("n") ? bottom : has("s") ? 1 - top : 2 * Math.min(middle.y, 1 - middle.y);
  const wanted = across && down ? Math.max(right - left, (bottom - top) * share) : across ? right - left : (bottom - top) * share;
  const most = Math.min(roomX, roomY * share);
  const width = clamp(wanted, Math.min(most, Math.max(LEAST, LEAST * share)), most), height = width / share;
  return {
    x: has("w") ? right - width : has("e") ? left : middle.x - width / 2,
    y: has("n") ? bottom - height : has("s") ? top : middle.y - height / 2,
    width, height,
  };
}

/** The biggest box of this shape that fits, kept around the middle of the one before. */
export function shapeCut(cut: Cut, ratio: number, photo: Size): Cut {
  const share = ratio * (photo.height / photo.width);
  const width = Math.min(1, share), height = width / share;
  return slideCut({ x: cut.x + (cut.width - width) / 2, y: cut.y + (cut.height - height) / 2, width, height }, 0, 0);
}
