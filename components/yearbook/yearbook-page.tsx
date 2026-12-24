"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { FormDialog } from "@/components/dialog";
import { Empty, LibraryGate, Notice } from "@/components/library-gate";
import { PhotoField } from "@/components/photo-field";
import { count, MAX_NAME_LENGTH, UserError } from "@/lib/names";
import type { ImageAsset, Library, Memory, Yearbook } from "@/lib/types";
import { useNotice } from "@/lib/use-library";
import { deleteMemory, deleteYearbook, editYearbook, memoriesOf, setCover } from "@/lib/yearbooks";
import { BookCover } from "./book-cover";
import { ChapterSpread } from "./chapter";
import { MemoryDialog } from "./memory-dialog";
import { Review } from "./review";
import { Timeline } from "./timeline";
import "./yearbook.css";

type OpenDialog = { type: "add" | "cover" | "delete-book" } | { type: "edit" | "delete"; memory: Memory };

export function YearbookPage({ year }: { year: string }) {
  return (
    <LibraryGate>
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
  const router = useRouter();
  const memories = memoriesOf(library, yearbook.id);
  const close = () => setDialog(null);
  const base = `/yearbook/${yearbook.year}`;
  const editMemory = (memory: Memory) => setDialog({ type: "edit", memory });

  return (
    <>
      <header className="book-heading">
        <BookCover library={library} yearbook={yearbook} />
        <div>
          <Link href="/yearbook" className="back-link">All yearbooks</Link>
          <h1>{yearbook.title}</h1>
          {yearbook.subtitle && <p className="book-subtitle">{yearbook.subtitle}</p>}
          <p className="muted">{count(memories.length, "memory", "memories")}</p>
          <div className="button-row">
            <button type="button" onClick={() => setDialog({ type: "cover" })}>Edit the cover</button>
            <button type="button" onClick={() => setDialog({ type: "delete-book" })}>Delete</button>
          </div>
        </div>
      </header>
      <nav className="view-tabs" aria-label="Parts of this yearbook">
        <Link href={`${base}?month=${month + 1}`} scroll={false} aria-current={view === "months" ? "page" : undefined}>Monthly chapters</Link>
        <Link href={`${base}?view=timeline`} scroll={false} aria-current={view === "timeline" ? "page" : undefined}>Timeline</Link>
        <Link href={`${base}?view=review`} scroll={false} aria-current={view === "review" ? "page" : undefined}>Year in Review</Link>
      </nav>
      <div className="toast"><Notice notice={notice} /></div>

      {view === "months" && (
        <ChapterSpread library={library} yearbook={yearbook} month={month} run={run} say={say}
          onAdd={() => setDialog({ type: "add" })} onEdit={editMemory} onDelete={(memory) => setDialog({ type: "delete", memory })} />
      )}
      {view === "timeline" && <Timeline library={library} yearbook={yearbook} onEdit={editMemory} />}
      {view === "review" && <Review library={library} yearbook={yearbook} run={run} say={say} />}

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
      {dialog?.type === "cover" && <CoverDialog library={library} yearbook={yearbook} onClose={close} onDone={() => say("Saved your cover.")} />}
      {dialog?.type === "delete-book" && (
        <FormDialog title={`Delete “${yearbook.title}”?`} submitLabel="Delete yearbook" danger onClose={close}
          change={(l) => deleteYearbook(l, yearbook.id)} onDone={() => router.push("/yearbook")}>
          <p>This deletes the yearbook, its {count(memories.length, "memory", "memories")} and its monthly records. This can’t be undone.</p>
        </FormDialog>
      )}
    </>
  );
}

function CoverDialog({ library, yearbook, onClose, onDone }: { library: Library; yearbook: Yearbook; onClose: () => void; onDone: () => void }) {
  const [images, setImages] = useState<ImageAsset[]>(yearbook.coverId ? [library.images[yearbook.coverId]] : []);
  const [adding, setAdding] = useState(false);
  return (
    <FormDialog title="Edit the cover" submitLabel="Save" onClose={onClose} onDone={onDone}
      change={(l, form) => {
        if (adding) throw new UserError("Your photo is still being added. Try again in a moment.");
        const text = (name: string) => String(form.get(name)).trim();
        return setCover(editYearbook(l, yearbook.id, { title: text("title"), subtitle: text("subtitle") }), yearbook.id, images[0] ?? null);
      }}>
      <div className="fields">
        <label>Title <input name="title" autoFocus autoComplete="off" maxLength={MAX_NAME_LENGTH} defaultValue={yearbook.title} /></label>
        <label>A line underneath <input name="subtitle" autoComplete="off" maxLength={120} defaultValue={yearbook.subtitle} /></label>
        <PhotoField library={library} images={images} onChange={setImages} onBusy={setAdding} />
      </div>
    </FormDialog>
  );
}
