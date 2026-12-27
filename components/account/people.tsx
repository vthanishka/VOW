"use client";

import { useEffect, useState } from "react";
import { AccountGate, type SignedIn } from "@/components/account/account-gate";
import { Empty } from "@/components/library-gate";
import { count } from "@/lib/names";
import { getAccounts } from "@/lib/firebase";
import type { Member } from "@/lib/members";
import { isOwner } from "@/lib/site";
import "./account.css";

const when = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit", hour12: true });

/** For the owner only: who has logged in, and when. The database refuses anyone else, whatever this page shows. */
export function People() {
  return <AccountGate>{(account) => isOwner(account.email) ? <List account={account} /> : <Empty title="Nothing here">This page doesn’t exist.</Empty>}</AccountGate>;
}

function List({ account }: { account: SignedIn }) {
  const [people, setPeople] = useState<Member[] | null>(null);
  const [problem, setProblem] = useState(false);
  const [find, setFind] = useState("");
  const [round, setRound] = useState(0);
  useEffect(() => {
    if (!account.verified) return;
    let gone = false;
    setProblem(false);
    // A login from before the email was confirmed doesn't say so yet, so a fresh one is asked for first.
    Promise.all([import("@/lib/members"), getAccounts()!.currentUser!.getIdToken(true)]).then(([m]) => m.readMembers()).then((all) => { if (!gone) setPeople(all); }, () => { if (!gone) setProblem(true); });
    return () => { gone = true; };
  }, [account.verified, round]);

  if (!account.verified) return <Empty title="Confirm your email first">This list has other people’s email addresses, so VOW has to be sure it’s you. Open the link in the email we sent to {account.email}, or log in with Google.</Empty>;
  if (problem) return <Empty title="The list didn’t load">Check your connection. <button type="button" onClick={() => setRound(round + 1)}>Try again</button></Empty>;
  if (!people) return <p role="status">Loading…</p>;

  const midnight = new Date().setHours(0, 0, 0, 0), week = midnight - 6 * 86_400_000;
  const words = find.trim().toLowerCase();
  const shown = people.filter((p) => `${p.name} ${p.email}`.toLowerCase().includes(words));
  return (
    <div className="people">
      <dl className="people-counts">
        <div><dt>People</dt><dd>{people.length}</dd></div>
        <div><dt>Here today</dt><dd>{people.filter((p) => +p.last >= midnight).length}</dd></div>
        <div><dt>New this week</dt><dd>{people.filter((p) => +p.first >= week).length}</dd></div>
      </dl>
      <div className="people-tools">
        <input type="search" aria-label="Find someone" placeholder="Find a name or email" value={find} onChange={(e) => setFind(e.target.value)} />
        <button type="button" onClick={() => setRound(round + 1)}>Refresh</button>
      </div>
      <div className="people-table">
        <table>
          <thead><tr><th scope="col">Name</th><th scope="col">Email</th><th scope="col">Last here</th><th scope="col">First here</th><th scope="col">Visits</th><th scope="col">Logs in with</th></tr></thead>
          <tbody>
            {shown.map((p) => <tr key={p.id}><th scope="row">{p.name}</th><td>{p.email}</td><td>{when.format(p.last)}</td><td>{when.format(p.first)}</td><td>{p.visits}</td><td>{p.how === "google" ? "Google" : "Password"}</td></tr>)}
          </tbody>
        </table>
      </div>
      {!shown.length && <p className="muted">{words ? "Nobody matches that." : "Nobody yet."}</p>}
      <p className="muted">{count(people.length, "person", "people")}, newest visit first. Coming back after half an hour counts as another visit. Only you can see this.</p>
    </div>
  );
}
