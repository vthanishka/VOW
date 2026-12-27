"use client";

import { onAuthStateChanged, type User } from "firebase/auth";
import { useSyncExternalStore } from "react";
import { getAccounts } from "./firebase.ts";

export type Account =
  | { status: "loading" }
  /** The Firebase settings haven't been filled in. */
  | { status: "unconfigured" }
  | { status: "signed-out" }
  | { status: "signed-in"; id: string; email: string; name: string; verified: boolean };

const LOADING: Account = { status: "loading" };
let account: Account = LOADING;
let started = false;
const listeners = new Set<() => void>();

function set(next: Account) {
  account = next;
  listeners.forEach((listener) => listener());
}

function show(user: User | null) {
  if (!user) return set({ status: "signed-out" });
  const email = user.email ?? "";
  set({ status: "signed-in", id: user.uid, email, name: user.displayName || email.split("@")[0], verified: user.emailVerified });
}

function start() {
  started = true;
  const accounts = getAccounts();
  if (!accounts) return set({ status: "unconfigured" });
  // Reports the current person straight away, then every login and logout, including in other tabs.
  onAuthStateChanged(accounts, show);
}

/** Firebase doesn't announce a changed name, so call this after saving one. */
export function refreshAccount() {
  show(getAccounts()?.currentUser ?? null);
}

/** For code outside a page, such as the saving in lib/use-library.ts. */
export const currentAccount = () => account;
export function watchAccount(listener: () => void) {
  listeners.add(listener);
  if (!started) start();
  return () => void listeners.delete(listener);
}

/** Who is logged in. */
export function useAccount(): Account {
  return useSyncExternalStore(watchAccount, () => account, () => LOADING);
}
