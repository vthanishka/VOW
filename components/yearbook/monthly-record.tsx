"use client";

import { useState } from "react";
import { ArrowDown, ArrowUp, Pencil, Plus, Trash2 } from "lucide-react";
import { FormDialog } from "@/components/dialog";
import { PhotoField } from "@/components/photo-field";
import { Cover } from "@/components/picture";
import { MAX_NAME_LENGTH, UserError } from "@/lib/names";
import type { Achievement, ImageAsset, Library, Yearbook } from "@/lib/types";
import type { Change } from "@/lib/use-library";
import { achievementsOf, chapterOf, deleteAchievement, editChapter, memoriesOf, moveAchievement, MONTHS, PROMPTS, saveAchievement } from "@/lib/yearbooks";
import { dayOf } from "./dates";

type Row = { row: Achievement | null; category: string };

/** What someone did, learned and noticed in a month. A record to look back on, never a score. */
export function MonthlyRecord({ library, yearbook, month, run, say }: {
  library: Library; yearbook: Yearbook; month: number; run: (change: Change, message: string) => void; say: (message: string) => void;
}) {
  const [editing, setEditing] = useState<Row | null>(null);
  const [deleting, setDeleting] = useState<Achievement | null>(null);
  const rows = achievementsOf(library, yearbook.id, month);
  const chapter = chapterOf(yearbook, month);
  const used = new Set(rows.map((r) => r.category));
  const nameOf = (r: Achievement) => r.title || r.category || r.note.slice(0, 40);

  return (
    <section className="record" aria-labelledby="record-title">
      <h3 id="record-title">{MONTHS[month]} in my words</h3>
      {rows.length > 0 && (
        <table>
          <thead><tr><th scope="col">About</th><th scope="col">What happened</th><th scope="col"><span className="visually-hidden">Change</span></th></tr></thead>
          <tbody>
            {rows.map((r, i) => {
              const memory = library.memories.find((m) => m.id === r.memoryId);
              return (
                <tr key={r.id}>
                  <th scope="row">{r.category}{r.date && <span>{dayOf(r.date)}</span>}</th>
                  <td>
                    {r.imageId && <span className="record-photo"><Cover image={library.images[r.imageId]} /></span>}
                    {r.title && <strong>{r.title}</strong>}
                    {r.note && <p>{r.note}</p>}
                    {memory && <p className="record-memory">See “{memory.title}”, {dayOf(memory.date)}</p>}
                  </td>
                  <td className="record-actions">
                    <button type="button" className="icon-button" aria-label={`Move ${nameOf(r)} up`} title="Up" disabled={i === 0} onClick={() => run((l) => moveAchievement(l, r.id, -1), "Moved up.")}><ArrowUp size={14} aria-hidden /></button>
                    <button type="button" className="icon-button" aria-label={`Move ${nameOf(r)} down`} title="Down" disabled={i === rows.length - 1} onClick={() => run((l) => moveAchievement(l, r.id, 1), "Moved down.")}><ArrowDown size={14} aria-hidden /></button>
                    <button type="button" className="icon-button" aria-label={`Edit ${nameOf(r)}`} title="Edit" onClick={() => setEditing({ row: r, category: r.category })}><Pencil size={14} aria-hidden /></button>
                    <button type="button" className="icon-button" aria-label={`Delete ${nameOf(r)}`} title="Delete" onClick={() => setDeleting(r)}><Trash2 size={14} aria-hidden /></button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
      <p className="muted">{rows.length ? "Anything else?" : "Fill in as much or as little as you like."}</p>
      <div className="prompts">
        {PROMPTS.filter((p) => !used.has(p)).map((p) => <button key={p} type="button" onClick={() => setEditing({ row: null, category: p })}>{p}</button>)}
        <button type="button" className="own-row" onClick={() => setEditing({ row: null, category: "" })}><Plus size={14} aria-hidden /> Something else</button>
      </div>

      <form key={`${month}-${chapter.reflection}`} className="reflection" onSubmit={(event) => {
        event.preventDefault();
        const reflection = String(new FormData(event.currentTarget).get("reflection")).trim();
        run((l) => editChapter(l, yearbook.id, month, () => ({ reflection })), `Saved your thoughts on ${MONTHS[month]}.`);
      }}>
        <label htmlFor="reflection">Looking back on {MONTHS[month]}</label>
        <textarea id="reflection" name="reflection" rows={4} maxLength={4000} defaultValue={chapter.reflection} />
        <button type="submit">Save</button>
      </form>

      {editing && <RowDialog library={library} yearbook={yearbook} month={month} {...editing} onClose={() => setEditing(null)} onDone={say} />}
      {deleting && (
        <FormDialog title={`Delete “${nameOf(deleting)}”?`} submitLabel="Delete" danger onClose={() => setDeleting(null)}
          change={(l) => deleteAchievement(l, deleting.id)} onDone={() => say("Deleted that row.")}>
          <p>This can’t be undone.</p>
        </FormDialog>
      )}
    </section>
  );
}

function RowDialog({ library, yearbook, month, row, category, onClose, onDone }: Row & {
  library: Library; yearbook: Yearbook; month: number; onClose: () => void; onDone: (message: string) => void;
}) {
  const [images, setImages] = useState<ImageAsset[]>(row?.imageId ? [library.images[row.imageId]] : []);
  const [adding, setAdding] = useState(false);
  const memories = memoriesOf(library, yearbook.id);
  return (
    <FormDialog title={row ? "Edit this row" : `Add to ${MONTHS[month]}`} submitLabel="Save" onClose={onClose}
      change={(l, form) => {
        if (adding) throw new UserError("Your photo is still being added. Try again in a moment.");
        const text = (name: string) => String(form.get(name) ?? "");
        return saveAchievement(l, yearbook.id, month, row?.id ?? null, {
          category: text("category"), title: text("title"), note: text("note"), date: text("date"), memoryId: text("memory") || null,
        }, images[0] ?? null);
      }} onDone={() => onDone(`Saved in ${MONTHS[month]}.`)}>
      <div className="fields">
        <label>About <input name="category" list="record-prompts" autoComplete="off" maxLength={MAX_NAME_LENGTH} defaultValue={category} /></label>
        <datalist id="record-prompts">{PROMPTS.map((p) => <option key={p} value={p} />)}</datalist>
        <label>What happened <input name="title" autoFocus autoComplete="off" maxLength={140} defaultValue={row?.title} /></label>
        <label>Notes <textarea name="note" rows={3} maxLength={2000} defaultValue={row?.note} /></label>
        <label>Date, if you remember it <input name="date" type="date" min={`${yearbook.year}-01-01`} max={`${yearbook.year}-12-31`} defaultValue={row?.date} /></label>
        <PhotoField library={library} images={images} onChange={setImages} onBusy={setAdding} />
        {memories.length > 0 && (
          <label>Goes with a memory
            <select name="memory" defaultValue={row?.memoryId ?? ""}>
              <option value="">None</option>
              {memories.map((m) => <option key={m.id} value={m.id}>{m.title}, {dayOf(m.date)}</option>)}
            </select>
          </label>
        )}
      </div>
    </FormDialog>
  );
}
