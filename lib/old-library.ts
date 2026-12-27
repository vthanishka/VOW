"use client";

import { addOldLibrary, hasThings } from "./records.ts";
import { load, parse } from "./repository.ts";
import type { Library } from "./types.ts";
import { changeLibrary } from "./use-library.ts";

/**
 * What was made in this browser before accounts kept things. It's never changed or
 * deleted. One account can say it's theirs, and then nobody else is asked.
 */

const TAKEN = "vow:before-accounts:taken";
const notMine = (id: string) => `vow:before-accounts:not:${id}`;

/** Null when there's nothing, someone already has it, or this person said it isn't theirs. */
export function findOldLibrary(id: string): Library | null {
  try {
    if (localStorage.getItem(TAKEN) || localStorage.getItem(notMine(id))) return null;
    const raw = load(localStorage), old = raw === null ? null : parse(raw);
    return old && hasThings(old) ? old : null;
  } catch {
    return null;
  }
}
/** Returns an error message to show, or null if it worked. */
export function takeOldLibrary(id: string, old: Library): string | null {
  const problem = changeLibrary((library) => addOldLibrary(library, old));
  if (!problem) localStorage.setItem(TAKEN, id);
  return problem;
}
export const leaveOldLibrary = (id: string) => localStorage.setItem(notMine(id), "1");
