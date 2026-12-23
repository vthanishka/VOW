"use client";

import { useState, type FormEvent } from "react";
import { AccountGate, type SignedIn } from "@/components/account/account-gate";
import { Notice } from "@/components/library-gate";
import { accountMessage, checkNewPassword, cleanDisplayName, MAX_DISPLAY_NAME, MIN_PASSWORD } from "@/lib/accounts";
import { getSupabase } from "@/lib/supabase";
import "./account.css";

export function AccountDetails() {
  return <AccountGate>{(account) => <Details account={account} />}</AccountGate>;
}

function Details({ account }: { account: SignedIn }) {
  const [notice, setNotice] = useState({ text: "", error: false });
  const [working, setWorking] = useState(false);
  const { auth } = getSupabase()!;

  async function run(action: () => Promise<{ error: unknown }>, success: string) {
    setWorking(true);
    let problem: unknown = null;
    try {
      problem = (await action()).error;
    } catch (error) {
      problem = error;
    }
    setNotice(problem ? { text: accountMessage(problem), error: true } : { text: success, error: false });
    setWorking(false);
    return !problem;
  }

  function saveName(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const input = String(new FormData(event.currentTarget).get("name"));
    void run(async () => auth.updateUser({ data: { display_name: cleanDisplayName(input) } }), "Saved your name.");
  }

  async function savePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const password = String(new FormData(form).get("password"));
    if (await run(async () => auth.updateUser({ password: checkNewPassword(password) }), "Changed your password.")) form.reset();
  }

  return (
    <>
      <p className="lead">Signed in as {account.email}. Your account is only for Rooms. Your boards, photos and Yearbook stay in this browser.</p>
      {account.recovering && <p className="banner">Choose a new password below to finish.</p>}
      <Notice notice={notice} />
      <div className="account-forms">
        <form onSubmit={saveName}>
          <h2>Your name</h2>
          <label>What friends see in Rooms <input name="name" autoComplete="name" maxLength={MAX_DISPLAY_NAME} defaultValue={account.name} required /></label>
          <button type="submit" disabled={working}>Save name</button>
        </form>
        <form onSubmit={savePassword}>
          <h2>Change password</h2>
          {/* Helps password managers update the right account. */}
          <input type="email" autoComplete="username" value={account.email} readOnly hidden />
          <label>New password, at least {MIN_PASSWORD} characters <input name="password" type="password" autoComplete="new-password" autoFocus={account.recovering} required /></label>
          <button type="submit" disabled={working}>Change password</button>
        </form>
      </div>
      {/* Only this browser, so signing out here doesn't sign out someone's other computer. */}
      <button type="button" disabled={working} onClick={() => void run(() => auth.signOut({ scope: "local" }), "")}>Sign out</button>
    </>
  );
}
