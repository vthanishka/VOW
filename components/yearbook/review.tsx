"use client";

import { useState } from "react";
import { ArrowDown, ArrowUp, Pencil, Plus, X } from "lucide-react";
import { FormDialog } from "@/components/dialog";
import { Picture } from "@/components/picture";
import { MAX_NAME_LENGTH } from "@/lib/names";
import type { Library, ReviewItem, Yearbook } from "@/lib/types";
import type { Change } from "@/lib/use-library";
import {
  addReviewItem, boardFromReview, editReviewItem, editYearbook, memoriesOf, moveReviewItem, removeReviewItem, REVIEW_SECTIONS,
} from "@/lib/yearbooks";
import { dayOf } from "./dates";

type Draft = Omit<ReviewItem, "id">;
const BLANK: Draft = { section: REVIEW_SECTIONS[0], title: "", text: "", memoryId: null, imageId: null };

/** The year as its owner wants to remember it. Only they decide what goes in. */
export function Review({ library, yearbook, run, say }: {
  library: Library; yearbook: Yearbook; run: (change: Change, message: string) => void; say: (message: string) => void;
}) {
  const [editing, setEditing] = useState<{ id: string | null; draft: Draft } | null>(null);
  const names = [...new Set([...REVIEW_SECTIONS, ...yearbook.review.map((r) => r.section)])];
  const sections = names.map((name) => ({ name, items: yearbook.review.filter((r) => r.section === name) })).filter((s) => s.items.length);

  return (
    <div className="review">
      <section className="review-page">
        <h2>{yearbook.year}, as I want to remember it</h2>
        <p>{yearbook.review.length
          ? "Change the words, move things around, or take something out. Your memories stay as they are."
          : "Star a memory and it appears here. You can also add anything by hand, and only you decide what belongs."}</p>
        <div className="button-row">
          <button type="button" className="light" onClick={() => setEditing({ id: null, draft: BLANK })}><Plus size={16} aria-hidden /> Add to my review</button>
          {yearbook.review.some((r) => r.imageId) && (
            <button type="button" className="light" onClick={() => run((l) => boardFromReview(l, yearbook.id), "Made a board from your review. You’ll find it in Boards.")}>Make a board from these photos</button>
          )}
        </div>
        {sections.map(({ name, items }) => (
          <section key={name} aria-label={name}>
            <h3>{name}</h3>
            <ul>
              {items.map((r, i) => (
                <li key={r.id}>
                  {r.imageId && <Picture image={library.images[r.imageId]} />}
                  <strong>{r.title}</strong>
                  {r.text && <p>{r.text}</p>}
                  <span className="review-actions">
                    <button type="button" className="icon-button" aria-label={`Move ${r.title} earlier`} title="Earlier" disabled={i === 0} onClick={() => run((l) => moveReviewItem(l, yearbook.id, r.id, -1), "Moved earlier.")}><ArrowUp size={14} aria-hidden /></button>
                    <button type="button" className="icon-button" aria-label={`Move ${r.title} later`} title="Later" disabled={i === items.length - 1} onClick={() => run((l) => moveReviewItem(l, yearbook.id, r.id, 1), "Moved later.")}><ArrowDown size={14} aria-hidden /></button>
                    <button type="button" className="icon-button" aria-label={`Edit ${r.title}`} title="Edit" onClick={() => setEditing({ id: r.id, draft: r })}><Pencil size={14} aria-hidden /></button>
                    <button type="button" className="icon-button" aria-label={`Take ${r.title} out`} title="Take out" onClick={() => run((l) => removeReviewItem(l, yearbook.id, r.id), `Took “${r.title}” out of your review.`)}><X size={14} aria-hidden /></button>
                  </span>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </section>
      <form className="closing" onSubmit={(event) => {
        event.preventDefault();
        const closing = String(new FormData(event.currentTarget).get("closing")).trim();
        run((l) => editYearbook(l, yearbook.id, { closing }), "Saved your closing words.");
      }}>
        <label htmlFor="closing">Closing words</label>
        <textarea id="closing" name="closing" rows={5} maxLength={4000} defaultValue={yearbook.closing} placeholder="What do you want to remember about this year?" />
        <button type="submit" className="primary">Save closing words</button>
      </form>
      {editing && <ReviewDialog library={library} yearbook={yearbook} names={names} {...editing} onClose={() => setEditing(null)} onDone={say} />}
    </div>
  );
}

function ReviewDialog({ library, yearbook, names, id, draft, onClose, onDone }: {
  library: Library; yearbook: Yearbook; names: string[]; id: string | null; draft: Draft; onClose: () => void; onDone: (message: string) => void;
}) {
  const [item, setItem] = useState(draft);
  const memories = memoriesOf(library, yearbook.id);
  const rows = library.achievements.filter((a) => a.yearbookId === yearbook.id && a.title);

  /** Copies a memory or a monthly row in, ready to be reworded. */
  function start(value: string) {
    const memory = memories.find((m) => m.id === value), row = rows.find((r) => r.id === value);
    if (memory) setItem({ ...item, title: memory.title, text: memory.note, imageId: memory.imageIds[0] ?? null });
    else if (row) setItem({ ...item, title: row.title, text: row.note, imageId: row.imageId });
  }
  return (
    <FormDialog title={id ? "Edit" : "Add to my review"} submitLabel="Save" onClose={onClose}
      change={(l) => (id ? editReviewItem(l, yearbook.id, id, item) : addReviewItem(l, yearbook.id, item))} onDone={() => onDone("Saved your review.")}>
      <div className="fields">
        {!id && memories.length + rows.length > 0 && (
          <label>Start from
            <select defaultValue="" onChange={(e) => start(e.target.value)}>
              <option value="">A blank page</option>
              {memories.length > 0 && <optgroup label="Memories">{memories.map((m) => <option key={m.id} value={m.id}>{m.title}, {dayOf(m.date)}</option>)}</optgroup>}
              {rows.length > 0 && <optgroup label="Monthly records">{rows.map((r) => <option key={r.id} value={r.id}>{r.title}</option>)}</optgroup>}
            </select>
          </label>
        )}
        <label>Part of the review
          <input list="review-sections" required maxLength={MAX_NAME_LENGTH} value={item.section} onChange={(e) => setItem({ ...item, section: e.target.value })} />
        </label>
        <datalist id="review-sections">{names.map((n) => <option key={n} value={n} />)}</datalist>
        <label>Title <input name="title" autoFocus autoComplete="off" maxLength={140} value={item.title} onChange={(e) => setItem({ ...item, title: e.target.value })} /></label>
        <label>Words <textarea name="text" rows={4} maxLength={2000} value={item.text} onChange={(e) => setItem({ ...item, text: e.target.value })} /></label>
        {item.imageId && <label className="check"><input type="checkbox" checked onChange={() => setItem({ ...item, imageId: null })} /> Show its photo</label>}
      </div>
    </FormDialog>
  );
}
