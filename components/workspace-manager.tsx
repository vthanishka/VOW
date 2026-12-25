"use client";

import Link from "next/link";
import { useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { BoardPreview } from "@/components/board-preview";
import { FormDialog, NameField, nameFrom } from "@/components/dialog";
import { LibraryGate, Notice } from "@/components/library-gate";
import { PageTop } from "@/components/page-top";
import { count } from "@/lib/names";
import type { Library, Workspace } from "@/lib/types";
import { sorted } from "@/lib/sorting";
import { useNotice } from "@/lib/use-library";
import { createWorkspace, deleteWorkspace, renameWorkspace, switchWorkspace } from "@/lib/workspaces";

type OpenDialog = { type: "create" } | { type: "rename" | "delete"; workspace: Workspace };

function contentsOf(library: Library, id: string) {
  const boards = library.boards.filter((b) => b.workspaceId === id).length;
  const collections = library.collections.filter((c) => c.workspaceId === id).length;
  return `${count(boards, "board")} and ${count(collections, "collection")}`;
}

export function WorkspaceManager() {
  const [dialog, setDialog] = useState<OpenDialog | null>(null);
  const { notice, say, run } = useNotice();
  const close = () => setDialog(null);

  return (
    <LibraryGate title="Workspaces">
      {(library) => (
        <>
          <PageTop title="Workspaces" note="Separate spaces for your boards and collections, saved in this browser only.">
            <button type="button" className="primary" onClick={() => setDialog({ type: "create" })}>
              <Plus size={16} aria-hidden /> New workspace
            </button>
          </PageTop>
          <div className="toast"><Notice notice={notice} /></div>

          <div className="pane board-wall mat mat-blue">
          <ul className="workspace-list">
            {library.workspaces.map((w) => (
              <li key={w.id}>
                <Link href={`/workspaces/${w.id}`}>
                  <span className="workspace-boards" aria-hidden>
                    {sorted(library.boards.filter((b) => b.workspaceId === w.id), "edited").slice(0, 3).map((b) => <BoardPreview key={b.id} board={b} images={library.images} />)}
                  </span>
                  <strong className="item-name">{w.name}</strong>
                  <span className="muted">{contentsOf(library, w.id)}</span>
                </Link>
                <div className="button-row">
                {w.id === library.activeId ? (
                  <span className="badge">Active</span>
                ) : (
                  <button type="button" aria-label={`Switch to ${w.name}`} onClick={() => run((l) => switchWorkspace(l, w.id), `Switched to “${w.name}”.`)}>Switch</button>
                )}
                <button type="button" aria-label={`Rename ${w.name}`} onClick={() => setDialog({ type: "rename", workspace: w })}>
                  <Pencil size={14} aria-hidden /> Rename
                </button>
                <button type="button" aria-label={`Delete ${w.name}`} disabled={library.workspaces.length === 1} onClick={() => setDialog({ type: "delete", workspace: w })}>
                  <Trash2 size={14} aria-hidden /> Delete
                </button>
                </div>
              </li>
            ))}
          </ul>
          {library.workspaces.length === 1 && <p className="muted">You always need one workspace, so you can delete this one only after making another.</p>}
          </div>

          {dialog?.type === "create" && (
            <FormDialog title="New workspace" submitLabel="Create" onClose={close}
              change={(l, form) => createWorkspace(l, nameFrom(form))}
              onDone={(form) => say(`Created “${nameFrom(form)}” and switched to it.`)}>
              <NameField />
            </FormDialog>
          )}
          {dialog?.type === "rename" && (
            <FormDialog title="Rename workspace" submitLabel="Save" onClose={close}
              change={(l, form) => renameWorkspace(l, dialog.workspace.id, nameFrom(form))}
              onDone={(form) => say(`Renamed to “${nameFrom(form)}”.`)}>
              <NameField defaultValue={dialog.workspace.name} />
            </FormDialog>
          )}
          {dialog?.type === "delete" && (
            <FormDialog title={`Delete “${dialog.workspace.name}”?`} submitLabel="Delete workspace" danger onClose={close}
              change={(l) => deleteWorkspace(l, dialog.workspace.id)}
              onDone={() => say(`Deleted “${dialog.workspace.name}”.`)}>
              <p>This also deletes its {contentsOf(library, dialog.workspace.id)}. Your Saved images stay. This can’t be undone.</p>
            </FormDialog>
          )}
        </>
      )}
    </LibraryGate>
  );
}
