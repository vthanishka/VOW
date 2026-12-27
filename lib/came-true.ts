import type { Part } from "./materials.ts";
import type { Board, BoardElement, ImageAsset, Library } from "./types.ts";
import { UserError } from "./names.ts";
import { stickerLabel } from "./stickers.ts";
import { createYearbook, deleteMemory, saveMemory } from "./yearbooks.ts";

/** "It happened!": dreams on a board that came true, the stamp they get, and their memory in the Yearbook. */

/** Things that can be a dream. Shapes, tape and paper only decorate. */
export const canComeTrue = (e: BoardElement) => e.type === "image" || e.type === "text" || e.type === "note" || e.type === "sticker";
export const cameTrueCount = (board: Pick<Board, "elements">) => board.elements.filter((e) => e.cameTrue).length;

const pad = (n: number) => String(n).padStart(2, "0");
/** Today where the person is, like "2026-12-27". */
export const today = (now = new Date()) => `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;

/** "27 December 2026" */
export const longDate = (date: string) => new Date(`${date}T00:00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });

export function checkHappened(date: string, now = today()) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new UserError("Choose the day it happened.");
  if (date > now) throw new UserError("That day hasn’t come yet. Choose today or earlier.");
}

/** The memory that already belongs to this item, if there is one. */
export const memoryFor = (library: Library, boardId: string, elementId: string) =>
  library.memories.find((m) => m.boardId === boardId && m.elementId === elementId);

/** Puts the moment in that year's Yearbook, and starts the Yearbook if there isn't one yet. */
export function rememberDream(library: Library, dream: { boardId: string; elementId: string; title: string; date: string; note: string }, images: ImageAsset[]): Library {
  checkHappened(dream.date);
  if (memoryFor(library, dream.boardId, dream.elementId)) return library;
  const year = Number(dream.date.slice(0, 4));
  const next = library.yearbooks.some((y) => y.year === year) ? library : createYearbook(library, year);
  return saveMemory(next, null, {
    yearbookId: next.yearbooks.find((y) => y.year === year)!.id, date: dream.date, title: dream.title.slice(0, 100), note: dream.note.trim(),
    category: "Milestone", tags: ["dream come true"], location: "", boardId: dream.boardId, elementId: dream.elementId, highlight: false,
  }, images);
}

/** Takes the item's memory out of the Yearbook too. */
export function forgetDream(library: Library, boardId: string, elementId: string): Library {
  const memory = memoryFor(library, boardId, elementId);
  return memory ? deleteMemory(library, memory.id) : library;
}

export type StampSpot = { x: number; y: number; size: number; rotation: number };
type Box = { x: number; y: number; width: number; height: number; rotation: number };

/**
 * Where the stamp sits, measured from the item's own corner. It takes the first
 * corner that keeps it on the board, and stays the right way up on a turned item.
 * Stamps are drawn on top of everything, so nothing can hide a dream that came true.
 */
export function stampSpot(e: Box, board: { width: number; height: number }): StampSpot {
  const unit = Math.min(board.width, board.height);
  const size = Math.max(unit * 0.085, Math.min(unit * 0.17, Math.min(e.width, e.height) * 0.5));
  const inset = size * 0.24, turn = (e.rotation * Math.PI) / 180;
  const corners = [[e.width - inset, inset], [inset, inset], [e.width - inset, e.height - inset], [inset, e.height - inset], [e.width / 2, e.height / 2]];
  const [x, y] = corners.find(([cx, cy]) => {
    const dx = cx - e.width / 2, dy = cy - e.height / 2;
    const at = { x: e.x + e.width / 2 + dx * Math.cos(turn) - dy * Math.sin(turn), y: e.y + e.height / 2 + dx * Math.sin(turn) + dy * Math.cos(turn) };
    return at.x > size * 0.5 && at.x < board.width - size * 0.5 && at.y > size * 0.5 && at.y < board.height - size * 0.5;
  }) ?? corners[4];
  return { x, y, size, rotation: 9 - e.rotation };
}

/** A round seal with little bumps, in a 100 by 100 box. */
function seal(radius: number, bumps = 18): string {
  const at = (i: number) => {
    const angle = (i / bumps) * Math.PI * 2;
    return `${(50 + Math.sin(angle) * radius).toFixed(1)} ${(50 - Math.cos(angle) * radius).toFixed(1)}`;
  };
  const bump = (Math.sin(Math.PI / bumps) * radius * 1.05).toFixed(1);
  return `M${at(0)}${Array.from({ length: bumps }, (_, i) => `A${bump} ${bump} 0 0 1 ${at(i + 1)}`).join("")}Z`;
}
const HEART = "M50 26.3C44.7 22.3 42.6 19.8 42.6 16.9 42.6 14.5 44.4 12.9 46.5 12.9 48 12.9 49.3 13.7 50 15.1 50.7 13.7 52 12.9 53.5 12.9 55.6 12.9 57.4 14.5 57.4 16.9 57.4 19.8 55.3 22.3 50 26.3Z";
/** "it happened", traced from the site's heading font so it looks the same on the board, in previews and in downloads. */
const WORDS = "M46.6 29.6Q45.8 29.6 45.2 29Q44.6 28.5 44.6 27.7Q44.6 26.9 45.2 26.3Q45.8 25.7 46.6 25.7Q47.4 25.7 47.9 26.3Q48.5 26.9 48.5 27.7Q48.5 28.5 47.9 29Q47.4 29.6 46.6 29.6ZM46.3 50.2Q44.8 50.2 44 49Q43.2 47.7 42.8 45.8Q42.5 43.9 42.5 41.8Q42.5 40.1 42.7 38.4Q42.9 36.8 43.1 35.6Q43.4 34.4 43.6 33.8Q43.9 33.3 44.4 32.9Q45 32.5 45.9 32.5Q46.4 32.5 46.9 32.6Q46.5 34 46 36.5Q45.4 39 45.4 42.1Q45.4 43.1 45.4 44.3Q45.5 45.5 45.6 46.5Q45.8 47.5 46.1 48.2Q46.5 48.8 47.1 48.8H47.1Q47.4 48.8 47.8 48.5Q48.2 48.2 48.6 47.3Q49.2 46.1 49.8 44.3Q49.8 43.9 50.1 43.9Q50.3 43.9 50.3 44.4V44.6Q50.2 45.6 49.7 46.9Q49.2 48.3 48.4 49.2Q47.5 50.2 46.3 50.2ZM53.5 50.2Q52.3 50.2 51.6 49.4Q50.8 48.7 50.4 47.5Q50 46.3 49.9 45.1Q49.7 43.8 49.7 42.9V42.3Q49.8 41.8 49.8 40.4Q49.8 39.1 49.9 37.3Q50 35.5 50.2 33.7H48.9Q48.6 33.7 48.6 33.3Q48.6 33.1 48.7 32.8Q48.9 32.6 49.1 32.6H50.2Q50.4 30.7 50.6 29.2Q50.8 27.7 51.1 27Q51.3 26.6 51.8 26.2Q52.3 25.9 53.2 25.9Q53.5 25.9 53.8 25.9Q54.1 26 54.4 26Q54.2 26.7 53.9 28.5Q53.6 30.3 53.4 32.6H56.7Q57 32.6 57 33.1Q57 33.3 56.9 33.5Q56.8 33.7 56.5 33.7H53.3Q53.1 35.9 53 38.2Q52.9 40.6 52.8 42.6V43.5Q52.8 44.6 52.9 45.8Q53 47.1 53.3 47.9Q53.6 48.8 54.3 48.8H54.3Q54.6 48.8 55 48.5Q55.4 48.2 55.8 47.3Q56.2 46.7 56.4 45.9Q56.7 45.2 57 44.3Q57.1 43.9 57.3 43.9Q57.5 43.9 57.5 44.4V44.6Q57.4 45.6 56.9 46.9Q56.5 48.3 55.6 49.2Q54.7 50.2 53.5 50.2ZM23.1 71.1Q22.4 71.1 22 70.7Q21.5 70.2 21.4 69.5Q21.3 69.3 21.3 68.9Q21.3 68.6 21.3 68.3Q21.3 67.5 21.4 66.6Q21.5 65.7 21.6 65Q21.7 64.2 21.8 63.7Q21.9 63.2 21.9 62.8Q21.9 62.3 21.8 62Q21.7 61.7 21.5 61.7Q21.3 61.7 21.1 61.8Q20.9 62 20.7 62.3Q20.2 63 19.7 64.2Q19.2 65.4 18.9 66.9Q18.9 67.1 18.8 67.6Q18.8 68.1 18.7 68.7Q18.7 69.2 18.6 69.7Q18.6 70.1 18.5 70.3Q18.2 70.7 17.8 70.9Q17.5 71.1 17.1 71.1Q17.2 70.9 17.2 70.4Q17.2 69.8 17.3 69.1Q17.3 68.5 17.3 67.9Q17.3 67.3 17.3 66.7Q17.3 65.4 17.3 64Q17.2 62.7 17.1 61.3Q17.1 60.9 17 60.2Q17 59.4 17 58.6Q17 57.5 17.1 56.3Q17.2 55.2 17.5 54.2Q17.8 53.2 18.3 52.6Q18.8 51.9 19.6 51.9Q20.6 51.9 20.9 52.7Q21.3 53.4 21.3 54.5Q21.3 55.6 21 56.8Q20.8 58 20.5 59Q20.2 59.9 20.1 60.4Q19.7 61.3 19.3 62.3Q18.9 63.2 18.5 64.1L18.6 65.9Q18.8 64.8 19.3 63.7Q19.7 62.6 20.4 61.6Q20.8 61 21.3 60.5Q21.9 59.9 22.6 59.9Q23.4 59.9 23.6 60.4Q23.9 60.9 23.9 61.5Q23.9 62.1 23.8 62.6Q23.7 62.8 23.6 63.4Q23.5 64 23.4 64.8Q23.2 65.6 23.1 66.5Q23 67.3 23 68.1Q23 68.7 23.1 69.3Q23.4 70.2 23.9 70.2Q24.1 70.2 24.3 70Q24.8 69.7 25.1 69.1Q25.4 68.5 25.6 67.8Q25.7 67.5 25.9 67.5Q26.1 67.5 26.1 67.7V67.8Q26.1 68 26 68.3Q25.9 68.6 25.8 68.9Q25.5 69.8 24.8 70.5Q24.2 71.1 23.2 71.1ZM18.5 63Q19 61.8 19.5 60.4Q19.9 59 20.2 57.7Q20.5 56.3 20.5 55.2V55Q20.4 54.2 20.3 53.8Q20.2 53.3 19.9 53.3Q19.5 53.3 19.2 54.3Q18.9 55.4 18.7 56.9Q18.6 58.2 18.5 59.5Q18.5 60.8 18.5 62ZM32.9 71.1Q32.1 71.1 31.6 70.6Q31.1 70.1 30.9 69.4Q30.6 68.6 30.5 67.8Q30.4 67 30.4 66.4Q30.1 67.6 29.6 68.6Q29.2 69.7 28.6 70.4Q28.1 71.1 27.4 71.1H27.4Q26.8 71.1 26.4 70.5Q26 70 25.8 69Q25.6 68.1 25.6 67V66.8Q25.6 65.8 25.8 64.6Q25.9 63.4 26.4 62.3Q26.9 61.1 27.6 60.4Q28.4 59.7 29.7 59.7Q30.1 59.7 30.5 59.9Q30.9 60.1 31.1 60.5Q31.3 60.3 31.6 60.2Q31.9 60.1 32.3 60.1Q32.4 60.1 32.6 60.1Q32.8 60.1 33 60.2Q32.9 60.8 32.7 61.8Q32.5 62.8 32.3 64Q32.2 65.2 32.2 66.3V66.4Q32.2 66.9 32.2 67.5Q32.3 68.2 32.4 68.8Q32.5 69.4 32.8 69.8Q33 70.3 33.3 70.3H33.4Q33.6 70.3 33.8 70.1Q34 69.9 34.3 69.3Q34.7 68.6 35 67.4Q35.1 67.2 35.2 67.2Q35.3 67.2 35.3 67.5V67.6Q35.3 68.3 35 69.1Q34.7 69.9 34.2 70.5Q33.6 71.1 32.9 71.1ZM28.3 69Q28.7 69 29 68.5Q29.4 67.9 29.6 67.1Q29.9 66.2 30.1 65.5Q30.4 64.3 30.5 63.1Q30.6 61.9 30.9 60.8Q30.6 60.4 30.3 60.4Q29.7 60.4 29.1 61Q28.6 61.5 28.2 62.3Q27.8 63.1 27.6 64.3Q27.5 65.5 27.5 66.6Q27.5 66.8 27.5 67.1Q27.5 67.4 27.5 67.6Q27.6 68.4 27.8 68.7Q28 69 28.3 69ZM34.4 79.6Q33.5 79.6 33.1 78.8Q32.8 77.9 32.8 76.7Q32.8 76.1 32.8 75.5Q32.9 75 33 74.4Q33.1 73.6 33.3 72.8Q33.5 72 33.8 71.3Q34.1 70.3 34.6 69.4Q35 68.5 35 67.5V67.4Q35 65.9 34.9 64.6Q34.8 63.3 34.6 62.4Q34.5 61.5 34.3 61Q34.8 60.9 35.2 60.7Q35.5 60.5 35.8 60.5H36Q36.4 60.5 36.6 61Q36.7 61.4 36.7 62.1Q36.7 62.6 36.7 63.3Q36.7 64 36.8 64.9Q37.1 63.7 37.6 62.5Q38.1 61.3 38.6 60.5Q39.2 59.8 39.8 59.8Q40.6 59.8 41 60.3Q41.4 60.8 41.6 61.6Q41.8 62.4 41.8 63.2Q41.8 64 41.8 64.5Q41.8 65.6 41.6 66.7Q41.4 67.8 41 68.8Q40.5 69.8 39.7 70.4Q39 71 38 71Q37.2 71 36.9 70.7V71.8Q36.9 72.6 36.9 73.2Q36.9 73.9 36.8 74.3Q36.8 75.8 36.6 76.8Q36.3 78.1 35.8 78.8Q35.3 79.6 34.4 79.6ZM37.6 70.3Q38 70.3 38.3 70.1Q38.9 69.6 39.2 68.6Q39.6 67.6 39.8 66.6Q39.8 66.2 39.9 65.6Q39.9 65 39.9 64.3Q39.9 63.3 39.7 62.4Q39.6 61.5 39.1 61.5Q38.8 61.5 38.4 62.1Q38.1 62.6 37.8 63.4Q37.5 64.3 37.3 65.2Q37 66.2 36.8 67.1Q36.8 67.8 36.8 68.5Q36.8 69.3 36.8 70Q37.2 70.3 37.6 70.3ZM34.3 78.8Q34.4 78.8 34.6 78.6Q34.7 78.4 34.9 77.9Q35 77.3 35.1 76.2Q35.2 75.2 35.2 74.1Q35.2 72.9 35.1 71.7Q35.1 70.5 35 69.7Q34.8 70.3 34.5 71Q34.2 71.7 34 72.5Q33.8 73.4 33.6 74.4Q33.5 75.3 33.5 76.3Q33.5 77.1 33.6 77.9Q33.7 78.2 33.9 78.5Q34.1 78.8 34.3 78.8ZM42.6 79.6Q41.8 79.6 41.4 78.8Q41 77.9 41 76.7Q41 76.1 41.1 75.5Q41.1 75 41.2 74.4Q41.4 73.6 41.6 72.8Q41.8 72 42.1 71.3Q42.4 70.3 42.9 69.4Q43.3 68.5 43.3 67.5V67.4Q43.3 65.9 43.2 64.6Q43.1 63.3 42.9 62.4Q42.7 61.5 42.6 61Q43.1 60.9 43.4 60.7Q43.8 60.5 44.1 60.5H44.2Q44.7 60.5 44.8 61Q44.9 61.4 45 62.1Q45 62.6 45 63.3Q45 64 45 64.9Q45.4 63.7 45.9 62.5Q46.3 61.3 46.9 60.5Q47.5 59.8 48.1 59.8Q48.8 59.8 49.2 60.3Q49.7 60.8 49.8 61.6Q50 62.4 50.1 63.2Q50.1 64 50.1 64.5Q50.1 65.6 49.9 66.7Q49.7 67.8 49.2 68.8Q48.8 69.8 48 70.4Q47.3 71 46.2 71Q45.5 71 45.1 70.7V71.8Q45.1 72.6 45.1 73.2Q45.1 73.9 45.1 74.3Q45 75.8 44.8 76.8Q44.6 78.1 44.1 78.8Q43.6 79.6 42.7 79.6ZM45.9 70.3Q46.3 70.3 46.6 70.1Q47.2 69.6 47.5 68.6Q47.9 67.6 48 66.6Q48.1 66.2 48.1 65.6Q48.2 65 48.2 64.3Q48.2 63.3 48 62.4Q47.8 61.5 47.3 61.5Q47 61.5 46.7 62.1Q46.4 62.6 46.1 63.4Q45.8 64.3 45.5 65.2Q45.3 66.2 45.1 67.1Q45.1 67.8 45.1 68.5Q45.1 69.3 45.1 70Q45.4 70.3 45.9 70.3ZM42.5 78.8Q42.7 78.8 42.9 78.6Q43 78.4 43.1 77.9Q43.3 77.3 43.4 76.2Q43.4 75.2 43.4 74.1Q43.4 72.9 43.4 71.7Q43.3 70.5 43.3 69.7Q43.1 70.3 42.8 71Q42.5 71.7 42.3 72.5Q42.1 73.4 41.9 74.4Q41.7 75.3 41.7 76.3Q41.7 77.1 41.9 77.9Q42 78.2 42.2 78.5Q42.3 78.8 42.5 78.8ZM55 71.5Q53.7 71.5 53 70.7Q52.3 70 51.9 68.9Q51.6 67.8 51.6 66.8Q51.6 65.6 51.8 64.3Q52.1 63.1 52.6 62.1Q53.2 61.1 54 60.5Q54.8 59.9 56 59.9Q56.8 59.9 57.2 60.4Q57.7 60.8 57.7 61.8Q57.7 63 57 64Q56.4 65 55.5 65.6Q54.6 66.2 53.6 66.4V66.5Q53.6 67.5 53.8 68.4Q54 69.3 54.5 69.9Q55 70.4 55.8 70.4Q56.8 70.4 57.3 69.6Q57.8 68.8 58.1 67.5Q58.1 67.4 58.2 67.3Q58.3 67.2 58.3 67.2Q58.5 67.2 58.5 67.6Q58.4 68.2 58.2 68.8Q58 69.4 57.7 69.9Q57.3 70.6 56.6 71.1Q55.9 71.5 55 71.5ZM53.6 65.8Q54.4 65.6 55 65Q55.6 64.4 55.9 63.6Q56.3 62.8 56.3 62V61.9Q56.3 61.4 56.1 61Q56 60.6 55.6 60.6Q55.2 60.6 54.8 61.1Q54.5 61.5 54.3 62.2Q54 62.9 53.9 63.6Q53.7 64.3 53.7 64.9Q53.6 65.5 53.6 65.8ZM58.9 71.2Q58.5 71.2 58.3 70.9Q58.1 70.7 58.1 70Q58.1 69.9 58.1 69.8Q58.1 69.7 58.1 69.6Q58.1 69.1 58.2 68.3Q58.3 67.5 58.3 66.5Q58.3 65.5 58.3 64.5Q58.3 63.5 58.3 62.5Q58.2 61.6 58.1 61Q58.3 61 58.6 60.8Q58.9 60.5 59.3 60.5Q59.3 60.4 59.5 60.4Q59.9 60.4 60 60.9Q60.1 61.3 60.1 62Q60.1 62.5 60.1 63.1Q60.1 63.7 60 64.1Q60.3 63.3 60.6 62.7Q61 62.2 61.3 61.6Q61.7 61 62.1 60.5Q62.6 59.9 63.3 59.9Q64 59.9 64.3 60.4Q64.5 60.9 64.5 61.5Q64.5 61.8 64.5 62.1Q64.5 62.4 64.4 62.7Q64.4 62.8 64.4 63.6Q64.3 64.3 64.2 65.3Q64.1 66.3 64.1 67.3Q64.1 67.6 64.2 68.1Q64.2 68.5 64.3 69Q64.3 69.5 64.5 69.9Q64.7 70.2 65 70.2Q65.2 70.2 65.5 70Q65.8 69.8 66 69.5Q66.2 69.2 66.3 68.9Q66.4 68.6 66.5 68.4Q66.6 68.1 66.7 67.8Q66.8 67.5 67 67.5Q67.1 67.5 67.1 67.7V67.8Q67.1 68 67 68.3Q67 68.6 66.9 68.8Q66.6 69.8 66 70.5Q65.4 71.2 64.3 71.2Q63.6 71.2 63.2 70.6Q62.8 70.1 62.7 69.2Q62.6 68.7 62.5 68.3Q62.5 67.8 62.5 67.3Q62.5 66.1 62.7 65Q62.8 63.8 62.8 62.7Q62.8 62.4 62.7 62.1Q62.6 61.8 62.3 61.8Q62 61.8 61.6 62.3Q61.2 62.9 60.7 63.9Q60.3 65 60 66.4Q59.7 67.7 59.7 69.1Q59.7 69.9 59.8 70.8Q59.7 70.9 59.4 71.1Q59.1 71.2 58.9 71.2ZM70.2 71.5Q69 71.5 68.2 70.7Q67.5 70 67.2 68.9Q66.8 67.8 66.8 66.8Q66.8 65.6 67.1 64.3Q67.3 63.1 67.9 62.1Q68.4 61.1 69.2 60.5Q70.1 59.9 71.2 59.9Q72 59.9 72.4 60.4Q72.9 60.8 72.9 61.8Q72.9 63 72.3 64Q71.7 65 70.7 65.6Q69.8 66.2 68.8 66.4V66.5Q68.8 67.5 69 68.4Q69.2 69.3 69.7 69.9Q70.2 70.4 71 70.4Q72 70.4 72.5 69.6Q73 68.8 73.3 67.5Q73.4 67.4 73.4 67.3Q73.5 67.2 73.5 67.2Q73.8 67.2 73.8 67.6Q73.7 68.2 73.4 68.8Q73.2 69.4 73 69.9Q72.5 70.6 71.8 71.1Q71.2 71.5 70.2 71.5ZM68.8 65.8Q69.6 65.6 70.2 65Q70.8 64.4 71.2 63.6Q71.5 62.8 71.5 62V61.9Q71.5 61.4 71.4 61Q71.2 60.6 70.9 60.6Q70.4 60.6 70.1 61.1Q69.7 61.5 69.5 62.2Q69.3 62.9 69.1 63.6Q69 64.3 68.9 64.9Q68.8 65.5 68.8 65.8ZM80.4 71.1Q79.5 71.1 79.1 70.4Q78.6 69.6 78.5 68.4Q78.3 67.3 78.3 66Q78 67.2 77.5 68.4Q77 69.5 76.3 70.3Q75.7 71.1 75.1 71.1Q74.5 71.1 74.1 70.5Q73.7 70 73.5 69Q73.3 68.1 73.3 67Q73.3 66.3 73.5 65.3Q73.6 64.3 73.9 63.3Q74.2 62.4 74.6 61.5Q75.1 60.7 75.9 60.2Q76.6 59.7 77.6 59.7Q78.2 59.7 78.5 60Q78.6 58.6 78.6 57.4Q78.7 56.2 78.8 55.5Q78.9 55 79 54.4Q79.2 53.8 79.4 53.2Q79.7 52.7 80.1 52.3Q80.5 51.9 81 51.9Q81.7 51.9 82.1 52.3Q82.4 52.6 82.6 53.1Q82.7 53.6 82.7 54.2Q82.7 54.5 82.7 54.9Q82.6 55.2 82.6 55.5Q82.4 56.7 82 58.2Q81.6 59.7 81 61.1Q80.5 62.5 79.9 63.5Q79.9 63.6 79.9 64.2Q79.9 64.8 79.9 65.6Q79.9 66.4 79.9 67.2Q79.9 68 80.1 68.7Q80.2 69.4 80.4 69.8Q80.6 70.3 81 70.3Q81.3 70.3 81.6 69.9Q81.9 69.6 82.1 69.1Q82.3 68.6 82.5 68.1Q82.6 67.7 82.7 67.4Q82.7 67.2 82.9 67.2Q83 67.2 83 67.5V67.6Q83 68.3 82.7 69.1Q82.4 69.9 81.8 70.5Q81.2 71.1 80.4 71.1ZM79.9 62.4Q80.4 61.3 80.8 60Q81.2 58.7 81.5 57.4Q81.8 56 81.8 54.9Q81.8 54.7 81.8 54.5Q81.8 54.3 81.8 54.1Q81.7 53.8 81.6 53.5Q81.5 53.3 81.3 53.3Q81.2 53.3 81 53.4Q80.9 53.6 80.7 54Q80.7 54.2 80.6 55Q80.4 55.8 80.3 56.9Q80.2 57.9 80.1 59Q80 60.1 80 61Q79.9 61.9 79.9 62.2ZM75.9 69Q76.4 69 76.7 68.4Q77.1 67.8 77.4 66.9Q77.7 66.1 77.9 65.3Q78.2 64.3 78.3 63.3Q78.4 62.3 78.5 61.2L78.5 60.5Q78.3 60.4 78.1 60.4Q77.6 60.4 77 61Q76.4 61.5 76.1 62.3Q75.6 63.2 75.4 64.5Q75.2 65.8 75.2 66.9Q75.2 67.1 75.2 67.3Q75.2 67.5 75.2 67.6Q75.3 68.4 75.5 68.7Q75.7 69 75.9 69Z";

/** The "it happened" stamp, in a 100 by 100 box. Its middle is at 50, 50. */
export const STAMP: Part[] = [
  { d: seal(46.5), fill: "#ffffff" },
  { d: seal(42.5), fill: "#8e1230" },
  { d: "M50 10.5a39.5 39.5 0 1 0 .1 0Z", stroke: "#ffc9d9", strokeWidth: 1.2, opacity: 0.85 },
  { d: HEART, fill: "#ffa9cb" },
  { d: WORDS, fill: "#ffffff" },
];

/** A first go at what to call the moment. A file name says nothing, so uploads start blank. */
export function dreamTitle(e: BoardElement, images: Record<string, ImageAsset>): string {
  if (e.name) return e.name;
  if (e.type === "text" || e.type === "note") return e.text.trim().split("\n")[0].trim().slice(0, 100);
  if (e.type === "sticker") return stickerLabel(e.sticker);
  const image = e.type === "image" ? images[e.imageId] : undefined;
  return image && image.provider !== "upload" && image.provider !== "room" ? image.title.slice(0, 100) : "";
}
