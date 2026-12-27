import { rememberImages } from "./collecting.ts";
import { cleanName, MAX_NAME_LENGTH, UserError } from "./names.ts";
import type { Board, BoardBackground, BoardElement, ImageAsset, Library } from "./types.ts";

export const BOARD_SIZES = [
  { id: "square", label: "Square", width: 1080, height: 1080 },
  { id: "portrait", label: "Portrait", width: 1080, height: 1350 },
  { id: "landscape", label: "Landscape", width: 1920, height: 1080 },
  { id: "a4", label: "A4 page", width: 1240, height: 1754 },
  { id: "phone", label: "Phone wallpaper", width: 1080, height: 2340 },
] as const;

export const DEFAULT_BACKGROUND: BoardBackground = { color: "#ffffff", pattern: "plain" };

export const MIN_SIDE = 200;
export const MAX_SIDE = 4000;

function siblings(library: Library, workspaceId: string, exceptId?: string) {
  return library.boards.filter((b) => b.workspaceId === workspaceId && b.id !== exceptId);
}

function requireBoard(library: Library, id: string): Board {
  const board = library.boards.find((b) => b.id === id);
  if (!board) throw new UserError("That board no longer exists.");
  return board;
}

export function createBoard(library: Library, input: string, width: number, height: number): Library {
  const name = cleanName(input, "board", siblings(library, library.activeId));
  if (![width, height].every((n) => Number.isInteger(n) && n >= MIN_SIDE && n <= MAX_SIDE)) {
    throw new UserError(`Width and height must be whole numbers from ${MIN_SIDE} to ${MAX_SIDE}.`);
  }
  const now = new Date().toISOString();
  const board: Board = {
    id: crypto.randomUUID(),
    workspaceId: library.activeId,
    name,
    width,
    height,
    background: DEFAULT_BACKGROUND,
    createdAt: now,
    updatedAt: now,
    elements: [],
  };
  return { ...library, boards: [...library.boards, board] };
}

export function renameBoard(library: Library, id: string, input: string): Library {
  const board = requireBoard(library, id);
  const name = cleanName(input, "board", siblings(library, board.workspaceId, id));
  const updatedAt = new Date().toISOString();
  return { ...library, boards: library.boards.map((b) => (b.id === id ? { ...b, name, updatedAt } : b)) };
}

export function duplicateBoard(library: Library, id: string): Library {
  const board = requireBoard(library, id);
  const taken = new Set(siblings(library, board.workspaceId).map((b) => b.name.toLowerCase()));
  let name = "";
  for (let n = 1; !name || taken.has(name.toLowerCase()); n++) {
    const ending = n === 1 ? " copy" : ` copy ${n}`;
    name = board.name.slice(0, MAX_NAME_LENGTH - ending.length) + ending;
  }
  const now = new Date().toISOString();
  const copy: Board = {
    ...board,
    id: crypto.randomUUID(),
    name,
    createdAt: now,
    updatedAt: now,
    // A dream only comes true once, so the copy starts without stamps.
    elements: board.elements.map((e) => ({ ...e, id: crypto.randomUUID(), cameTrue: undefined })),
  };
  return { ...library, boards: [...library.boards, copy] };
}

/** Keeps a copy of a room's board among your own. */
export function keepBoard(library: Library, wanted: string, page: Pick<Board, "width" | "height" | "background">, elements: BoardElement[], images: ImageAsset[]): Library {
  const taken = new Set(siblings(library, library.activeId).map((b) => b.name.toLowerCase()));
  let name = wanted.slice(0, MAX_NAME_LENGTH);
  for (let n = 2; taken.has(name.toLowerCase()); n++) name = `${wanted.slice(0, MAX_NAME_LENGTH - 4)} ${n}`;
  const now = new Date().toISOString();
  const board: Board = {
    id: crypto.randomUUID(), workspaceId: library.activeId, name, width: page.width, height: page.height, background: page.background, createdAt: now, updatedAt: now,
    elements: elements.map((e) => ({ ...e, id: crypto.randomUUID() })),
  };
  return { ...library, images: rememberImages(library, images), boards: [...library.boards, board] };
}

/** Moves a board to another workspace. */
export function moveBoard(library: Library, id: string, workspaceId: string): Library {
  const board = requireBoard(library, id);
  if (!library.workspaces.some((w) => w.id === workspaceId)) throw new UserError("That workspace no longer exists.");
  const name = cleanName(board.name, "board", siblings(library, workspaceId, id));
  const updatedAt = new Date().toISOString();
  return { ...library, boards: library.boards.map((b) => (b.id === id ? { ...b, name, workspaceId, updatedAt } : b)) };
}

export function deleteBoard(library: Library, id: string): Library {
  return {
    ...library,
    boards: library.boards.filter((b) => b.id !== id),
    memories: library.memories.map((m) => (m.boardId === id ? { ...m, boardId: null, elementId: null } : m)),
  };
}

/** Saves the editor's work. `images` are the details of every picture it uses. */
export function updateBoard(
  library: Library,
  id: string,
  content: { elements: BoardElement[]; background: BoardBackground },
  images: ImageAsset[],
): Library {
  requireBoard(library, id);
  const updatedAt = new Date().toISOString();
  return {
    ...library,
    images: rememberImages(library, images),
    boards: library.boards.map((b) => (b.id === id ? { ...b, ...content, updatedAt } : b)),
  };
}

/** Places images in a loose 3 by 3 grid, starting over on top once it is full. */
export function addToBoard(library: Library, id: string, images: ImageAsset[]): Library {
  const board = requireBoard(library, id);
  const added = images.map((image, i): BoardElement => {
    const slot = (board.elements.length + i) % 9;
    const scale = Math.min((board.width * 0.28) / image.width, (board.height * 0.28) / image.height);
    return {
      id: crypto.randomUUID(),
      type: "image",
      imageId: image.id,
      x: Math.round(board.width * (0.04 + 0.32 * (slot % 3))),
      y: Math.round(board.height * (0.04 + 0.32 * Math.floor(slot / 3))),
      width: Math.round(image.width * scale),
      height: Math.round(image.height * scale),
      rotation: 0,
      opacity: 1,
      locked: false,
      hidden: false,
    };
  });
  const updatedAt = new Date().toISOString();
  return {
    ...library,
    images: rememberImages(library, images),
    boards: library.boards.map((b) => (b.id === id ? { ...b, elements: [...b.elements, ...added], updatedAt } : b)),
  };
}

type Box = { x: number; y: number; width: number; height: number };
type Sides = { width: number; height: number };
const middleOf = (box: Box) => ({ x: box.x + box.width / 2, y: box.y + box.height / 2 });
/** Items may hang over the edge, but their middle stays on the board, so there's always something left to grab. */
export function keepOnBoard<T extends Box>(item: T, board: Sides): T {
  const middle = middleOf(item);
  const x = Math.max(0, Math.min(board.width, middle.x)), y = Math.max(0, Math.min(board.height, middle.y));
  return x === middle.x && y === middle.y ? item : { ...item, x: x - item.width / 2, y: y - item.height / 2 };
}
/** Left outside by an older version of VOW, where it can be hard to find again. */
export const offBoard = (item: Box, board: Sides) => keepOnBoard(item, board) !== item;
