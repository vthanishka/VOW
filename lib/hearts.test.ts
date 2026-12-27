import assert from "node:assert/strict";
import { test } from "node:test";
import { lovedBy, MOST_HEARTS, mostLoved, oldHearts, readHearts } from "./hearts.ts";

test("a list of hearts counts each item once, and odd lists are empty", () => {
  assert.deepEqual(readHearts({ items: ["a", "a", 3, "b"] }), ["a", "b"]);
  assert.deepEqual(readHearts({ items: "a" }), []);
  assert.deepEqual(readHearts({}), []);
});

test("only people still in the room count", () => {
  const loved = lovedBy(new Map([["zoe", ["a", "b"]], ["ana", ["a"]], ["gone", ["a", "c"]]]), ["ana", "zoe"]);
  assert.deepEqual([...loved], [["a", ["ana", "zoe"]], ["b", ["zoe"]]]);
});

test("the most loved come first, then whatever is on top, and hidden or deleted things stay out", () => {
  const items = ["a", "b", "c", "d", "e"].map((id) => ({ id, hidden: id === "d" }));
  const loved = new Map([["a", ["x"]], ["b", ["x", "y"]], ["c", ["x"]], ["d", ["x", "y", "z"]], ["gone", ["x", "y", "z"]]]);
  assert.deepEqual(mostLoved(items, loved).map((e) => e.id), ["b", "c", "a"]);
  assert.deepEqual(mostLoved(items, loved, 1).map((e) => e.id), ["b"]);
});

test("hearts for deleted things are only cleared when the list is nearly full", () => {
  assert.deepEqual(oldHearts(["a", "b"], new Set(["a"])), []);
  const full = Array.from({ length: MOST_HEARTS }, (_, i) => `i${i}`);
  assert.deepEqual(oldHearts(full, new Set(full.slice(2))), ["i0", "i1"]);
});
