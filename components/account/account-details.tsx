"use client";

import { EmailAuthProvider, reauthenticateWithCredential, signOut, updatePassword, updateProfile } from "firebase/auth";
import { useState, type FormEvent } from "react";
import { AccountGate, type SignedIn } from "@/components/account/account-gate";
import { PasswordField } from "@/components/account/password-field";
import { Notice } from "@/components/library-gate";
import { accountMessage, checkNewPassword, cleanDisplayName, MAX_DISPLAY_NAME, MIN_PASSWORD } from "@/lib/accounts";
import { getAccounts } from "@/lib/firebase";
import { refreshAccount } from "@/lib/use-account";
import "./account.css";

export function AccountDetails() {
  return <AccountGate>{(account) => <Details account={account} />}</AccountGate>;
}

function Details({ account }: { account: SignedIn }) {
  const [notice, setNotice] = useState({ text: "", error: false });
  const [working, setWorking] = useState(false);
  const accounts = getAccounts()!;

  async function run(action: () => Promise<unknown>, success: string) {
    setWorking(true);
    let problem: unknown = null;
    try {
      await action();
    } catch (error) {
      problem = error ?? {};
    }
    setNotice(problem ? { text: accountMessage(problem), error: true } : { text: success, error: false });
    setWorking(false);
    return !problem;
  }

  function saveName(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const input = String(new FormData(event.currentTarget).get("name"));
    void run(async () => {
      await updateProfile(accounts.currentUser!, { displayName: cleanDisplayName(input) });
      refreshAccount();
    }, "Saved your name.");
  }

  async function savePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const changed = await run(async () => {
      const password = checkNewPassword(String(data.get("password")));
      const user = accounts.currentUser!;
      // Asks for the old one, so nobody else at this computer can change it.
      await reauthenticateWithCredential(user, EmailAuthProvider.credential(account.email, String(data.get("current"))));
      await updatePassword(user, password);
    }, "Changed your password.");
    if (changed) form.reset();
  }

  return (
    <>
      <p className="lead">Logged in as {account.email}. Your boards, photos and Yearbook are saved in this browser, not in your account.</p>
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
          <PasswordField label="Current password" name="current" autoComplete="current-password" />
          <PasswordField label="New password" autoComplete="new-password" help={`At least ${MIN_PASSWORD} characters.`} />
          <button type="submit" disabled={working}>Change password</button>
        </form>
      </div>
      <button type="button" disabled={working} onClick={() => void run(() => signOut(accounts), "")}>Log out</button>
    </>
  );
}
