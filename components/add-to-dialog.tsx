"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { Dialog } from "@/components/dialog";
import { addToBoard } from "@/lib/boards";
import { addToCollection, createCollection } from "@/lib/collecting";
import { count, MAX_NAME_LENGTH } from "@/lib/names";
import type { ImageAsset, Library } from "@/lib/types";
import { changeLibrary, type Change } from "@/lib/use-library";

/** Adds images to a collection or board in the active workspace. */
export function AddToDialog({ library, images, takeOut, onDone, onClose }: {
  library: Library;
  images: ImageAsset[];
  /** Offers to also remove the images from where they are now. */
  takeOut?: { label: string; checked: boolean; change: Change };
  onDone: (message: string) => void;
  onClose: () => void;
}) {
  const [error, setError] = useState<string | null>(null);
  const [remove, setRemove] = useState(takeOut?.checked ?? false);
  const here = (item: { workspaceId: string }) => item.workspaceId === library.activeId;
  const collections = library.collections.filter(here);
  const boards = library.boards.filter(here);
  const workspace = library.workspaces.find((w) => w.id === library.activeId)?.name;

  function add(change: Change, place: string) {
    const problem = changeLibrary((l) => {
      const added = change(l);
      return takeOut && remove ? takeOut.change(added) : added;
    });
    setError(problem);
    if (!problem) {
      onDone(`Added ${count(images.length, "image")} to “${place}”.`);
      onClose();
    }
  }

  function createNew(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const name = String(new FormData(event.currentTarget).get("name")).trim();
    add((l) => createCollection(l, name, null, images), name);
  }

  return (
    <Dialog title={`Add ${count(images.length, "image")} to…`} onClose={onClose}>
      <p className="muted">In workspace “{workspace}”</p>
      <h3>Collections</h3>
      {collections.length > 0 && (
        <ul className="choices">
          {collections.map((c) => {
            const allThere = images.every((i) => c.imageIds.includes(i.id));
            return (
              <li key={c.id}>
                <button type="button" disabled={allThere} onClick={() => add((l) => addToCollection(l, c.id, images), c.name)}>
                  <span className="item-name">{c.name}</span>
                  <span className="muted">{allThere ? "Already added" : count(c.imageIds.length, "image")}</span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
      <form onSubmit={createNew} className="inline-form">
        <input name="name" aria-label="New collection name" placeholder="New collection name" autoComplete="off" maxLength={MAX_NAME_LENGTH} />
        <button type="submit">Create and add</button>
      </form>

      <h3>Boards</h3>
      {boards.length > 0 ? (
        <ul className="choices">
          {boards.map((b) => (
            <li key={b.id}>
              <button type="button" onClick={() => add((l) => addToBoard(l, b.id, images), b.name)}>
                <span className="item-name">{b.name}</span>
                <span className="muted">{count(b.elements.length, "item")}</span>
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p>No boards in this workspace yet. <Link href="/boards">Create one</Link></p>
      )}

      {takeOut && (
        <label className="check">
          <input type="checkbox" checked={remove} onChange={(e) => setRemove(e.target.checked)} /> {takeOut.label}
        </label>
      )}
      {error && <p role="alert" className="error">{error}</p>}
      <div className="actions"><button type="button" onClick={onClose}>Cancel</button></div>
    </Dialog>
  );
}
