import assert from "node:assert/strict";
import { test } from "node:test";
import { cleanRoomName, linkId, namesOf, openTo, othersIn, readRoom, roomMessage } from "./rooms.ts";

const names = { a: "Ana", b: "Ben", c: "Cara" };
const room = (memberIds: unknown, submitted: unknown = {}) => readRoom("r", { memberIds, submitted, names });

test("a room says who else is there", () => {
  const three = room(["a", "b", "c"]);
  assert.deepEqual(othersIn(three, "a"), ["b", "c"]);
  assert.equal(namesOf(three, ["a", "b", "c"]), "Ana, Ben and Cara");
  assert.equal(namesOf(three, ["gone"]), "Someone");
});

test("a damaged room can still be read", () => {
  assert.deepEqual(readRoom("r", {}), { id: "r", name: "Our room", memberIds: [], names: {}, submitted: {}, leftName: "" });
  assert.deepEqual(room(["a", 5], { a: "yes" }).memberIds, ["a"]);
});

test("rooms from before the live board still know who had shared with whom, so leaving tidies up", () => {
  assert.deepEqual(openTo(room(["a", "b", "c"], { a: ["b", "c"], b: ["a"] }), "a"), ["b"]);
  assert.equal(linkId("b", "a"), linkId("a", "b"));
});

test("names and problems are always usable", () => {
  assert.equal(cleanRoomName("  "), "Our room");
  assert.throws(() => cleanRoomName("x".repeat(61)));
  assert.match(roomMessage({ code: "permission-denied" }), /isn’t open to you/);
  assert.equal(roomMessage(new Error("raw")), "Something went wrong. Try again.");
});
