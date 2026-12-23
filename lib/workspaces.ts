import type { WorkspaceState } from "./types.ts";

/**
 * The rules for workspaces. These functions never touch the screen or storage:
 * they take the current state and return a new one, or throw a WorkspaceError
 * whose message is safe to show to the user.
 */

export const MAX_NAME_LENGTH = 60;

export class WorkspaceError extends Error {}

export function defaultState(now = new Date().toISOString()): WorkspaceState {
  return {
    workspaces: [{ id: "default", name: "My workspace", createdAt: now, updatedAt: now }],
    activeId: "default",
  };
}

function checkName(state: WorkspaceState, input: string, ignoreId?: string): string {
  const name = input.trim();
  if (!name) throw new WorkspaceError("Give the workspace a name.");
  if (name.length > MAX_NAME_LENGTH) {
    throw new WorkspaceError(`Use ${MAX_NAME_LENGTH} characters or fewer.`);
  }
  const taken = state.workspaces.some(
    (w) => w.id !== ignoreId && w.name.toLowerCase() === name.toLowerCase(),
  );
  if (taken) throw new WorkspaceError("You already have a workspace with that name.");
  return name;
}

function requireWorkspace(state: WorkspaceState, id: string) {
  if (!state.workspaces.some((w) => w.id === id)) {
    throw new WorkspaceError("That workspace no longer exists.");
  }
}

/** Adds a workspace and makes it the active one. */
export function createWorkspace(state: WorkspaceState, input: string): WorkspaceState {
  const name = checkName(state, input);
  const now = new Date().toISOString();
  const id = crypto.randomUUID();
  return {
    workspaces: [...state.workspaces, { id, name, createdAt: now, updatedAt: now }],
    activeId: id,
  };
}

export function renameWorkspace(state: WorkspaceState, id: string, input: string): WorkspaceState {
  requireWorkspace(state, id);
  const name = checkName(state, input, id);
  const updatedAt = new Date().toISOString();
  return {
    ...state,
    workspaces: state.workspaces.map((w) => (w.id === id ? { ...w, name, updatedAt } : w)),
  };
}

export function switchWorkspace(state: WorkspaceState, id: string): WorkspaceState {
  requireWorkspace(state, id);
  return { ...state, activeId: id };
}

/** Deletes a workspace. One must always remain. */
export function deleteWorkspace(state: WorkspaceState, id: string): WorkspaceState {
  requireWorkspace(state, id);
  if (state.workspaces.length === 1) {
    throw new WorkspaceError("You need at least one workspace, so this one can't be deleted.");
  }
  const workspaces = state.workspaces.filter((w) => w.id !== id);
  return { workspaces, activeId: state.activeId === id ? workspaces[0].id : state.activeId };
}
