"use client";

import { createUserWithEmailAndPassword, sendEmailVerification, sendPasswordResetEmail, signInWithEmailAndPassword, updateProfile } from "firebase/auth";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import { GoogleButton } from "@/components/account/google-button";
import { PasswordField } from "@/components/account/password-field";
import { accountMessage, checkAccountForm, cleanDisplayName, MAX_DISPLAY_NAME, MIN_PASSWORD, type AccountFormErrors, type SignInMode } from "@/lib/accounts";
import { getAccounts } from "@/lib/firebase";
import { refreshAccount } from "@/lib/use-account";

const WORDS: Record<SignInMode, { title: string; text: string; submit: string; working: string }> = {
  "sign-in": { title: "Welcome back.", text: "Your dreams are waiting for you.", submit: "Log in", working: "Logging in…" },
  "sign-up": { title: "Begin your little world.", text: "Your boards, photos and Yearbook are saved to your account, so they’re there on any device.", submit: "Create account", working: "Creating your account…" },
  reset: { title: "Forgot your password?", text: "It happens. We’ll email you a link to choose a new one.", submit: "Email me a link", working: "Sending…" },
};

/** Remembered while moving between the three pages, so nobody types it twice. */
let lastEmail = "";

export function SignIn({ mode, query }: {
  mode: SignInMode;
  /** Added to links between the pages, to remember where someone was going. */
  query: string;
}) {
  const [email, setEmail] = useState(lastEmail);
  const [working, setWorking] = useState(false);
  const [errors, setErrors] = useState<AccountFormErrors>({});
  const [error, setError] = useState("");
  const [sent, setSent] = useState("");
  const words = WORDS[mode];

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const accounts = getAccounts();
    if (!accounts) return setError(`Accounts aren’t switched on yet, so this can’t ${mode === "sign-in" ? "log you in" : mode === "sign-up" ? "make an account" : "send an email"}. Nothing you typed was sent.`);
    const form = event.currentTarget;
    const data = new FormData(form);
    const value = (name: string) => String(data.get(name) ?? "");
    const password = value("password");
    const found = checkAccountForm(mode, { name: value("name"), email, password, confirm: value("confirm") });
    setErrors(found);
    setError("");
    setSent("");
    const [first] = Object.keys(found);
    if (first) return form.querySelector<HTMLInputElement>(`[name="${first}"]`)?.focus();

    setWorking(true);
    try {
      if (mode === "sign-in") {
        await signInWithEmailAndPassword(accounts, email.trim(), password);
      } else if (mode === "sign-up") {
        const displayName = cleanDisplayName(value("name"));
        const { user } = await createUserWithEmailAndPassword(accounts, email.trim(), password);
        // The account exists by now. A name that didn't save can be set on the Account page.
        await updateProfile(user, { displayName }).catch(() => {});
        refreshAccount();
        // It can be sent again from the reminder, so a problem here doesn't matter.
        void sendEmailVerification(user).catch(() => {});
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
    <form className="sign-in" onSubmit={submit} noValidate>
      <h1>{words.title}</h1>
      <p>{words.text}</p>
      {mode !== "reset" && <GoogleButton working={working} onWorking={setWorking} onProblem={setError} />}
      {mode === "sign-up" && (
        <label>Full name
          <input name="name" autoComplete="name" maxLength={MAX_DISPLAY_NAME} required aria-invalid={errors.name ? true : undefined} aria-describedby="name-error" />
          <span id="name-error" className="field-error">{errors.name}</span>
        </label>
      )}
      <label>Email
        <input name="email" type="email" autoComplete="email" value={email} required aria-invalid={errors.email ? true : undefined} aria-describedby="email-error"
          onChange={(e) => { lastEmail = e.target.value; setEmail(e.target.value); }} />
        <span id="email-error" className="field-error">{errors.email}</span>
      </label>
      {mode === "sign-in" && <PasswordField label="Password" autoComplete="current-password" error={errors.password} />}
      {mode === "sign-up" && (
        <>
          <PasswordField label="Password" autoComplete="new-password" help={`At least ${MIN_PASSWORD} characters.`} error={errors.password} />
          <PasswordField label="Confirm password" name="confirm" autoComplete="new-password" error={errors.confirm} />
        </>
      )}
      {mode === "sign-in" && <Link className="forgot" href={`/forgot-password${query}`}>Forgot password?</Link>}
      {error && <p role="alert" className="error">{error}</p>}
      <p role="status">{sent}</p>
      <button type="submit" className="primary" disabled={working}>{working ? words.working : words.submit}</button>
      <p className="sign-in-switch">
        {mode === "sign-in" ? <>New to VOW? <Link href={`/signup${query}`}>Create an account</Link></> : <>Already have an account? <Link href={`/login${query}`}>Log in</Link></>}
      </p>
    </form>
  );
}
