"use client";

import Link from "next/link";
import { FormDialog } from "@/components/dialog";
import { Parts } from "@/components/parts";
import { checkHappened, dreamTitle, forgetDream, longDate, memoryFor, rememberDream, STAMP, today } from "@/lib/came-true";
import type { BoardElement, ImageAsset, Library } from "@/lib/types";

const yearOf = (library: Library, memory: ReturnType<typeof memoryFor>) => library.yearbooks.find((y) => y.id === memory?.yearbookId)?.year;

/** A dream came true: when, and a few words for the Yearbook. */
export function HappenedDialog({ element, boardId, library, images, onStamp, onClose }: {
  element: BoardElement;
  boardId: string;
  library: Library;
  images: Record<string, ImageAsset>;
  onStamp: (date: string, remembered: boolean) => void;
  onClose: () => void;
}) {
  const before = memoryFor(library, boardId, element.id), beforeYear = yearOf(library, before);
  return (
    <FormDialog title="It happened!" submitLabel="It came true" onClose={onClose}
      change={(l, form) => {
        const date = String(form.get("date") ?? "");
        checkHappened(date);
        if (!form.has("remember")) return l;
        const image = element.type === "image" ? images[element.imageId] : undefined;
        return rememberDream(l, { boardId, elementId: element.id, title: String(form.get("title") ?? ""), date, note: String(form.get("note") ?? "") }, image ? [image] : []);
      }}
      onDone={(form) => onStamp(String(form.get("date")), form.has("remember"))}>
      <svg className="stamp-look" viewBox="0 0 100 100" aria-hidden><Parts parts={STAMP} /></svg>
      <p className="stamp-words">Look at you. This one gets a stamp on your board.</p>
      <div className="fields">
        {!before && <label>What came true? <input name="title" autoComplete="off" maxLength={100} defaultValue={dreamTitle(element, images)} placeholder="I actually did it" /></label>}
        <label>When? <input name="date" type="date" min="1900-01-01" max={today()} defaultValue={today()} required /></label>
        {!before && <label>How did it feel? <textarea name="note" rows={3} maxLength={2000} /></label>}
        {before
          ? <p className="muted">“{before.title}” is already in your {beforeYear} Yearbook.</p>
          : <label className="check"><input type="checkbox" name="remember" defaultChecked /> Add to my Yearbook</label>}
      </div>
    </FormDialog>
  );
}

/** What a stamp stands for, and taking it off again. The memory is only deleted when someone says so. */
export function StampedDialog({ element, boardId, library, onRemove, onClose }: {
  element: BoardElement; boardId: string; library: Library; onRemove: () => void; onClose: () => void;
}) {
  const memory = memoryFor(library, boardId, element.id), year = yearOf(library, memory);
  return (
    <FormDialog title="This one came true" submitLabel="Take the stamp off" danger onClose={onClose}
      change={(l, form) => (form.has("forget") ? forgetDream(l, boardId, element.id) : l)} onDone={onRemove}>
      <p>It happened on {longDate(element.cameTrue!)}.{memory && <> <Link href={`/yearbook/${year}?month=${Number(memory.date.slice(5, 7))}`}>See it in your {year} Yearbook</Link></>}</p>
      {memory
        ? <><p>Taking the stamp off leaves “{memory.title}” in your Yearbook, unless you delete it too.</p>
          <label className="check"><input type="checkbox" name="forget" /> Also delete the memory. This can’t be undone.</label></>
        : <p>You can put the stamp back whenever you like.</p>}
    </FormDialog>
  );
}
