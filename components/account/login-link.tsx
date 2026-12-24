"use client";

import Link from "next/link";
import { useAccount } from "@/lib/use-account";

/** "Log in" for visitors, "Account" for people who already have. */
export function LoginLink({ className, current }: { className?: string; current?: "page" }) {
  const loggedIn = useAccount().status === "signed-in";
  return <Link href={loggedIn ? "/account" : "/login"} className={className} aria-current={current}>{loggedIn ? "Account" : "Log in"}</Link>;
}
