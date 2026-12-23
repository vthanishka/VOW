"use client";

import { useState, type FormEvent } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { ConfirmDialog, Dialog } from "@/components/dialog";
import type { Workspace, WorkspaceState } from "@/lib/types";
import { changeWorkspaces, useWorkspaces } from "@/lib/use-workspaces";
import { createWorkspace, deleteWorkspace, MAX_NAME_LENGTH, renameWorkspace, switchWorkspace } from "@/lib/workspaces";

type OpenDialog = { type: "create" } | { type: "rename" | "delete"; workspace: Workspace };

export function WorkspaceManager() {
  const snapshot = useWorkspaces();
  const [dialog, setDialog] = useState<OpenDialog | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState("");

  if (snapshot.status === "loading") return <p role="status">Loading your workspaces…</p>;
  if (snapshot.status === "unavailable") {
    return <p role="alert" className="error">Your browser is blocking storage, so workspaces can’t be loaded or saved. Allow site data for this page, then refresh.</p>;
  }

  const { workspaces, activeId } = snapshot.state;

  function open(next: OpenDialog) {
    setError(null);
    setDialog(next);
  }
  function close() {
    setError(null);
    setDialog(null);
  }
  function save(change: (state: WorkspaceState) => WorkspaceState, success: string) {
    const problem = changeWorkspaces(change);
    setError(problem);
    setMessage(problem ? "" : success);
    if (!problem) setDialog(null);
  }
  function submitName(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const name = String(new FormData(event.currentTarget).get("name"));
    if (dialog?.type === "rename") {
      const { id } = dialog.workspace;
      save((s) => renameWorkspace(s, id, name), `Renamed to “${name.trim()}”.`);
    } else {
      save((s) => createWorkspace(s, name), `Created “${name.trim()}” and switched to it.`);
    }
  }

  return (
    <>
      {snapshot.damaged && (
        <p role="alert" className="error">Your saved workspaces couldn’t be read, so you’re seeing a fresh start. The old data will be kept as a backup in this browser when you make a change.</p>
      )}
      <button type="button" className="primary" onClick={() => open({ type: "create" })}>
        <Plus size={16} aria-hidden /> New workspace
      </button>
      <p role="status" className="status">{message}</p>
      {error && !dialog && <p role="alert" className="error">{error}</p>}

      <ul className="workspace-list">
        {workspaces.map((w) => (
          <li key={w.id}>
            <span className="workspace-name">{w.name}</span>
            {w.id === activeId ? (
              <span className="badge">Active</span>
            ) : (
              <button type="button" aria-label={`Switch to ${w.name}`} onClick={() => save((s) => switchWorkspace(s, w.id), `Switched to “${w.name}”.`)}>Switch</button>
            )}
            <button type="button" aria-label={`Rename ${w.name}`} onClick={() => open({ type: "rename", workspace: w })}>
              <Pencil size={14} aria-hidden /> Rename
            </button>
            <button type="button" aria-label={`Delete ${w.name}`} disabled={workspaces.length === 1} onClick={() => open({ type: "delete", workspace: w })}>
              <Trash2 size={14} aria-hidden /> Delete
            </button>
          </li>
        ))}
      </ul>
      {workspaces.length === 1 && <p className="muted">You always need one workspace, so you can delete this one only after making another.</p>}

      {dialog && dialog.type !== "delete" && (
        <Dialog title={dialog.type === "create" ? "New workspace" : "Rename workspace"} onClose={close}>
          <form onSubmit={submitName}>
            <label htmlFor="workspace-name">Name</label>
            <input
              id="workspace-name"
              name="name"
              autoFocus
              autoComplete="off"
              maxLength={MAX_NAME_LENGTH}
              defaultValue={dialog.type === "rename" ? dialog.workspace.name : ""}
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? "workspace-name-error" : undefined}
            />
            {error && <p id="workspace-name-error" role="alert" className="error">{error}</p>}
            <div className="actions">
              <button type="button" onClick={close}>Cancel</button>
              <button type="submit" className="primary">{dialog.type === "create" ? "Create" : "Save"}</button>
            </div>
          </form>
        </Dialog>
      )}
      {dialog?.type === "delete" && (
        <ConfirmDialog
          title={`Delete “${dialog.workspace.name}”?`}
          message="This can’t be undone."
          confirmLabel="Delete workspace"
          error={error}
          onClose={close}
          onConfirm={() => save((s) => deleteWorkspace(s, dialog.workspace.id), `Deleted “${dialog.workspace.name}”.`)}
        />
      )}
    </>
  );
}
