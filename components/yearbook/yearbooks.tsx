"use client";

import Link from "next/link";
import { useState } from "react";
import { Plus } from "lucide-react";
import { FormDialog } from "@/components/dialog";
import { Empty, LibraryGate, Notice } from "@/components/library-gate";
import { PageTop } from "@/components/page-top";
import { count } from "@/lib/names";
import type { Yearbook } from "@/lib/types";
import { useNotice } from "@/lib/use-library";
import { createYearbook, deleteYearbook, memoriesOf } from "@/lib/yearbooks";
import { BookCover } from "./book-cover";
import { CoverDialog } from "./cover-dialog";
import { Vows } from "./vows";
import "./yearbook.css";

export function Yearbooks() {
  const [creating, setCreating] = useState(false);
  const [dialog, setDialog] = useState<{ type: "cover" | "delete"; yearbook: Yearbook } | null>(null);
  const close = () => setDialog(null);
  const { notice, say } = useNotice();

  return (
    <LibraryGate title="Yearbook">
      {(library) => (
        <>
          <PageTop title="Yearbook" note="Boards hold what you imagine. This is for what really happened.">
            <button type="button" className="primary" onClick={() => setCreating(true)}><Plus size={16} aria-hidden /> New yearbook</button>
          </PageTop>
          <div className="toast"><Notice notice={notice} /></div>
          <div className="pane book-shelf">
          <Vows library={library} say={say} />
          {library.yearbooks.length === 0 && <Empty title="No yearbooks yet">Every era deserves a book. Start one for this year, or go back to a year you’d like to remember.</Empty>}
          <ul className="books">
            {library.yearbooks.map((yearbook) => {
              const memories = memoriesOf(library, yearbook.id);
              return (
                <li key={yearbook.id}>
                  <Link href={`/yearbook/${yearbook.year}`}>
                    <BookCover library={library} yearbook={yearbook} />
                    <strong className="item-name">{yearbook.title}</strong>
                    {yearbook.subtitle && <em>{yearbook.subtitle}</em>}
                    <span className="muted">{count(memories.length, "memory", "memories")}</span>
                  </Link>
                  <div className="button-row">
                    <button type="button" aria-label={`Edit the cover of ${yearbook.title}`} onClick={() => setDialog({ type: "cover", yearbook })}>Edit cover</button>
                    <button type="button" aria-label={`Delete ${yearbook.title}`} onClick={() => setDialog({ type: "delete", yearbook })}>Delete</button>
                  </div>
                </li>
              );
            })}
            {library.yearbooks.length > 0 && <li><button type="button" className="ghost-book" onClick={() => setCreating(true)}><Plus size={26} aria-hidden /> Another era</button></li>}
          </ul>
          </div>
          {creating && (
            <FormDialog title="New yearbook" submitLabel="Create" onClose={() => setCreating(false)}
              change={(l, form) => createYearbook(l, Number(form.get("year")))} onDone={(form) => say(`Created your ${form.get("year")} yearbook. New era unlocked.`)}>
              <label htmlFor="year">Year</label>
              <input id="year" name="year" type="number" autoFocus defaultValue={new Date().getFullYear()} />
            </FormDialog>
          )}
          {dialog?.type === "cover" && <CoverDialog library={library} yearbook={dialog.yearbook} onClose={close} onDone={() => say("Saved your cover.")} />}
          {dialog?.type === "delete" && (
            <FormDialog title={`Delete “${dialog.yearbook.title}”?`} submitLabel="Delete yearbook" danger onClose={close}
              change={(l) => deleteYearbook(l, dialog.yearbook.id)} onDone={() => say(`Deleted “${dialog.yearbook.title}”.`)}>
              <p>This deletes the yearbook, its {count(memoriesOf(library, dialog.yearbook.id).length, "memory", "memories")} and its monthly records. This can’t be undone.</p>
            </FormDialog>
          )}
        </>
      )}
    </LibraryGate>
  );
}
