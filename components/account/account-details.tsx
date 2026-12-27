"use client";

import { browserPopupRedirectResolver, deleteUser, EmailAuthProvider, GoogleAuthProvider, reauthenticateWithCredential, reauthenticateWithPopup, signOut, updatePassword, updateProfile, type User } from "firebase/auth";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import { AccountGate, type SignedIn } from "@/components/account/account-gate";
import { CheckEmail } from "@/components/account/account-notes";
import { InstallVow } from "@/components/account/install-vow";
import { PasswordField } from "@/components/account/password-field";
import { SharedLinks } from "@/components/share/shared-links";
import { Dialog } from "@/components/dialog";
import { Notice } from "@/components/library-gate";
import { accountMessage, checkNewPassword, cleanDisplayName, MAX_DISPLAY_NAME, MIN_PASSWORD } from "@/lib/accounts";
import { getAccounts } from "@/lib/firebase";
import { isOwner } from "@/lib/site";
import { loadCloud, syncWords, useSync } from "@/lib/sync";
import { refreshAccount } from "@/lib/use-account";
import "./account.css";

export function AccountDetails() {
  return <AccountGate>{(account) => <Details account={account} />}</AccountGate>;
}

function Details({ account }: { account: SignedIn }) {
  const [notice, setNotice] = useState({ text: "", error: false });
  const [working, setWorking] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const sync = useSync();
  const accounts = getAccounts()!;
  const hasPassword = usesPassword(accounts.currentUser);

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
      <p className="lead">Logged in as {account.email}. Your boards, photos and Yearbook are saved to your account, so they’re there on any device you log in on.</p>
      <p role="status" className={sync.state === "problem" ? "error" : "muted"}>{syncWords(sync)}{sync.state === "problem" && <> <button type="button" className="link-button" onClick={() => void loadCloud().then((c) => c.tryAgain())}>Try now</button></>}</p>
      <Notice notice={notice} />
      {isOwner(account.email) && <p><Link href="/people" className="button">See who uses VOW</Link></p>}
      <div className="account-forms">
        <form onSubmit={saveName}>
          <h2>Your name</h2>
          <label>What friends see in Rooms <input name="name" autoComplete="name" maxLength={MAX_DISPLAY_NAME} defaultValue={account.name} required /></label>
          <button type="submit" disabled={working}>Save name</button>
        </form>
        {hasPassword && <form onSubmit={savePassword}>
          <h2>Change password</h2>
          {/* Helps password managers update the right account. */}
          <input type="email" autoComplete="username" value={account.email} readOnly hidden />
          <PasswordField label="Current password" name="current" autoComplete="current-password" />
          <PasswordField label="New password" autoComplete="new-password" help={`At least ${MIN_PASSWORD} characters.`} />
          <button type="submit" disabled={working}>Change password</button>
        </form>}
        {!hasPassword && <section className="google-account"><h2>Logging in</h2><p>You log in with Google, so there’s no VOW password to look after.</p></section>}
      </div>
      <SharedLinks id={account.id} />
      <InstallVow />
      <div className="button-row">
        <button type="button" disabled={working} onClick={() => void run(async () => { await loadCloud().then((c) => c.finish()).catch(() => {}); await signOut(accounts); }, "")}>{working ? "One moment…" : "Log out"}</button>
        <button type="button" className="danger" disabled={working} onClick={() => setDeleting(true)}>Delete account…</button>
      </div>
      {!account.verified && <div className="account-notes" data-settled><CheckEmail email={account.email} /></div>}
      {deleting && <DeleteAccount email={account.email} id={account.id} onClose={() => setDeleting(false)} />}
    </>
  );
}

const usesPassword = (user: User | null) => !user || user.providerData.some((p) => p.providerId === "password");

/** Asks for the password first, then removes everything before the account itself, so nothing is left behind without an owner. */
function DeleteAccount({ email, id, onClose }: { email: string; id: string; onClose: () => void }) {
  const [step, setStep] = useState<"ask" | "working" | "stuck">("ask");
  const [problem, setProblem] = useState("");
  const byPassword = usesPassword(getAccounts()?.currentUser ?? null);

  async function remove(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const user = getAccounts()?.currentUser;
    const password = String(new FormData(event.currentTarget).get("password") ?? "");
    if (!user) return onClose();
    if (byPassword && !password) return setProblem("Type your password.");
    setStep("working");
    setProblem("");
    try {
      if (byPassword) await reauthenticateWithCredential(user, EmailAuthProvider.credential(email, password));
      else await reauthenticateWithPopup(user, new GoogleAuthProvider(), browserPopupRedirectResolver);
    } catch (error) {
      setProblem(byPassword && ["auth/invalid-credential", "auth/wrong-password"].includes((error as { code?: string }).code ?? "") ? "That isn’t your password." : accountMessage(error));
      return setStep("ask");
    }
    try {
      await (await loadCloud()).deleteEverything(id);
      await deleteUser(user);
      // A full page load leaves nothing of theirs in memory either.
      location.assign("/");
    } catch (error) {
      console.error("Deleting the account stopped partway:", error);
      setProblem("Part of your account is deleted, but it couldn’t be finished. Check your connection and press Delete again to remove the rest.");
      setStep("stuck");
    }
  }

  return (
    <Dialog title="Delete your account?" onClose={() => step !== "working" && onClose()}>
      <form onSubmit={remove} className="delete-account" noValidate>
        <p>This deletes your boards, saved photos, uploads, Yearbooks and share links for good, on every device. You also leave your Rooms: what you added stays there for your friends, and a room with only you in it is deleted.</p>
        <p>To keep a board, download it first.</p>
        <input type="email" autoComplete="username" value={email} readOnly hidden />
        {byPassword ? <PasswordField label="Your password" autoComplete="current-password" /> : <p>Google will ask you to confirm that it’s you.</p>}
        {problem && <p role="alert" className="error">{problem}</p>}
        <div className="actions">
          <button type="button" disabled={step === "working"} onClick={onClose}>Keep my account</button>
          <button type="submit" className="danger" disabled={step === "working"}>{step === "working" ? "Deleting…" : "Delete everything"}</button>
        </div>
      </form>
    </Dialog>
  );
}
