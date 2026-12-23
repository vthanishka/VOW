"use client";

import { useState, type ReactNode } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { AddToDialog } from "@/components/add-to-dialog";
import { Empty, Notice } from "@/components/library-gate";
import { Credit, Picture, titleOf } from "@/components/picture";
import { count } from "@/lib/names";
import type { ImageAsset, Library } from "@/lib/types";
import { useNotice, type Change } from "@/lib/use-library";

/** The grid shared by Saved, Basket and a collection: find, select, then act on many at once. */
export function ImageShelf({ library, images, place, remove, removeWhenAdding, copy, reorder, empty }: {
  library: Library;
  images: ImageAsset[];
  /** Where these images are, such as "Basket". */
  place: string;
  remove: (library: Library, ids: string[]) => Library;
  /** Whether "also remove from here" starts ticked when adding elsewhere. */
  removeWhenAdding: boolean;
  /** Buttons that also put the images in Saved or Basket. */
  copy: { label: string; to: string; change: (library: Library, images: ImageAsset[]) => Library }[];
  reorder?: (library: Library, imageId: string, by: number) => Library;
  empty: ReactNode;
}) {
  const [selectedIds, setSelectedIds] = useState<ReadonlySet<string>>(new Set());
  const [filter, setFilter] = useState("");
  const [adding, setAdding] = useState(false);
  const { notice, say, run } = useNotice();

  const words = filter.toLowerCase().trim();
  const visible = images.filter((i) => `${titleOf(i)} ${i.creator ?? ""}`.toLowerCase().includes(words));
  // Only what's on screen counts, so hidden images are never changed by surprise.
  const selected = visible.filter((i) => selectedIds.has(i.id));
  const ids = selected.map((i) => i.id);
  const nothing = selected.length === 0;

  function toggle(id: string) {
    const next = new Set(selectedIds);
    if (!next.delete(id)) next.add(id);
    setSelectedIds(next);
  }
  const clear = () => setSelectedIds(new Set());
  function act(change: Change, message: string) {
    run(change, message);
    clear();
  }

  if (images.length === 0) {
    return <><Notice notice={notice} /><Empty title={`${place} is empty`}>{empty}</Empty></>;
  }

  return (
    <>
      <div className="toolbar">
        <input type="search" aria-label={`Find in ${place}`} placeholder={`Find in ${place}`} value={filter} onChange={(e) => setFilter(e.target.value)} />
        <button type="button" disabled={visible.length === 0} onClick={() => setSelectedIds(new Set(visible.map((i) => i.id)))}>Select all</button>
        <button type="button" disabled={nothing} onClick={clear}>Clear selection</button>
        <span className="selected-count">{selected.length} selected</span>
        <button type="button" className="primary" disabled={nothing} onClick={() => setAdding(true)}>Add to collection or board…</button>
        {copy.map((c) => (
          <button key={c.label} type="button" disabled={nothing} onClick={() => act((l) => c.change(l, selected), `Added ${count(ids.length, "image")} to ${c.to}.`)}>{c.label}</button>
        ))}
        <button type="button" disabled={nothing} onClick={() => act((l) => remove(l, ids), `Removed ${count(ids.length, "image")} from ${place}.`)}>Remove</button>
      </div>
      <Notice notice={notice} />
      {visible.length === 0 && <p>Nothing here matches “{filter}”.</p>}

      <ul className="shelf">
        {visible.map((image) => {
          const title = titleOf(image);
          const index = images.indexOf(image);
          return (
            <li key={image.id} className="card">
              <label>
                <Picture image={image} />
                <span className="check"><input type="checkbox" checked={selectedIds.has(image.id)} onChange={() => toggle(image.id)} /> {title}</span>
              </label>
              <Credit image={image} />
              {reorder && !words && (
                <div className="card-actions">
                  <button type="button" aria-label={`Move ${title} earlier`} disabled={index === 0} onClick={() => run((l) => reorder(l, image.id, -1), `Moved “${title}” earlier.`)}><ArrowLeft size={14} aria-hidden /></button>
                  <button type="button" aria-label={`Move ${title} later`} disabled={index === images.length - 1} onClick={() => run((l) => reorder(l, image.id, 1), `Moved “${title}” later.`)}><ArrowRight size={14} aria-hidden /></button>
                </div>
              )}
            </li>
          );
        })}
      </ul>

      {adding && (
        <AddToDialog library={library} images={selected} onClose={() => setAdding(false)}
          takeOut={{ label: `Also remove from ${place}`, checked: removeWhenAdding, change: (l) => remove(l, ids) }}
          onDone={(message) => { say(message); clear(); }} />
      )}
    </>
  );
}
