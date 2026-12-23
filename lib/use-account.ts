"use client";

import type { User } from "@supabase/supabase-js";
import { useSyncExternalStore } from "react";
import { getSupabase } from "./supabase.ts";

export type Account =
  | { status: "loading" }
  /** The Supabase settings haven't been filled in. */
  | { status: "unconfigured" }
  /** `linkError` is set when someone arrives from an email link that didn't work. */
  | { status: "signed-out"; linkError: string | null }
  /** `recovering` means they came from a "forgot password" email. */
  | { status: "signed-in"; id: string; email: string; name: string; recovering: boolean };

const LOADING: Account = { status: "loading" };
let account: Account = LOADING;
let started = false;
const listeners = new Set<() => void>();

function set(next: Account) {
  account = next;
  listeners.forEach((listener) => listener());
}

function start() {
  started = true;
  // Read before connecting, because connecting tidies the address bar.
  const linkError = new URLSearchParams(location.hash.slice(1)).get("error_code");
  const supabase = getSupabase();
  if (!supabase) return set({ status: "unconfigured" });
  // Reports the current person straight away, then every change, including from other tabs.
  supabase.auth.onAuthStateChange((event, session) => {
    if (!session) return set({ status: "signed-out", linkError: event === "INITIAL_SESSION" ? linkError : null });
    const recovering = event === "PASSWORD_RECOVERY" || (account.status === "signed-in" && account.recovering && event !== "USER_UPDATED");
    set({ status: "signed-in", ...describe(session.user), recovering });
  });
}

function describe(user: User) {
  const name: unknown = user.user_metadata.display_name;
  const email = user.email ?? "";
  return { id: user.id, email, name: typeof name === "string" && name ? name : email.split("@")[0] };
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (!started) start();
  return () => void listeners.delete(listener);
}

/** Who is signed in. Accounts are only for Rooms; everything else in VOW works without one. */
export function useAccount(): Account {
  return useSyncExternalStore(subscribe, () => account, () => LOADING);
}
