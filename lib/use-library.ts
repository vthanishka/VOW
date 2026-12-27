"use client";

import { useCallback, useState, useSyncExternalStore, type ReactNode } from "react";
import { accountsConnected } from "./firebase.ts";
import { UserError } from "./names.ts";
import { accountKey, load, read, STORAGE_KEY, update } from "./repository.ts";
import { keepInStep } from "./sync.ts";
import type { Library } from "./types.ts";
import { currentAccount, watchAccount } from "./use-account.ts";
import { emptyLibrary } from "./workspaces.ts";

export type LibrarySnapshot =
  | { status: "loading" }
  /** Someone's things are on their way from their account to this browser. */
  | { status: "arriving" }
  | { status: "unavailable" }
  | { status: "ready"; library: Library; damaged: boolean };

export type Change = (library: Library) => Library;

const LOADING: LibrarySnapshot = { status: "loading" };
const ARRIVING: LibrarySnapshot = { status: "arriving" };
const UNAVAILABLE: LibrarySnapshot = { status: "unavailable" };
/** What visitors have, so that looking around works before logging in. */
const VISITOR: LibrarySnapshot = { status: "ready", library: emptyLibrary(new Date(0).toISOString()), damaged: false };

const listeners = new Set<() => void>();
let cachedKey: string | null = null;
let cachedRaw: string | null | undefined;
let cached: LibrarySnapshot = LOADING;

/** Where the open library is kept: each account has its own. Null while nobody is logged in. */
function currentKey(): string | null {
  if (!accountsConnected) return STORAGE_KEY;
  const account = currentAccount();
  return account.status === "signed-in" ? accountKey(account.id) : null;
}

function getSnapshot(): LibrarySnapshot {
  const key = currentKey();
  if (key === null) return currentAccount().status === "loading" ? LOADING : VISITOR;
  let raw: string | null;
  try {
    raw = load(localStorage, key);
  } catch {
    return UNAVAILABLE;
  }
  // React needs the same object back until the saved text really changes.
  if (raw !== cachedRaw || key !== cachedKey) {
    cachedRaw = raw;
    cachedKey = key;
    const found = read(raw);
    // lib/cloud.ts brings an account's things, and mends a damaged copy.
    cached = accountsConnected && (raw === null || found.damaged) ? ARRIVING : { status: "ready", ...found };
  }
  return cached;
}

/** Call after changing the saved text, so every page shows it. */
export const libraryChanged = () => listeners.forEach((listener) => listener());

/** Hears about every change, in this tab or another. */
export function onLibraryChange(listener: () => void) {
  listeners.add(listener);
  // Fires when another tab changes the data.
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

function subscribe(listener: () => void) {
  keepInStep();
  const stops = [onLibraryChange(listener), watchAccount(listener)];
  return () => stops.forEach((stop) => stop());
}

/** The server can't see browser storage, so pages start as "loading". */
export function useLibrary(): LibrarySnapshot {
  return useSyncExternalStore(subscribe, getSnapshot, () => LOADING);
}

/** Saves a change. Returns an error message to show, or null if it worked. */
export function changeLibrary(change: Change): string | null {
  const key = currentKey();
  if (key === null) return "You’ve been logged out. Log in again to keep this.";
  try {
    update(localStorage, change, key);
  } catch (error) {
    if (error instanceof UserError) return error.message;
    return "Your browser couldn't save this change. Its storage may be full or turned off.";
  }
  libraryChanged();
  return null;
}

/** Runs changes and keeps the message to show afterwards. */
export function useNotice() {
  const [notice, setNotice] = useState<{ text: ReactNode; error: boolean }>({ text: "", error: false });
  const say = useCallback((text: ReactNode) => setNotice({ text, error: false }), []);
  const run = useCallback((change: Change, success: ReactNode) => {
    const problem = changeLibrary(change);
    setNotice({ text: problem ?? success, error: problem !== null });
  }, []);
  return { notice, say, run };
}
