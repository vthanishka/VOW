"use client";

import { useCallback, useState, useSyncExternalStore } from "react";
import { UserError } from "./names.ts";
import { read, STORAGE_KEY, update } from "./repository.ts";
import type { Library } from "./types.ts";

export type LibrarySnapshot =
  | { status: "loading" }
  | { status: "unavailable" }
  | { status: "ready"; library: Library; damaged: boolean };

export type Change = (library: Library) => Library;

const LOADING: LibrarySnapshot = { status: "loading" };
const UNAVAILABLE: LibrarySnapshot = { status: "unavailable" };

const listeners = new Set<() => void>();
let cachedRaw: string | null | undefined;
let cached: LibrarySnapshot = LOADING;

function getSnapshot(): LibrarySnapshot {
  let raw: string | null;
  try {
    raw = localStorage.getItem(STORAGE_KEY);
  } catch {
    return UNAVAILABLE;
  }
  // React needs the same object back until the saved text really changes.
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    cached = { status: "ready", ...read(raw) };
  }
  return cached;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  // Fires when another tab changes the data.
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

/** The server can't see browser storage, so pages start as "loading". */
export function useLibrary(): LibrarySnapshot {
  return useSyncExternalStore(subscribe, getSnapshot, () => LOADING);
}

/** Saves a change. Returns an error message to show, or null if it worked. */
export function changeLibrary(change: Change): string | null {
  try {
    update(localStorage, change);
  } catch (error) {
    if (error instanceof UserError) return error.message;
    return "Your browser couldn't save this change. Its storage may be full or turned off.";
  }
  listeners.forEach((listener) => listener());
  return null;
}

/** Runs changes and keeps the message to show afterwards. */
export function useNotice() {
  const [notice, setNotice] = useState({ text: "", error: false });
  const say = useCallback((text: string) => setNotice({ text, error: false }), []);
  const run = useCallback((change: Change, success: string) => {
    const problem = changeLibrary(change);
    setNotice({ text: problem ?? success, error: problem !== null });
  }, []);
  return { notice, say, run };
}
