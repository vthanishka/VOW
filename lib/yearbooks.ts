import { addToBoard, createBoard } from "./boards.ts";
import { rememberImages } from "./collecting.ts";
import { MAX_NAME_LENGTH, UserError } from "./names.ts";
import type { Achievement, Chapter, ImageAsset, Library, Memory, Place, ReviewItem, Yearbook } from "./types.ts";

/** Rules for yearbooks. VOW never decides that a memory means a goal was reached; people do. */

export const CATEGORIES = [
  "Everyday", "Milestone", "Place", "People", "Occasion", "Something new", "Skill", "Project", "Small win",
];

/** Suggestions for a month's record. People can type their own instead. */
export const PROMPTS = [
  "What I achieved", "What I learned", "Something I tried for the first time", "Places I visited", "Projects I worked on",
  "People and moments to remember", "Small wins", "Something I’m proud of", "What I want to carry forward",
];

export const REVIEW_SECTIONS = [
  "Favourite memories", "Big moments", "Places I went", "Things I learned", "Projects I finished", "Personal highlights",
];

export const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

/** Checks a date like "2026-12-24". JavaScript turns 30 February into 2 March, so it must come back unchanged. */
function checkDate(input: string, year: number) {
  const date = new Date(`${input}T00:00:00Z`);
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== input) throw new UserError("Choose a date.");
  if (date.getUTCFullYear() !== year) throw new UserError(`Choose a date in ${year}.`);
}

function requireYearbook(library: Library, id: string): Yearbook {
  const yearbook = library.yearbooks.find((y) => y.id === id);
  if (!yearbook) throw new UserError("That yearbook no longer exists.");
  return yearbook;
}

const changeYearbook = (library: Library, id: string, change: (y: Yearbook) => Yearbook): Library => {
  requireYearbook(library, id);
  return { ...library, yearbooks: library.yearbooks.map((y) => (y.id === id ? change(y) : y)) };
};

export function createYearbook(library: Library, year: number): Library {
  if (!Number.isInteger(year) || year < 1900 || year > 2200) throw new UserError("Choose a year from 1900 to 2200.");
  if (library.yearbooks.some((y) => y.year === year)) throw new UserError(`You already have a yearbook for ${year}.`);
  const yearbook: Yearbook = {
    id: crypto.randomUUID(), year, title: `My ${year}`, subtitle: "", coverId: null, closing: "",
    chapters: [], review: [], createdAt: new Date().toISOString(),
  };
  return { ...library, yearbooks: [...library.yearbooks, yearbook].sort((a, b) => b.year - a.year) };
}

export function editYearbook(library: Library, id: string, edit: { title?: string; subtitle?: string; closing?: string }): Library {
  if (edit.title !== undefined && !edit.title.trim()) throw new UserError("Give the yearbook a title.");
  return changeYearbook(library, id, (y) => ({ ...y, ...edit }));
}

export function setCover(library: Library, id: string, image: ImageAsset | null): Library {
  const next = changeYearbook(library, id, (y) => ({ ...y, coverId: image?.id ?? null }));
  return image ? { ...next, images: rememberImages(library, [image]) } : next;
}

export function deleteYearbook(library: Library, id: string): Library {
  return {
    ...library,
    yearbooks: library.yearbooks.filter((y) => y.id !== id),
    memories: library.memories.filter((m) => m.yearbookId !== id),
    achievements: library.achievements.filter((a) => a.yearbookId !== id),
  };
}

const blankChapter = (month: number): Chapter => ({ month, title: "", subtitle: "", reflection: "", paper: "plain", stickers: [] });

export const chapterOf = (yearbook: Yearbook, month: number): Chapter =>
  yearbook.chapters.find((c) => c.month === month) ?? blankChapter(month);

export function editChapter(library: Library, id: string, month: number, edit: (c: Chapter) => Partial<Chapter>): Library {
  return changeYearbook(library, id, (y) => {
    const chapter = chapterOf(y, month);
    return { ...y, chapters: [...y.chapters.filter((c) => c.month !== month), { ...chapter, ...edit(chapter), month }] };
  });
}

/** The month's own words share the spread with its memories. */
export const WORDS = "words";
/** How tall a spread is, as a percentage of its width. */
const SPREAD_HEIGHT = 70;
/** Loose, but never on top of each other: four on the left page, three on the right. */
const SPOTS = [[5, 15.5, 19, -3], [26.5, 14.5, 17, 2.5], [55, 5, 18, 2], [6.5, 42, 17, 2], [76, 40, 18, -2.5], [26, 40.5, 18, -2], [55.5, 38, 18, -1.5]];
const COLUMNS = [5, 27, 55, 77];

/** Where the nth thing on a spread goes until someone moves it. A busy month carries on further down a longer page. */
function spot(n: number): Omit<Place, "id"> {
  if (n < SPOTS.length) { const [x, y, width, rotation] = SPOTS[n]; return { x, y, width, rotation }; }
  const extra = n - SPOTS.length;
  return { x: COLUMNS[extra % 4], y: 67 + Math.floor(extra / 4) * 26, width: 18, rotation: extra % 2 ? 2 : -2 };
}

/** Everything on a month's spread, from the bottom of the pile to the top. */
export function placesOn(chapter: Chapter, memoryIds: string[]): Place[] {
  const ids = [WORDS, ...memoryIds], moved = (chapter.places ?? []).filter((p) => ids.includes(p.id));
  const rest = ids.filter((id) => !moved.some((p) => p.id === id)).map((id) => ({
    id, ...(id === WORDS ? { x: 75, y: 6, width: 20, rotation: 1.5 } : spot(memoryIds.indexOf(id))),
  }));
  return [...rest, ...moved];
}

export const emptySpots = (used: number, wanted: number): Place[] =>
  Array.from({ length: Math.max(0, wanted - used) }, (_, i) => ({ id: `empty-${used + i}`, ...spot(used + i) }));

export const spreadHeight = (places: Place[]) => Math.max(SPREAD_HEIGHT, ...places.map((p) => p.y + p.width * 1.35 + 5));

/** Keeps a piece on the pages and at a readable size. */
export function keepOnSpread(place: Place): Place {
  const round = (value: number) => Math.round(value * 100) / 100;
  const width = Math.max(11, Math.min(44, place.width));
  return {
    id: place.id, width: round(width), x: round(Math.max(1, Math.min(99 - width, place.x))),
    y: round(Math.max(1, Math.min(260, place.y))), rotation: round(((place.rotation + 540) % 360) - 180),
  };
}

/** Puts a piece somewhere else, on top of whatever is there. */
export const movePiece = (library: Library, id: string, month: number, place: Place) =>
  editChapter(library, id, month, (c) => ({ places: [...(c.places ?? []).filter((p) => p.id !== place.id), keepOnSpread(place)] }));

export type MemoryDetails = Omit<Memory, "id" | "createdAt" | "imageIds">;

/** "Paris,  paris, food" becomes ["Paris", "food"]. */
export function tagsFrom(input: string): string[] {
  const tags = new Map<string, string>();
  for (const tag of input.split(",").map((t) => t.trim().replace(/^#/, "").slice(0, 30)).filter(Boolean)) {
    if (!tags.has(tag.toLowerCase())) tags.set(tag.toLowerCase(), tag);
  }
  return [...tags.values()].slice(0, 12);
}

/** Adds a memory, or changes the one with the given id. */
export function saveMemory(library: Library, id: string | null, details: MemoryDetails, images: ImageAsset[]): Library {
  const yearbook = requireYearbook(library, details.yearbookId);
  const before = library.memories.find((m) => m.id === id);
  if (id && !before) throw new UserError("That memory no longer exists.");
  const title = details.title.trim();
  if (!title) throw new UserError("Give the memory a title.");
  checkDate(details.date, yearbook.year);

  const memory: Memory = {
    ...details, title, imageIds: images.map((i) => i.id),
    elementId: details.boardId ? details.elementId : null,
    id: before?.id ?? crypto.randomUUID(), createdAt: before?.createdAt ?? new Date().toISOString(),
  };
  const next = {
    ...library,
    images: rememberImages(library, images),
    memories: before ? library.memories.map((m) => (m.id === id ? memory : m)) : [...library.memories, memory],
  };
  return (before?.highlight ?? false) === memory.highlight ? next : withReview(next, memory);
}

export function deleteMemory(library: Library, id: string): Library {
  return {
    ...library,
    memories: library.memories.filter((m) => m.id !== id),
    achievements: library.achievements.map((a) => (a.memoryId === id ? { ...a, memoryId: null } : a)),
    yearbooks: library.yearbooks.map((y) => ({ ...y, review: y.review.filter((r) => r.memoryId !== id) })),
  };
}

export const reviewItemFrom = (memory: Memory): ReviewItem => ({
  id: crypto.randomUUID(), section: REVIEW_SECTIONS[0], title: memory.title, text: memory.note,
  memoryId: memory.id, imageId: memory.imageIds[0] ?? null,
});

/** A star puts a memory in Year in Review. Taking the star away takes it out again. */
function withReview(library: Library, memory: Memory): Library {
  return changeYearbook(library, memory.yearbookId, (y) => {
    const others = y.review.filter((r) => r.memoryId !== memory.id);
    return { ...y, review: memory.highlight ? [...others, reviewItemFrom(memory)] : others };
  });
}

export function toggleHighlight(library: Library, id: string): Library {
  const memory = library.memories.find((m) => m.id === id);
  if (!memory) throw new UserError("That memory no longer exists.");
  const changed = { ...memory, highlight: !memory.highlight };
  return withReview({ ...library, memories: library.memories.map((m) => (m.id === id ? changed : m)) }, changed);
}

/** Every view reads this one list, so the months and the timeline always agree. */
export function memoriesOf(library: Library, yearbookId: string): Memory[] {
  return library.memories
    .filter((m) => m.yearbookId === yearbookId)
    .sort((a, b) => a.date.localeCompare(b.date) || a.createdAt.localeCompare(b.createdAt));
}

export const monthOf = (memory: Memory) => Number(memory.date.slice(5, 7)) - 1;

export const achievementsOf = (library: Library, yearbookId: string, month: number) =>
  library.achievements.filter((a) => a.yearbookId === yearbookId && a.month === month);

export type AchievementDetails = Pick<Achievement, "category" | "title" | "note" | "date" | "memoryId">;

/** Adds a row to a month's record, or changes one. Only a completely empty row is refused. */
export function saveAchievement(
  library: Library, yearbookId: string, month: number, id: string | null, details: AchievementDetails, image: ImageAsset | null,
): Library {
  const yearbook = requireYearbook(library, yearbookId);
  const title = details.title.trim(), note = details.note.trim(), category = details.category.trim().slice(0, MAX_NAME_LENGTH);
  if (!category && !title && !note) throw new UserError("Write something first. Any one box is enough.");
  if (details.date) checkDate(details.date, yearbook.year);
  const now = new Date().toISOString();
  const row = { ...details, category, title, note, imageId: image?.id ?? null, updatedAt: now };
  if (id && !library.achievements.some((a) => a.id === id)) throw new UserError("That row no longer exists.");
  return {
    ...library,
    images: image ? rememberImages(library, [image]) : library.images,
    achievements: id
      ? library.achievements.map((a) => (a.id === id ? { ...a, ...row } : a))
      : [...library.achievements, { ...row, id: crypto.randomUUID(), yearbookId, month, createdAt: now }],
  };
}

export function deleteAchievement(library: Library, id: string): Library {
  return { ...library, achievements: library.achievements.filter((a) => a.id !== id) };
}

/** Swaps an item with its neighbour in the same list. */
function moved<T>(items: T[], from: number, by: 1 | -1): T[] {
  const to = from + by;
  if (from < 0 || to < 0 || to >= items.length) return items;
  const next = [...items];
  [next[from], next[to]] = [next[to], next[from]];
  return next;
}

export function moveAchievement(library: Library, id: string, by: 1 | -1): Library {
  const row = library.achievements.find((a) => a.id === id);
  if (!row) throw new UserError("That row no longer exists.");
  const inMonth = achievementsOf(library, row.yearbookId, row.month);
  const reordered = moved(inMonth, inMonth.indexOf(row), by);
  return { ...library, achievements: [...library.achievements.filter((a) => !inMonth.includes(a)), ...reordered] };
}

export function addReviewItem(library: Library, yearbookId: string, item: Omit<ReviewItem, "id">): Library {
  if (!item.title.trim() && !item.text.trim()) throw new UserError("Write a title or a few words first.");
  return changeYearbook(library, yearbookId, (y) => ({ ...y, review: [...y.review, { ...item, id: crypto.randomUUID() }] }));
}

export function editReviewItem(library: Library, yearbookId: string, id: string, edit: Partial<Omit<ReviewItem, "id">>): Library {
  return changeYearbook(library, yearbookId, (y) => ({ ...y, review: y.review.map((r) => (r.id === id ? { ...r, ...edit } : r)) }));
}

/** Takes an entry out of the review. The memory itself stays, without its star. */
export function removeReviewItem(library: Library, yearbookId: string, id: string): Library {
  const item = library.yearbooks.find((y) => y.id === yearbookId)?.review.find((r) => r.id === id);
  const next = changeYearbook(library, yearbookId, (y) => ({ ...y, review: y.review.filter((r) => r.id !== id) }));
  return { ...next, memories: next.memories.map((m) => (item?.memoryId === m.id ? { ...m, highlight: false } : m)) };
}

export function moveReviewItem(library: Library, yearbookId: string, id: string, by: 1 | -1): Library {
  return changeYearbook(library, yearbookId, (y) => {
    const item = y.review.find((r) => r.id === id);
    if (!item) return y;
    const section = y.review.filter((r) => r.section === item.section);
    return { ...y, review: [...y.review.filter((r) => r.section !== item.section), ...moved(section, section.indexOf(item), by)] };
  });
}

/** Makes a board from the review's photos, to arrange freely. */
export function boardFromReview(library: Library, yearbookId: string): Library {
  const yearbook = requireYearbook(library, yearbookId);
  const images = yearbook.review.flatMap((r) => (r.imageId ? [library.images[r.imageId]] : []));
  if (!images.length) throw new UserError("Add a photo to at least one part of your review first.");
  const base = `${yearbook.title} in review`.slice(0, MAX_NAME_LENGTH - 4);
  const taken = new Set(library.boards.filter((b) => b.workspaceId === library.activeId).map((b) => b.name.toLowerCase()));
  let name = base;
  for (let n = 2; taken.has(name.toLowerCase()); n++) name = `${base} ${n}`;
  const next = createBoard(library, name, 1920, 1080);
  return addToBoard(next, next.boards[next.boards.length - 1].id, images);
}
