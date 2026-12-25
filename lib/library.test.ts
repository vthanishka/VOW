import assert from "node:assert/strict";
import { test } from "node:test";
import { addToBoard, createBoard, deleteBoard, duplicateBoard, moveBoard, updateBoard } from "./boards.ts";
import {
  addToCollection, createCollection, createGroup, deleteCollection, deleteGroup, moveCollection,
  placeInCollection, recolourCollection, removeFromCollection, reorderCollection, restoreSaved, saveImages, unsaveImages,
} from "./collecting.ts";
import { FOLDER_COLORS, folderColor } from "./folders.ts";
import { load, OLD_STORAGE_KEY, parse, read, STORAGE_KEY, update } from "./repository.ts";
import type { ImageAsset, Library } from "./types.ts";
import {
  achievementsOf, boardFromReview, chapterOf, movePiece, placesOn, spreadHeight, createYearbook, deleteMemory, deleteYearbook, editChapter, editReviewItem, memoriesOf,
  moveAchievement, moveReviewItem, removeReviewItem, saveAchievement, saveMemory, tagsFrom, toggleHighlight, type MemoryDetails,
} from "./yearbooks.ts";
import { createWorkspace, deleteWorkspace, emptyLibrary, renameWorkspace, switchWorkspace } from "./workspaces.ts";

function image(n: number, width = 600, height = 800): ImageAsset {
  return {
    id: `test:${n}`, provider: "test", title: `Image ${n}`, thumbUrl: "t", fullUrl: "f", sourceUrl: null,
    creator: null, creatorUrl: null, width, height, color: "#ccc",
  };
}
const [a, b, c] = [image(1), image(2), image(3)];
const ids = (entries: { imageId: string }[]) => entries.map((e) => e.imageId);

function fakeStorage(initial: Record<string, string> = {}) {
  const map = new Map(Object.entries(initial));
  return { map, getItem: (k: string) => map.get(k) ?? null, setItem: (k: string, v: string) => void map.set(k, v) };
}
function everywhere(): Library {
  let l = saveImages(emptyLibrary(), [a]);
  l = createCollection(createCollection(l, "Paris", null, [a]), "Korea", null, [a]);
  l = createBoard(l, "Board", 1000, 1000);
  return addToBoard(l, l.boards[0].id, [a]);
}

test("workspace names are trimmed, and empty, long or repeated ones refused", () => {
  const l = createWorkspace(emptyLibrary(), "  Travel ");
  assert.equal(l.workspaces[1].name, "Travel");
  assert.equal(l.activeId, l.workspaces[1].id);
  assert.throws(() => createWorkspace(l, "   "), /Give the workspace a name/);
  assert.throws(() => createWorkspace(l, "x".repeat(61)), /60 characters/);
  assert.throws(() => createWorkspace(l, "TRAVEL"), /already have/);
  assert.equal(renameWorkspace(l, "default", "MY workspace").workspaces[0].name, "MY workspace");
  assert.throws(() => switchWorkspace(l, "nope"), /no longer exists/);
});

test("deleting a workspace removes only its own contents, and the last one stays", () => {
  let l = createWorkspace(everywhere(), "Travel");
  l = createBoard(createCollection(l, "Tokyo"), "Trip", 1000, 1000);
  const after = deleteWorkspace(l, l.activeId);
  assert.equal(after.activeId, "default");
  assert.deepEqual(after.collections.map((x) => x.name), ["Paris", "Korea"]);
  assert.deepEqual(after.boards.map((x) => x.name), ["Board"]);
  assert.equal(after.saved.length, 1);
  assert.throws(() => deleteWorkspace(after, "default"), /at least one/);
  assert.equal(deleteWorkspace(l, "default").activeId, l.activeId);
});

test("removing an image from one place leaves every other place alone", () => {
  const l = everywhere();
  const paris = l.collections[0].id;
  const places = (x: Library) => [
    x.saved.length, x.collections.map((y) => y.imageIds.length).join(), x.boards[0].elements.length,
  ];
  assert.deepEqual(places(l), [1, "1,1", 1]);
  assert.deepEqual(places(unsaveImages(l, [a.id])), [0, "1,1", 1]);
  assert.deepEqual(places(removeFromCollection(l, paris, [a.id])), [1, "0,1", 1]);
  assert.deepEqual(places(deleteCollection(l, paris)), [1, "1", 1]);
});

test("the same image is never listed twice in Saved or a collection", () => {
  let l = saveImages(saveImages(emptyLibrary(), [a]), [a, b]);
  assert.deepEqual(ids(l.saved), [b.id, a.id]);
  l = createCollection(l, "Paris", null, [a]);
  l = addToCollection(l, l.collections[0].id, [a, b]);
  assert.deepEqual(l.collections[0].imageIds, [a.id, b.id]);
});

test("deleting a group keeps or deletes its collections, as chosen", () => {
  let l = createGroup(emptyLibrary(), "Travel");
  const group = l.groups[0].id;
  l = createCollection(createCollection(l, "Paris", group), "Other");
  assert.deepEqual(deleteGroup(l, group, "keep").collections.map((x) => x.groupId), [null, null]);
  assert.deepEqual(deleteGroup(l, group, "delete").collections.map((x) => x.name), ["Other"]);
});

test("reordering moves one image and stops at the ends", () => {
  const l = createCollection(emptyLibrary(), "Paris", null, [a, b, c]);
  const id = l.collections[0].id;
  assert.deepEqual(reorderCollection(l, id, c.id, -1).collections[0].imageIds, [a.id, c.id, b.id]);
  assert.deepEqual(reorderCollection(l, id, a.id, -1).collections[0].imageIds, [a.id, b.id, c.id]);
});

test("an image can be put before any other, or last", () => {
  const l = createCollection(emptyLibrary(), "Paris", null, [a, b, c]);
  const id = l.collections[0].id, order = (x: Library) => x.collections[0].imageIds;
  assert.deepEqual(order(placeInCollection(l, id, c.id, a.id)), [c.id, a.id, b.id]);
  assert.deepEqual(order(placeInCollection(l, id, a.id, null)), [b.id, c.id, a.id]);
  assert.deepEqual(order(placeInCollection(l, id, a.id, a.id)), [a.id, b.id, c.id]);
});

test("undoing an unsave puts the image back in its old place", () => {
  let l: Library = emptyLibrary();
  l = { ...saveImages(l, [a, b, c]), saved: [c, b, a].map((i, n) => ({ imageId: i.id, addedAt: `2026-12-0${3 - n}` })) };
  const entry = l.saved.filter((e) => e.imageId === b.id);
  const back = restoreSaved(unsaveImages(l, [b.id]), entry, [b]);
  assert.deepEqual(back.saved, l.saved);
  assert.deepEqual(restoreSaved(back, entry, [b]).saved, l.saved);
});

test("collections and boards move to another workspace unless the name is taken there", () => {
  let l = createGroup(everywhere(), "Travel");
  l = createWorkspace({ ...l, collections: l.collections.map((x) => ({ ...x, groupId: l.groups[0].id })) }, "Two");
  const two = l.activeId, [paris, korea] = l.collections;
  l = moveCollection(moveBoard(l, l.boards[0].id, two), paris.id, two);
  assert.equal(l.boards[0].workspaceId, two);
  assert.deepEqual([l.collections[0].workspaceId, l.collections[0].groupId], [two, null]);
  l = createCollection(l, "Korea");
  assert.throws(() => moveCollection(l, korea.id, two), /already have/);
  assert.throws(() => moveBoard(l, l.boards[0].id, "nowhere"), /no longer exists/);
});

test("the same name can be used in different workspaces", () => {
  const l = createWorkspace(createCollection(emptyLibrary(), "Paris"), "Two");
  assert.equal(createCollection(l, "paris").collections.length, 2);
  assert.throws(() => createCollection(switchWorkspace(l, "default"), "paris"), /already have/);
});

test("board sizes are checked, and images keep their proportions inside the board", () => {
  for (const [w, h] of [[199, 500], [500, 4001], [500.5, 500], [NaN, 500]]) {
    assert.throws(() => createBoard(emptyLibrary(), "B", w, h), /whole numbers/);
  }
  let l = createBoard(emptyLibrary(), "B", 1920, 1080);
  l = addToBoard(l, l.boards[0].id, [image(1), image(2, 2000, 500), ...Array.from({ length: 9 }, (_, i) => image(i + 3))]);
  for (const e of l.boards[0].elements) {
    assert.ok(e.x >= 0 && e.y >= 0 && e.x + e.width <= 1920 && e.y + e.height <= 1080);
    assert.ok(e.type === "image");
    const { width, height } = l.images[e.imageId];
    assert.ok(Math.abs(e.width / e.height - width / height) < 0.05);
  }
});

test("a duplicated board gets a new name and its own items", () => {
  const l = everywhere();
  const two = duplicateBoard(duplicateBoard(l, l.boards[0].id), l.boards[0].id);
  assert.deepEqual(two.boards.map((x) => x.name), ["Board", "Board copy", "Board copy 2"]);
  assert.notEqual(two.boards[1].elements[0].id, two.boards[0].elements[0].id);
});

test("everything survives a save and reload, and unused images are forgotten", () => {
  const storage = fakeStorage();
  update(storage, everywhere);
  update(storage, (l) => saveImages(l, [b]));
  const { library, damaged } = read(storage.getItem(STORAGE_KEY));
  assert.equal(damaged, false);
  assert.deepEqual(ids(library.saved), [b.id, a.id]);
  assert.equal(library.boards[0].elements.length, 1);
  update(storage, (l) => unsaveImages(l, [a.id, b.id]));
  assert.deepEqual(Object.keys(read(storage.getItem(STORAGE_KEY)).library.images), [a.id]);
});

test("workspaces saved by the first version are kept", () => {
  const w = (id: string, name: string) => ({ id, name, createdAt: "2026-12-23", updatedAt: "2026-12-23" });
  const old = JSON.stringify({ version: 1, data: { workspaces: [w("default", "Mine"), w("x", "Travel")], activeId: "x" } });
  const { library, damaged } = read(old);
  assert.equal(damaged, false);
  assert.deepEqual(library.workspaces.map((x) => x.name), ["Mine", "Travel"]);
  assert.equal(library.activeId, "x");
  assert.deepEqual(library.boards, []);
});

test("data saved under the old product name carries over and is left in place", () => {
  const before = JSON.stringify({ version: 4, data: everywhere() });
  const storage = fakeStorage({ [OLD_STORAGE_KEY]: before });
  assert.equal(read(load(storage)).library.collections.length, 2);
  update(storage, (l) => createWorkspace(l, "New"));
  assert.deepEqual(read(storage.getItem(STORAGE_KEY)).library.workspaces.map((w) => w.name), ["My workspace", "New"]);
  assert.equal(read(load(storage)).library.collections.length, 2);
  assert.equal(storage.getItem(OLD_STORAGE_KEY), before);
});

test("boards saved before the editor existed are kept", () => {
  const l = everywhere();
  const { yearbooks: _y, memories: _m, achievements: _a, ...rest } = l;
  const old = {
    ...rest,
    boards: l.boards.map(({ background: _b, ...board }) => ({
      ...board,
      elements: board.elements.map(({ opacity: _o, locked: _l, hidden: _h, ...e }) => e),
    })),
  };
  const { library, damaged } = read(JSON.stringify({ version: 2, data: old }));
  assert.equal(damaged, false);
  assert.deepEqual(library.boards, l.boards);
  assert.deepEqual(library.memories, []);
});

test("the Basket's images move to Saved, and older yearbooks gain their new parts", () => {
  const l = createYearbook(everywhere(), 2026);
  const { achievements: _a, ...rest } = l;
  const old = {
    ...rest,
    images: { [a.id]: a, [b.id]: b, [c.id]: c },
    saved: [{ imageId: a.id, addedAt: "2026-12-02" }],
    basket: [{ imageId: b.id, addedAt: "2026-12-03" }, { imageId: a.id, addedAt: "2026-12-01" }],
    collections: l.collections.map(({ description: _d, ...x }) => x),
    yearbooks: l.yearbooks.map(({ id, year, title, closing, createdAt }) => ({ id, year, title, closing, createdAt })),
    memories: [
      { id: "m1", yearbookId: l.yearbooks[0].id, date: "2026-03-01", title: "Lake", note: "Calm", category: "Place", imageId: c.id, boardId: null, highlight: true, createdAt: "x" },
      { id: "m2", yearbookId: l.yearbooks[0].id, date: "2026-03-02", title: "Rain", note: "", category: "Everyday", imageId: null, boardId: null, highlight: false, createdAt: "x" },
    ],
  };
  const storage = fakeStorage({ [STORAGE_KEY]: JSON.stringify({ version: 3, data: old }) });
  const { library, damaged } = read(load(storage));
  assert.equal(damaged, false);
  assert.deepEqual(ids(library.saved), [b.id, a.id]);
  assert.ok(!("basket" in library));
  assert.deepEqual(library.memories.map((m) => m.imageIds), [[c.id], []]);
  assert.deepEqual(library.yearbooks[0].review.map((r) => [r.title, r.text, r.imageId]), [["Lake", "Calm", c.id]]);
  update(storage, (x) => createWorkspace(x, "New"));
  assert.deepEqual(ids(read(load(storage)).library.saved), [b.id, a.id]);
});

test("the editor's work survives a reload, including a picture brought back by undo", () => {
  const storage = fakeStorage();
  update(storage, everywhere);
  const board = read(storage.getItem(STORAGE_KEY)).library.boards[0];
  const placed = { x: -5, y: 2, width: 10, height: 10, rotation: 33, opacity: 0.5, locked: true, hidden: true };
  const elements = [
    ...board.elements,
    { ...placed, id: "t", type: "text", text: "", font: "serif", fontSize: 40, italic: true, align: "center", color: "#000" },
    { ...placed, id: "n", type: "note", text: "hi", color: "#fff" },
    { ...placed, id: "s", type: "shape", shape: "ellipse", color: "#fff" },
    { ...placed, id: "k", type: "sticker", sticker: "bow", color: "#fff" },
    { ...placed, id: "i", type: "image", imageId: c.id, frame: "polaroid", fit: "fit", crop: { x: 0, y: 1, zoom: 2 }, name: "Mine" },
    { ...placed, id: "m", type: "material", material: "torn", color: "#fff" },
    { ...placed, id: "r", type: "shape", shape: "rectangle", color: "#fff", border: { color: "#000", width: 4 }, radius: 20 },
  ] as typeof board.elements;
  const background = { color: "#eee", pattern: "dots" } as const;
  update(storage, (l) => updateBoard(l, board.id, { elements: [], background }, []));
  update(storage, (l) => updateBoard(l, board.id, { elements, background }, [a, c]));
  const after = read(storage.getItem(STORAGE_KEY)).library.boards[0];
  assert.deepEqual(after.elements, elements);
  assert.deepEqual(after.background, background);
});

const memory = (yearbookId: string, date: string, more: Partial<MemoryDetails> = {}): MemoryDetails => ({
  yearbookId, date, title: "Day out", note: "", category: "Place", tags: [], location: "", boardId: null, elementId: null, highlight: false, ...more,
});

test("memories need a title and a real date in the right year, and come back in order", () => {
  let l = createYearbook(emptyLibrary(), 2026);
  const id = l.yearbooks[0].id;
  assert.throws(() => createYearbook(l, 2026), /already have/);
  assert.throws(() => createYearbook(l, 20.5), /Choose a year/);
  assert.throws(() => saveMemory(l, null, memory(id, "2026-02-30"), []), /Choose a date/);
  assert.throws(() => saveMemory(l, null, memory(id, "2025-02-03"), []), /in 2026/);
  assert.throws(() => saveMemory(l, null, memory(id, "2026-02-03", { title: " " }), []), /title/);
  for (const date of ["2026-12-24", "2026-01-05", "2026-06-10"]) l = saveMemory(l, null, memory(id, date), []);
  assert.deepEqual(memoriesOf(l, id).map((m) => m.date), ["2026-01-05", "2026-06-10", "2026-12-24"]);
  const first = memoriesOf(l, id)[0];
  l = saveMemory(l, first.id, memory(id, "2026-08-01"), []);
  assert.deepEqual(memoriesOf(l, id).map((m) => m.date), ["2026-06-10", "2026-08-01", "2026-12-24"]);
  assert.equal(deleteYearbook(l, id).memories.length, 0);
});

test("a memory keeps its photo, and survives its board being deleted", () => {
  const storage = fakeStorage();
  update(storage, (l) => createYearbook(createBoard(l, "Paris", 1000, 1000), 2026));
  let l = read(storage.getItem(STORAGE_KEY)).library;
  const details = memory(l.yearbooks[0].id, "2026-05-01", { boardId: l.boards[0].id });
  update(storage, (x) => saveMemory(x, null, details, [b, c]));
  update(storage, (x) => deleteBoard(x, x.boards[0].id));
  l = read(storage.getItem(STORAGE_KEY)).library;
  assert.equal(l.memories[0].boardId, null);
  assert.deepEqual(l.memories[0].imageIds, [b.id, c.id]);
  assert.throws(() => boardFromReview(l, l.yearbooks[0].id), /photo/);
  l = toggleHighlight(l, l.memories[0].id);
  l = boardFromReview(boardFromReview(l, l.yearbooks[0].id), l.yearbooks[0].id);
  assert.deepEqual(l.boards.map((x) => x.name), ["My 2026 in review", "My 2026 in review 2"]);
  assert.equal(l.boards[0].elements.length, 1);
});

test("a month's rows may be partly blank, and can be edited, reordered and deleted", () => {
  const storage = fakeStorage();
  let l = createYearbook(emptyLibrary(), 2026);
  const book = l.yearbooks[0].id;
  const row = (title: string, more = {}) => ({ category: "", title, note: "", date: "", memoryId: null, ...more });
  assert.throws(() => saveAchievement(l, book, 0, null, row(" "), null), /Write something/);
  assert.throws(() => saveAchievement(l, book, 0, null, row("x", { date: "2025-01-01" }), null), /in 2026/);
  l = saveAchievement(l, book, 0, null, row("Learned to swim"), a);
  l = saveAchievement(l, book, 1, null, row("February"), null);
  l = saveAchievement(l, book, 0, null, row("", { category: "Small wins" }), null);
  const titles = (x: Library) => achievementsOf(x, book, 0).map((r) => r.title || r.category);
  const [first, second] = achievementsOf(l, book, 0);
  l = moveAchievement(l, second.id, -1);
  assert.deepEqual(titles(l), ["Small wins", "Learned to swim"]);
  assert.deepEqual(titles(moveAchievement(l, second.id, -1)), titles(l));
  l = saveAchievement(l, book, 0, first.id, row("Swam 1 km"), a);
  update(storage, () => l);
  assert.deepEqual(titles(read(load(storage)).library), ["Small wins", "Swam 1 km"]);
  assert.deepEqual(Object.keys(read(load(storage)).library.images), [a.id]);
  assert.equal(deleteYearbook(l, book).achievements.length, 0);
});

test("chapters are only kept for months someone changed", () => {
  let l = createYearbook(emptyLibrary(), 2026);
  const book = l.yearbooks[0].id;
  assert.equal(chapterOf(l.yearbooks[0], 4).title, "");
  l = editChapter(editChapter(l, book, 4, () => ({ title: "Little moments" })), book, 4, () => ({ reflection: "Slow." }));
  assert.equal(l.yearbooks[0].chapters.length, 1);
  assert.deepEqual([chapterOf(l.yearbooks[0], 4).title, chapterOf(l.yearbooks[0], 4).reflection], ["Little moments", "Slow."]);
});

test("things on a spread fall into place, and stay where they are put", () => {
  let l = createYearbook(emptyLibrary(), 2026);
  const book = l.yearbooks[0].id, ids = Array.from({ length: 12 }, (_, i) => `m${i}`);
  const on = () => placesOn(chapterOf(l.yearbooks[0], 2), ids);
  assert.equal(on().length, 13);
  assert.equal(spreadHeight(placesOn(chapterOf(l.yearbooks[0], 2), ids.slice(0, 7))), 70);
  assert.ok(spreadHeight(on()) > 90);
  l = movePiece(l, book, 2, { id: "m1", x: 400, y: -5, width: 20, rotation: 350 });
  assert.deepEqual(on().at(-1), { id: "m1", x: 79, y: 1, width: 20, rotation: -10 });
  l = movePiece(l, book, 2, { id: "m0", x: 10, y: 10, width: 20, rotation: 0 });
  assert.deepEqual(on().slice(-2).map((p) => p.id), ["m1", "m0"]);
  l = editChapter(l, book, 2, () => ({ look: "gingham", ink: [{ id: "i", color: "#8e1230", size: 3, points: [1, 2, 3, 4] }] }));
  const storage = fakeStorage();
  update(storage, () => l);
  assert.deepEqual(read(load(storage)).library.yearbooks[0].chapters, l.yearbooks[0].chapters);
});

test("a star fills Year in Review, and editing the review leaves the memory alone", () => {
  let l = createYearbook(emptyLibrary(), 2026);
  const book = l.yearbooks[0].id;
  for (const title of ["One", "Two"]) l = saveMemory(l, null, memory(book, "2026-02-03", { title, highlight: true }), [a]);
  const review = (x: Library) => x.yearbooks[0].review;
  assert.deepEqual(review(l).map((r) => r.title), ["One", "Two"]);
  l = moveReviewItem(l, book, review(l)[1].id, -1);
  l = editReviewItem(l, book, review(l)[0].id, { title: "The second" });
  assert.deepEqual(review(l).map((r) => r.title), ["The second", "One"]);
  assert.deepEqual(l.memories.map((m) => m.title), ["One", "Two"]);
  assert.equal(removeReviewItem(l, book, review(l)[0].id).memories[1].highlight, false);
  assert.deepEqual(review(deleteMemory(l, l.memories[0].id)).map((r) => r.title), ["The second"]);
  assert.deepEqual(tagsFrom(" Paris, paris ,#food,, "), ["Paris", "food"]);
});

test("links to missing images are dropped", () => {
  const l = { ...everywhere(), images: {} };
  const fixed = parse(JSON.stringify({ version: 4, data: l }));
  assert.ok(fixed);
  assert.equal(fixed.saved.length + fixed.boards[0].elements.length + fixed.collections[0].imageIds.length, 0);
});

test("damaged data is reported, then backed up before being replaced", () => {
  const badBoard = JSON.stringify({ version: 4, data: { ...emptyLibrary(), boards: [{ id: "b" }] } });
  for (const bad of ["{oops", "null", '{"version":99}', '{"version":1,"data":{"workspaces":[]}}', badBoard]) {
    assert.equal(parse(bad), null);
    const storage = fakeStorage({ [STORAGE_KEY]: bad });
    update(storage, (l) => createWorkspace(l, "New"));
    assert.ok([...storage.map].some(([k, v]) => k.includes(":backup-") && v === bad));
    assert.equal(read(storage.getItem(STORAGE_KEY)).damaged, false);
  }
});

test("a refused change saves nothing", () => {
  const storage = fakeStorage();
  assert.throws(() => update(storage, (l) => createWorkspace(l, "")));
  assert.equal(storage.map.size, 0);
});

test("folder colours: new ones take turns, a chosen one is kept, and older collections still open", () => {
  let l = emptyLibrary();
  for (const name of ["One", "Two", "Three"]) l = createCollection(l, name);
  assert.equal(new Set(l.collections.map(folderColor)).size, 3);
  l = recolourCollection(l, l.collections[0].id, "burgundy");
  assert.equal(folderColor(l.collections[0]), "burgundy");
  const { color: _, ...older } = l.collections[1];
  const opened = parse(JSON.stringify({ version: 4, data: { ...l, collections: [older] } }));
  assert.ok(opened);
  assert.equal(folderColor(opened.collections[0]), folderColor(older));
  assert.ok(folderColor({ id: "x", color: "constructor" }) in FOLDER_COLORS);
});
