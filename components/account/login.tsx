"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef } from "react";
import { SignIn } from "@/components/account/sign-in";
import { pageAfterLogin, type SignInMode } from "@/lib/accounts";
import { useAccount } from "@/lib/use-account";

/** The login, sign-up and forgotten password pages. Once someone is logged in, it takes them to the page they wanted. */
export function Login({ mode }: { mode: SignInMode }) {
  const router = useRouter();
  const asked = useSearchParams().get("next");
  const next = pageAfterLogin(asked);
  const { status } = useAccount();
  const wasOut = useRef(false);

  useEffect(() => {
    if (status === "signed-out") wasOut.current = true;
    if (status !== "signed-in") return;
    // A moment for her to smile, unless they were logged in already.
    const timer = setTimeout(() => router.replace(next), wasOut.current ? 1100 : 0);
    return () => clearTimeout(timer);
  }, [status, next, router]);

  if (status === "loading") return <p role="status">Loading…</p>;
  if (status === "signed-in") return <p role="status" className="signed-in-note">Opening your world…</p>;
  const connected = status === "signed-out";
  return (
    <>
      <SignIn key={mode} mode={mode} query={asked ? `?next=${encodeURIComponent(next)}` : ""} disabled={!connected} />
      {!connected && <p className="login-note">Login isn’t connected yet: the Firebase settings are missing. Run <code>npm run connect</code> to add them. Until then, you can <Link href={next}>look around without an account</Link>.</p>}
    </>
  );
}
