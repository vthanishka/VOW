"use client";

import Link from "next/link";
import { useState } from "react";
import { Plus } from "lucide-react";
import { FormDialog } from "@/components/dialog";
import { Empty, LibraryGate, Notice } from "@/components/library-gate";
import { count } from "@/lib/names";
import { useNotice } from "@/lib/use-library";
import { createYearbook, memoriesOf } from "@/lib/yearbooks";
import { BookCover } from "./book-cover";
import "./yearbook.css";

export function Yearbooks() {
  const [creating, setCreating] = useState(false);
  const { notice, say } = useNotice();

  return (
    <LibraryGate>
      {(library) => (
        <>
          <button type="button" className="primary" onClick={() => setCreating(true)}><Plus size={16} aria-hidden /> New yearbook</button>
          <Notice notice={notice} />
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
                </li>
              );
            })}
          </ul>
          {creating && (
            <FormDialog title="New yearbook" submitLabel="Create" onClose={() => setCreating(false)}
              change={(l, form) => createYearbook(l, Number(form.get("year")))} onDone={(form) => say(`Created your ${form.get("year")} yearbook. New era unlocked.`)}>
              <label htmlFor="year">Year</label>
              <input id="year" name="year" type="number" autoFocus defaultValue={new Date().getFullYear()} />
            </FormDialog>
          )}
        </>
      )}
    </LibraryGate>
  );
}
