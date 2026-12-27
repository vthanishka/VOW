"use client";

import { useEffect } from "react";
import { getAccounts } from "@/lib/firebase";
import { useAccount } from "@/lib/use-account";

/** Coming back after this long counts as another visit. */
const AWAY = 30 * 60_000;

/** Lets the owner's People page know who is here and when. */
export function VisitNote() {
  const account = useAccount();
  const here = account.status === "signed-in" ? account : null;
  const id = here?.id, name = here?.name, email = here?.email;
  useEffect(() => {
    if (!id || !name || !email) return;
    const key = `vow:visit:${id}`;
    const note = () => {
      if (document.visibilityState !== "visible") return;
      let before = { at: 0, name: "" };
      try { before = { ...before, ...JSON.parse(localStorage.getItem(key) ?? "{}") }; } catch { /* Then it counts as a new visit. */ }
      const again = Date.now() - before.at > AWAY;
      if (!again && before.name === name) return;
      try { localStorage.setItem(key, JSON.stringify({ at: again ? Date.now() : before.at, name })); } catch { /* It's only counted twice. */ }
      const how = getAccounts()?.currentUser?.providerData.some((p) => p.providerId === "google.com") ? "google" : "password";
      // Nobody should notice if this doesn't work.
      void import("@/lib/members").then((m) => m.noteVisit({ id, name, email, how }, again)).catch(() => { try { localStorage.removeItem(key); } catch { /* Nothing to undo. */ } });
    };
    note();
    document.addEventListener("visibilitychange", note);
    return () => document.removeEventListener("visibilitychange", note);
  }, [id, name, email]);
  return null;
}
