"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect } from "react";
import { SignIn } from "@/components/account/sign-in";
import { pageAfterLogin } from "@/lib/accounts";
import { useAccount } from "@/lib/use-account";
import "./account.css";

/** The login form. Once someone is logged in, it takes them to the page they wanted. */
export function Login() {
  const router = useRouter();
  const next = pageAfterLogin(useSearchParams().get("next"));
  const account = useAccount();
  const loggedIn = account.status === "signed-in";

  useEffect(() => {
    if (loggedIn) router.replace(next);
  }, [loggedIn, next, router]);

  if (account.status === "loading" || loggedIn) return <p role="status">Loading…</p>;
  if (account.status === "signed-out") return <SignIn heading="h1" linkError={account.linkError} />;
  return (
    <>
      <SignIn heading="h1" linkError={null} disabled />
      <p className="login-note">Login isn’t connected yet: the two Supabase values in <code>.env.local</code> are empty. Until then, you can <Link href={next}>look around without an account</Link>.</p>
    </>
  );
}
