"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { DeleteCollection, RenameCollection } from "@/components/collection-dialogs";
import { ImageShelf } from "@/components/image-shelf";
import { Empty, LibraryGate, Notice } from "@/components/library-gate";
import { ViewToggle, useView } from "@/components/view-toggle";
import { describeCollection, placeInCollection, removeFromCollection } from "@/lib/collecting";
import { count } from "@/lib/names";
import { useNotice } from "@/lib/use-library";

export function SavedShelf() {
  return (
    <LibraryGate>
      {(library) => (
        <>
          {library.saved.length > 0 && <p className="lead">{count(library.saved.length, "image")}, shared across all your workspaces.</p>}
          <ImageShelf library={library} place="Saved" images={library.saved.map((e) => library.images[e.imageId])}
            empty={<>Press Save on any picture in <Link href="/discover">Discover</Link> and it waits for you here.</>} />
        </>
      )}
    </LibraryGate>
  );
}

export function CollectionShelf({ id }: { id: string }) {
  const [view, setView] = useView("vow:view:images");
  const [dialog, setDialog] = useState<"rename" | "delete" | null>(null);
  const [describing, setDescribing] = useState(false);
  const { notice, say, run } = useNotice();
  const router = useRouter();

  return (
    <LibraryGate>
      {(library) => {
        const collection = library.collections.find((c) => c.id === id);
        if (!collection) {
          return <><h1>Collection</h1><Empty title="Collection not found">It may have been deleted, or it’s in a different browser. <Link href="/collections">See all collections</Link></Empty></>;
        }
        const group = library.groups.find((g) => g.id === collection.groupId);
        const workspace = library.workspaces.find((w) => w.id === collection.workspaceId)?.name;
        return (
          <>
            <nav aria-label="Breadcrumb" className="breadcrumbs">
              <Link href="/collections">Collections</Link>
              {group && <Link href={`/collections?group=${group.id}`}>{group.name}</Link>}
              <span aria-current="page">{collection.name}</span>
            </nav>
            <div className="title-row">
              <h1>{collection.name}</h1>
              <button type="button" className="icon-button" aria-label={`Rename ${collection.name}`} title="Rename" onClick={() => setDialog("rename")}><Pencil size={16} aria-hidden /></button>
              <button type="button" className="icon-button" aria-label={`Delete ${collection.name}`} title="Delete" onClick={() => setDialog("delete")}><Trash2 size={16} aria-hidden /></button>
              <span className="title-tools">
                <ViewToggle view={view} onChange={setView} />
                <Link href="/discover" className="button"><Plus size={16} aria-hidden /> Add more images</Link>
              </span>
            </div>
            {describing ? (
              <form className="describe" onSubmit={(event) => {
                event.preventDefault();
                run((l) => describeCollection(l, id, String(new FormData(event.currentTarget).get("description"))), "Saved the description.");
                setDescribing(false);
              }}>
                <textarea name="description" aria-label="Description" rows={2} maxLength={500} autoFocus defaultValue={collection.description} />
                <button type="submit" className="primary">Save</button>
                <button type="button" onClick={() => setDescribing(false)}>Cancel</button>
              </form>
            ) : (
              <p className="lead">
                {collection.description || <span className="muted">No description yet.</span>}{" "}
                <button type="button" className="text-button" onClick={() => setDescribing(true)}>{collection.description ? "Edit" : "Add one"}</button>
              </p>
            )}
            <p className="muted">{count(collection.imageIds.length, "image")} in workspace “{workspace}”</p>
            <Notice notice={notice} />
            <ImageShelf library={library} place={collection.name} view={view} images={collection.imageIds.map((i) => library.images[i])}
              remove={(l, ids) => removeFromCollection(l, id, ids)} move={(l, imageId, beforeId) => placeInCollection(l, id, imageId, beforeId)}
              empty={<>Find images on <Link href="/discover">Discover</Link>, or add some from <Link href="/saved">Saved</Link>.</>} />
            {dialog === "rename" && <RenameCollection collection={collection} onClose={() => setDialog(null)} onDone={say} />}
            {dialog === "delete" && <DeleteCollection collection={collection} onClose={() => setDialog(null)} onDone={() => router.push(group ? `/collections?group=${group.id}` : "/collections")} />}
          </>
        );
      }}
    </LibraryGate>
  );
}
