"use client";

import { useState, type DragEvent, type ReactNode } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { useImageTools } from "@/components/image-tools";
import { Empty } from "@/components/library-gate";
import { ImageCard, inColumns, useColumnCount } from "@/components/masonry";
import { Cover, Credit, titleOf } from "@/components/picture";
import { count } from "@/lib/names";
import type { ImageAsset, Library } from "@/lib/types";

const DRAG_TYPE = "application/x-vow-order";

/** The grid shared by Saved and a collection: find, select, then act on many at once. */
export function ImageShelf({ library, images, place, remove, move, view = "grid", empty }: {
  library: Library;
  images: ImageAsset[];
  /** Where these images are, such as "Saved". */
  place: string;
  /** Removes images from a collection. Saved has its own way, with Undo. */
  remove?: (library: Library, ids: string[]) => Library;
  /** Changes the order: an image goes just before another, or last. */
  move?: (library: Library, imageId: string, beforeId: string | null) => Library;
  view?: "grid" | "list";
  empty: ReactNode;
}) {
  const [selectedIds, setSelectedIds] = useState<ReadonlySet<string>>(new Set());
  const [filter, setFilter] = useState("");
  const [over, setOver] = useState<string | null>(null);
  const tools = useImageTools(library);
  const [wallRef, columnCount] = useColumnCount(190);

  const words = filter.toLowerCase().trim();
  const visible = images.filter((i) => `${titleOf(i)} ${i.creator ?? ""}`.toLowerCase().includes(words));
  // Only what's on screen counts, so hidden images are never changed by surprise.
  const selected = visible.filter((i) => selectedIds.has(i.id));
  const nothing = selected.length === 0;
  const sortable = move && !words;

  function toggle(id: string) {
    const next = new Set(selectedIds);
    if (!next.delete(id)) next.add(id);
    setSelectedIds(next);
  }
  const clear = () => setSelectedIds(new Set());
  function removeSelected() {
    const what = count(selected.length, "image"), ids = selected.map((i) => i.id);
    if (remove) tools.run((l) => remove(l, ids), `Removed ${what} from ${place}. ${ids.length === 1 ? "It’s" : "They’re"} still anywhere else you put ${ids.length === 1 ? "it" : "them"}.`);
    else tools.unsave(selected, what);
    clear();
  }

  const dragProps = (image: ImageAsset) => sortable ? {
    draggable: true,
    "data-over": over === image.id || undefined,
    onDragStart: (e: DragEvent) => { e.dataTransfer.setData(DRAG_TYPE, image.id); e.dataTransfer.effectAllowed = "move"; },
    onDragOver: (e: DragEvent) => { if (e.dataTransfer.types.includes(DRAG_TYPE)) { e.preventDefault(); setOver(image.id); } },
    onDragLeave: () => setOver(null),
    onDrop: (e: DragEvent) => {
      const id = e.dataTransfer.getData(DRAG_TYPE);
      setOver(null);
      if (!id || id === image.id) return;
      e.preventDefault();
      tools.run((l) => move(l, id, image.id), "Changed the order.");
    },
  } : {};

  const orderButtons = (image: ImageAsset) => {
    if (!sortable) return null;
    const title = titleOf(image), index = images.indexOf(image);
    return (
      <span className="order-buttons">
        <button type="button" aria-label={`Move ${title} earlier`} title="Move earlier" disabled={index === 0} onClick={() => tools.run((l) => move(l, image.id, images[index - 1].id), `Moved “${title}” earlier.`)}><ArrowLeft size={14} aria-hidden /></button>
        <button type="button" aria-label={`Move ${title} later`} title="Move later" disabled={index === images.length - 1} onClick={() => tools.run((l) => move(l, image.id, images[index + 2]?.id ?? null), `Moved “${title}” later.`)}><ArrowRight size={14} aria-hidden /></button>
      </span>
    );
  };

  if (images.length === 0) return <>{tools.ui}<Empty title={`${place} is empty`}>{empty}</Empty></>;

  return (
    <>
      <div className="toolbar">
        <input type="search" aria-label={`Find in ${place}`} placeholder={`Find in ${place}`} value={filter} onChange={(e) => setFilter(e.target.value)} />
        <button type="button" disabled={visible.length === 0} onClick={() => setSelectedIds(new Set(visible.map((i) => i.id)))}>Select all</button>
        {!nothing && (
          <>
            <button type="button" onClick={clear}>Clear selection</button>
            <span className="selected-count">{selected.length} selected</span>
            <button type="button" className="primary" onClick={() => tools.add("collection", selected, clear)}>Add to a collection</button>
            <button type="button" className="primary" onClick={() => tools.add("board", selected, clear)}>Add to a board</button>
            <button type="button" onClick={removeSelected}>{remove ? "Remove from collection" : "Unsave"}</button>
          </>
        )}
      </div>
      {visible.length === 0 && <p>Nothing here matches “{filter}”.</p>}

      {view === "grid" ? (
        <div ref={wallRef} className="shelf" data-selecting={!nothing || undefined}>
          {inColumns(visible, columnCount).map((column, n) => <ul key={n} aria-label={`Column ${n + 1}`}>{column.map((image) => (
            <li key={image.id} data-selected={selectedIds.has(image.id) || undefined} {...dragProps(image)}>
              <input type="checkbox" className="select-box" aria-label={`Select ${titleOf(image)}`} checked={selectedIds.has(image.id)} onChange={() => toggle(image.id)} />
              <ImageCard image={image} actions={tools.card(image)} onOpen={() => tools.open(image)} />
              {orderButtons(image)}
            </li>
          ))}</ul>)}
        </div>
      ) : (
        <ul className="file-list">
          {visible.map((image) => (
            <li key={image.id} data-selected={selectedIds.has(image.id) || undefined} {...dragProps(image)}>
              <input type="checkbox" aria-label={`Select ${titleOf(image)}`} checked={selectedIds.has(image.id)} onChange={() => toggle(image.id)} />
              <button type="button" className="file-name" onClick={() => tools.open(image)}><span className="file-thumb"><Cover image={image} /></span><span className="item-name">{titleOf(image)}</span></button>
              <Credit image={image} />
              {orderButtons(image)}
            </li>
          ))}
        </ul>
      )}
      {tools.ui}
    </>
  );
}
