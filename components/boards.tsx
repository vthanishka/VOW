"use client";

import Link from "next/link";
import { useState } from "react";
import { Copy, Pencil, Plus, Trash2 } from "lucide-react";
import { FormDialog, NameField, nameFrom } from "@/components/dialog";
import { Empty, LibraryGate, Notice } from "@/components/library-gate";
import { BOARD_SIZES, createBoard, deleteBoard, duplicateBoard, MAX_SIDE, MIN_SIDE, renameBoard } from "@/lib/boards";
import { count } from "@/lib/names";
import type { Board, Library } from "@/lib/types";
import { useNotice } from "@/lib/use-library";

/** Draws a board at any size. SVG scales the board's own units for us. */
function BoardPreview({ board, images }: { board: Board; images: Library["images"] }) {
  return (
    <svg viewBox={`0 0 ${board.width} ${board.height}`} role="img" aria-label={`Preview of ${board.name}`} className="board-preview">
      <rect width={board.width} height={board.height} fill="#fff" />
      {board.elements.map((e) => (
        <image key={e.id} href={images[e.imageId].thumbUrl} x={e.x} y={e.y} width={e.width} height={e.height}
          preserveAspectRatio="xMidYMid slice" transform={`rotate(${e.rotation} ${e.x + e.width / 2} ${e.y + e.height / 2})`} />
      ))}
    </svg>
  );
}

function SizeFields() {
  const [size, setSize] = useState<string>(BOARD_SIZES[0].id);
  return (
    <fieldset>
      <legend>Size</legend>
      {BOARD_SIZES.map((s) => (
        <label key={s.id} className="check">
          <input type="radio" name="size" value={s.id} checked={size === s.id} onChange={() => setSize(s.id)} /> {s.label} <span className="muted">{s.width} × {s.height}</span>
        </label>
      ))}
      <label className="check"><input type="radio" name="size" value="custom" checked={size === "custom"} onChange={() => setSize("custom")} /> Custom</label>
      {size === "custom" && (
        <div className="custom-size">
          <label>Width <input type="number" name="width" min={MIN_SIDE} max={MAX_SIDE} defaultValue={1200} required /></label>
          <label>Height <input type="number" name="height" min={MIN_SIDE} max={MAX_SIDE} defaultValue={800} required /></label>
        </div>
      )}
    </fieldset>
  );
}

function sizeFrom(form: FormData): [number, number] {
  const preset = BOARD_SIZES.find((s) => s.id === form.get("size"));
  return preset ? [preset.width, preset.height] : [Number(form.get("width")), Number(form.get("height"))];
}

type OpenDialog = { type: "create" } | { type: "rename" | "delete"; board: Board };

export function Boards() {
  const [dialog, setDialog] = useState<OpenDialog | null>(null);
  const { notice, say, run } = useNotice();
  const close = () => setDialog(null);

  return (
    <LibraryGate>
      {(library) => {
        const boards = library.boards.filter((b) => b.workspaceId === library.activeId);
        return (
          <>
            <button type="button" className="primary" onClick={() => setDialog({ type: "create" })}><Plus size={16} aria-hidden /> New board</button>
            <Notice notice={notice} />
            {boards.length === 0 && <Empty title="No boards in this workspace yet">Create one, then add images to it from Discover, Saved, Basket or a collection.</Empty>}
            <ul className="tiles">
              {boards.map((b) => (
                <li key={b.id}>
                  <Link href={`/boards/${b.id}`}>
                    <span className="cover"><BoardPreview board={b} images={library.images} /></span>
                    <strong className="item-name">{b.name}</strong>
                    <span className="muted">{count(b.elements.length, "item")} · {b.width} × {b.height}</span>
                  </Link>
                  <div className="card-actions">
                    <button type="button" aria-label={`Rename ${b.name}`} title="Rename" onClick={() => setDialog({ type: "rename", board: b })}><Pencil size={14} aria-hidden /></button>
                    <button type="button" aria-label={`Duplicate ${b.name}`} title="Duplicate" onClick={() => run((l) => duplicateBoard(l, b.id), `Duplicated “${b.name}”.`)}><Copy size={14} aria-hidden /></button>
                    <button type="button" aria-label={`Delete ${b.name}`} title="Delete" onClick={() => setDialog({ type: "delete", board: b })}><Trash2 size={14} aria-hidden /></button>
                  </div>
                </li>
              ))}
            </ul>

            {dialog?.type === "create" && (
              <FormDialog title="New board" submitLabel="Create" onClose={close}
                change={(l, form) => createBoard(l, nameFrom(form), ...sizeFrom(form))} onDone={(form) => say(`Created “${nameFrom(form)}”.`)}>
                <NameField />
                <SizeFields />
              </FormDialog>
            )}
            {dialog?.type === "rename" && (
              <FormDialog title="Rename board" submitLabel="Save" onClose={close}
                change={(l, form) => renameBoard(l, dialog.board.id, nameFrom(form))} onDone={(form) => say(`Renamed to “${nameFrom(form)}”.`)}>
                <NameField defaultValue={dialog.board.name} />
              </FormDialog>
            )}
            {dialog?.type === "delete" && (
              <FormDialog title={`Delete “${dialog.board.name}”?`} submitLabel="Delete board" danger onClose={close}
                change={(l) => deleteBoard(l, dialog.board.id)} onDone={() => say(`Deleted “${dialog.board.name}”.`)}>
                <p>This deletes the board and its layout. The images stay anywhere else you’ve put them. This can’t be undone.</p>
              </FormDialog>
            )}
          </>
        );
      }}
    </LibraryGate>
  );
}

export function BoardView({ id }: { id: string }) {
  return (
    <LibraryGate>
      {(library) => {
        const board = library.boards.find((b) => b.id === id);
        if (!board) {
          return <><h1>Board</h1><Empty title="Board not found">It may have been deleted, or it’s in a different browser. <Link href="/boards">See all boards</Link></Empty></>;
        }
        return (
          <>
            <p><Link href="/boards">← Boards</Link></p>
            <h1>{board.name}</h1>
            <p className="lead">{count(board.elements.length, "item")} · {board.width} × {board.height}</p>
            <p className="banner"><strong>View only for now.</strong> Moving, resizing, rotating and removing images comes with the board editor in Phase 5.</p>
            <div className="board-stage"><BoardPreview board={board} images={library.images} /></div>
          </>
        );
      }}
    </LibraryGate>
  );
}
