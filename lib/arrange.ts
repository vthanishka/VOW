import { keepOnBoard } from "./boards.ts";
import type { Box } from "./frames.ts";
import type { BoardElement } from "./types.ts";

/** Lining things up and spacing them out. Locked things never move, so the rest line up with them. */

export type Side = "left" | "centre" | "right" | "top" | "middle" | "bottom";
export type Direction = "across" | "down";
type Sides = { width: number; height: number };

/** The straight box round an item, however it's turned. */
export function turnedBox(e: Box & { rotation: number }): Box {
  const turn = (e.rotation * Math.PI) / 180, cos = Math.abs(Math.cos(turn)), sin = Math.abs(Math.sin(turn));
  const width = e.width * cos + e.height * sin, height = e.width * sin + e.height * cos;
  return { x: e.x + (e.width - width) / 2, y: e.y + (e.height - height) / 2, width, height };
}

/** The smallest box that holds them all. */
export function boxAround(boxes: Box[]): Box {
  const x = Math.min(...boxes.map((b) => b.x)), y = Math.min(...boxes.map((b) => b.y));
  return { x, y, width: Math.max(...boxes.map((b) => b.x + b.width)) - x, height: Math.max(...boxes.map((b) => b.y + b.height)) - y };
}

/** How far each item moves. Hidden things take no part. */
type Moves = Map<string, { dx?: number; dy?: number }>;
function move(elements: BoardElement[], moves: Moves, board: Sides): BoardElement[] {
  if (![...moves.values()].some(({ dx = 0, dy = 0 }) => Math.abs(dx) > 0.01 || Math.abs(dy) > 0.01)) return elements;
  return elements.map((e) => {
    const by = moves.get(e.id);
    return by ? keepOnBoard({ ...e, x: e.x + (by.dx ?? 0), y: e.y + (by.dy ?? 0) }, board) : e;
  });
}
const chosen = (elements: BoardElement[], ids: string[]) =>
  elements.filter((e) => ids.includes(e.id) && !e.hidden).map((e) => ({ id: e.id, locked: e.locked, box: turnedBox(e) }));

export function lineUp(elements: BoardElement[], ids: string[], side: Side, board: Sides): BoardElement[] {
  const items = chosen(elements, ids);
  if (items.length < 2) return elements;
  const fixed = items.filter((i) => i.locked), to = boxAround((fixed.length ? fixed : items).map((i) => i.box));
  const moves: Moves = new Map();
  for (const { id, locked, box } of items) {
    if (locked) continue;
    if (side === "left") moves.set(id, { dx: to.x - box.x });
    if (side === "centre") moves.set(id, { dx: to.x + to.width / 2 - box.x - box.width / 2 });
    if (side === "right") moves.set(id, { dx: to.x + to.width - box.x - box.width });
    if (side === "top") moves.set(id, { dy: to.y - box.y });
    if (side === "middle") moves.set(id, { dy: to.y + to.height / 2 - box.y - box.height / 2 });
    if (side === "bottom") moves.set(id, { dy: to.y + to.height - box.y - box.height });
  }
  return move(elements, moves, board);
}

/** Makes the gaps even. The two on the outside stay, and so does anything locked in between. */
export function spaceOut(elements: BoardElement[], ids: string[], direction: Direction, board: Sides): BoardElement[] {
  const across = direction === "across", items = chosen(elements, ids);
  if (items.length < 3) return elements;
  const line = items.map(({ id, locked, box }) => ({ id, locked, at: across ? box.x : box.y, long: across ? box.width : box.height }))
    .sort((a, b) => a.at + a.long / 2 - b.at - b.long / 2);
  const stays = line.flatMap((i, n) => (i.locked || n === 0 || n === line.length - 1 ? [n] : []));
  const moves: Moves = new Map();
  for (let s = 0; s + 1 < stays.length; s++) {
    const from = line[stays[s]], to = line[stays[s + 1]], between = line.slice(stays[s] + 1, stays[s + 1]);
    const room = to.at - (from.at + from.long) - between.reduce((sum, i) => sum + i.long, 0), gap = room / (between.length + 1);
    let next = from.at + from.long + gap;
    for (const i of between) {
      moves.set(i.id, across ? { dx: next - i.at } : { dy: next - i.at });
      next += i.long + gap;
    }
  }
  return move(elements, moves, board);
}
