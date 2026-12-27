import assert from "node:assert/strict";
import { test } from "node:test";
import { keepOnBoard, offBoard } from "./boards.ts";
import { arrived, friendColor, glide, pack, unpack } from "./live.ts";

const spot = { x: 10.123, y: -5, width: 200, height: 100, rotation: 350 };

test("what a friend is doing survives the trip", () => {
  const friend = unpack("ana", pack("Ana", { x: 1.26, y: 2 }, new Map([["a", spot]]), { emoji: "✨", n: 7 }));
  assert.deepEqual(friend, { id: "ana", name: "Ana", at: { x: 1.3, y: 2 }, moving: new Map([["a", { ...spot, x: 10.1 }]]), cheer: { emoji: "✨", n: 7 }, typing: false });
  assert.equal(unpack("ana", pack("Ana", null, new Map(), null, true)).typing, true);
  assert.deepEqual(pack("Ana", null, new Map(), null), { n: "Ana" });
});

test("odd messages are ignored", () => {
  for (const bad of [null, 5, { n: 4, c: "x,y", m: "{", e: "1:<b>" }, { m: "[[1,2],[\"a\",1,2,-3,4,5],[\"b\",1,null,3,4,5]]" }, { c: "1e99,2" }]) {
    assert.deepEqual(unpack("x", bad), { id: "x", name: "Someone", at: null, moving: new Map(), cheer: null, typing: false });
  }
});

test("things glide the short way and arrive", () => {
  const to = { ...spot, x: 500, rotation: 10 };
  let now: typeof spot = spot;
  for (let i = 0; i < 60; i++) now = glide(now, to, 16);
  assert.ok(arrived(now, { ...to, rotation: 370 }));
  assert.ok(glide(spot, to, 16).rotation > 350);
  assert.notEqual(friendColor(["a", "b"], "a"), friendColor(["a", "b"], "b"));
});

test("nothing can be left where nobody can see it", () => {
  const board = { width: 1000, height: 800 };
  assert.deepEqual(keepOnBoard({ ...spot, x: 3000, y: -900 }, board), { ...spot, x: 900, y: -50 });
  const fine = { ...spot, x: -90 };
  assert.equal(keepOnBoard(fine, board), fine);
  assert.equal(offBoard(fine, board), false);
  assert.equal(offBoard({ ...spot, x: 1500 }, board), true);
});
