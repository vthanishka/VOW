"use client";

import { useState, type FormEvent } from "react";
import { accountMessage, checkNewPassword, cleanDisplayName, MAX_DISPLAY_NAME, MIN_PASSWORD } from "@/lib/accounts";
import { getSupabase } from "@/lib/supabase";
import "./account.css";

type Mode = "sign-in" | "sign-up" | "reset";

const WORDS: Record<Mode, { title: string; submit: string; working: string }> = {
  "sign-in": { title: "Welcome back", submit: "Log in", working: "Logging in…" },
  "sign-up": { title: "Make an account", submit: "Create account", working: "Creating your account…" },
  reset: { title: "Forgot your password?", submit: "Email me a link", working: "Sending…" },
};

export function SignIn({ linkError, heading: Heading = "h2", disabled = false }: {
  linkError: string | null;
  /** "h1" where the form is the whole page. */
  heading?: "h1" | "h2";
  disabled?: boolean;
}) {
  const [mode, setMode] = useState<Mode>("sign-in");
  // Kept when switching between forms, so nobody types it twice.
  const [email, setEmail] = useState("");
  const [working, setWorking] = useState(false);
  const [error, setError] = useState(linkError ? accountMessage({ code: linkError }) : "");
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
    const auth = getSupabase()!.auth;
    const back = `${location.origin}/account`;
    setError("");
    setSent("");
    setWorking(true);
    try {
      if (mode === "sign-in") {
        const { error: problem } = await auth.signInWithPassword({ email: email.trim(), password });
        if (problem) throw problem;
      } else if (mode === "sign-up") {
        const display_name = cleanDisplayName(String(form.get("name")));
        const { data, error: problem } = await auth.signUp({
          email: email.trim(), password: checkNewPassword(password), options: { data: { display_name }, emailRedirectTo: back },
        });
        if (problem) throw problem;
        // For privacy, the service doesn't say whether the address already had an account.
        if (!data.session) setSent(`Check ${email.trim()} for a link to finish. If you already have an account, log in instead.`);
      } else {
        const { error: problem } = await auth.resetPasswordForEmail(email.trim(), { redirectTo: back });
        if (problem) throw problem;
        setSent(`If ${email.trim()} has an account, a link to choose a new password is on its way.`);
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
