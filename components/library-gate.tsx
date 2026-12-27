"use client";

import type { ReactNode } from "react";
import { PageTop } from "@/components/page-top";
import type { Library } from "@/lib/types";
import { useSync } from "@/lib/sync";
import { useLibrary } from "@/lib/use-library";

/** Shows children once the saved library is ready, and explains any problem loading it. */
export function LibraryGate({ title, children }: { title: string; children: (library: Library) => ReactNode }) {
  const snapshot = useLibrary(), sync = useSync();
  if (snapshot.status === "loading") return <><PageTop title={title} /><p role="status">Loading…</p></>;
  if (snapshot.status === "arriving") {
    const stuck = sync.state === "problem" || sync.state === "offline";
    return <><PageTop title={title} />{stuck
      ? <p role="alert" className="error">Your things couldn’t be brought from your account yet. They’re safe there. {sync.problem}</p>
      : <p role="status">Bringing your things from your account…</p>}</>;
  }
  if (snapshot.status === "unavailable") {
    return <><PageTop title={title} /><p role="alert" className="error">Your browser is blocking storage, so nothing can be loaded or saved. Allow site data for this page, then refresh.</p></>;
  }
  return (
    <>
      {snapshot.damaged && (
        <p role="alert" className="error">Your saved data couldn’t be read, so you’re seeing a fresh start. The old data will be kept as a backup in this browser when you make a change.</p>
      )}
      {children(snapshot.library)}
    </>
  );
}

export function Notice({ notice }: { notice: { text: ReactNode; error: boolean } }) {
  return <p role="status" className={notice.error ? "status error" : "status"}>{notice.text}</p>;
}

export function Empty({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="empty">
      <h2>{title}</h2>
      <p>{children}</p>
    </div>
  );
}
