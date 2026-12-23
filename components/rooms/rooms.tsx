"use client";

import Link from "next/link";
import { AccountGate } from "@/components/account/account-gate";
import { Empty } from "@/components/library-gate";

export function Rooms() {
  return (
    <AccountGate>
      {(account) => (
        <>
          <p>Hello, {account.name}. <Link href="/account">Your account</Link></p>
          <Empty title="Rooms come next">You’re signed in and ready. Making a room and inviting a friend isn’t built yet; it’s the next step.</Empty>
        </>
      )}
    </AccountGate>
  );
}
