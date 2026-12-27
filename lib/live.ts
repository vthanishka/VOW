/**
 * What friends in a room are doing this very moment: where they point, and what they're dragging.
 * None of it is saved. This file holds the shapes and the maths; lib/live-link.ts does the talking.
 */

/** Where an item is while someone moves it. Its top left corner, its size and its turn, in board units. */
export type Spot = { x: number; y: number; width: number; height: number; rotation: number };
export type Friend = {
  id: string;
  name: string;
  /** Where their pointer is on the board. Null when it's somewhere else. */
  at: { x: number; y: number } | null;
  moving: Map<string, Spot>;
  /** The last emoji they sent, and a number that changes each time. */
  cheer: { emoji: string; n: number } | null;
  /** Writing something in the chat. */
  typing: boolean;
};

export const CHEERS = ["❤️", "✨", "🔥", "😍", "🥹", "👏"];
/** One colour for each of the six people a room holds, all easy to read white words on. */
const COLORS = ["#8e1230", "#2f57b8", "#a8336a", "#24705a", "#6a45a8", "#9a5312"];
export const friendColor = (memberIds: string[], id: string) => COLORS[Math.max(0, memberIds.indexOf(id)) % COLORS.length];

const MOST_MOVING = 40;
const round = (n: number) => Math.round(n * 10) / 10;
const LIMIT = 40_000;
const usable = (n: unknown): n is number => typeof n === "number" && Number.isFinite(n) && Math.abs(n) <= LIMIT;

/** What goes over the wire, kept short because it's sent many times a second. */
export type Packet = { n: string; c?: string; m?: string; e?: string; t?: number };

export function pack(name: string, at: Friend["at"], moving: ReadonlyMap<string, Spot>, cheer: Friend["cheer"], typing = false): Packet {
  const some = [...moving].slice(0, MOST_MOVING).map(([id, s]) => [id, round(s.x), round(s.y), round(s.width), round(s.height), round(s.rotation)]);
  return {
    n: name.slice(0, 40),
    ...(at && { c: `${round(at.x)},${round(at.y)}` }),
    ...(some.length > 0 && { m: JSON.stringify(some) }),
    ...(cheer && { e: `${cheer.n}:${cheer.emoji}` }),
    ...(typing && { t: 1 }),
  };
}

/** Reads what a friend's browser sent. Anything odd is left out. */
export function unpack(id: string, value: unknown): Friend {
  const data = (typeof value === "object" && value !== null ? value : {}) as Record<string, unknown>;
  const moving = new Map<string, Spot>();
  try {
    const list = typeof data.m === "string" ? JSON.parse(data.m) : [];
    for (const row of Array.isArray(list) ? list.slice(0, MOST_MOVING) : []) {
      const [item, x, y, width, height, rotation] = Array.isArray(row) ? row : [];
      if (typeof item === "string" && [x, y, width, height, rotation].every(usable) && width > 0 && height > 0) moving.set(item, { x, y, width, height, rotation });
    }
  } catch { /* Nothing is moving, then. */ }
  const [x, y] = typeof data.c === "string" ? data.c.split(",").map(Number) : [];
  const [, n, emoji] = (typeof data.e === "string" && data.e.match(/^(\d{1,15}):(.+)$/u)) || [];
  return {
    id, name: typeof data.n === "string" && data.n ? data.n.slice(0, 40) : "Someone", moving,
    at: usable(x) && usable(y) ? { x, y } : null,
    cheer: emoji && CHEERS.includes(emoji) ? { emoji, n: Number(n) } : null,
    typing: data.t === 1,
  };
}

/** One small step from where something is drawn towards where it should be. Quick at first, then softer, at any screen speed. */
export function glide(from: Spot, to: Spot, ms: number): Spot {
  const share = 1 - Math.exp(-ms / 70), step = (a: number, b: number) => a + (b - a) * share;
  // The short way round, so 350 degrees to 10 isn't nearly a full turn.
  const turn = ((((to.rotation - from.rotation) % 360) + 540) % 360) - 180;
  return { x: step(from.x, to.x), y: step(from.y, to.y), width: step(from.width, to.width), height: step(from.height, to.height), rotation: from.rotation + turn * share };
}
export const arrived = (a: Spot, b: Spot) =>
  Math.abs(a.x - b.x) < 0.4 && Math.abs(a.y - b.y) < 0.4 && Math.abs(a.width - b.width) < 0.4 && Math.abs(a.height - b.height) < 0.4 && Math.abs(a.rotation - b.rotation) % 360 < 0.3;

/** What the canvas uses. A room gives it one; your own boards have none. */
export type LiveLink = {
  /** Your pointer, or null when it leaves the board. */
  point: (at: Friend["at"]) => void;
  /** Everything you're dragging right now. Empty when you let go. */
  move: (moving: ReadonlyMap<string, Spot>) => void;
  /** Whoever else is here, as it changes. */
  friends: () => readonly Friend[];
  onFriends: (listener: () => void) => () => void;
};
