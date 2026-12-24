"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { accountsConnected } from "@/lib/supabase";
import { useAccount } from "@/lib/use-account";

/**
 * Sends visitors to the login page, then back to where they were going.
 * Until Supabase is connected nobody could log in, so everything stays open.
 */
export function LoginRequired({ children }: { children: ReactNode }) {
  const { status } = useAccount();
  const router = useRouter();
  // Links in account emails open this page, and it has its own login form.
  const open = usePathname() === "/account" || !accountsConnected;
  const mustLogIn = !open && status === "signed-out";

  useEffect(() => {
    if (mustLogIn) router.replace(`/login?next=${encodeURIComponent(location.pathname + location.search)}`);
  }, [mustLogIn, router]);

  if (open || status === "signed-in") return children;
  return <p role="status">Loading…</p>;
}
