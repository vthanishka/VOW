import assert from "node:assert/strict";
import { test } from "node:test";
import { parse, read, STORAGE_KEY, update } from "./workspace-repository.ts";
import { createWorkspace, defaultState, deleteWorkspace, renameWorkspace, switchWorkspace } from "./workspaces.ts";

function fakeStorage(initial: Record<string, string> = {}) {
  const map = new Map(Object.entries(initial));
  return {
    map,
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => void map.set(k, v),
  };
}

test("creating trims the name and makes the workspace active", () => {
  const s = createWorkspace(defaultState(), "  Travel ");
  assert.equal(s.workspaces.length, 2);
  assert.equal(s.workspaces[1].name, "Travel");
  assert.equal(s.activeId, s.workspaces[1].id);
});

test("empty, too long and duplicate names are refused", () => {
  const s = defaultState();
  assert.throws(() => createWorkspace(s, "   "), /Give the workspace a name/);
  assert.throws(() => createWorkspace(s, "x".repeat(61)), /60 characters/);
  assert.throws(() => createWorkspace(s, "MY WORKSPACE"), /already have/);
});

test("renaming can change only the capitals of its own name", () => {
  assert.equal(renameWorkspace(defaultState(), "default", "MY workspace").workspaces[0].name, "MY workspace");
});

test("deleting the active workspace activates another; the last one stays", () => {
  const two = createWorkspace(defaultState(), "Travel");
  const one = deleteWorkspace(two, two.activeId);
  assert.equal(one.activeId, "default");
  assert.throws(() => deleteWorkspace(one, "default"), /at least one/);
});

test("deleting an inactive workspace keeps the active one", () => {
  const two = createWorkspace(defaultState(), "Travel");
  assert.equal(deleteWorkspace(two, "default").activeId, two.activeId);
});

test("switching to a missing workspace is refused", () => {
  assert.throws(() => switchWorkspace(defaultState(), "nope"), /no longer exists/);
});

test("changes survive a save and reload", () => {
  const storage = fakeStorage();
  update(storage, (s) => createWorkspace(s, "Travel"));
  update(storage, (s) => createWorkspace(s, "Home"));
  const { state, damaged } = read(storage.getItem(STORAGE_KEY));
  assert.equal(damaged, false);
  assert.deepEqual(state.workspaces.map((w) => w.name), ["My workspace", "Travel", "Home"]);
});

test("damaged data is reported, then backed up before being replaced", () => {
  for (const bad of ["{oops", "null", '{"version":99}', '{"version":1,"data":{"workspaces":[]}}']) {
    assert.equal(parse(bad), null);
    const storage = fakeStorage({ [STORAGE_KEY]: bad });
    update(storage, (s) => createWorkspace(s, "New"));
    assert.ok([...storage.map].some(([k, v]) => k.includes(":backup-") && v === bad));
    assert.equal(read(storage.getItem(STORAGE_KEY)).damaged, false);
  }
});

test("a refused change saves nothing", () => {
  const storage = fakeStorage();
  assert.throws(() => update(storage, (s) => createWorkspace(s, "")));
  assert.equal(storage.map.size, 0);
});
