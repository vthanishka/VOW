import { cleanName, UserError } from "./names.ts";
import type { Library } from "./types.ts";

/**
 * Rules for workspaces. Like the other rule files, these functions never touch
 * the screen or storage: they take the library and return a changed copy.
 */

export function emptyLibrary(now = new Date().toISOString()): Library {
  return {
    workspaces: [{ id: "default", name: "My workspace", createdAt: now, updatedAt: now }],
    activeId: "default",
    images: {},
    saved: [],
    groups: [],
    collections: [],
    boards: [],
    yearbooks: [],
    memories: [],
    achievements: [],
  };
}

function requireWorkspace(library: Library, id: string) {
  if (!library.workspaces.some((w) => w.id === id)) throw new UserError("That workspace no longer exists.");
}

/** Adds a workspace and makes it the active one. */
export function createWorkspace(library: Library, input: string): Library {
  const name = cleanName(input, "workspace", library.workspaces);
  const now = new Date().toISOString();
  const id = crypto.randomUUID();
  return { ...library, workspaces: [...library.workspaces, { id, name, createdAt: now, updatedAt: now }], activeId: id };
}

export function renameWorkspace(library: Library, id: string, input: string): Library {
  requireWorkspace(library, id);
  const name = cleanName(input, "workspace", library.workspaces.filter((w) => w.id !== id));
  const updatedAt = new Date().toISOString();
  return { ...library, workspaces: library.workspaces.map((w) => (w.id === id ? { ...w, name, updatedAt } : w)) };
}

export function switchWorkspace(library: Library, id: string): Library {
  requireWorkspace(library, id);
  return { ...library, activeId: id };
}

/** Deletes a workspace with its boards, collections and groups. One must always remain. */
export function deleteWorkspace(library: Library, id: string): Library {
  requireWorkspace(library, id);
  if (library.workspaces.length === 1) {
    throw new UserError("You need at least one workspace, so this one can't be deleted.");
  }
  const workspaces = library.workspaces.filter((w) => w.id !== id);
  const elsewhere = (item: { workspaceId: string }) => item.workspaceId !== id;
  return {
    ...library,
    workspaces,
    activeId: library.activeId === id ? workspaces[0].id : library.activeId,
    groups: library.groups.filter(elsewhere),
    collections: library.collections.filter(elsewhere),
    boards: library.boards.filter(elsewhere),
    memories: library.memories.map((m) =>
      library.boards.some((b) => b.id === m.boardId && b.workspaceId === id) ? { ...m, boardId: null, elementId: null } : m,
    ),
  };
}
