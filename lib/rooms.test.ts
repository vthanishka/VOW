import assert from "node:assert/strict";
import { test } from "node:test";
import { cleanRoomName, linkState, namesOf, newTo, openTo, pieceContent, readPiece, readRoom, readSheetItem, roomMessage, roomStatus, sheetWaitsFor, suggestLinks, type Piece } from "./rooms.ts";
import type { BoardElement, ImageAsset } from "./types.ts";

const note = (text: string): BoardElement => ({
  id: "n", type: "note", x: 5, y: 6, width: 100, height: 100, rotation: 4, opacity: 1, locked: true, hidden: false, name: "secret name", text, color: "#fff",
});
const photo: BoardElement = { id: "p", type: "image", imageId: "pexels:1", x: 0, y: 0, width: 100, height: 100, rotation: 0, opacity: 1, locked: false, hidden: false };
const image: ImageAsset = {
  id: "pexels:1", provider: "pexels", title: "Lake", thumbUrl: "https://x.example/a.jpg", fullUrl: "https://x.example/a.jpg", sourceUrl: "https://x.example",
  creator: "Ana", creatorUrl: "https://x.example/ana", width: 10, height: 10, color: "#ccc",
};
const piece = (id: string, ownerId: string, meaning: string, element = note(""), picture: ImageAsset | null = null): Piece => ({ id, ownerId, meaning, element, image: picture });

test("a shared piece leaves its place on the board and its layer name behind", () => {
  const content = pieceContent(note("hello"), null);
  assert.ok(!content.includes("secret name"));
  const read = readPiece("a", "u", { meaning: "m", content })!;
  assert.deepEqual([read.element.x, read.element.y, read.element.rotation, read.element.locked], [0, 0, 0, false]);
});

test("pieces from someone else are checked before they're shown", () => {
  const send = (img: object) => readPiece("a", "u", { meaning: "", content: JSON.stringify({ element: photo, image: { ...image, ...img } }) });
  assert.equal(send({})!.image!.creatorUrl, "https://x.example/ana");
  assert.equal(send({ creatorUrl: "javascript:alert(1)" })!.image!.creatorUrl, null);
  assert.equal(send({ thumbUrl: "javascript:alert(1)" }), null);
  assert.equal(send({ thumbUrl: "//evil.example/a.jpg" }), null);
  assert.equal(send({ fullUrl: "data:image/svg+xml;base64,AAAA" }), null);
  for (const content of [undefined, "", "{", "{}", JSON.stringify({ element: { type: "image" } })]) assert.equal(readPiece("a", "u", { content }), null);
});

const names = { a: "Ana", b: "Ben", c: "Cara", d: "Dan" };
const room = (memberIds: string[], submitted: object = {}) => readRoom("r", { memberIds, submitted, names });

test("two people see each other only once each has said yes to the other", () => {
  assert.deepEqual(openTo(room(["a", "b"], { a: ["b"] }), "a"), []);
  assert.deepEqual(openTo(room(["a", "b"], { a: ["b"] }), "b"), []);
  assert.deepEqual(openTo(room(["a"], { a: ["b"], b: ["a"] }), "a"), []);
  assert.deepEqual(openTo(room(["a", "b"], { a: ["b"], b: "yes" }), "a"), []);
  assert.deepEqual(openTo(room(["a", "b"], { a: ["b"], b: ["a"] }), "a"), ["b"]);
});

test("in a group, one person who hasn't answered doesn't hold up the others, and sees nothing", () => {
  const three = room(["a", "b", "c"], { a: ["b", "c"], b: ["a", "c"] });
  assert.deepEqual([openTo(three, "a"), openTo(three, "b"), openTo(three, "c")], [["b"], ["a"], []]);
  assert.equal(roomStatus(three, "a"), "Revealed. Still waiting for Cara");
  assert.equal(roomStatus(three, "c"), "Ana and Ben are ready. Your turn");
});

test("someone who joins later sees nothing until each person says yes to them", () => {
  const joined = room(["a", "b", "d"], { a: ["b"], b: ["a", "d"], d: ["a", "b"] });
  assert.deepEqual([openTo(joined, "d"), newTo(joined, "a"), newTo(joined, "b")], [["b"], ["d"], []]);
  // Dan could read what Ana wrote on the sheet, so it stays shut for him. Ana isn't shut out of it herself.
  assert.deepEqual([sheetWaitsFor(joined, "d"), sheetWaitsFor(joined, "a")], [["a"], []]);
  assert.equal(roomStatus(joined, "a"), "Dan joined. Show them too?");
  assert.deepEqual(newTo(room(["a", "b"]), "a"), []);
  assert.equal(namesOf(joined, ["a", "b", "d"]), "Ana, Ben and Dan");
});

test("suggestions say exactly what was noticed, and only compare one person with the other", () => {
  const found = suggestLinks([
    piece("1", "a", "Slow mornings by myself"), piece("2", "a", "Quiet mornings too"),
    piece("3", "b", "The morning after we arrive"), piece("4", "b", "Fast trains"), piece("5", "b", "I want this because it is good"),
  ]);
  assert.deepEqual(found.map((f) => [f.id, f.kind, f.note]), [
    ["1_3", "connection", "Both mention “mornings”."], ["2_3", "connection", "Both mention “mornings”."], ["1_4", "contrast", "One mentions “slow”, the other “fast”."],
  ]);
  assert.equal(suggestLinks([piece("1", "a", "", photo, image), piece("2", "b", "", photo, image)])[0].note, "You both chose the same photo.");
  assert.deepEqual(suggestLinks([piece("1", "a", "paint"), piece("2", "a", "paint")]), []);
});

test("a link needs both people to agree, and one no sets it aside", () => {
  const state = (answers: Record<string, boolean>) => linkState({ id: "x", between: ["a", "b"], kind: "connection", pieceIds: ["1", "2"], note: "", answers });
  assert.deepEqual([state({ a: true }), state({ a: true, b: true }), state({ a: true, b: false })], ["waiting", "agreed", "aside"]);
});

test("names, positions and problems are always usable", () => {
  assert.equal(cleanRoomName("  "), "Our room");
  assert.throws(() => cleanRoomName("x".repeat(61)));
  assert.deepEqual([readSheetItem("s", { x: 900, y: "no", width: NaN }).x, readSheetItem("s", {}).width], [100, 8]);
  assert.match(roomMessage({ code: "permission-denied" }), /isn’t open to you/);
  assert.equal(roomMessage(new Error("raw")), "Something went wrong. Try again.");
});
