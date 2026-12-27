"use client";

import { useSyncExternalStore } from "react";
import { accountsConnected } from "./firebase.ts";
import { currentAccount, watchAccount } from "./use-account.ts";

/** Whether your things are safe in your account. lib/cloud.ts does the work, and only loads once someone is logged in. */
export type Sync = {
  /** "local" means there are no accounts, so this browser is the only place. */
  state: "local" | "loading" | "saving" | "saved" | "offline" | "problem";
  problem: string;
};

let sync: Sync = { state: accountsConnected ? "loading" : "local", problem: "" };
const listeners = new Set<() => void>();

export function setSync(state: Sync["state"], problem = "") {
  if (sync.state === state && sync.problem === problem) return;
  sync = { state, problem };
  listeners.forEach((listener) => listener());
}
export const currentSync = () => sync;
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};
export const useSync = () => useSyncExternalStore(subscribe, () => sync, () => sync);

export const syncWords = ({ state, problem }: Sync) => ({
  local: "Saved in this browser", loading: "Loading…", saving: "Saving to your account…", saved: "Saved to your account",
  offline: "You’re offline. Saved here, and it goes to your account when you’re back", problem: `Saved here, but not to your account yet. ${problem}`,
})[state];

type Cloud = typeof import("./cloud.ts");
let cloud: Promise<Cloud> | null = null;
export const loadCloud = () => (cloud ??= import("./cloud.ts").catch((error) => { cloud = null; throw error; }));

let running: string | null = null;
let following = false;
/** Starts and stops with logging in and out. Safe to call as often as you like. */
export function keepInStep() {
  if (following || !accountsConnected) return;
  following = true;
  const follow = () => {
    const account = currentAccount(), id = account.status === "signed-in" ? account.id : null;
    if (account.status === "loading" || id === running) return;
    running = id;
    setSync("loading");
    const begin = () => loadCloud().then((c) => { if (running === id) c.start(id); }, () => {
      if (running !== id) return;
      // The code itself couldn't be fetched, usually because the connection dropped.
      setSync(navigator.onLine ? "problem" : "offline", "VOW couldn’t reach your account. Trying again…");
      setTimeout(begin, 5000);
    });
    if (id || cloud) void begin();
  };
  watchAccount(follow);
  follow();
}
