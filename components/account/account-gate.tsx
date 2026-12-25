"use client";

import type { ReactNode } from "react";
import { Empty } from "@/components/library-gate";
import { useAccount, type Account } from "@/lib/use-account";

export type SignedIn = Extract<Account, { status: "signed-in" }>;

/** Shows children to people who are logged in. */
export function AccountGate({ children }: { children: (account: SignedIn) => ReactNode }) {
  const account = useAccount();
  switch (account.status) {
    case "loading":
    case "signed-out": // LoginRequired is taking them to the login page.
      return <p role="status">Loading…</p>;
    case "unconfigured":
      return <Empty title="Accounts open soon">This part needs an account, and accounts aren’t switched on yet. Your boards, saved photos and Yearbook all work without one.</Empty>;
    case "signed-in":
      return children(account);
  }
}
