import assert from "node:assert/strict";
import { test } from "node:test";
import { addToBoard, createBoard, deleteBoard, renameBoard } from "./boards.ts";
import { createCollection, saveImages, unsaveImages } from "./collecting.ts";
import { addOldLibrary, applyRecords, changesSince, fingerprint, hasThings, missingFrom, readItem, receive, toRecords, type Incoming, type Known } from "./records.ts";
import { accountKey, parse, update, write } from "./repository.ts";
import type { ImageAsset, Library } from "./types.ts";
import { emptyLibrary, renameWorkspace } from "./workspaces.ts";
import { createYearbook, editChapter, saveMemory } from "./yearbooks.ts";

const image = (n: number): ImageAsset => ({
  id: `test:${n}`, provider: "test", title: `Image ${n}`, thumbUrl: "t", fullUrl: "f", sourceUrl: null, creator: null, creatorUrl: null, width: 600, height: 800, color: "#ccc",
});
const start = () => ({ ...emptyLibrary(), workspaces: [], activeId: "" }) as Library;
/** A pretend account, and devices that talk to it the way lib/cloud.ts does. */
function account() {
  const cloud = new Map<string, unknown>();
  const everything = (): Incoming[] => [...cloud].map(([key, data]) => [key, data === null ? null : readItem(key, data)]);
  return {
    cloud,
    device() {
      let library = start(), known: Known = {};
      return {
        get library() { return library; },
        get known() { return known; },
        pull() { ({ library, known } = receive(library, known, everything())); library = parse(write(library))!; },
        change(edit: (l: Library) => Library) { library = parse(write(edit(library)))!; },
        push() {
          const { put, gone } = changesSince(library, known);
          for (const [key, { value, images }, print] of put) { cloud.set(key, JSON.parse(JSON.stringify({ value, images }))); known = { ...known, [key]: print }; }
          for (const key of gone) { cloud.set(key, null); known = Object.fromEntries(Object.entries(known).filter(([k]) => k !== key)); }
          return put.length + gone.length;
        },
      };
    },
  };
}
const filled = (l: Library) => { const next = createBoard(createCollection(saveImages(l, [image(1)]), "Paris", null, [image(2)]), "Dream", 1000, 1000); return addToBoard(next, next.boards.at(-1)!.id, [image(3)]); };

test("a second device gets everything, pictures included, and nothing is sent twice", () => {
  const { device } = account(), a = device(), b = device();
  a.pull(); a.change(filled);
  assert.ok(a.push() > 0);
  assert.equal(a.push(), 0);
  b.pull();
  assert.deepEqual(b.library.boards, a.library.boards);
  assert.deepEqual(b.library.saved, a.library.saved);
  assert.deepEqual(Object.keys(b.library.images).sort(), ["test:1", "test:2", "test:3"]);
  assert.equal(b.push(), 0);
});

test("two devices changing different things keep both, and a new device never undoes a rename", () => {
  const { device } = account(), a = device(), b = device();
  a.pull(); a.change(filled); a.push(); b.pull();
  a.change((l) => renameWorkspace(l, "default", "Mine")); b.change((l) => createBoard(l, "Second", 500, 500));
  a.push(); b.push(); a.pull(); b.pull();
  assert.deepEqual(a.library.boards.map((x) => x.name), ["Dream", "Second"]);
  assert.equal(b.library.workspaces[0].name, "Mine");
  const c = device();
  c.pull();
  assert.equal(c.library.workspaces[0].name, "Mine");
  assert.equal(c.push(), 0);
});

test("the newest edit wins, an edit beats a deletion, and a deletion reaches the others", async () => {
  const { device } = account(), a = device(), b = device();
  a.pull(); a.change(filled); a.push(); b.pull();
  const id = a.library.boards[0].id;
  a.change((l) => renameBoard(l, id, "Older"));
  await new Promise((r) => setTimeout(r, 5));
  b.change((l) => renameBoard(l, id, "Newer"));
  b.push(); a.pull();
  assert.equal(a.library.boards[0].name, "Newer");
  // Deleted on one, edited on the other.
  a.change((l) => deleteBoard(l, id)); b.change((l) => renameBoard(l, id, "Still wanted"));
  a.push(); b.pull();
  assert.equal(b.library.boards[0].name, "Still wanted");
  b.push(); a.pull();
  assert.equal(a.library.boards[0].name, "Still wanted");
  a.change((l) => unsaveImages(deleteBoard(l, id), ["test:1"])); a.push(); b.pull();
  assert.equal(b.library.boards.length, 0);
  assert.deepEqual(b.library.saved.map((e) => e.imageId), ["test:2"]);
  assert.equal(b.push(), 0);
});

test("something deleted here but not sent yet doesn't come back by itself", () => {
  const { device } = account(), a = device();
  a.pull(); a.change(filled); a.push();
  a.change((l) => deleteBoard(l, l.boards[0].id));
  a.pull();
  assert.equal(a.library.boards.length, 0);
  assert.equal(a.push(), 1);
});

test("a damaged record is ignored, and never passes for a deletion", () => {
  assert.equal(readItem("board:1", { value: { id: "1" } }), null);
  assert.equal(readItem("board:1", null), null);
  assert.equal(readItem("nonsense:1", { value: {} }), null);
  const l = filled(emptyLibrary()), [key, item] = [...toRecords(l)].find(([k]) => k.startsWith("board:"))!;
  assert.ok(readItem(key, item));
  assert.equal(readItem("board:other", item), null);
});

test("things in a workspace that was deleted elsewhere move to one that's left", () => {
  const l = createBoard(emptyLibrary(), "Lost", 500, 500);
  const next = applyRecords({ ...l, workspaces: [...l.workspaces, { ...l.workspaces[0], id: "w2", name: "Two" }] }, [["workspace:default", null]]);
  assert.equal(next.activeId, "w2");
  assert.equal(next.boards[0].workspaceId, "w2");
  assert.deepEqual(missingFrom({ "board:a": "1", "board:b": "2" }, [["board:a", null]]), [["board:b", null]]);
});

test("fingerprints ignore the order of names and picture details", () => {
  assert.equal(fingerprint({ a: 1, b: [2, { c: 3, d: undefined }] }), fingerprint({ b: [2, { c: 3 }], a: 1 }));
  assert.notEqual(fingerprint({ a: 1 }), fingerprint({ a: 2 }));
});

test("adding what was made before accounts keeps everything, and twice is the same as once", () => {
  const memory = (l: Library, title: string) => saveMemory(l, null, { yearbookId: l.yearbooks[0].id, date: "2026-03-04", title, note: "", category: "", tags: [], location: "", boardId: null, elementId: null, highlight: true }, []);
  const words = (l: Library, reflection: string) => editChapter(l, l.yearbooks[0].id, 2, () => ({ reflection }));
  const mine = words(memory(createYearbook(filled(emptyLibrary()), 2026), "Mine"), "Good");
  const old = words(memory(createYearbook(filled(renameWorkspace(emptyLibrary(), "default", "Old name")), 2026), "Old"), "Better");
  const once = addOldLibrary(mine, old), twice = addOldLibrary(once, old);
  assert.equal(once.boards.length, 2);
  assert.equal(once.yearbooks.length, 1);
  assert.deepEqual(once.memories.map((m) => m.title), ["Mine", "Old"]);
  assert.ok(once.memories.every((m) => m.yearbookId === once.yearbooks[0].id));
  assert.equal(once.yearbooks[0].review.length, 2);
  assert.equal(once.yearbooks[0].chapters[0].reflection, "Good\n\nBetter");
  assert.deepEqual(twice, once);
  assert.ok(parse(write(once)));
  assert.equal(addOldLibrary(emptyLibrary(), old).workspaces[0].name, "Old name");
  assert.equal(hasThings(emptyLibrary()), false);
});

test("an account's copy is never started, or replaced, by a page", () => {
  const map = new Map<string, string>(), storage = { getItem: (k: string) => map.get(k) ?? null, setItem: (k: string, v: string) => void map.set(k, v) };
  const key = accountKey("ann");
  assert.throws(() => update(storage, (l) => l, key), /on their way/);
  map.set(key, "broken");
  assert.throws(() => update(storage, (l) => l, key), /on their way/);
  assert.equal(map.get(key), "broken");
  map.set(key, write(emptyLibrary()));
  update(storage, (l) => createBoard(l, "A", 500, 500), key);
  assert.equal(parse(map.get(key)!)!.boards.length, 1);
  assert.equal(map.has("vow:library"), false);
});
