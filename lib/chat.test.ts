import assert from "node:assert/strict";
import { test } from "node:test";
import { cleanMessage, readMessage, startsGroup, titleWith, withLinks } from "./chat.ts";

test("messages are tidied, and odd ones are dropped", () => {
  assert.equal(cleanMessage("  hi\n\n\n\n\nyou "), "hi\n\nyou");
  assert.equal(cleanMessage("x".repeat(900)).length, 500);
  assert.equal(readMessage("1", { text: "   ", by: "a" }, 1, false), null);
  assert.equal(readMessage("1", { text: "hi" }, 1, false), null);
  assert.equal(readMessage("1", { text: "hi", by: "a" }, 1, false)?.name, "Someone");
});

test("messages from one person sit together", () => {
  const one = readMessage("1", { text: "a", by: "ana", name: "Ana" }, 0, false)!;
  assert.equal(startsGroup(one, undefined), true);
  assert.equal(startsGroup({ ...one, at: 1000 }, one), false);
  assert.equal(startsGroup({ ...one, at: 400_000 }, one), true);
  assert.equal(startsGroup({ ...one, by: "zoe" }, one), true);
});

test("only web links become links", () => {
  assert.deepEqual(withLinks("see https://x.co/a?b=1."), [{ text: "see ", link: false }, { text: "https://x.co/a?b=1", link: true }, { text: ".", link: false }]);
  assert.ok(withLinks("javascript:alert(1)").every((p) => !p.link));
});

test("replies and reactions are read, and nonsense in them is ignored", () => {
  const plain = readMessage("1", { text: "hi", by: "ana" }, 1, false)!;
  assert.equal(plain.re, null);
  assert.deepEqual(plain.reactions, []);
  const read = (extra: object) => readMessage("1", { text: "hi", by: "ana", ...extra }, 1, false)!;
  assert.equal(read({ re: "aB3" }).re, "aB3");
  assert.equal(read({ re: "../../rooms/x" }).re, null);
  assert.equal(read({ re: 4 }).re, null);
  assert.deepEqual(read({ reactions: { zoe: ["love", "love", "nope"], ana: ["fire", "love"], dan: "love", eve: [] } }).reactions,
    [{ name: "love", emoji: "❤️", by: ["ana", "zoe"] }, { name: "fire", emoji: "🔥", by: ["ana"] }]);
  assert.deepEqual(read({ reactions: "love" }).reactions, []);
});

test("the tab's title counts what's new", () => {
  assert.equal(titleWith("Goa", 0), "Goa");
  assert.equal(titleWith("Goa", 3), "(3) Goa");
  assert.equal(titleWith("Goa", 250), "(99+) Goa");
});
