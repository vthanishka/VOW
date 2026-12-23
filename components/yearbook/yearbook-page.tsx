"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Pencil, Plus, Star, Trash2 } from "lucide-react";
import { FormDialog } from "@/components/dialog";
import { Empty, LibraryGate, Notice } from "@/components/library-gate";
import { Credit, Picture } from "@/components/picture";
import { count, MAX_NAME_LENGTH } from "@/lib/names";
import type { Library, Memory, Yearbook } from "@/lib/types";
import { useNotice } from "@/lib/use-library";
import { boardFromHighlights, deleteMemory, deleteYearbook, editYearbook, memoriesOf, monthOf, MONTHS, toggleHighlight } from "@/lib/yearbooks";
import { MemoryDialog } from "./memory-dialog";
import "./yearbook.css";

type View = "months" | "timeline" | "review";
type OpenDialog = { type: "add" | "title" | "delete-book" } | { type: "edit" | "delete"; memory: Memory };

const dayOf = (memory: Memory) =>
  new Date(`${memory.date}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "long", timeZone: "UTC" });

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
  const [view, setView] = useState<View>("months");
  const [dialog, setDialog] = useState<OpenDialog | null>(null);
  const { notice, say, run } = useNotice();
  const router = useRouter();
  const memories = memoriesOf(library, yearbook.id);
  const close = () => setDialog(null);

  const actions = (memory: Memory) => (
    <div className="card-actions">
      <button type="button" aria-label={`Highlight ${memory.title}`} title="Highlight of the year" aria-pressed={memory.highlight}
        onClick={() => run((l) => toggleHighlight(l, memory.id), memory.highlight ? `“${memory.title}” is no longer a highlight.` : `“${memory.title}” is a highlight.`)}><Star size={14} aria-hidden /></button>
      <button type="button" aria-label={`Edit ${memory.title}`} title="Edit" onClick={() => setDialog({ type: "edit", memory })}><Pencil size={14} aria-hidden /></button>
      <button type="button" aria-label={`Delete ${memory.title}`} title="Delete" onClick={() => setDialog({ type: "delete", memory })}><Trash2 size={14} aria-hidden /></button>
    </div>
  );

  return (
    <>
      <header className="book-heading">
        <span className="big-year" aria-hidden>{yearbook.year}</span>
        <div>
          <Link href="/yearbook" className="back-link">All yearbooks</Link>
          <h1>{yearbook.title}</h1>
          <div className="button-row">
            <button type="button" className="primary" onClick={() => setDialog({ type: "add" })}><Plus size={16} aria-hidden /> Add a memory</button>
            <button type="button" onClick={() => setDialog({ type: "title" })}>Rename</button>
            <button type="button" onClick={() => setDialog({ type: "delete-book" })}>Delete</button>
          </div>
        </div>
      </header>
      <div className="view-tabs" role="group" aria-label="View">
        {([["months", "Month by month"], ["timeline", "Timeline"], ["review", "Year in Review"]] as const).map(([id, label]) => (
          <button key={id} type="button" aria-pressed={view === id} onClick={() => setView(id)}>{label}</button>
        ))}
      </div>
      <Notice notice={notice} />

      {memories.length === 0 && view !== "review" && <Empty title="The first page is blank">Add a trip, a birthday, or an ordinary day you’d like to keep.</Empty>}

      {view === "months" && MONTHS.map((month, i) => {
        const inMonth = memories.filter((m) => monthOf(m) === i);
        if (!inMonth.length) return null;
        return (
          <section key={month} className="chapter" aria-labelledby={`month-${i}`}>
            <h2 id={`month-${i}`}>{month}</h2>
            <ul>
              {inMonth.map((m) => (
                <li key={m.id} className="memory">
                  {m.imageId && <div className="memory-photo"><Picture image={library.images[m.imageId]} /></div>}
                  <p className="memory-meta">{dayOf(m)} · {m.category}</p>
                  <h3>{m.title}</h3>
                  {m.note && <p className="memory-note">{m.note}</p>}
                  <BoardLink library={library} memory={m} />
                  {m.imageId && <Credit image={library.images[m.imageId]} />}
                  {actions(m)}
                </li>
              ))}
            </ul>
          </section>
        );
      })}

      {view === "timeline" && memories.length > 0 && (
        <ol className="timeline">
          {memories.map((m) => (
            <li key={m.id} data-highlight={m.highlight || undefined}>
              <time dateTime={m.date}>{dayOf(m)}</time>
              <div>
                <h2>{m.title}</h2>
                {m.note && <p className="memory-note">{m.note}</p>}
                <BoardLink library={library} memory={m} />
              </div>
              {m.imageId && <div className="timeline-photo"><Picture image={library.images[m.imageId]} /></div>}
            </li>
          ))}
        </ol>
      )}

      {view === "review" && (
        <Review library={library} yearbook={yearbook} memories={memories}
          onSave={(closing) => run((l) => editYearbook(l, yearbook.id, { closing }), "Saved your closing words.")}
          onBoard={() => run((l) => boardFromHighlights(l, yearbook.id), "Made a board from your highlights. You’ll find it in Boards.")} />
      )}

      {(dialog?.type === "add" || dialog?.type === "edit") && (
        <MemoryDialog library={library} yearbook={yearbook} memory={dialog.type === "edit" ? dialog.memory : null} onClose={close} onDone={say} />
      )}
      {dialog?.type === "delete" && (
        <FormDialog title={`Delete “${dialog.memory.title}”?`} submitLabel="Delete memory" danger onClose={close}
          change={(l) => deleteMemory(l, dialog.memory.id)} onDone={() => say(`Deleted “${dialog.memory.title}”.`)}>
          <p>This can’t be undone.</p>
        </FormDialog>
      )}
      {dialog?.type === "title" && (
        <FormDialog title="Rename yearbook" submitLabel="Save" onClose={close}
          change={(l, form) => editYearbook(l, yearbook.id, { title: String(form.get("title")).trim() })} onDone={() => say("Renamed your yearbook.")}>
          <label htmlFor="title">Title</label>
          <input id="title" name="title" autoFocus autoComplete="off" maxLength={MAX_NAME_LENGTH} defaultValue={yearbook.title} />
        </FormDialog>
      )}
      {dialog?.type === "delete-book" && (
        <FormDialog title={`Delete “${yearbook.title}”?`} submitLabel="Delete yearbook" danger onClose={close}
          change={(l) => deleteYearbook(l, yearbook.id)} onDone={() => router.push("/yearbook")}>
          <p>This deletes the yearbook and its {count(memories.length, "memory", "memories")}. This can’t be undone.</p>
        </FormDialog>
      )}
    </>
  );
}

function BoardLink({ library, memory }: { library: Library; memory: Memory }) {
  const board = library.boards.find((b) => b.id === memory.boardId);
  return board ? <p className="memory-board">It started with <Link href={`/boards/${board.id}`}>{board.name}</Link></p> : null;
}

function Review({ library, yearbook, memories, onSave, onBoard }: {
  library: Library; yearbook: Yearbook; memories: Memory[]; onSave: (closing: string) => void; onBoard: () => void;
}) {
  const highlights = memories.filter((m) => m.highlight);
  const months = new Set(memories.map(monthOf)).size;
  return (
    <div className="review">
      <section className="review-page">
        <h2>{yearbook.year}, as you kept it</h2>
        {memories.length > 0 && <p>{count(memories.length, "memory", "memories")} from {count(months, "month")}, in your own words.</p>}
        {highlights.length === 0 ? <p>Press the star on a memory to bring it here.</p> : (
          <>
            <ul>
              {highlights.map((m) => (
                <li key={m.id}>
                  {m.imageId && <Picture image={library.images[m.imageId]} />}
                  <strong>{m.title}</strong>
                  <span>{dayOf(m)}</span>
                </li>
              ))}
            </ul>
            {highlights.some((m) => m.imageId) && <button type="button" className="light" onClick={onBoard}>Make a board from these</button>}
          </>
        )}
      </section>
      <form className="closing" onSubmit={(event) => { event.preventDefault(); onSave(String(new FormData(event.currentTarget).get("closing")).trim()); }}>
        <label htmlFor="closing">Closing words</label>
        <textarea id="closing" name="closing" rows={5} maxLength={4000} defaultValue={yearbook.closing} placeholder="What do you want to remember about this year?" />
        <button type="submit" className="primary">Save closing words</button>
      </form>
    </div>
  );
}
