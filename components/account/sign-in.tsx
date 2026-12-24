"use client";

import { createUserWithEmailAndPassword, sendPasswordResetEmail, signInWithEmailAndPassword, updateProfile } from "firebase/auth";
import { useState, type FormEvent } from "react";
import { accountMessage, checkNewPassword, cleanDisplayName, MAX_DISPLAY_NAME, MIN_PASSWORD } from "@/lib/accounts";
import { getAccounts } from "@/lib/firebase";
import { refreshAccount } from "@/lib/use-account";
import "./account.css";

type Mode = "sign-in" | "sign-up" | "reset";

const WORDS: Record<Mode, { title: string; submit: string; working: string }> = {
  "sign-in": { title: "Welcome back", submit: "Log in", working: "Logging in…" },
  "sign-up": { title: "Make an account", submit: "Create account", working: "Creating your account…" },
  reset: { title: "Forgot your password?", submit: "Email me a link", working: "Sending…" },
};

export function SignIn({ heading: Heading = "h2", disabled = false }: {
  /** "h1" where the form is the whole page. */
  heading?: "h1" | "h2";
  disabled?: boolean;
}) {
  const [mode, setMode] = useState<Mode>("sign-in");
  // Kept when switching between forms, so nobody types it twice.
  const [email, setEmail] = useState("");
  const [working, setWorking] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState("");
  const words = WORDS[mode];

  function show(next: Mode) {
    setMode(next);
    setError("");
    setSent("");
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const password = String(form.get("password") ?? "");
    const accounts = getAccounts()!;
    setError("");
    setSent("");
    setWorking(true);
    try {
      if (mode === "sign-in") {
        await signInWithEmailAndPassword(accounts, email.trim(), password);
      } else if (mode === "sign-up") {
        const displayName = cleanDisplayName(String(form.get("name")));
        const { user } = await createUserWithEmailAndPassword(accounts, email.trim(), checkNewPassword(password));
        // The account exists by now. A name that didn't save can be set on the Account page.
        await updateProfile(user, { displayName }).catch(() => {});
        refreshAccount();
      } else {
        await sendPasswordResetEmail(accounts, email.trim()).catch((problem) => {
          // For privacy, never say whether an address has an account.
          if (problem?.code !== "auth/user-not-found") throw problem;
        });
        setSent(`If ${email.trim()} has an account, a link to choose a new password is on its way. Check your spam folder too.`);
      }
    } catch (problem) {
      setError(accountMessage(problem));
    }
    setWorking(false);
  }

  return (
    <div className="sign-in">
      <form key={mode} onSubmit={submit}>
        <Heading>{words.title}</Heading>
        {mode === "sign-up" && <p>Your boards, photos and Yearbook are saved in this browser, not in your account.</p>}
        {mode === "sign-up" && <label>Your name <input name="name" autoComplete="name" maxLength={MAX_DISPLAY_NAME} required /></label>}
        <label>Email <input name="email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required /></label>
        {mode !== "reset" && (
          <label>Password
            <input name="password" type="password" autoComplete={mode === "sign-in" ? "current-password" : "new-password"} required
              aria-describedby={mode === "sign-up" ? "password-help" : undefined} />
          </label>
        )}
        {mode === "sign-up" && <p id="password-help" className="muted">At least {MIN_PASSWORD} characters.</p>}
        {error && <p role="alert" className="error">{error}</p>}
        <p role="status">{sent}</p>
        <button type="submit" className="primary" disabled={working || disabled}>{working ? words.working : words.submit}</button>
        <div className="sign-in-links">
          {mode !== "sign-in" && <button type="button" onClick={() => show("sign-in")}>Log in instead</button>}
          {mode !== "sign-up" && <button type="button" onClick={() => show("sign-up")}>Make an account</button>}
          {mode === "sign-in" && <button type="button" onClick={() => show("reset")}>Forgot password</button>}
        </div>
      </form>
    </div>
  );
}
