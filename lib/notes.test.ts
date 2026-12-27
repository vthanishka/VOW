import assert from "node:assert/strict";
import { test } from "node:test";
import { cleanNote, doneId, readNote, threadsOf, type Note } from "./notes.ts";

const note = (id: string, item: string, at: number, by = "ana"): Note => readNote(id, { item, by, name: by, text: id.startsWith("done_") ? undefined : id }, at, false)!;

test("notes are tidied, and damaged ones are dropped", () => {
  assert.equal(cleanNote(" x\n\n\n\ny "), "x\n\ny");
  assert.equal(cleanNote("x".repeat(900)).length, 300);
  assert.equal(readNote("1", { item: "a", by: "ana", text: " " }, 1, false), null);
  assert.equal(readNote("1", { by: "ana", text: "hi" }, 1, false), null);
  assert.equal(readNote("1", { item: "a", text: "hi" }, 1, false), null);
  // A marker only counts in its own item's place.
  assert.equal(readNote("done_b", { item: "a", by: "ana" }, 1, false), null);
  assert.equal(readNote("1", { item: "a", by: "ana", text: "hi" }, 1, false)?.name, "Someone");
});

test("each item gets its own thread, oldest first", () => {
  const threads = threadsOf([note("2", "a", 20, "zoe"), note("1", "a", 10), note("3", "b", 30)]);
  assert.deepEqual(threads.get("a")!.notes.map((n) => n.id), ["1", "2"]);
  assert.equal(threads.get("b")!.done, null);
});

test("done tucks a thread away, and a newer note opens it again", () => {
  const done = note(doneId("a"), "a", 20, "zoe");
  assert.deepEqual(threadsOf([done, note("1", "a", 10)]).get("a")!.done, { by: "zoe", name: "zoe" });
  assert.equal(threadsOf([note("1", "a", 10), done, note("2", "a", 30)]).get("a")!.done, null);
  // A marker whose notes were all deleted is nothing at all.
  assert.equal(threadsOf([done]).size, 0);
});
