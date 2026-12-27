import assert from "node:assert/strict";
import { test } from "node:test";
import { applyRecords, changesSince, readItem, receive, toRecords } from "./records.ts";
import { parse, write } from "./repository.ts";
import { addVows, askedAbout, holdVow, keepVow, letGo, LONGEST, makeVow, waitingFor, yearOldVow } from "./vows.ts";
import { emptyLibrary } from "./workspaces.ts";

const DAY = 86_400_000;
function store() {
  const kept = new Map<string, string>();
  return { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => void kept.set(k, v), removeItem: (k: string) => void kept.delete(k) };
}

test("a vow is tidied, kept and saved", () => {
  const library = makeVow(emptyLibrary(), `  be   brave ${"x".repeat(200)}`);
  assert.equal(library.vows![0].text.length, LONGEST);
  assert.throws(() => makeVow(library, "   "));
  assert.deepEqual(parse(write(library))!.vows, library.vows);
  assert.equal(parse(write(emptyLibrary()))!.vows, undefined);
  assert.equal(parse(write({ ...library, vows: [{ id: "a", text: 4 }] as never })), null);
});

test("a vow travels to another device, and so does deleting it", () => {
  const mine = keepVow(makeVow(emptyLibrary(), "see the sea"), "", undefined);
  const [key, item] = [...toRecords(mine)].find(([k]) => k.startsWith("vow:"))!;
  const theirs = applyRecords(emptyLibrary(), [[key, readItem(key, item)]]);
  assert.equal(theirs.vows![0].text, "see the sea");
  const known = Object.fromEntries(changesSince(theirs, {}).put.map(([k, , print]) => [k, print]));
  assert.equal(receive(theirs, known, [[key, null]]).library.vows!.length, 0);
});

test("a vow comes back after a year, once a year, until it's kept", () => {
  const made = new Date("2026-12-27T10:00:00Z"), library = makeVow(emptyLibrary(), "run a 10k", made), at = made.getTime();
  assert.equal(yearOldVow(library, at + 364 * DAY), null);
  const old = yearOldVow(library, at + 366 * DAY)!;
  assert.equal(old.text, "run a 10k");
  const asked = askedAbout(library, old.id, new Date(at + 366 * DAY));
  assert.equal(yearOldVow(asked, at + 400 * DAY), null);
  assert.ok(yearOldVow(asked, at + 740 * DAY));
  assert.equal(yearOldVow(keepVow(library, old.id, "2027-12-28"), at + 366 * DAY), null);
});

test("a vow from the home page waits for its own person", () => {
  const s = store(), now = Date.now();
  holdVow(s, "nobody yet", null, now);
  holdVow(s, "zoe's", "zoe", now);
  assert.deepEqual(waitingFor(s, "maya").map((w) => w.text), ["nobody yet"]);
  assert.deepEqual(waitingFor(s, "zoe").map((w) => w.text), ["nobody yet", "zoe's"]);
  assert.deepEqual(waitingFor(s, "maya", now + 8 * DAY), []);
  const mine = waitingFor(s, "maya");
  const library = addVows(addVows(emptyLibrary(), mine), mine);
  assert.equal(library.vows!.length, 1);
  letGo(s, mine.map((w) => w.id));
  assert.deepEqual(waitingFor(s, "maya"), []);
  assert.equal(waitingFor(s, "zoe").length, 1);
  s.setItem("vow:waiting-vows", "{broken");
  assert.deepEqual(waitingFor(s, "zoe"), []);
});
