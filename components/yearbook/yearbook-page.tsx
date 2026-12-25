"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ChevronLeft } from "lucide-react";
import { FormDialog } from "@/components/dialog";
import { Empty, LibraryGate, Notice } from "@/components/library-gate";
import type { Library, Memory, Yearbook } from "@/lib/types";
import { useNotice } from "@/lib/use-library";
import { deleteMemory, MONTHS } from "@/lib/yearbooks";
import { ChapterSpread } from "./chapter";
import { MemoryDialog } from "./memory-dialog";
import { Review } from "./review";
import { Timeline } from "./timeline";
import "./yearbook.css";

type OpenDialog = { type: "add" } | { type: "edit" | "delete"; memory: Memory };

export function YearbookPage({ year }: { year: string }) {
  return (
    <LibraryGate title="Yearbook">
      {(library) => {
        const yearbook = library.yearbooks.find((y) => String(y.year) === year);
        if (!yearbook) return <><h1>Yearbook</h1><Empty title="Yearbook not found">There isn’t one for this year yet. <Link href="/yearbook">See all yearbooks</Link></Empty></>;
        return <Book key={yearbook.id} library={library} yearbook={yearbook} />;
      }}
    </LibraryGate>
  );
}

function Book({ library, yearbook }: { library: Library; yearbook: Yearbook }) {
  const params = useSearchParams();
  const view = ["timeline", "review"].find((v) => v === params.get("view")) ?? "months";
  const now = new Date();
  const asked = Number(params.get("month"));
  // Opens at the month in the address, then this month, then January.
  const month = asked >= 1 && asked <= 12 && Number.isInteger(asked) ? asked - 1 : now.getFullYear() === yearbook.year ? now.getMonth() : 0;
  const [dialog, setDialog] = useState<OpenDialog | null>(null);
  const { notice, say, run } = useNotice();
  const close = () => setDialog(null);
  const base = `/yearbook/${yearbook.year}`;
  const editMemory = (memory: Memory) => setDialog({ type: "edit", memory });

  return (
    <>
      <header className="journal-top">
        <Link href="/yearbook" className="icon-button" aria-label="All yearbooks" title="All yearbooks"><ChevronLeft size={20} aria-hidden /></Link>
        <h1>{yearbook.title}</h1>
        <nav className="part-tabs" aria-label="Parts of this yearbook">
          <Link href={`${base}?month=${month + 1}`} scroll={false} aria-current={view === "months" ? "page" : undefined}>Months</Link>
          <Link href={`${base}?view=timeline`} scroll={false} aria-current={view === "timeline" ? "page" : undefined}>Timeline</Link>
          <Link href={`${base}?view=review`} scroll={false} aria-current={view === "review" ? "page" : undefined}>Year in Review</Link>
        </nav>
      </header>
      <div className="toast"><Notice notice={notice} /></div>

      <div className="journal">
        <MonthTabs base={base} month={view === "months" ? month : null} />
        <div className="journal-cover">
          {view === "months" && (
            <ChapterSpread library={library} yearbook={yearbook} month={month} run={run} say={say}
              onAdd={() => setDialog({ type: "add" })} onEdit={editMemory} onDelete={(memory) => setDialog({ type: "delete", memory })} />
          )}
          {view !== "months" && (
            <div className="spread one-page" key={view}>
              <div className="page"><div className="page-flow"><div className="page-content">
                {view === "timeline" ? <Timeline library={library} yearbook={yearbook} onEdit={editMemory} /> : <Review library={library} yearbook={yearbook} run={run} say={say} />}
              </div></div></div>
            </div>
          )}
        </div>
      </div>

      {(dialog?.type === "add" || dialog?.type === "edit") && (
        <MemoryDialog library={library} month={month} memory={dialog.type === "edit" ? dialog.memory : null} onClose={close} onDone={say}
          // The timeline can show other years, and a memory stays in its own.
          yearbook={dialog.type === "edit" ? library.yearbooks.find((y) => y.id === dialog.memory.yearbookId)! : yearbook} />
      )}
      {dialog?.type === "delete" && (
        <FormDialog title={`Delete “${dialog.memory.title}”?`} submitLabel="Delete memory" danger onClose={close}
          change={(l) => deleteMemory(l, dialog.memory.id)} onDone={() => say(`Deleted “${dialog.memory.title}”.`)}>
          <p>This can’t be undone.</p>
        </FormDialog>
      )}
    </>
  );
}

/** Bookmarks down the side of the journal, or along the top on small screens. */
function MonthTabs({ base, month }: { base: string; month: number | null }) {
  const ref = useRef<HTMLElement>(null);
  // On small screens the row scrolls, so bring the open month into view.
  useEffect(() => {
    const tabs = ref.current!, open = tabs.querySelector<HTMLElement>("[aria-current]");
    if (open) tabs.scrollLeft = open.offsetLeft - (tabs.clientWidth - open.offsetWidth) / 2;
  }, [month]);
  return (
    <nav ref={ref} aria-label="Months" className="month-tabs">
      {MONTHS.map((name, i) => (
        <Link key={name} href={`${base}?month=${i + 1}`} scroll={false} aria-current={i === month ? "page" : undefined} aria-label={name}>{name.slice(0, 3)}</Link>
      ))}
    </nav>
  );
}
