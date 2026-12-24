"use client";

import { useState } from "react";
import { Upload, X } from "lucide-react";
import { Cover, titleOf } from "@/components/picture";
import { UserError } from "@/lib/names";
import type { ImageAsset, Library } from "@/lib/types";
import { saveUpload } from "@/lib/uploads";

/** Chooses photos inside a form: upload them, or pick from Saved. */
export function PhotoField({ library, images, onChange, onBusy, max = 1 }: {
  library: Library; images: ImageAsset[]; onChange: (images: ImageAsset[]) => void; onBusy: (busy: boolean) => void; max?: number;
}) {
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  const saved = library.saved.map((e) => library.images[e.imageId]);
  // With room for one, a new photo replaces the old one.
  const add = (before: ImageAsset[], more: ImageAsset) => (max === 1 ? [more] : [...before.filter((i) => i.id !== more.id), more].slice(0, max));

  async function upload(files: File[]) {
    if (!files.length) return;
    setBusy(true);
    onBusy(true);
    setProblem("");
    let next = images;
    for (const file of files) {
      try {
        next = add(next, await saveUpload(file));
      } catch (error) {
        setProblem(error instanceof UserError ? error.message : "That photo couldn’t be added.");
      }
    }
    onChange(next);
    setBusy(false);
    onBusy(false);
  }
  const toggle = (image: ImageAsset) =>
    onChange(images.some((i) => i.id === image.id) ? images.filter((i) => i.id !== image.id) : add(images, image));

  return (
    <fieldset className="photo-field">
      <legend>{max > 1 ? "Photos" : "Photo"}</legend>
      {images.length > 0 && (
        <ul className="chosen-photos">
          {images.map((image) => (
            <li key={image.id}><Cover image={image} /><button type="button" aria-label={`Remove ${titleOf(image)}`} title="Remove" onClick={() => toggle(image)}><X size={14} aria-hidden /></button></li>
          ))}
        </ul>
      )}
      <label className="button upload-button">
        <Upload size={16} aria-hidden /> {max > 1 ? "Upload photos" : images.length ? "Use a different photo" : "Upload a photo"}
        <input type="file" accept="image/*" multiple={max > 1} className="visually-hidden" onChange={(e) => { void upload([...(e.target.files ?? [])]); e.target.value = ""; }} />
      </label>
      <p role="status" className={problem ? "error" : "muted"}>{busy ? "Adding your photo…" : problem}</p>
      {saved.length > 0 && (
        <details>
          <summary>Or choose from Saved</summary>
          <ul className="photo-choices">
            {saved.map((image) => (
              <li key={image.id}><button type="button" aria-label={`Use ${titleOf(image)}`} aria-pressed={images.some((i) => i.id === image.id)} onClick={() => toggle(image)}><Cover image={image} /></button></li>
            ))}
          </ul>
        </details>
      )}
    </fieldset>
  );
}
