"use client";

import Link from "next/link";
import { useState, type ChangeEvent } from "react";
import { FolderPlus, Pencil, Plus, Trash2 } from "lucide-react";
import { FormDialog, NameField, nameFrom } from "@/components/dialog";
import { Cover } from "@/components/picture";
import { Empty, LibraryGate, Notice } from "@/components/library-gate";
import { createCollection, createGroup, deleteCollection, deleteGroup, renameCollection, renameGroup, setCollectionGroup } from "@/lib/collecting";
import { count } from "@/lib/names";
import type { Collection, CollectionGroup } from "@/lib/types";
import { useNotice } from "@/lib/use-library";

type OpenDialog =
  | { type: "new-group" }
  | { type: "new-collection"; groupId: string }
  | { type: "rename-group" | "delete-group"; group: CollectionGroup }
  | { type: "rename" | "delete"; collection: Collection };

/** Give onChange to act straight away, or leave it out to read the choice from a form. */
function GroupSelect({ groups, value, label, onChange }: { groups: CollectionGroup[]; value: string; label: string; onChange?: (id: string) => void }) {
  const choice = onChange ? { value, onChange: (e: ChangeEvent<HTMLSelectElement>) => onChange(e.target.value) } : { defaultValue: value };
  return (
    <select name="group" aria-label={label} {...choice}>
      <option value="">No group</option>
      {groups.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
    </select>
  );
}

export function Collections() {
  const [dialog, setDialog] = useState<OpenDialog | null>(null);
  const { notice, say, run } = useNotice();
  const close = () => setDialog(null);

  return (
    <LibraryGate>
      {(library) => {
        const here = (item: { workspaceId: string }) => item.workspaceId === library.activeId;
        const groups = library.groups.filter(here);
        const collections = library.collections.filter(here);

        const cards = (items: Collection[]) => (
          <ul className="tiles">
            {items.map((c) => {
              const cover = library.images[c.imageIds[0]];
              return (
                <li key={c.id}>
                  <Link href={`/collections/${c.id}`}>
                    <span className="cover">{cover ? <Cover image={cover} /> : "No images yet"}</span>
                    <strong className="item-name">{c.name}</strong>
                    <span className="muted">{count(c.imageIds.length, "image")}</span>
                  </Link>
                  <div className="card-actions">
                    {groups.length > 0 && (
                      <GroupSelect groups={groups} label={`Group for ${c.name}`} value={c.groupId ?? ""} onChange={(id) => run((l) => setCollectionGroup(l, c.id, id || null), `Moved “${c.name}”.`)} />
                    )}
                    <button type="button" aria-label={`Rename ${c.name}`} title="Rename" onClick={() => setDialog({ type: "rename", collection: c })}><Pencil size={14} aria-hidden /></button>
                    <button type="button" aria-label={`Delete ${c.name}`} title="Delete" onClick={() => setDialog({ type: "delete", collection: c })}><Trash2 size={14} aria-hidden /></button>
                  </div>
                </li>
              );
            })}
          </ul>
        );
        const ungrouped = collections.filter((c) => !c.groupId);

        return (
          <>
            <div className="button-row">
              <button type="button" className="primary" onClick={() => setDialog({ type: "new-collection", groupId: "" })}><Plus size={16} aria-hidden /> New collection</button>
              <button type="button" onClick={() => setDialog({ type: "new-group" })}><FolderPlus size={16} aria-hidden /> New group</button>
            </div>
            <Notice notice={notice} />

            {groups.length + collections.length === 0 && (
              <Empty title="No collections in this workspace yet">A collection holds images on one theme, like “Paris”. A group holds related collections, like “Travel”.</Empty>
            )}
            {groups.map((g) => {
              const inside = collections.filter((c) => c.groupId === g.id);
              return (
                <section key={g.id} aria-label={`Group ${g.name}`} className="group">
                  <div className="group-heading">
                    <h2 className="item-name">{g.name}</h2>
                    <button type="button" aria-label={`Add collection to ${g.name}`} onClick={() => setDialog({ type: "new-collection", groupId: g.id })}><Plus size={14} aria-hidden /> Collection</button>
                    <button type="button" aria-label={`Rename group ${g.name}`} title="Rename group" onClick={() => setDialog({ type: "rename-group", group: g })}><Pencil size={14} aria-hidden /></button>
                    <button type="button" aria-label={`Delete group ${g.name}`} title="Delete group" onClick={() => setDialog({ type: "delete-group", group: g })}><Trash2 size={14} aria-hidden /></button>
                  </div>
                  {inside.length ? cards(inside) : <p className="muted">No collections in this group yet.</p>}
                </section>
              );
            })}
            {ungrouped.length > 0 && (
              <section aria-label="Collections without a group" className="group">
                {groups.length > 0 && <h2>No group</h2>}
                {cards(ungrouped)}
              </section>
            )}

            {dialog?.type === "new-group" && (
              <FormDialog title="New group" submitLabel="Create" onClose={close}
                change={(l, form) => createGroup(l, nameFrom(form))} onDone={(form) => say(`Created group “${nameFrom(form)}”.`)}>
                <NameField />
              </FormDialog>
            )}
            {dialog?.type === "rename-group" && (
              <FormDialog title="Rename group" submitLabel="Save" onClose={close}
                change={(l, form) => renameGroup(l, dialog.group.id, nameFrom(form))} onDone={(form) => say(`Renamed to “${nameFrom(form)}”.`)}>
                <NameField defaultValue={dialog.group.name} />
              </FormDialog>
            )}
            {dialog?.type === "delete-group" && (
              <FormDialog title={`Delete group “${dialog.group.name}”?`} submitLabel="Delete group" danger onClose={close}
                change={(l, form) => deleteGroup(l, dialog.group.id, form.get("contents") === "delete" ? "delete" : "keep")}
                onDone={() => say(`Deleted group “${dialog.group.name}”.`)}>
                <fieldset>
                  <legend>What should happen to the {count(collections.filter((c) => c.groupId === dialog.group.id).length, "collection")} inside?</legend>
                  <label className="check"><input type="radio" name="contents" value="keep" defaultChecked /> Keep them, without a group</label>
                  <label className="check"><input type="radio" name="contents" value="delete" /> Delete them too. This can’t be undone.</label>
                </fieldset>
              </FormDialog>
            )}
            {dialog?.type === "new-collection" && (
              <FormDialog title="New collection" submitLabel="Create" onClose={close}
                change={(l, form) => createCollection(l, nameFrom(form), String(form.get("group") ?? "") || null)} onDone={(form) => say(`Created “${nameFrom(form)}”.`)}>
                <NameField />
                {groups.length > 0 && <p><span aria-hidden>Group </span><GroupSelect groups={groups} label="Group" value={dialog.groupId} /></p>}
              </FormDialog>
            )}
            {dialog?.type === "rename" && (
              <FormDialog title="Rename collection" submitLabel="Save" onClose={close}
                change={(l, form) => renameCollection(l, dialog.collection.id, nameFrom(form))} onDone={(form) => say(`Renamed to “${nameFrom(form)}”.`)}>
                <NameField defaultValue={dialog.collection.name} />
              </FormDialog>
            )}
            {dialog?.type === "delete" && (
              <FormDialog title={`Delete “${dialog.collection.name}”?`} submitLabel="Delete collection" danger onClose={close}
                change={(l) => deleteCollection(l, dialog.collection.id)} onDone={() => say(`Deleted “${dialog.collection.name}”.`)}>
                <p>Its images stay in Saved, Basket, boards and any other collections they’re in. This can’t be undone.</p>
              </FormDialog>
            )}
          </>
        );
      }}
    </LibraryGate>
  );
}
