"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { MoreHorizontal, Plus } from "lucide-react";
import { BoardPreview } from "@/components/board-preview";
import { NextStep } from "@/components/next-step";
import { FormDialog, NameField, nameFrom } from "@/components/dialog";
import { Empty, Notice } from "@/components/library-gate";
import { Menu } from "@/components/menu";
import { BOARD_SIZES, createBoard, deleteBoard, duplicateBoard, MAX_SIDE, MIN_SIDE, moveBoard, renameBoard } from "@/lib/boards";
import { dayLabel } from "@/lib/dates";
import { count } from "@/lib/names";
import { isOneOf, useRemembered } from "@/lib/remember";
import { sorted, SORTS, type Sort } from "@/lib/sorting";
import type { Board, Library } from "@/lib/types";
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

export function NewBoardDialog({ onClose }: { onClose: () => void }) {
  const router = useRouter();
  const created = useRef("");
  return (
    <FormDialog title="New board" submitLabel="Create" onClose={onClose}
      change={(l, form) => {
        const next = createBoard(l, nameFrom(form), ...sizeFrom(form));
        created.current = next.boards[next.boards.length - 1].id;
        return next;
      }} onDone={() => router.push(`/boards/${created.current}`)}>
      <NameField />
      <SizeFields />
    </FormDialog>
  );
}

type OpenDialog = { type: "create" } | { type: "rename" | "delete"; board: Board };

/** The boards of the active workspace, with everything you can do to them. */
export function BoardList({ library }: { library: Library }) {
  const [dialog, setDialog] = useState<OpenDialog | null>(null);
  const [sort, setSort] = useRemembered<Sort>("vow:sort:boards", "edited", isOneOf("edited", "created", "name"));
  const { notice, say, run } = useNotice();
  const close = () => setDialog(null);
  const boards = sorted(library.boards.filter((b) => b.workspaceId === library.activeId), sort);

  return (
    <>
      {boards.length > 0 && <NextStep href="/yearbook" link="Open your Yearbook">Did something on a board come true? Keep the memory.</NextStep>}
      <div className="button-row">
        <button type="button" className="primary" onClick={() => setDialog({ type: "create" })}><Plus size={16} aria-hidden /> New board</button>
        {boards.length > 1 && (
          <select aria-label="Sort boards by" value={sort} onChange={(e) => setSort(e.target.value as Sort)}>{SORTS.map(([id, label]) => <option key={id} value={id}>{label}</option>)}</select>
        )}
      </div>
      <Notice notice={notice} />
      {boards.length === 0 && <Empty title="No boards in this workspace yet">Time to romanticise your life. Create one and it opens straight away, with photos ready to add.</Empty>}
      <ul className="tiles">
        {boards.map((b) => (
          <li key={b.id}>
            <Link href={`/boards/${b.id}`}>
              <span className="cover"><BoardPreview board={b} images={library.images} /></span>
              <strong className="item-name">{b.name}</strong>
              <span className="muted">{count(b.elements.length, "item")} · {dayLabel(b.updatedAt)}</span>
            </Link>
            <Menu label={`More for ${b.name}`} button={<MoreHorizontal size={18} aria-hidden />}>
              <button type="button" onClick={() => setDialog({ type: "rename", board: b })}>Rename</button>
              <button type="button" onClick={() => run((l) => duplicateBoard(l, b.id), `Duplicated “${b.name}”.`)}>Duplicate</button>
              {library.workspaces.filter((w) => w.id !== b.workspaceId).map((w) => (
                <button key={w.id} type="button" onClick={() => run((l) => moveBoard(l, b.id, w.id), `Moved “${b.name}” to the workspace “${w.name}”.`)}>Move to workspace {w.name}</button>
              ))}
              <button type="button" onClick={() => setDialog({ type: "delete", board: b })}>Delete…</button>
            </Menu>
          </li>
        ))}
      </ul>

      {dialog?.type === "create" && <NewBoardDialog onClose={close} />}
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
}
