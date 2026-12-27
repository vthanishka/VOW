"use client";

import Link from "next/link";
import { useState, type FormEvent, type ReactNode } from "react";
import { BoardPreview } from "@/components/board-preview";
import { Dialog } from "@/components/dialog";
import { Cover } from "@/components/picture";
import { addToBoard, BOARD_SIZES, createBoard } from "@/lib/boards";
import { addToCollection, createCollection } from "@/lib/collecting";
import { countKept } from "@/lib/images/used";
import { count, MAX_NAME_LENGTH } from "@/lib/names";
import { sorted } from "@/lib/sorting";
import type { Collection, ImageAsset, Library } from "@/lib/types";
import { changeLibrary } from "@/lib/use-library";

export type AddTo = "collection" | "board";
type Props = { library: Library; images: ImageAsset[]; onDone: (message: ReactNode) => void; onClose: () => void };

/** Adds images to collections or a board in the active workspace. */
export function AddToDialog({ to, ...props }: Props & { to: AddTo }) {
  const workspace = props.library.workspaces.find((w) => w.id === props.library.activeId)?.name;
  const done: Props["onDone"] = (message) => { countKept(props.images); props.onDone(message); };
  return (
    <Dialog title={`Add ${count(props.images.length, "image")} to a ${to}`} onClose={props.onClose}>
      <p className="muted">In workspace “{workspace}”</p>
      {to === "collection" ? <PickCollections {...props} onDone={done} /> : <PickBoard {...props} onDone={done} />}
    </Dialog>
  );
}

function PickCollections({ library, images, onDone, onClose }: Props) {
  const [chosen, setChosen] = useState<string[]>([]);
  const [filter, setFilter] = useState("");
  const [error, setError] = useState<string | null>(null);
  const here = (item: { workspaceId: string }) => item.workspaceId === library.activeId;
  const words = filter.trim().toLowerCase();
  const all = sorted(library.collections.filter(here), "name");
  const groups = [...library.groups.filter(here), { id: null, name: "" }]
    .map((g) => ({ ...g, inside: all.filter((c) => c.groupId === g.id && `${c.name} ${g.name}`.toLowerCase().includes(words)) }))
    .filter((g) => g.inside.length);
  const hasAll = (c: Collection) => images.every((i) => c.imageIds.includes(i.id));

  function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const id: { current?: string } = {};
    const problem = changeLibrary((l) => {
      const next = createCollection(l, String(new FormData(form).get("name")));
      id.current = next.collections[next.collections.length - 1].id;
      return next;
    });
    setError(problem);
    if (problem) return;
    setChosen([...chosen, id.current!]);
    setFilter("");
    form.reset();
  }

  function add() {
    const problem = changeLibrary((l) => chosen.reduce((next, id) => addToCollection(next, id, images), l));
    setError(problem);
    if (problem) return;
    const names = all.filter((c) => chosen.includes(c.id)).map((c) => `“${c.name}”`);
    onDone(`Added ${count(images.length, "image")} to ${names.length > 2 ? `${names.length} collections` : names.join(" and ")}.`);
    onClose();
  }

  return (
    <>
      {all.length > 5 && <input type="search" aria-label="Find a collection" placeholder="Find a collection" value={filter} onChange={(e) => setFilter(e.target.value)} />}
      {all.length > 0 && !groups.length && <p>No collection matches “{filter}”.</p>}
      <div className="pick-list">
        {groups.map((g) => (
          <fieldset key={g.id ?? "none"}>
            {groups.length > 1 && <legend>{g.name || "No group"}</legend>}
            {g.inside.map((c) => {
              const there = hasAll(c), cover = library.images[c.imageIds[0]];
              return (
                <label key={c.id} className="pick">
                  <input type="checkbox" checked={there || chosen.includes(c.id)} disabled={there}
                    onChange={(e) => setChosen(e.target.checked ? [...chosen, c.id] : chosen.filter((id) => id !== c.id))} />
                  <span className="pick-cover">{cover && <Cover image={cover} />}</span>
                  <span className="item-name">{c.name}</span>
                  <span className="muted">{there ? "Already here" : count(c.imageIds.length, "image")}</span>
                </label>
              );
            })}
          </fieldset>
        ))}
      </div>
      <form onSubmit={create} className="inline-form">
        <input name="name" aria-label="New collection name" placeholder="New collection name" autoComplete="off" maxLength={MAX_NAME_LENGTH} />
        <button type="submit">Create</button>
      </form>
      {error && <p role="alert" className="error">{error}</p>}
      <div className="actions">
        <button type="button" onClick={onClose}>Cancel</button>
        <button type="button" className="primary" disabled={!chosen.length} onClick={add}>{chosen.length > 1 ? `Add to ${chosen.length} collections` : "Add"}</button>
      </div>
    </>
  );
}

function PickBoard({ library, images, onDone, onClose }: Props) {
  const [error, setError] = useState<string | null>(null);
  const boards = sorted(library.boards.filter((b) => b.workspaceId === library.activeId), "edited");

  function finish(problem: string | null, id: string, name: string) {
    setError(problem);
    if (problem) return;
    onDone(<>Added {count(images.length, "image")} to “{name}”. <Link href={`/boards/${id}`}>Open the board</Link></>);
    onClose();
  }

  function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const name = String(form.get("name")).trim();
    const size = BOARD_SIZES.find((s) => s.id === form.get("size"))!;
    let id = "";
    finish(changeLibrary((l) => {
      const next = createBoard(l, name, size.width, size.height);
      id = next.boards[next.boards.length - 1].id;
      return addToBoard(next, id, images);
    }), id, name);
  }

  return (
    <>
      {boards.length > 0 && (
        <ul className="choices board-choices">
          {boards.map((b) => (
            <li key={b.id}>
              <button type="button" onClick={() => finish(changeLibrary((l) => addToBoard(l, b.id, images)), b.id, b.name)}>
                <span className="pick-cover"><BoardPreview board={b} images={library.images} /></span>
                <span className="item-name">{b.name}</span>
                <span className="muted">{count(b.elements.length, "item")}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      <h3>{boards.length ? "Or start a new board" : "Start your first board"}</h3>
      <form onSubmit={create} className="inline-form">
        <input name="name" aria-label="New board name" placeholder="New board name" autoComplete="off" maxLength={MAX_NAME_LENGTH} />
        <select name="size" aria-label="Size">{BOARD_SIZES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}</select>
        <button type="submit">Create and add</button>
      </form>
      {error && <p role="alert" className="error">{error}</p>}
      <div className="actions"><button type="button" onClick={onClose}>Cancel</button></div>
    </>
  );
}
