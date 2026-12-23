"use client";

import { useSyncExternalStore } from "react";
import type { WorkspaceState } from "./types.ts";
import { read, STORAGE_KEY, update } from "./workspace-repository.ts";
import { WorkspaceError } from "./workspaces.ts";

type Snapshot =
  | { status: "loading" }
  | { status: "unavailable" }
  | { status: "ready"; state: WorkspaceState; damaged: boolean };

const LOADING: Snapshot = { status: "loading" };
const UNAVAILABLE: Snapshot = { status: "unavailable" };

const listeners = new Set<() => void>();
let cachedRaw: string | null | undefined;
let cached: Snapshot = LOADING;

function getSnapshot(): Snapshot {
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
export function useWorkspaces(): Snapshot {
  return useSyncExternalStore(subscribe, getSnapshot, () => LOADING);
}

/** Saves a change. Returns an error message to show, or null if it worked. */
export function changeWorkspaces(change: (state: WorkspaceState) => WorkspaceState): string | null {
  try {
    update(localStorage, change);
  } catch (error) {
    if (error instanceof WorkspaceError) return error.message;
    return "Your browser couldn't save this change. Its storage may be full or turned off.";
  }
  listeners.forEach((listener) => listener());
  return null;
}
