import type { ReactNode } from "react";

/** The one row above every section: its name, a few words, and what you can do there. */
export function PageTop({ title, note, children }: { title: string; note?: ReactNode; children?: ReactNode }) {
  return (
    <header className="page-top">
      <h1>{title}</h1>
      {note && <p className="muted">{note}</p>}
      <div className="top-tools">{children}</div>
    </header>
  );
}
