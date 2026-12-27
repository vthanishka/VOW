import assert from "node:assert/strict";
import { test } from "node:test";
import { applyCut, currentCut, pullCut, shapeCut, shownPart, slideCut, WHOLE, type CroppedElement } from "./crop.ts";
import { photoBox } from "./frames.ts";
import { isElement } from "./repository.ts";
import { cutOut, decide, hasSubject, modelInput, stretch } from "./subject.ts";

const placed = { id: "a", x: 100, y: 100, width: 400, height: 200, rotation: 0, opacity: 1, locked: false, hidden: false };
const photo = { width: 1000, height: 500 };
const close = (a: number, b: number) => assert.ok(Math.abs(a - b) < 1e-6, `${a} is not ${b}`);

test("cropping keeps the scale and the middle, and can be undone from the full picture", () => {
  const image: CroppedElement = { ...placed, type: "image", imageId: "i" };
  const cut = { x: 0.5, y: 0, width: 0.5, height: 1 };
  const done = applyCut(image, photo, cut);
  assert.deepEqual([done.x, done.y, done.width, done.height, done.cut], [200, 100, 200, 200, cut]);
  assert.deepEqual(currentCut(done, photo), cut);
  const back = applyCut(done, photo, WHOLE);
  assert.deepEqual({ ...back }, { ...image });
});

test("a photo trimmed the old way opens with the part it shows, and looks the same until it's changed", () => {
  const image: CroppedElement = { ...placed, width: 200, type: "image", imageId: "i", crop: { x: 1, y: 0, zoom: 2 } };
  const now = currentCut(image, photo);
  assert.deepEqual(now, { x: 0.75, y: 0, width: 0.25, height: 0.5 });
  const done = applyCut(image, photo, now);
  assert.equal(done.type === "image" && done.crop, undefined);
  assert.deepEqual([done.x, done.y, done.width, done.height], [100, 100, 200, 200]);
});

test("a framed photo keeps its frame around the new shape", () => {
  for (const frame of ["print", "polaroid", "thin", "arch", "none"] as const) {
    const image: CroppedElement = { ...placed, type: "image", imageId: "i", frame };
    for (const cut of [{ x: 0, y: 0, width: 0.2, height: 1 }, { x: 0.1, y: 0.4, width: 0.9, height: 0.2 }]) {
      const done = applyCut(image, photo, cut), box = photoBox(frame, done.width, done.height);
      close(box.width / box.height, (cut.width * photo.width) / (cut.height * photo.height));
      const part = shownPart(photo, box, done as Extract<CroppedElement, { type: "image" }>);
      close(part.width, cut.width * photo.width);
      close(part.x, cut.x * photo.width);
    }
  }
});

test("a stretched sticker stays stretched when it's cropped", () => {
  const done = applyCut({ ...placed, type: "sticker", sticker: "rose", color: "#fff" }, { width: 444, height: 313 }, { x: 0, y: 0, width: 1, height: 0.5 });
  assert.deepEqual([done.width, done.height, done.y], [400, 100, 150]);
});

test("the crop box never leaves the picture, and keeps its shape", () => {
  assert.deepEqual(slideCut({ x: 0.5, y: 0.5, width: 0.5, height: 0.5 }, 3, -3), { x: 0.5, y: 0, width: 0.5, height: 0.5 });
  const start = { x: 0.2, y: 0.2, width: 0.4, height: 0.4 };
  for (const handle of ["n", "ne", "e", "se", "s", "sw", "w", "nw"] as const) {
    for (const ratio of [null, 1, 16 / 9]) {
      for (const [dx, dy] of [[2, 2], [-2, -2], [0.1, -0.05], [-0.9, 0.9]]) {
        const from = ratio ? shapeCut(start, ratio, photo) : start, cut = pullCut(from, handle, dx, dy, ratio, photo);
        assert.ok(cut.x >= -1e-9 && cut.y >= -1e-9 && cut.x + cut.width <= 1 + 1e-9 && cut.y + cut.height <= 1 + 1e-9 && cut.width > 0.02 && cut.height > 0.02);
        if (ratio) close((cut.width * photo.width) / (cut.height * photo.height), ratio);
        if (handle === "se") { close(cut.x, from.x); close(cut.y, from.y); }
      }
    }
  }
});

test("only sensible cuts are read back", () => {
  const image = { ...placed, type: "image", imageId: "i" };
  assert.ok(isElement({ ...image, cut: { x: 0.1, y: 0, width: 0.5, height: 1 } }));
  assert.ok(!isElement({ ...image, cut: { x: 0.1, y: 0, width: 0, height: 1 } }));
  assert.ok(!isElement({ ...placed, type: "sticker", sticker: "rose", color: "", cut: { x: 0, y: 0, width: 4, height: 1 } }));
});

test("the cut-out keeps the subject solid and gives its rim the subject's colour", () => {
  assert.deepEqual([...modelInput(new Uint8ClampedArray([255, 0, 0, 255, 0, 255, 0, 255]))], [0.5, -0.5, -0.5, 0.5, -0.5, -0.5]);
  const sure = decide(new Float32Array([0, 0.05, 0.24, 0.5, 1]));
  assert.ok(sure[0] === 0 && sure[1] === 0 && sure[2] > 0.4 && sure[2] < 0.6 && sure[3] === 1 && sure[4] === 1);
  assert.ok(!hasSubject(new Float32Array(100)) && !hasSubject(new Float32Array(100).fill(1)) && hasSubject(Float32Array.from({ length: 100 }, (_, i) => (i < 40 ? 1 : 0))));
  assert.equal(stretch(new Float32Array([1, 1, 1, 1]), 2, 5, 3).every((v) => v === 1), true);
  // Green on the left, white on the right, and a mixed pixel in between.
  const rgba = new Uint8ClampedArray([0, 200, 0, 255, 0, 200, 0, 255, 128, 228, 128, 255, 255, 255, 255, 255]);
  const out = cutOut(rgba, new Float32Array([1, 1, 0.5, 0]), 4, 1, 2);
  assert.deepEqual([...out.slice(0, 4)], [0, 200, 0, 255]);
  assert.ok(out[8] < 70 && out[11] > 60 && out[11] < 200);
  assert.equal(out[15], 0);
});
