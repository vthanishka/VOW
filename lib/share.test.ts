import assert from "node:assert/strict";
import { test } from "node:test";
import { isToken, readShared, shareable } from "./share.ts";
import type { Board, ImageAsset } from "./types.ts";

const image = (id: string, provider: string, url: string): ImageAsset => ({ id, provider, title: "My passport.jpg", thumbUrl: url, fullUrl: url, sourceUrl: null, creator: null, creatorUrl: null, width: 10, height: 10, color: "#fff" });
const placed = { x: 0, y: 0, width: 10, height: 10, rotation: 0, opacity: 1, locked: false, hidden: false };
const photo = (id: string, imageId: string, more = {}) => ({ ...placed, id, type: "image", imageId, frame: "none", fit: "fill", ...more }) as unknown as Board["elements"][number];
const board = (elements: Board["elements"]): Board => ({ id: "b", workspaceId: "w", name: "Dream trip", width: 1200, height: 800, createdAt: "", updatedAt: "", elements, background: { color: "#fff", pattern: "plain" } });
const UP = "upload:0f0f0f0f-0f0f-4f0f-8f0f-0f0f0f0f0f0f", DATA = "data:image/webp;base64,AAAA";

test("what's private never leaves with a shared board", () => {
  const { data, uploads } = shareable(board([photo("1", UP, { name: "secret name" }), photo("2", "x:2", { hidden: true })]), { [UP]: image(UP, "upload", UP), "x:2": image("x:2", "unsplash", "https://images.unsplash.com/hidden") });
  for (const word of ["secret name", "passport", "hidden\"}", "images.unsplash.com"]) assert.ok(!data.includes(word), word);
  assert.deepEqual(uploads.map((u) => u.id), [UP]);
  const shared = readShared({ data, by: "Zoe" }, new Map([[UP, DATA]]))!;
  assert.equal(shared.board.elements.length, 1);
  assert.equal(shared.images[UP].thumbUrl, DATA);
  // Its photo hasn't arrived yet: the board still opens.
  assert.deepEqual(readShared({ data, by: "Zoe" }, new Map())!.images, {});
});

test("a damaged or nasty share is refused", () => {
  assert.equal(readShared({ data: "{" }, new Map()), null);
  assert.equal(readShared({ data: JSON.stringify({ page: { name: "x" }, elements: [], images: [] }) }, new Map()), null);
  const { data } = shareable(board([photo("1", "x:1")]), { "x:1": { ...image("x:1", "unsplash", "https://ok.example/a.jpg"), creator: "Z", creatorUrl: "javascript:alert(1)" } });
  assert.equal(readShared({ data }, new Map())!.images["x:1"].creatorUrl, null);
  assert.deepEqual(readShared({ data: data.replaceAll("https://ok.example", "javascript:x") }, new Map())!.images, {});
  assert.ok(!isToken("../rooms/1") && isToken("a".repeat(48)));
});
