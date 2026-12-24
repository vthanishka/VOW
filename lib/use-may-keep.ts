"use client";

import { useRouter } from "next/navigation";
import { useCallback } from "react";
import { accountsConnected } from "./firebase.ts";
import { useAccount } from "./use-account.ts";

/**
 * Anyone may browse Discover, but keeping things needs an account.
 * Returns a check to run first: it sends visitors to the login page and says no.
 */
export function useMayKeep() {
  const router = useRouter();
  const { status } = useAccount();
  const allowed = !accountsConnected || status === "signed-in";
  return useCallback(() => {
    if (allowed) return true;
    router.push(`/login?next=${encodeURIComponent(location.pathname + location.search)}`);
    return false;
  }, [allowed, router]);
}
