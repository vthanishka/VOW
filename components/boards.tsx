"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { Copy, Pencil, Plus, Trash2 } from "lucide-react";
import { FormDialog, NameField, nameFrom } from "@/components/dialog";
import { BoardPreview } from "@/components/board-preview";
import { Empty, LibraryGate, Notice } from "@/components/library-gate";
import { BOARD_SIZES, createBoard, deleteBoard, duplicateBoard, MAX_SIDE, MIN_SIDE, renameBoard } from "@/lib/boards";
import { count } from "@/lib/names";
import type { Board } from "@/lib/types";
import { useNotice } from "@/lib/use-library";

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
  const router = useRouter();
  const created = useRef("");

  return (
    <LibraryGate>
      {(library) => {
        const boards = library.boards.filter((b) => b.workspaceId === library.activeId);
        return (
          <>
            <button type="button" className="primary" onClick={() => setDialog({ type: "create" })}><Plus size={16} aria-hidden /> New board</button>
            <Notice notice={notice} />
            {boards.length === 0 && <Empty title="No boards in this workspace yet">Create one and it opens straight away, with photos ready to add.</Empty>}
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
                change={(l, form) => {
                  const next = createBoard(l, nameFrom(form), ...sizeFrom(form));
                  created.current = next.boards[next.boards.length - 1].id;
                  return next;
                }} onDone={() => router.push(`/boards/${created.current}`)}>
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
