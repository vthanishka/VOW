import { fitBox, type Box } from "./frames.ts";

/** A board as a phone's lock screen. Works out sizes and colours. The dialog does the drawing. */

export const PHONE = { width: 1080, height: 2340 };
type Size = { width: number; height: number };

/** Which part of the board fills the phone. `at` goes from 0, the left or top, to 1. */
export function fillPart(board: Size, at: number): Box {
  const scale = Math.max(PHONE.width / board.width, PHONE.height / board.height);
  const width = PHONE.width / scale, height = PHONE.height / scale, share = Math.max(0, Math.min(1, at));
  return { x: (board.width - width) * share, y: (board.height - height) * share, width, height };
}
/** Which way there's something to choose: "across", "down", or null when the board is phone-shaped already. */
export function slides(board: Size): "across" | "down" | null {
  const part = fillPart(board, 0);
  if (board.width - part.width > board.width * 0.004) return "across";
  return board.height - part.height > board.height * 0.004 ? "down" : null;
}

/** The whole board, a little below the middle so it stays clear of the clock. */
export function fitPlace(board: Size): Box {
  const room = { x: 64, y: 560, width: PHONE.width - 128, height: 1540 };
  return board.height / board.width > 1.9 ? fitBox(board, { x: 64, y: 160, width: PHONE.width - 128, height: PHONE.height - 320 }) : fitBox(board, room);
}

/** Tall boards fill the screen nicely. Wide ones would lose too much. */
export const startsFilled = (board: Size) => board.width / board.height <= 0.72;

/** How big to draw the board so the wallpaper is sharp, without asking for more picture than a phone's browser can make. */
export function drawScale(board: Size): number {
  const wanted = Math.max(PHONE.width / board.width, PHONE.height / board.height);
  return Math.max(0.1, Math.min(4, Math.max(1, wanted), Math.sqrt(12_000_000 / (board.width * board.height))));
}

const hex = (rgb: number[]) => `#${rgb.map((n) => Math.round(n).toString(16).padStart(2, "0")).join("")}`;
/** The colours there's most of, each clearly different from the others and from the one it starts with. Takes red, green, blue and alpha for every pixel. */
export function mainColours(pixels: ArrayLike<number>, most: number, first: string): string[] {
  const groups = new Map<number, { count: number; sum: number[] }>();
  for (let i = 0; i + 3 < pixels.length; i += 4) {
    if (pixels[i + 3] < 200) continue;
    const key = (pixels[i] >> 5) * 64 + (pixels[i + 1] >> 5) * 8 + (pixels[i + 2] >> 5);
    const group = groups.get(key) ?? { count: 0, sum: [0, 0, 0] };
    group.count++;
    for (let c = 0; c < 3; c++) group.sum[c] += pixels[i + c];
    groups.set(key, group);
  }
  const start = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(first), chosen: number[][] = start ? [start.slice(1).map((n) => parseInt(n, 16))] : [];
  // Colourful ones count for more than greys.
  const ranked = [...groups.values()].map(({ count, sum }) => ({ count, rgb: sum.map((n) => n / count) }))
    .sort((a, b) => b.count * (30 + Math.max(...b.rgb) - Math.min(...b.rgb)) - a.count * (30 + Math.max(...a.rgb) - Math.min(...a.rgb)));
  for (const { rgb } of ranked) {
    if (chosen.length >= most) break;
    if (chosen.every((other) => Math.hypot(...other.map((n, i) => n - rgb[i])) > 52)) chosen.push(rgb);
  }
  return chosen.map(hex);
}
