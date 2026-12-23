"use client";

import { useState } from "react";
import { Upload } from "lucide-react";
import { FormDialog } from "@/components/dialog";
import { Cover, titleOf } from "@/components/picture";
import { UserError } from "@/lib/names";
import type { ImageAsset, Library, Memory, Yearbook } from "@/lib/types";
import { saveUpload } from "@/lib/uploads";
import { CATEGORIES, saveMemory } from "@/lib/yearbooks";

function firstDate(year: number) {
  const now = new Date();
  if (now.getFullYear() !== year) return `${year}-01-01`;
  return [year, now.getMonth() + 1, now.getDate()].map((n) => String(n).padStart(2, "0")).join("-");
}

export function MemoryDialog({ library, yearbook, memory, onClose, onDone }: {
  library: Library;
  yearbook: Yearbook;
  memory: Memory | null;
  onClose: () => void;
  onDone: (message: string) => void;
}) {
  const [image, setImage] = useState<ImageAsset | null>(memory?.imageId ? library.images[memory.imageId] : null);
  const [adding, setAdding] = useState(false);
  const [problem, setProblem] = useState("");
  const kept = [...new Set([...library.saved, ...library.basket].map((e) => e.imageId))].map((id) => library.images[id]);

  async function upload(file: File | undefined) {
    if (!file) return;
    setAdding(true);
    setProblem("");
    try {
      setImage(await saveUpload(file));
    } catch (error) {
      setProblem(error instanceof UserError ? error.message : "That photo couldn’t be added.");
    }
    setAdding(false);
  }

  return (
    <FormDialog title={memory ? "Edit memory" : "New memory"} submitLabel="Save memory" onClose={onClose}
      change={(l, form) => {
        if (adding) throw new UserError("Your photo is still being added. Try again in a moment.");
        const text = (name: string) => String(form.get(name) ?? "");
        return saveMemory(l, memory?.id ?? null, {
          yearbookId: yearbook.id, date: text("date"), title: text("title"), note: text("note").trim(), category: text("category"),
          imageId: image?.id ?? null, boardId: text("board") || null, highlight: form.has("highlight"),
        }, image);
      }}
      onDone={(form) => onDone(`Saved “${String(form.get("title")).trim()}”.`)}>
      <div className="fields">
        <label>What happened? <input name="title" autoFocus autoComplete="off" maxLength={100} defaultValue={memory?.title} /></label>
        <div className="field-pair">
          <label>Date <input name="date" type="date" min={`${yearbook.year}-01-01`} max={`${yearbook.year}-12-31`} defaultValue={memory?.date ?? firstDate(yearbook.year)} /></label>
          <label>Kind
            <select name="category" defaultValue={memory?.category ?? CATEGORIES[0]}>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select>
          </label>
        </div>
        <label>In your words <textarea name="note" rows={4} maxLength={2000} defaultValue={memory?.note} /></label>
        <fieldset>
          <legend>Photo</legend>
          {image && <div className="chosen-photo"><Cover image={image} /><button type="button" onClick={() => setImage(null)}>Remove photo</button></div>}
          <label className="button upload-button">
            <Upload size={16} aria-hidden /> {image ? "Use a different photo" : "Upload a photo"}
            <input type="file" accept="image/*" className="visually-hidden" onChange={(e) => { void upload(e.target.files?.[0]); e.target.value = ""; }} />
          </label>
          <p role="status" className={problem ? "error" : "muted"}>{adding ? "Adding your photo…" : problem}</p>
          {kept.length > 0 && (
            <details>
              <summary>Or choose from Saved and Basket</summary>
              <ul className="photo-choices">
                {kept.map((k) => (
                  <li key={k.id}><button type="button" aria-label={`Use ${titleOf(k)}`} aria-pressed={image?.id === k.id} onClick={() => setImage(k)}><Cover image={k} /></button></li>
                ))}
              </ul>
            </details>
          )}
        </fieldset>
        {library.boards.length > 0 && (
          <label>Did it start with a board?
            <select name="board" defaultValue={memory?.boardId ?? ""}>
              <option value="">No board</option>
              {library.boards.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
            </select>
          </label>
        )}
        <label className="check"><input type="checkbox" name="highlight" defaultChecked={memory?.highlight} /> A highlight of the year</label>
      </div>
    </FormDialog>
  );
}
