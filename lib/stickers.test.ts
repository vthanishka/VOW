import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { test } from "node:test";
import { boxOf, dropCrumbs, findBackground, solidness } from "./cutout.ts";
import { forgetSticker, keepSticker, myStickers } from "./my-stickers.ts";
import { isElement, parse, STORAGE_KEY, update } from "./repository.ts";
import { SHAPES } from "./shapes.ts";
import { PHOTO_STICKERS, stickerLabel, stickerPath } from "./stickers.ts";
import type { ImageAsset } from "./types.ts";

const placed = { id: "a", x: 0, y: 0, width: 10, height: 10, rotation: 0, opacity: 1, locked: false, hidden: false };
const mine: ImageAsset = {
  id: "upload:1", provider: "upload", title: "My sticker", thumbUrl: "upload:1", fullUrl: "upload:1", sourceUrl: null, creator: null, creatorUrl: null, width: 9, height: 9, color: "#ffffff",
};

test("every sticker has its picture, and none shares a name with the old flat ones", () => {
  for (const s of PHOTO_STICKERS) assert.ok(existsSync(`public/stickers/${s.id}.webp`), s.id);
  assert.equal(new Set(PHOTO_STICKERS.map((s) => s.id)).size, PHOTO_STICKERS.length);
  assert.equal(stickerLabel("moon"), "Moon");
  assert.match(stickerPath("moon"), /^M66 6/);
});

test("boards accept every shape and still refuse unknown ones", () => {
  for (const s of SHAPES) assert.ok(isElement({ ...placed, type: "shape", shape: s.id, color: "#fff" }), s.id);
  assert.ok(!isElement({ ...placed, type: "shape", shape: "<svg>", color: "#fff" }));
  assert.ok(isElement({ ...placed, type: "text", text: "hi", font: "script", fontSize: 9, italic: false, align: "left", color: "#fff" }));
});

test("a sticker someone made is kept even when no page uses it", () => {
  const saved = new Map<string, string>(), storage = { getItem: (k: string) => saved.get(k) ?? null, setItem: (k: string, v: string) => void saved.set(k, v) };
  update(storage, (l) => keepSticker(l, mine));
  update(storage, (l) => l);
  const library = parse(saved.get(STORAGE_KEY)!)!;
  assert.deepEqual(myStickers(library).map((i) => i.id), ["upload:1"]);
  assert.deepEqual(myStickers(forgetSticker(library, "upload:1")), []);
});

/** A white square with a dark box in it, a white hole in the box, and one stray dot. */
function photo() {
  const width = 60, height = 60, data = new Uint8ClampedArray(width * height * 4).fill(255);
  const dark = (x: number, y: number) => data.set([40, 10, 20, 255], (y * width + x) * 4);
  for (let y = 15; y < 45; y++) for (let x = 10; x < 40; x++) if (!(x >= 20 && x < 28 && y >= 20 && y < 28)) dark(x, y);
  for (const [x, y] of [[52, 52], [53, 52], [52, 53], [53, 53]]) dark(x, y);
  return { data, width, height };
}

test("cutting out a photo removes a plain background and the crumbs", () => {
  const p = photo(), gone = dropCrumbs(findBackground(p, 14, []), 60, 60);
  assert.equal(gone[0], 1);
  assert.equal(gone[52 * 60 + 52], 1);
  assert.equal(gone[24 * 60 + 24], 0, "a hole inside stays until it's tapped");
  assert.equal(findBackground(p, 14, [{ x: 24 / 59, y: 24 / 59 }])[24 * 60 + 24], 1);
  assert.deepEqual(boxOf(solidness(gone, 60, 60), 60, 60), { x: 10, y: 15, width: 30, height: 30 });
});

test("a photo that is all one colour leaves nothing", () => {
  const data = new Uint8ClampedArray(20 * 20 * 4).fill(200), gone = dropCrumbs(findBackground({ data, width: 20, height: 20 }, 14, []), 20, 20);
  assert.equal(boxOf(solidness(gone, 20, 20), 20, 20), null);
});
