"use client";

import { useState } from "react";
import { FormDialog } from "@/components/dialog";
import { PhotoField } from "@/components/photo-field";
import { MAX_NAME_LENGTH, UserError } from "@/lib/names";
import type { ImageAsset, Library, Yearbook } from "@/lib/types";
import { editYearbook, setCover } from "@/lib/yearbooks";

export function CoverDialog({ library, yearbook, onClose, onDone }: { library: Library; yearbook: Yearbook; onClose: () => void; onDone: () => void }) {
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
