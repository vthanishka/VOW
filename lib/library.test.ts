import assert from "node:assert/strict";
import { test } from "node:test";
import { addToBoard, createBoard, duplicateBoard } from "./boards.ts";
import {
  addToBasket, addToCollection, createCollection, createGroup, deleteCollection, deleteGroup,
  removeFromBasket, removeFromCollection, reorderCollection, saveImages, unsaveImages,
} from "./collecting.ts";
import { load, OLD_STORAGE_KEY, parse, read, STORAGE_KEY, update } from "./repository.ts";
import type { ImageAsset, Library } from "./types.ts";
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
  let l = addToBasket(saveImages(emptyLibrary(), [a]), [a]);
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
    x.saved.length, x.basket.length, x.collections.map((y) => y.imageIds.length).join(), x.boards[0].elements.length,
  ];
  assert.deepEqual(places(l), [1, 1, "1,1", 1]);
  assert.deepEqual(places(unsaveImages(l, [a.id])), [0, 1, "1,1", 1]);
  assert.deepEqual(places(removeFromBasket(l, [a.id])), [1, 0, "1,1", 1]);
  assert.deepEqual(places(removeFromCollection(l, paris, [a.id])), [1, 1, "0,1", 1]);
  assert.deepEqual(places(deleteCollection(l, paris)), [1, 1, "1", 1]);
});

test("the same image is never listed twice in Saved, Basket or a collection", () => {
  let l = addToBasket(addToBasket(emptyLibrary(), [a]), [a, b]);
  assert.deepEqual(ids(l.basket), [b.id, a.id]);
  l = saveImages(saveImages(l, [a]), [a]);
  assert.equal(l.saved.length, 1);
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
  const before = JSON.stringify({ version: 2, data: everywhere() });
  const storage = fakeStorage({ [OLD_STORAGE_KEY]: before });
  assert.equal(read(load(storage)).library.collections.length, 2);
  update(storage, (l) => createWorkspace(l, "New"));
  assert.deepEqual(read(storage.getItem(STORAGE_KEY)).library.workspaces.map((w) => w.name), ["My workspace", "New"]);
  assert.equal(read(load(storage)).library.collections.length, 2);
  assert.equal(storage.getItem(OLD_STORAGE_KEY), before);
});

test("links to missing images are dropped", () => {
  const l = { ...everywhere(), images: {} };
  const fixed = parse(JSON.stringify({ version: 2, data: l }));
  assert.ok(fixed);
  assert.equal(fixed.saved.length + fixed.basket.length + fixed.boards[0].elements.length + fixed.collections[0].imageIds.length, 0);
});

test("damaged data is reported, then backed up before being replaced", () => {
  const badBoard = JSON.stringify({ version: 2, data: { ...emptyLibrary(), boards: [{ id: "b" }] } });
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
