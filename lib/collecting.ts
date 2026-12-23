import { cleanName, UserError } from "./names.ts";
import type { Collection, ImageAsset, ImageEntry, Library } from "./types.ts";

/**
 * Rules for Saved, Basket and Collections. Each place keeps its own list of
 * image ids, so removing an image from one never removes it from another.
 */

export function rememberImages(library: Library, images: ImageAsset[]): Library["images"] {
  return { ...library.images, ...Object.fromEntries(images.map((i) => [i.id, i])) };
}

/** Adds new images to the front, skipping any that are already there. */
function addEntries(entries: ImageEntry[], images: ImageAsset[]): ImageEntry[] {
  const present = new Set(entries.map((e) => e.imageId));
  const addedAt = new Date().toISOString();
  const added = images.filter((i) => !present.has(i.id)).map((i) => ({ imageId: i.id, addedAt }));
  return [...added, ...entries];
}

const without = (entries: ImageEntry[], ids: string[]) => entries.filter((e) => !ids.includes(e.imageId));

export function saveImages(library: Library, images: ImageAsset[]): Library {
  return { ...library, images: rememberImages(library, images), saved: addEntries(library.saved, images) };
}

export function unsaveImages(library: Library, ids: string[]): Library {
  return { ...library, saved: without(library.saved, ids) };
}

export function addToBasket(library: Library, images: ImageAsset[]): Library {
  return { ...library, images: rememberImages(library, images), basket: addEntries(library.basket, images) };
}

export function removeFromBasket(library: Library, ids: string[]): Library {
  return { ...library, basket: without(library.basket, ids) };
}

const inWorkspace = <T extends { workspaceId: string }>(items: T[], workspaceId: string) =>
  items.filter((item) => item.workspaceId === workspaceId);

export function createGroup(library: Library, input: string): Library {
  const workspaceId = library.activeId;
  const name = cleanName(input, "group", inWorkspace(library.groups, workspaceId));
  return { ...library, groups: [...library.groups, { id: crypto.randomUUID(), workspaceId, name }] };
}

export function renameGroup(library: Library, id: string, input: string): Library {
  const group = library.groups.find((g) => g.id === id);
  if (!group) throw new UserError("That group no longer exists.");
  const others = inWorkspace(library.groups, group.workspaceId).filter((g) => g.id !== id);
  const name = cleanName(input, "group", others);
  return { ...library, groups: library.groups.map((g) => (g.id === id ? { ...g, name } : g)) };
}

/** The user chooses whether the group's collections are kept or deleted with it. */
export function deleteGroup(library: Library, id: string, contents: "keep" | "delete"): Library {
  return {
    ...library,
    groups: library.groups.filter((g) => g.id !== id),
    collections:
      contents === "delete"
        ? library.collections.filter((c) => c.groupId !== id)
        : library.collections.map((c) => (c.groupId === id ? { ...c, groupId: null } : c)),
  };
}

export function createCollection(
  library: Library,
  input: string,
  groupId: string | null = null,
  images: ImageAsset[] = [],
): Library {
  const workspaceId = library.activeId;
  const name = cleanName(input, "collection", inWorkspace(library.collections, workspaceId));
  const now = new Date().toISOString();
  const collection: Collection = {
    id: crypto.randomUUID(),
    workspaceId,
    groupId,
    name,
    createdAt: now,
    updatedAt: now,
    imageIds: [...new Set(images.map((i) => i.id))],
  };
  return { ...library, images: rememberImages(library, images), collections: [...library.collections, collection] };
}

function editCollection(library: Library, id: string, edit: (c: Collection) => Partial<Collection>): Library {
  if (!library.collections.some((c) => c.id === id)) throw new UserError("That collection no longer exists.");
  const updatedAt = new Date().toISOString();
  return {
    ...library,
    collections: library.collections.map((c) => (c.id === id ? { ...c, ...edit(c), updatedAt } : c)),
  };
}

export function renameCollection(library: Library, id: string, input: string): Library {
  return editCollection(library, id, (c) => ({
    name: cleanName(input, "collection", inWorkspace(library.collections, c.workspaceId).filter((o) => o.id !== id)),
  }));
}

export function deleteCollection(library: Library, id: string): Library {
  return { ...library, collections: library.collections.filter((c) => c.id !== id) };
}

export function setCollectionGroup(library: Library, id: string, groupId: string | null): Library {
  return editCollection(library, id, (c) => {
    if (groupId && !library.groups.some((g) => g.id === groupId && g.workspaceId === c.workspaceId)) {
      throw new UserError("That group no longer exists.");
    }
    return { groupId };
  });
}

export function addToCollection(library: Library, id: string, images: ImageAsset[]): Library {
  const next = editCollection(library, id, (c) => ({
    imageIds: [...new Set([...c.imageIds, ...images.map((i) => i.id)])],
  }));
  return { ...next, images: rememberImages(library, images) };
}

export function removeFromCollection(library: Library, id: string, ids: string[]): Library {
  return editCollection(library, id, (c) => ({ imageIds: c.imageIds.filter((i) => !ids.includes(i)) }));
}

/** Moves an image one or more places earlier (negative) or later (positive). */
export function reorderCollection(library: Library, id: string, imageId: string, by: number): Library {
  return editCollection(library, id, (c) => {
    const from = c.imageIds.indexOf(imageId);
    if (from < 0) return {};
    const imageIds = c.imageIds.filter((i) => i !== imageId);
    imageIds.splice(Math.max(0, Math.min(imageIds.length, from + by)), 0, imageId);
    return { imageIds };
  });
}
