import assert from "node:assert/strict";
import { test } from "node:test";
import { BLANK, orderKeys, PAGE, readEntry, readImage, SharedBoard, type Change, type Entry } from "./shared-board.ts";
import type { BoardElement } from "./types.ts";

const note = (id: string, x = 0, text = id): BoardElement => ({
  id, type: "note", x, y: 0, width: 100, height: 100, rotation: 0, opacity: 1, locked: false, hidden: false, text, color: "#fff",
});
const entry = (id: string, z: number, x = 0): Entry => ({ item: note(id, x), z });
const board = (...ids: string[]) => {
  const b = new SharedBoard();
  b.receive(ids.map((id, i): Change => [id, entry(id, i + 1)]));
  return b;
};
const ids = (b: SharedBoard) => b.now.elements.map((e) => e.id).join("");
const move = (b: SharedBoard, id: string, x: number, step: string | null = null) =>
  b.edit((c) => ({ ...c, elements: c.elements.map((e) => (e.id === id ? { ...e, x } : e)) }), step);
const xOf = (b: SharedBoard, id: string) => b.now.elements.find((e) => e.id === id)?.x;
/** Two people on the same board: what one sends, the other gets, the way the database would pass it on. */
const pass = (from: SharedBoard, to: SharedBoard) => {
  const list = from.take().map(([id, e]): Change => [id, e && readEntry(id, { content: JSON.stringify(e.item), z: e.z })]);
  to.receive(list);
};

test("only what changed is sent, and moving one item leaves the rest alone", () => {
  const b = board("a", "b", "c");
  move(b, "b", 50);
  assert.deepEqual(b.take().map(([id]) => id), ["b"]);
  assert.equal(move(b, "none", 1), false);
});

test("two friends moving different things both keep their change", () => {
  const ana = board("a", "b"), ben = board("a", "b");
  move(ana, "a", 10);
  move(ben, "b", 20);
  pass(ana, ben);
  pass(ben, ana);
  for (const b of [ana, ben]) assert.deepEqual([xOf(b, "a"), xOf(b, "b")], [10, 20]);
});

test("undo takes back your own work and never a friend's", () => {
  const ana = board("a", "b"), ben = board("a", "b");
  move(ana, "a", 10);
  move(ana, "b", 11);
  pass(ana, ben);
  move(ben, "b", 99);
  // Ben's change arrives once Ana's own has been confirmed.
  ana.receive([["a", entry("a", 1, 10)], ["b", entry("b", 2, 11)]]);
  ana.sent([...(ana as unknown as { mine: Map<string, Entry> }).mine]);
  pass(ben, ana);
  ana.undo();
  assert.equal(xOf(ana, "b"), 99);
  ana.undo();
  assert.deepEqual([xOf(ana, "a"), xOf(ana, "b")], [0, 99]);
  ana.redo();
  assert.equal(xOf(ana, "a"), 10);
});

test("one drag undoes in one go, and a removed item comes back in its place", () => {
  const b = board("a", "b", "c");
  move(b, "a", 1, "drag");
  move(b, "a", 2, "drag");
  b.undo();
  assert.equal(xOf(b, "a"), 0);
  b.edit((c) => ({ ...c, elements: c.elements.filter((e) => e.id !== "b") }));
  assert.equal(ids(b), "ac");
  assert.deepEqual(b.take().filter(([, e]) => !e).map(([id]) => id), ["b"]);
  b.undo();
  assert.equal(ids(b), "abc");
});

test("bringing something forward changes only its own number", () => {
  const zs: Record<string, number> = { a: 1, b: 2, c: 3, d: 4 };
  assert.deepEqual([...orderKeys(["a", "b", "c", "d"], (id) => zs[id])], []);
  assert.deepEqual([...orderKeys(["b", "c", "a", "d"], (id) => zs[id])], [["a", 3.5]]);
  assert.deepEqual([...orderKeys(["d", "a", "b", "c"], (id) => zs[id])], [["d", 0]]);
  assert.deepEqual([...orderKeys(["a", "b", "c", "d", "new"], (id) => zs[id])], [["new", 5]]);
  assert.deepEqual([...orderKeys(["x", "y"], () => undefined)], [["x", 1], ["y", 2]]);
  // No room left between two: everything is numbered again.
  assert.deepEqual([...orderKeys(["a", "x", "b"], (id) => ({ a: 7, b: 7 })[id])], [["a", 1], ["x", 2], ["b", 3]]);
});

test("reordering at random always ends in the order that was asked for", () => {
  const b = board(..."abcdefgh");
  let seed = 7;
  const random = (n: number) => (seed = (seed * 48271) % 2147483647) % n;
  for (let i = 0; i < 300; i++) {
    let wanted = "";
    b.edit((c) => {
      const next = [...c.elements];
      next.splice(random(8), 0, ...next.splice(random(8), 1));
      wanted = next.map((e) => e.id).join("");
      return { ...c, elements: next };
    });
    if (wanted) assert.equal(ids(b), wanted);
  }
});

test("a change that couldn't be sent stays on the board and is tried again", () => {
  const b = board("a");
  move(b, "a", 5);
  const list = b.take();
  b.failed(list);
  assert.equal(xOf(b, "a"), 5);
  assert.deepEqual(b.take(), list);
  b.receive(list);
  b.sent(list);
  assert.deepEqual([xOf(b, "a"), b.waiting], [5, false]);
});

test("the background is shared too, and the page keeps its size", () => {
  const b = board();
  b.receive([[PAGE, { item: { ...BLANK, width: 1080 }, z: 0 }]]);
  b.edit((c) => ({ ...c, background: { ...c.background, color: "#ffd1dc" } }));
  assert.deepEqual([b.page.width, b.page.background.color], [1080, "#ffd1dc"]);
  b.undo();
  assert.equal(b.now.background.color, "#ffffff");
});

test("what friends send is checked before it's shown", () => {
  const read = (item: object, id = "a", z: unknown = 1) => readEntry(id, { content: JSON.stringify(item), z });
  assert.ok(read(note("a")));
  assert.equal(read(note("b")), null);
  assert.equal(read(note("a"), "a", "top"), null);
  assert.equal(read({ ...BLANK, width: 9e9 }, PAGE), null);
  assert.equal(readEntry("a", { content: "{" }), null);
  const image = { id: "x:1", provider: "x", title: "", thumbUrl: "https://x.example/a.jpg", fullUrl: "https://x.example/a.jpg", sourceUrl: "javascript:alert(1)", creator: null, creatorUrl: null, width: 1, height: 1, color: "#ccc" };
  const picture = (change: object) => readImage({ content: JSON.stringify({ ...image, ...change }) });
  assert.equal(picture({})!.sourceUrl, null);
  for (const url of ["javascript:alert(1)", "//evil.example/a.jpg", "data:image/svg+xml;base64,AAAA"]) assert.equal(picture({ thumbUrl: url }), null);
});
