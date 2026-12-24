"use client";

import { useState } from "react";
import { FormDialog } from "@/components/dialog";
import { PhotoField } from "@/components/photo-field";
import { elementLabel } from "@/lib/element-label";
import { UserError } from "@/lib/names";
import type { ImageAsset, Library, Memory, Yearbook } from "@/lib/types";
import { CATEGORIES, saveMemory, tagsFrom } from "@/lib/yearbooks";

const pad = (n: number) => String(n).padStart(2, "0");

/** Today, if it's in the month being looked at, and otherwise the first of that month. */
function firstDate(year: number, month: number | null) {
  const now = new Date();
  const thisYear = now.getFullYear() === year;
  if (thisYear && (month === null || month === now.getMonth())) return `${year}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
  return `${year}-${pad((month ?? 0) + 1)}-01`;
}

export function MemoryDialog({ library, yearbook, memory, month = null, onClose, onDone }: {
  library: Library;
  yearbook: Yearbook;
  memory: Memory | null;
  month?: number | null;
  onClose: () => void;
  onDone: (message: string) => void;
}) {
  const [images, setImages] = useState<ImageAsset[]>(memory?.imageIds.map((id) => library.images[id]) ?? []);
  const [adding, setAdding] = useState(false);
  const [boardId, setBoardId] = useState(memory?.boardId ?? "");
  const board = library.boards.find((b) => b.id === boardId);

  return (
    <FormDialog title={memory ? "Edit memory" : "New memory"} submitLabel="Save memory" onClose={onClose}
      change={(l, form) => {
        if (adding) throw new UserError("Your photo is still being added. Try again in a moment.");
        const text = (name: string) => String(form.get(name) ?? "");
        return saveMemory(l, memory?.id ?? null, {
          yearbookId: yearbook.id, date: text("date"), title: text("title"), note: text("note").trim(), category: text("category"),
          tags: tagsFrom(text("tags")), location: text("location").trim(), boardId: text("board") || null, elementId: text("element") || null,
          highlight: form.has("highlight"),
        }, images);
      }}
      onDone={(form) => onDone(`Saved “${String(form.get("title")).trim()}”.`)}>
      <div className="fields">
        <label>What happened? <input name="title" autoFocus autoComplete="off" maxLength={100} defaultValue={memory?.title} /></label>
        <div className="field-pair">
          <label>Date <input name="date" type="date" min={`${yearbook.year}-01-01`} max={`${yearbook.year}-12-31`} defaultValue={memory?.date ?? firstDate(yearbook.year, month)} /></label>
          <label>Kind
            <select name="category" defaultValue={memory?.category ?? CATEGORIES[0]}>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select>
          </label>
        </div>
        <label>In your words <textarea name="note" rows={4} maxLength={2000} defaultValue={memory?.note} /></label>
        <PhotoField library={library} images={images} onChange={setImages} onBusy={setAdding} max={6} />
        <div className="field-pair">
          <label>Where? <input name="location" autoComplete="off" maxLength={80} defaultValue={memory?.location} /></label>
          <label>Tags <input name="tags" autoComplete="off" maxLength={200} placeholder="summer, family" defaultValue={memory?.tags.join(", ")} /></label>
        </div>
        {library.boards.length > 0 && (
          <label>Did it start with a board?
            <select name="board" value={boardId} onChange={(e) => setBoardId(e.target.value)}>
              <option value="">No board</option>
              {library.boards.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
            </select>
          </label>
        )}
        {board && board.elements.length > 0 && (
          <label>Which part of it?
            <select key={board.id} name="element" defaultValue={memory?.elementId ?? ""}>
              <option value="">The whole board</option>
              {board.elements.map((e) => <option key={e.id} value={e.id}>{elementLabel(e, library.images)}</option>)}
            </select>
          </label>
        )}
        <label className="check"><input type="checkbox" name="highlight" defaultChecked={memory?.highlight} /> A highlight. Put it in my Year in Review.</label>
      </div>
    </FormDialog>
  );
}
