import type { Workspace, WorkspaceState } from "./types.ts";
import { defaultState } from "./workspaces.ts";

/**
 * Reads and writes workspaces in the browser's storage. To move to a cloud
 * database later, replace this file and the hook that uses it, not the pages.
 */

export const STORAGE_KEY = "visync:workspaces";
/** Raise this if the saved shape changes, and convert older data in parse(). */
const VERSION = 1;

type TextStorage = Pick<Storage, "getItem" | "setItem">;

function isWorkspace(value: unknown): value is Workspace {
  if (typeof value !== "object" || value === null) return false;
  const w = value as Record<string, unknown>;
  return [w.id, w.name, w.createdAt, w.updatedAt].every((v) => typeof v === "string" && v !== "");
}

/** Returns null if the saved text is damaged or in a format we don't know. */
export function parse(raw: string): WorkspaceState | null {
  try {
    const saved = JSON.parse(raw);
    if (saved?.version !== VERSION) return null;
    const { workspaces, activeId } = saved.data ?? {};
    if (!Array.isArray(workspaces) || !workspaces.length || !workspaces.every(isWorkspace)) return null;
    if (new Set(workspaces.map((w) => w.id)).size !== workspaces.length) return null;
    const activeExists = workspaces.some((w) => w.id === activeId);
    return { workspaces, activeId: activeExists ? activeId : workspaces[0].id };
  } catch {
    return null;
  }
}

export function read(raw: string | null): { state: WorkspaceState; damaged: boolean } {
  if (raw === null) return { state: defaultState(), damaged: false };
  const state = parse(raw);
  return state ? { state, damaged: false } : { state: defaultState(), damaged: true };
}

/**
 * Applies a change to the newest saved data, so a second open tab isn't
 * overwritten. Damaged data is copied to a backup key before being replaced.
 */
export function update(storage: TextStorage, change: (state: WorkspaceState) => WorkspaceState) {
  const raw = storage.getItem(STORAGE_KEY);
  const { state, damaged } = read(raw);
  const next = change(state);
  if (damaged && raw !== null) storage.setItem(`${STORAGE_KEY}:backup-${Date.now()}`, raw);
  storage.setItem(STORAGE_KEY, JSON.stringify({ version: VERSION, data: next }));
}
