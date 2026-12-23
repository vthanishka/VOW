"use client";

import type { ReactNode } from "react";
import { SignIn } from "@/components/account/sign-in";
import { Empty } from "@/components/library-gate";
import { useAccount, type Account } from "@/lib/use-account";

export type SignedIn = Extract<Account, { status: "signed-in" }>;

/** Shows children to people who are signed in, and a way to sign in to everyone else. */
export function AccountGate({ children }: { children: (account: SignedIn) => ReactNode }) {
  const account = useAccount();
  switch (account.status) {
    case "loading":
      return <p role="status">Loading…</p>;
    case "unconfigured":
      return <Empty title="Accounts aren’t connected yet">Add the Supabase settings described in the README, then refresh. Everything else in VOW works without them.</Empty>;
    case "signed-out":
      return <SignIn linkError={account.linkError} />;
    case "signed-in":
      return children(account);
  }
}
