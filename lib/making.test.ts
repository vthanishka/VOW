import assert from "node:assert/strict";
import { test } from "node:test";
import { boxAround, lineUp, spaceOut, turnedBox } from "./arrange.ts";
import { BOARD_SIZES, createBoard, deleteBoard, duplicateBoard, updateBoard } from "./boards.ts";
import { cameTrueCount, canComeTrue, checkHappened, dreamTitle, forgetDream, memoryFor, rememberDream, STAMP, stampSpot, today } from "./came-true.ts";
import { clipWords, pastedWords, placeClip, readClip, writeClip } from "./clipboard.ts";
import { FONTS } from "./fonts.ts";
import { STARTER_PHOTOS } from "./images/starter-photos.ts";
import { MATERIALS } from "./materials.ts";
import { isBoard, isElement, read, write } from "./repository.ts";
import { SHAPES } from "./shapes.ts";
import { createFromTemplate, dreamYear, templateImages, templates } from "./templates.ts";
import type { BoardElement, ImageAsset } from "./types.ts";
import { MOST_VERSIONS, tooMany, versionTime, worthKeeping } from "./versions.ts";
import { drawScale, fillPart, fitPlace, mainColours, PHONE, slides } from "./wallpaper.ts";
import { emptyLibrary } from "./workspaces.ts";
import { createYearbook, deleteMemory } from "./yearbooks.ts";

const board = { id: "b1", width: 1000, height: 1000 };
const box = (id: string, x: number, y: number, width = 100, height = 100, more = {}): BoardElement =>
  ({ id, type: "shape", shape: "rectangle", color: "#fff", x, y, width, height, rotation: 0, opacity: 1, locked: false, hidden: false, ...more }) as BoardElement;
const near = (a: number, b: number) => assert.ok(Math.abs(a - b) < 0.01, `${a} is not ${b}`);
const by = (list: BoardElement[], id: string) => list.find((e) => e.id === id)!;

test("things line up by the box you see, even when they're turned", () => {
  const items = [box("a", 100, 100), box("b", 300, 250, 200, 100, { rotation: 90 }), box("c", 500, 600)];
  const left = lineUp(items, ["a", "b", "c"], "left", board);
  for (const e of left) near(turnedBox(e).x, 100);
  assert.equal(by(left, "b").y, 250);
  for (const e of lineUp(items, ["a", "b", "c"], "bottom", board)) near(turnedBox(e).y + turnedBox(e).height, 700);
  const middle = lineUp(items, ["a", "b", "c"], "middle", board).map((e) => e.y + e.height / 2);
  near(middle[0], middle[2]);
});

test("locked things never move, and the rest line up with them", () => {
  const items = [box("a", 100, 100), box("lock", 400, 400, 100, 100, { locked: true }), box("gone", 0, 0, 10, 10, { hidden: true })];
  const left = lineUp(items, ["a", "lock", "gone"], "left", board);
  assert.equal(by(left, "a").x, 400);
  assert.equal(by(left, "lock"), items[1]);
  assert.equal(by(left, "gone"), items[2]);
  assert.equal(lineUp(items, ["a", "gone"], "left", board), items);
  // Nothing to do makes no undo step.
  const lined = lineUp(items, ["a", "lock"], "left", board);
  assert.equal(lineUp(lined, ["a", "lock"], "left", board), lined);
});

test("gaps come out even, between the outside two and anything locked", () => {
  const items = [box("a", 0, 0), box("b", 120, 0, 60), box("c", 300, 0), box("d", 800, 0)];
  const spaced = spaceOut(items, ["d", "a", "c", "b"], "across", board).map(turnedBox).sort((a, b) => a.x - b.x);
  const gaps = spaced.slice(1).map((b, i) => b.x - spaced[i].x - spaced[i].width);
  gaps.forEach((gap) => near(gap, gaps[0]));
  assert.equal(spaced[0].x, 0);
  assert.equal(spaced[3].x, 800);
  const locked = items.map((e) => (e.id === "c" ? { ...e, locked: true } : e));
  const around = spaceOut(locked, ["a", "b", "c", "d"], "across", board);
  assert.equal(by(around, "c").x, 300);
  near(by(around, "b").x, 170);
  assert.equal(spaceOut(items, ["a", "b"], "across", board), items);
});

test("lining up never pushes anything off the board", () => {
  const items = [box("a", -400, 0, 500), box("b", 900, 300, 20)];
  for (const e of lineUp(items, ["a", "b"], "left", board)) assert.ok(e.x + e.width / 2 >= 0);
});

const photo: ImageAsset = {
  id: "unsplash:1", provider: "unsplash", title: "Sea", thumbUrl: "https://images.unsplash.com/1", fullUrl: "https://images.unsplash.com/1", sourceUrl: null, creator: null, creatorUrl: null, width: 100, height: 100, color: "#fff",
};
const picture = { ...box("p", 850, 850, 120, 120), type: "image", imageId: photo.id, cameTrue: "2026-01-02" } as BoardElement;

test("copied things arrive with their pictures, and nothing odd gets in", () => {
  const text = writeClip(board, [picture, box("a", 0, 0)], { [photo.id]: photo, other: { ...photo, id: "other" } }, false);
  const clip = readClip(text)!;
  assert.deepEqual(clip.images, [photo]);
  assert.equal(clip.elements.length, 2);
  assert.equal(readClip("hello"), null);
  assert.equal(readClip("null"), null);
  assert.equal(readClip(JSON.stringify({ from: "x", width: 1, height: 1, elements: [{ type: "image" }], images: [] })), null);
  const nasty = JSON.stringify({ ...clip, images: [{ ...photo, fullUrl: "javascript:alert(1)" }] });
  assert.deepEqual(readClip(nasty)!.elements.map((e) => e.id), ["a"]);
});

test("pasting: a new thing each time, nudged along, and without the stamp", () => {
  const clip = readClip(writeClip(board, [picture], { [photo.id]: photo }, false))!;
  const [first] = placeClip(clip, board, ["p"], 1), [second] = placeClip(clip, board, ["p"], 2);
  assert.notEqual(first.id, "p");
  assert.equal(first.cameTrue, undefined);
  assert.equal(first.x, 880);
  assert.ok(second.x > first.x);
});

test("cutting and pasting puts the very same thing back, stamp and all", () => {
  const clip = readClip(writeClip(board, [picture], { [photo.id]: photo }, true))!;
  assert.deepEqual(placeClip(clip, board, [], 1), [picture]);
  assert.notEqual(placeClip(clip, board, ["p"], 2)[0].id, "p");
  assert.equal(placeClip(clip, { ...board, id: "b2" }, [], 1)[0].cameTrue, undefined);
});

test("things pasted onto a smaller board shrink to fit it", () => {
  const words = { ...box("t", 0, 900, 900, 100), type: "text", text: "hi", font: "serif", fontSize: 80, italic: false, align: "left", color: "#000" } as BoardElement;
  const clip = readClip(writeClip(board, [box("a", 0, 0), words], {}, false))!;
  const small = { id: "b3", width: 300, height: 300 }, placed = placeClip(clip, small, [], 1), all = boxAround(placed.map(turnedBox));
  assert.ok(all.x >= 0 && all.y >= 0 && all.x + all.width <= 300 && all.y + all.height <= 300);
  assert.ok(placed[1].type === "text" && placed[1].fontSize < 30);
  assert.ok(placed.every(isElement));
  assert.equal(clipWords([box("a", 0, 0), words]), "hi");
  assert.equal(pastedWords("  one\r\n\r\n\r\n\r\ntwo\u0000 "), "one\n\ntwo");
});

test("every template is made of real things that sit on the page", () => {
  const all = templates(2027), ids = new Set(STARTER_PHOTOS.map((p) => `starter:${p.id}`));
  assert.ok(all.length >= 8);
  assert.equal(new Set(all.map((t) => t.id)).size, all.length);
  for (const t of all) {
    assert.ok(t.elements.every(isElement), t.id);
    assert.equal(new Set(t.elements.map((e) => e.id)).size, t.elements.length);
    for (const e of t.elements) {
      if (e.type === "image") assert.ok(ids.has(e.imageId), `${t.id}: ${e.imageId}`);
      if (e.type === "material") assert.ok(MATERIALS.some((m) => m.id === e.material));
      if (e.type === "shape") assert.ok(SHAPES.some((s) => s.id === e.shape));
      if (e.type === "text") assert.ok(FONTS.some((f) => f.id === e.font));
      // Paper and big shapes may run off the edge on purpose.
      if (e.type === "material" || e.type === "shape") continue;
      const b = turnedBox(e);
      assert.ok(b.x > -12 && b.y > -12 && b.x + b.width < t.width + 12 && b.y + b.height < t.height + 12, `${t.id}: ${e.id} hangs off the page`);
    }
  }
  assert.equal(all[0].name, "My 2027");
  assert.equal(dreamYear(new Date(2026, 11, 27)), 2027);
  assert.equal(dreamYear(new Date(2027, 2, 1)), 2027);
});

test("a board from a template has its own ids, its photos and a name nobody else has", () => {
  let library = createFromTemplate(emptyLibrary(), "trip", "");
  library = createFromTemplate(library, "trip", " ");
  library = createFromTemplate(library, "trip", "Goa!");
  assert.deepEqual(library.boards.map((b) => b.name), ["Dream trip", "Dream trip 2", "Goa!"]);
  assert.throws(() => createFromTemplate(library, "trip", "goa!"), /already have/);
  assert.throws(() => createFromTemplate(library, "nope", ""), /isn’t here/);
  assert.equal(new Set(library.boards.flatMap((b) => b.elements.map((e) => e.id))).size, library.boards.reduce((n, b) => n + b.elements.length, 0));
  assert.ok(library.boards.every(isBoard));
  const again = read(write(library)).library;
  assert.equal(again.boards[0].elements.length, library.boards[0].elements.length);
  assert.equal(Object.keys(again.images).length, Object.keys(templateImages(templates().find((t) => t.id === "trip")!)).length);
});

test("a dream that came true starts the Yearbook it needs, once", () => {
  let library = createBoard(emptyLibrary(), "Dreams", 1000, 1000);
  const id = library.boards[0].id;
  library = updateBoard(library, id, { elements: [{ ...picture, cameTrue: "2025-03-04" }], background: library.boards[0].background }, [photo]);
  const dream = { boardId: id, elementId: "p", title: "Saw the sea", date: "2025-03-04", note: " wow " };
  library = rememberDream(library, dream, [photo]);
  library = rememberDream(library, dream, [photo]);
  assert.deepEqual(library.yearbooks.map((y) => y.year), [2025]);
  assert.equal(library.memories.length, 1);
  assert.equal(memoryFor(library, id, "p")?.note, "wow");
  assert.equal(cameTrueCount(library.boards[0]), 1);
  // It survives a reload, and an old Yearbook is reused.
  const again = read(write(library));
  assert.equal(again.damaged, false);
  assert.equal(again.library.boards[0].elements[0].cameTrue, "2025-03-04");
  assert.equal(rememberDream(createYearbook(library, 2026), { ...dream, elementId: "q", date: "2026-01-01" }, []).yearbooks.length, 2);
  assert.throws(() => rememberDream(library, { ...dream, elementId: "q", title: " " }, []), /title/);
  // Taking the memory out leaves the board alone, and a copy of the board starts fresh.
  assert.equal(forgetDream(library, id, "p").memories.length, 0);
  assert.equal(forgetDream(deleteMemory(library, library.memories[0].id), id, "p").boards.length, 1);
  assert.equal(cameTrueCount(duplicateBoard(library, id).boards[1]), 0);
  assert.equal(deleteBoard(library, id).memories[0].boardId, null);
});

test("only real days that have been can be chosen", () => {
  checkHappened("2026-12-27", "2026-12-27");
  assert.throws(() => checkHappened("2026-12-28", "2026-12-27"), /hasn’t come/);
  assert.throws(() => checkHappened("", "2026-12-27"), /Choose the day/);
  assert.equal(today(new Date(2026, 0, 5)), "2026-01-05");
  assert.equal(isElement({ ...picture, cameTrue: "soon" }), false);
  assert.equal(isElement({ ...picture, cameTrue: undefined }), true);
  assert.equal(canComeTrue(box("a", 0, 0)), false);
  assert.equal(dreamTitle(picture, { [photo.id]: photo }), "Sea");
  assert.equal(dreamTitle(picture, { [photo.id]: { ...photo, provider: "upload" } }), "");
});

test("the stamp stays on the board and the right way up", () => {
  for (const [x, y, rotation] of [[0, 0, 0], [900, 0, 0], [900, 900, 45], [400, 400, 180], [-60, -60, 0]]) {
    const e = { x, y, width: 150, height: 150, rotation }, s = stampSpot(e, board), turn = (rotation * Math.PI) / 180;
    const dx = s.x - 75, dy = s.y - 75, at = { x: x + 75 + dx * Math.cos(turn) - dy * Math.sin(turn), y: y + 75 + dx * Math.sin(turn) + dy * Math.cos(turn) };
    assert.ok(at.x >= 0 && at.x <= 1000 && at.y >= 0 && at.y <= 1000);
    assert.equal(s.rotation + rotation, 9);
    assert.ok(s.size >= 85 && s.size <= 170);
  }
  assert.ok(STAMP.length > 3);
});

const look = (n: number) => ({ elements: Array.from({ length: n }, (_, i) => box(`e${i}`, 0, 0)), background: { color: "#fff", pattern: "plain" as const } });
test("a version is kept every few minutes, or when a lot goes at once", () => {
  assert.equal(worthKeeping(look(3), look(4), 5000), false);
  assert.equal(worthKeeping(look(3), look(4), 5 * 60_000), true);
  assert.equal(worthKeeping(look(8), look(5), 1000), true);
  assert.equal(worthKeeping(look(8), look(7), 1000), false);
  assert.equal(worthKeeping(look(1), look(0), 1000), true);
  assert.equal(worthKeeping(look(0), look(4), 9e9), false);
});

test("older versions thin out with age, and there are never more than thirty", () => {
  const now = Date.UTC(2026, 11, 27, 12), minute = 60_000;
  const times = Array.from({ length: 2000 }, (_, i) => now - i * 5 * minute), gone = new Set(tooMany(times, now)), kept = times.filter((t) => !gone.has(t));
  assert.ok(kept.length <= MOST_VERSIONS && kept.length > 20);
  assert.equal(kept.filter((t) => now - t < 60 * minute).length, 12);
  assert.ok(kept.some((t) => now - t > 3 * 1440 * minute));
  assert.deepEqual(tooMany([], now), []);
  assert.match(versionTime(new Date(2026, 11, 27, 15, 4).getTime(), new Date(2026, 11, 27, 18)), /^Today, 15:04$/);
  assert.match(versionTime(new Date(2025, 11, 27, 15, 4).getTime(), new Date(2026, 11, 27, 18)), /27 December 2025, 15:04/);
});

test("wallpapers fill the phone with part of the board, or fit all of it", () => {
  for (const size of [...BOARD_SIZES, { width: 200, height: 4000 }, { width: 4000, height: 200 }, { width: 4000, height: 4000 }]) {
    for (const at of [0, 0.4, 1, 7]) {
      const p = fillPart(size, at);
      near(p.width / p.height, PHONE.width / PHONE.height);
      assert.ok(p.x >= -0.01 && p.y >= -0.01 && p.x + p.width <= size.width + 0.01 && p.y + p.height <= size.height + 0.01);
    }
    const place = fitPlace(size), scale = drawScale(size);
    near(place.width / place.height, size.width / size.height);
    assert.ok(place.x >= 0 && place.y >= 0 && place.x + place.width <= PHONE.width && place.y + place.height <= PHONE.height);
    assert.ok(size.width * size.height * scale * scale <= 12_100_000);
  }
  assert.equal(slides({ width: 1080, height: 2340 }), null);
  assert.equal(slides({ width: 1920, height: 1080 }), "across");
  assert.equal(slides({ width: 200, height: 4000 }), "down");
});

test("backdrop colours are the board's own and clearly different", () => {
  const pixels = [...Array(50).fill([142, 18, 48, 255]), ...Array(50).fill([180, 205, 246, 255]), ...Array(9).fill([140, 20, 50, 255]), [0, 255, 0, 0]].flat();
  const colours = mainColours(pixels, 6, "#ffffff");
  assert.equal(colours.length, 3);
  assert.equal(colours[0], "#ffffff");
  assert.deepEqual(mainColours([], 6, "#123456"), ["#123456"]);
});
