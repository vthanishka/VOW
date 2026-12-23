import { addToBoard, createBoard } from "./boards.ts";
import { rememberImages } from "./collecting.ts";
import { MAX_NAME_LENGTH, UserError } from "./names.ts";
import type { ImageAsset, Library, Memory, Yearbook } from "./types.ts";

/** Rules for yearbooks. VOW never decides that a memory means a goal was reached; people do. */

export const CATEGORIES = [
  "Everyday", "Milestone", "Place", "People", "Occasion", "Something new", "Skill", "Project", "Small win",
];

export const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

export function createYearbook(library: Library, year: number): Library {
  if (!Number.isInteger(year) || year < 1900 || year > 2200) throw new UserError("Choose a year from 1900 to 2200.");
  if (library.yearbooks.some((y) => y.year === year)) throw new UserError(`You already have a yearbook for ${year}.`);
  const yearbook: Yearbook = {
    id: crypto.randomUUID(), year, title: `My ${year}`, closing: "", createdAt: new Date().toISOString(),
  };
  return { ...library, yearbooks: [...library.yearbooks, yearbook].sort((a, b) => b.year - a.year) };
}

export function editYearbook(library: Library, id: string, edit: { title?: string; closing?: string }): Library {
  if (!library.yearbooks.some((y) => y.id === id)) throw new UserError("That yearbook no longer exists.");
  if (edit.title !== undefined && !edit.title.trim()) throw new UserError("Give the yearbook a title.");
  return { ...library, yearbooks: library.yearbooks.map((y) => (y.id === id ? { ...y, ...edit } : y)) };
}

export function deleteYearbook(library: Library, id: string): Library {
  return {
    ...library,
    yearbooks: library.yearbooks.filter((y) => y.id !== id),
    memories: library.memories.filter((m) => m.yearbookId !== id),
  };
}

export type MemoryDetails = Omit<Memory, "id" | "createdAt">;

/** Adds a memory, or changes the one with the given id. */
export function saveMemory(library: Library, id: string | null, details: MemoryDetails, image: ImageAsset | null): Library {
  const yearbook = library.yearbooks.find((y) => y.id === details.yearbookId);
  if (!yearbook) throw new UserError("That yearbook no longer exists.");
  if (id && !library.memories.some((m) => m.id === id)) throw new UserError("That memory no longer exists.");
  const title = details.title.trim();
  if (!title) throw new UserError("Give the memory a title.");
  const date = new Date(`${details.date}T00:00:00Z`);
  // JavaScript turns 30 February into 2 March, so check that the date comes back unchanged.
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== details.date) throw new UserError("Choose a date.");
  if (date.getUTCFullYear() !== yearbook.year) throw new UserError(`Choose a date in ${yearbook.year}.`);

  const clean = { ...details, title, imageId: image?.id ?? null };
  return {
    ...library,
    images: image ? rememberImages(library, [image]) : library.images,
    memories: id
      ? library.memories.map((m) => (m.id === id ? { ...m, ...clean } : m))
      : [...library.memories, { ...clean, id: crypto.randomUUID(), createdAt: new Date().toISOString() }],
  };
}

export function deleteMemory(library: Library, id: string): Library {
  return { ...library, memories: library.memories.filter((m) => m.id !== id) };
}

export function toggleHighlight(library: Library, id: string): Library {
  return { ...library, memories: library.memories.map((m) => (m.id === id ? { ...m, highlight: !m.highlight } : m)) };
}

/** Every view reads this one list, so the months and the timeline always agree. */
export function memoriesOf(library: Library, yearbookId: string): Memory[] {
  return library.memories
    .filter((m) => m.yearbookId === yearbookId)
    .sort((a, b) => a.date.localeCompare(b.date) || a.createdAt.localeCompare(b.createdAt));
}

export const monthOf = (memory: Memory) => Number(memory.date.slice(5, 7)) - 1;

/** Makes a board from the highlights, to arrange freely. */
export function boardFromHighlights(library: Library, yearbookId: string): Library {
  const yearbook = library.yearbooks.find((y) => y.id === yearbookId);
  if (!yearbook) throw new UserError("That yearbook no longer exists.");
  const images = memoriesOf(library, yearbookId)
    .filter((m) => m.highlight && m.imageId)
    .map((m) => library.images[m.imageId!]);
  if (!images.length) throw new UserError("Add a photo to at least one highlight first.");
  const base = `${yearbook.title} in review`.slice(0, MAX_NAME_LENGTH - 4);
  const taken = new Set(library.boards.filter((b) => b.workspaceId === library.activeId).map((b) => b.name.toLowerCase()));
  let name = base;
  for (let n = 2; taken.has(name.toLowerCase()); n++) name = `${base} ${n}`;
  const next = createBoard(library, name, 1920, 1080);
  return addToBoard(next, next.boards[next.boards.length - 1].id, images);
}
