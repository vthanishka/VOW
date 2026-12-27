import assert from "node:assert/strict";
import { test } from "node:test";
import { Arrivals } from "./arrivals.ts";

const MINUTE = 60_000;

test("whoever was here first isn't announced, and whoever comes later is", () => {
  const a = new Arrivals(0);
  assert.deepEqual(a.look([], false, 100), []);
  assert.deepEqual(a.look(["ana"], true, 2000), []);
  assert.deepEqual(a.look(["ana", "zoe"], true, 2100), ["zoe"]);
  assert.deepEqual(a.look(["ana", "zoe"], true, 2200), []);
});

test("a friend's reload or shaky connection says nothing, a real return does", () => {
  const a = new Arrivals(0);
  a.look([], true, 0);
  assert.deepEqual(a.look(["zoe"], true, 1000), ["zoe"]);
  a.look([], true, 5000);
  assert.deepEqual(a.look(["zoe"], true, 9000), []);
  a.look([], true, 10_000);
  assert.deepEqual(a.look(["zoe"], true, 10_000 + 3 * MINUTE), ["zoe"]);
});

test("losing our own connection doesn't make everyone arrive again", () => {
  const a = new Arrivals(0);
  a.look(["zoe"], true, 0);
  a.look([], false, 1000);
  a.look([], true, 5 * MINUTE);
  assert.deepEqual(a.look(["zoe"], true, 5 * MINUTE + 15_000), []);
  assert.deepEqual(a.look(["zoe", "dan"], true, 5 * MINUTE + 30_000), ["dan"]);
});

test("without the live channel, the first sign of someone counts, but not over and over", () => {
  const a = new Arrivals(0);
  assert.deepEqual(a.look(["zoe"], false, 1000), []);
  assert.deepEqual(a.look(["dan"], false, 20_000), ["dan"]);
  a.look([], false, 25_000);
  assert.deepEqual(a.look(["dan"], false, 5 * MINUTE), []);
  assert.deepEqual(a.look(["dan"], false, 16 * MINUTE), ["dan"]);
});

test("a first-time joiner isn't announced a second time", () => {
  const a = new Arrivals(0);
  a.look([], true, 0);
  a.joined("zoe", 10_000);
  assert.deepEqual(a.look(["zoe"], true, 14_000), []);
});
