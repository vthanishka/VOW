"use client";

import { sendEmailVerification } from "firebase/auth";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { accountMessage } from "@/lib/accounts";
import { getAccounts } from "@/lib/firebase";
import { count } from "@/lib/names";
import { findOldLibrary, leaveOldLibrary, takeOldLibrary } from "@/lib/old-library";
import type { Library } from "@/lib/types";
import { refreshAccount, useAccount } from "@/lib/use-account";
import { useLibrary } from "@/lib/use-library";
import "@/lib/install";
import { FirstSteps } from "./first-steps";
import { VowNotes } from "./vow-notes";
import "./account-notes.css";

/** Small cards in the corner for people who are logged in. They wait, and never cover a board that's being made. */
export function AccountNotes() {
  const account = useAccount();
  const snapshot = useLibrary();
  const library = snapshot.status === "ready" ? snapshot.library : null;
  // The Account page shows the email reminder itself.
  const away = /^\/((boards|rooms|yearbook)\/.|account)/.test(usePathname());
  if (account.status !== "signed-in" || away) return null;
  return (
    <aside className="account-notes" aria-label="About your account">
      {library && <VowNotes key={`vows-${account.id}`} id={account.id} library={library} />}
      {library && <OldThings key={account.id} id={account.id} />}
      {!account.verified && <CheckEmail key={`email-${account.id}`} email={account.email} />}
      {library && <FirstSteps key={`steps-${account.id}`} id={account.id} library={library} />}
    </aside>
  );
}

function OldThings({ id }: { id: string }) {
  const [old, setOld] = useState<Library | null>(null);
  const [said, setSaid] = useState({ text: "", error: false });
  useEffect(() => setOld(findOldLibrary(id)), [id]);
  if (!old) return said.text ? <section><p role="status">{said.text}</p><button type="button" onClick={() => setSaid({ text: "", error: false })}>OK</button></section> : null;
  const inside = [
    old.boards.length && count(old.boards.length, "board"), old.saved.length && count(old.saved.length, "saved photo"),
    old.collections.length && count(old.collections.length, "collection"), old.yearbooks.length && count(old.yearbooks.length, "yearbook"),
  ].filter((part): part is string => Boolean(part));
  return (
    <section aria-labelledby="old-things">
      <h2 id="old-things">Are these yours?</h2>
      <p>This browser has things made before accounts kept them{inside.length > 0 && `: ${new Intl.ListFormat("en-GB").format(inside)}`}. Only add them if you made them.</p>
      {said.error && <p role="alert" className="error">{said.text}</p>}
      <div className="button-row">
        <button type="button" className="primary" onClick={() => {
          const problem = takeOldLibrary(id, old);
          if (!problem) setOld(null);
          setSaid(problem ? { text: problem, error: true } : { text: "Added to your account.", error: false });
        }}>Add them to my account</button>
        <button type="button" onClick={() => { leaveOldLibrary(id); setOld(null); }}>Not mine</button>
      </div>
    </section>
  );
}

const HIDDEN = "vow:email-reminder-hidden";

export function CheckEmail({ email }: { email: string }) {
  const [hidden, setHidden] = useState(true);
  const [said, setSaid] = useState("");
  const [sent, setSent] = useState(false);
  useEffect(() => {
    try { setHidden(sessionStorage.getItem(HIDDEN) === "1"); } catch { setHidden(false); }
    // They confirm in another tab, so look again when they come back.
    const look = () => void getAccounts()?.currentUser?.reload().then(refreshAccount, () => {});
    addEventListener("focus", look);
    return () => removeEventListener("focus", look);
  }, []);
  if (hidden) return null;
  async function send() {
    const user = getAccounts()?.currentUser;
    if (!user) return;
    setSent(true);
    try {
      await sendEmailVerification(user);
      setSaid("Sent. Check your spam folder too.");
    } catch (error) {
      setSaid(accountMessage(error));
    }
    setTimeout(() => setSent(false), 60_000);
  }
  return (
    <section aria-labelledby="check-email">
      <button type="button" className="icon-button" aria-label="Hide this reminder" onClick={() => { setHidden(true); try { sessionStorage.setItem(HIDDEN, "1"); } catch { /* It stays hidden until the page reloads. */ } }}><X size={16} aria-hidden /></button>
      <h2 id="check-email">Confirm your email</h2>
      <p>We sent a link to {email}. It’s how you get back in if you forget your password.</p>
      <p role="status">{said}</p>
      <button type="button" disabled={sent} onClick={() => void send()}>Send it again</button>
    </section>
  );
}
