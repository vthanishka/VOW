"use client";

import Link from "next/link";
import { useState } from "react";
import { Heart, MoreHorizontal, Plus } from "lucide-react";
import { BoardPreview } from "@/components/board-preview";
import { FormDialog, NameField, nameFrom } from "@/components/dialog";
import { Notice } from "@/components/library-gate";
import { Menu } from "@/components/menu";
import { NewBoardDialog } from "@/components/new-board";
import { PageTop } from "@/components/page-top";
import { ShareDialog } from "@/components/share/share-dialog";
import { deleteBoard, duplicateBoard, moveBoard, renameBoard } from "@/lib/boards";
import { cameTrueCount } from "@/lib/came-true";
import { dayLabel } from "@/lib/dates";
import { count } from "@/lib/names";
import { isOneOf, useRemembered } from "@/lib/remember";
import { sorted, SORTS, type Sort } from "@/lib/sorting";
import type { Board, Library } from "@/lib/types";
import { currentAccount } from "@/lib/use-account";
import { useNotice } from "@/lib/use-library";
import { forgetVersions } from "@/lib/versions";

/** A deleted board shouldn't live on behind its link. If this can't get through, the link is still listed on the Account page. */
function unshare(boardId: string) {
  const account = currentAccount();
  if (account.status === "signed-in") void import("@/lib/share-store").then((s) => s.stopAll(account.id, boardId)).catch(() => {});
}

type OpenDialog = { type: "create" } | { type: "rename" | "delete" | "share"; board: Board };

/** The boards of the active workspace, with everything you can do to them. */
export function BoardList({ library, title }: { library: Library; /** Shown as the page's name when this is the whole page. */ title?: string }) {
  const [dialog, setDialog] = useState<OpenDialog | null>(null);
  const [sort, setSort] = useRemembered<Sort>("vow:sort:boards", "edited", isOneOf("edited", "created", "name"));
  const { notice, say, run } = useNotice();
  const close = () => setDialog(null);
  const boards = sorted(library.boards.filter((b) => b.workspaceId === library.activeId), sort);
  const tools = (
    <>
      {boards.length > 1 && (
        <select aria-label="Sort boards by" value={sort} onChange={(e) => setSort(e.target.value as Sort)}>{SORTS.map(([id, label]) => <option key={id} value={id}>{label}</option>)}</select>
      )}
      <button type="button" className="primary" onClick={() => setDialog({ type: "create" })}><Plus size={16} aria-hidden /> New board</button>
      {title && library.workspaces.length === 1 && (
        <Menu label="More for your boards" button={<MoreHorizontal size={18} aria-hidden />}><Link href="/workspaces">Make a separate workspace</Link></Menu>
      )}
    </>
  );

  return (
    <>
      {!title && <div className="pane-top"><h2 id="boards-title">Boards</h2>{tools}</div>}
      <div className="toast"><Notice notice={notice} /></div>
      <div className={`pane board-wall mat mat-green ${title ? "boards-table" : ""}`}>
      {title && <PageTop title={title}>{tools}</PageTop>}
      {boards.length === 0 && (
        <div className="blank-sheet">
          <h2>{library.workspaces.length > 1 ? "No boards in this workspace yet" : "What are you dreaming about?"}</h2>
          <p>Time to romanticise your life. Your first board opens straight away, with photos ready to add.</p>
          <button type="button" className="primary" onClick={() => setDialog({ type: "create" })}>Start a board</button>
        </div>
      )}
      <ul className="tiles" data-few={boards.length < 3 || undefined}>
        {boards.map((b) => (
          <li key={b.id}>
            <Link href={`/boards/${b.id}`}>
              <span className="cover"><BoardPreview board={b} images={library.images} /></span>
              <strong className="item-name">{b.name}</strong>
              <span className="muted">{count(b.elements.length, "item")} · {dayLabel(b.updatedAt)}</span>
              {cameTrueCount(b) > 0 && <span className="came-true-count"><Heart size={12} fill="currentColor" aria-hidden /> {cameTrueCount(b)} came true</span>}
            </Link>
            <Menu label={`More for ${b.name}`} button={<MoreHorizontal size={18} aria-hidden />}>
              <button type="button" onClick={() => setDialog({ type: "rename", board: b })}>Rename</button>
              <button type="button" onClick={() => run((l) => duplicateBoard(l, b.id), `Duplicated “${b.name}”.`)}>Duplicate</button>
              <button type="button" onClick={() => setDialog({ type: "share", board: b })}>Share by link…</button>
              {library.workspaces.filter((w) => w.id !== b.workspaceId).map((w) => (
                <button key={w.id} type="button" onClick={() => run((l) => moveBoard(l, b.id, w.id), `Moved “${b.name}” to the workspace “${w.name}”.`)}>Move to workspace {w.name}</button>
              ))}
              <button type="button" onClick={() => setDialog({ type: "delete", board: b })}>Delete…</button>
            </Menu>
          </li>
        ))}
        {boards.length > 0 && <li><button type="button" className="ghost-board" onClick={() => setDialog({ type: "create" })}><Plus size={26} aria-hidden /> What’s the next dream?</button></li>}
      </ul>
      </div>

      {dialog?.type === "create" && <NewBoardDialog onClose={close} />}
      {dialog?.type === "share" && <ShareDialog board={dialog.board} images={library.images} onClose={close} />}
      {dialog?.type === "rename" && (
        <FormDialog title="Rename board" submitLabel="Save" onClose={close}
          change={(l, form) => renameBoard(l, dialog.board.id, nameFrom(form))} onDone={(form) => say(`Renamed to “${nameFrom(form)}”.`)}>
          <NameField defaultValue={dialog.board.name} />
        </FormDialog>
      )}
      {dialog?.type === "delete" && (
        <FormDialog title={`Delete “${dialog.board.name}”?`} submitLabel="Delete board" danger onClose={close}
          change={(l) => deleteBoard(l, dialog.board.id)} onDone={() => { forgetVersions(dialog.board.id).catch(() => {}); say(`Deleted “${dialog.board.name}”.`); unshare(dialog.board.id); }}>
          <p>This deletes the board, its layout, its older versions and its share link. The images stay anywhere else you’ve put them. This can’t be undone.</p>
        </FormDialog>
      )}
    </>
  );
}
