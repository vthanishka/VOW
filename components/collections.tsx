"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState, type DragEvent } from "react";
import { Folder, FolderPlus, MoreHorizontal, Plus } from "lucide-react";
import { DeleteCollection, RenameCollection } from "@/components/collection-dialogs";
import { FormDialog, NameField, nameFrom } from "@/components/dialog";
import { ImageShelf } from "@/components/image-shelf";
import { Empty, LibraryGate, Notice } from "@/components/library-gate";
import { Menu } from "@/components/menu";
import { NextStep } from "@/components/next-step";
import { Cover } from "@/components/picture";
import { useView, ViewToggle } from "@/components/view-toggle";
import { createCollection, createGroup, deleteGroup, moveCollection, renameGroup, setCollectionGroup } from "@/lib/collecting";
import { dayLabel } from "@/lib/dates";
import { count } from "@/lib/names";
import { isOneOf, useRemembered } from "@/lib/remember";
import { sorted, SORTS, type Sort } from "@/lib/sorting";
import type { Collection, CollectionGroup, ImageAsset, Library } from "@/lib/types";
import { useNotice } from "@/lib/use-library";
import "./collections.css";

type OpenDialog =
  | { type: "new-group" | "new-collection" }
  | { type: "rename-group" | "delete-group"; group: CollectionGroup }
  | { type: "rename" | "delete"; collection: Collection };

const DRAG_TYPE = "application/x-vow-collection";

/** A folder with a few of its pictures peeking out. */
function FolderPicture({ images }: { images: ImageAsset[] }) {
  return (
    <span className="folder" aria-hidden>
      <span className="folder-back" />
      {images.slice(0, 3).map((image) => <span key={image.id} className="folder-print"><Cover image={image} /></span>)}
      <span className="folder-front" />
    </span>
  );
}

/** Everything you keep in one place: collections first, then every saved image. */
export function Saved() {
  return <LibraryGate>{(library) => <Finder library={library} />}</LibraryGate>;
}

function Finder({ library }: { library: Library }) {
  const [dialog, setDialog] = useState<OpenDialog | null>(null);
  const [filter, setFilter] = useState("");
  const [view, setView] = useView("vow:view:collections");
  const [sort, setSort] = useRemembered<Sort>("vow:sort:collections", "name", isOneOf("name", "edited", "created"));
  const [over, setOver] = useState<string | null>(null);
  const { notice, say, run } = useNotice();
  const close = () => setDialog(null);

  const here = (item: { workspaceId: string }) => item.workspaceId === library.activeId;
  const allGroups = library.groups.filter(here).sort((a, b) => a.name.localeCompare(b.name));
  const all = sorted(library.collections.filter(here), sort);
  const openId = useSearchParams().get("group");
  const open = allGroups.find((g) => g.id === openId);

  const words = filter.trim().toLowerCase();
  const matches = (item: { name: string }) => item.name.toLowerCase().includes(words);
  // Searching looks everywhere below where you are.
  const groups = open ? [] : allGroups.filter(matches);
  const collections = all.filter((c) => matches(c) && (words && !open ? true : c.groupId === (open?.id ?? null)));
  const inside = (group: CollectionGroup) => all.filter((c) => c.groupId === group.id);
  const picturesOf = (items: Collection[]) => items.flatMap((c) => c.imageIds.slice(0, 1).map((id) => library.images[id]));

  const drag = (c: Collection) => ({
    draggable: true,
    onDragStart: (e: DragEvent) => { e.dataTransfer.setData(DRAG_TYPE, c.id); e.dataTransfer.effectAllowed = "move"; },
  });
  const dropInto = (groupId: string | null, name: string) => ({
    "data-over": over === (groupId ?? "top") || undefined,
    onDragOver: (e: DragEvent) => { if (e.dataTransfer.types.includes(DRAG_TYPE)) { e.preventDefault(); setOver(groupId ?? "top"); } },
    onDragLeave: () => setOver(null),
    onDrop: (e: DragEvent) => {
      const id = e.dataTransfer.getData(DRAG_TYPE);
      setOver(null);
      if (!id) return;
      e.preventDefault();
      run((l) => setCollectionGroup(l, id, groupId), `Moved “${all.find((c) => c.id === id)?.name}” to ${name}.`);
    },
  });

  const groupMenu = (g: CollectionGroup) => (
    <Menu label={`More for ${g.name}`} button={<MoreHorizontal size={18} aria-hidden />}>
      <button type="button" onClick={() => setDialog({ type: "rename-group", group: g })}>Rename</button>
      <button type="button" onClick={() => setDialog({ type: "delete-group", group: g })}>Delete…</button>
    </Menu>
  );
  const collectionMenu = (c: Collection) => (
    <Menu label={`More for ${c.name}`} button={<MoreHorizontal size={18} aria-hidden />}>
      <button type="button" onClick={() => setDialog({ type: "rename", collection: c })}>Rename</button>
      {allGroups.filter((g) => g.id !== c.groupId).map((g) => (
        <button key={g.id} type="button" onClick={() => run((l) => setCollectionGroup(l, c.id, g.id), `Moved “${c.name}” to ${g.name}.`)}>Move to {g.name}</button>
      ))}
      {c.groupId && <button type="button" onClick={() => run((l) => setCollectionGroup(l, c.id, null), `Moved “${c.name}” out of its group.`)}>Take out of group</button>}
      {library.workspaces.filter((w) => w.id !== c.workspaceId).map((w) => (
        <button key={w.id} type="button" onClick={() => run((l) => moveCollection(l, c.id, w.id), `Moved “${c.name}” to the workspace “${w.name}”.`)}>Move to workspace {w.name}</button>
      ))}
      <button type="button" onClick={() => setDialog({ type: "delete", collection: c })}>Delete…</button>
    </Menu>
  );

  return (
    <>
      <nav aria-label="Breadcrumb" className="breadcrumbs" hidden={!open}>
        <Link href="/saved" {...dropInto(null, "Saved")}>Saved</Link>
        <span aria-current="page">{open?.name}</span>
      </nav>
      <h1>{open?.name ?? "Saved"}</h1>
      <p className="lead">{open ? count(inside(open).length, "collection") : "Your whole vibe in one place: every image you keep, and the collections you sort them into."}</p>
      {!open && (library.saved.length > 0
        ? <NextStep href="/boards" link="Make a board">Next: put your favourites together on one page.</NextStep>
        : <NextStep href="/discover" link="Go to Discover">Nothing saved yet. Go find something you love.</NextStep>)}
      {!open && <h2>Collections</h2>}

      <div className="toolbar finder-bar">
        <button type="button" className="primary" onClick={() => setDialog({ type: "new-collection" })}><Plus size={16} aria-hidden /> New collection</button>
        {open ? groupMenu(open) : <button type="button" onClick={() => setDialog({ type: "new-group" })}><FolderPlus size={16} aria-hidden /> New group</button>}
        <span className="title-tools">
          <input type="search" aria-label="Find a collection" placeholder="Find a collection" value={filter} onChange={(e) => setFilter(e.target.value)} />
          <select aria-label="Sort by" value={sort} onChange={(e) => setSort(e.target.value as Sort)}>{SORTS.map(([id, label]) => <option key={id} value={id}>{label}</option>)}</select>
          <ViewToggle view={view} onChange={setView} />
        </span>
      </div>
      <Notice notice={notice} />

      {!words && groups.length + collections.length === 0 && (open
        ? <Empty title="Nothing in this group yet">Make a collection here, or go back and drag one in.</Empty>
        : <p className="muted">No collections in this workspace yet. A collection holds images on one theme, like “Paris”. A group holds related collections, like “Travel”.</p>)}
      {words && groups.length + collections.length === 0 && <p>Nothing matches “{filter}”.</p>}

      {view === "grid" ? (
        <ul className="folders">
          {groups.map((g) => (
            <li key={g.id} {...dropInto(g.id, g.name)}>
              <Link href={`/saved?group=${g.id}`}>
                <FolderPicture images={picturesOf(inside(g))} />
                <strong className="item-name">{g.name}</strong>
                <span className="muted">{count(inside(g).length, "collection")}</span>
              </Link>
              {groupMenu(g)}
            </li>
          ))}
          {collections.map((c) => (
            <li key={c.id} {...drag(c)}>
              <Link href={`/collections/${c.id}`} draggable={false}>
                <span className="collection-cover">
                  {c.imageIds.slice(0, 4).map((id) => <Cover key={id} image={library.images[id]} />)}
                  {!c.imageIds.length && "No images yet"}
                </span>
                <strong className="item-name">{c.name}</strong>
                <span className="muted">{count(c.imageIds.length, "image")}</span>
              </Link>
              {collectionMenu(c)}
            </li>
          ))}
        </ul>
      ) : (
        <table className="file-table">
          <thead><tr><th scope="col">Name</th><th scope="col">Inside</th><th scope="col">Last changed</th><th><span className="visually-hidden">Actions</span></th></tr></thead>
          <tbody>
            {groups.map((g) => (
              <tr key={g.id} {...dropInto(g.id, g.name)}>
                <td><Link href={`/saved?group=${g.id}`}><Folder size={22} fill="var(--sky)" strokeWidth={1} aria-hidden /> {g.name}</Link></td>
                <td>{count(inside(g).length, "collection")}</td><td />
                <td>{groupMenu(g)}</td>
              </tr>
            ))}
            {collections.map((c) => (
              <tr key={c.id} {...drag(c)}>
                <td><Link href={`/collections/${c.id}`} draggable={false}><span className="file-thumb">{c.imageIds[0] && <Cover image={library.images[c.imageIds[0]]} />}</span> {c.name}</Link></td>
                <td>{count(c.imageIds.length, "image")}</td><td>{dayLabel(c.updatedAt)}</td>
                <td>{collectionMenu(c)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {!open && (
        <section className="overview-part" aria-labelledby="all-saved">
          <h2 id="all-saved">All saved images</h2>
          {library.saved.length > 0 && <p className="muted">{count(library.saved.length, "image")}, shared across all your workspaces.</p>}
          <ImageShelf library={library} place="Saved" images={library.saved.map((e) => library.images[e.imageId])}
            empty={<>Press Save on any picture in <Link href="/discover">Discover</Link> and it lives here, rent free.</>} />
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
            <legend>What should happen to the {count(inside(dialog.group).length, "collection")} inside?</legend>
            <label className="check"><input type="radio" name="contents" value="keep" defaultChecked /> Keep them, without a group</label>
            <label className="check"><input type="radio" name="contents" value="delete" /> Delete them too. This can’t be undone.</label>
          </fieldset>
        </FormDialog>
      )}
      {dialog?.type === "new-collection" && (
        <FormDialog title={open ? `New collection in ${open.name}` : "New collection"} submitLabel="Create" onClose={close}
          change={(l, form) => createCollection(l, nameFrom(form), open?.id ?? (String(form.get("group") ?? "") || null))} onDone={(form) => say(`Created “${nameFrom(form)}”.`)}>
          <NameField />
          {!open && allGroups.length > 0 && (
            <label>Group{" "}
              <select name="group"><option value="">No group</option>{allGroups.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}</select>
            </label>
          )}
        </FormDialog>
      )}
      {dialog?.type === "rename" && <RenameCollection collection={dialog.collection} onClose={close} onDone={say} />}
      {dialog?.type === "delete" && <DeleteCollection collection={dialog.collection} onClose={close} onDone={say} />}
    </>
  );
}
