"use client";

import Link from "next/link";
import { useEffect } from "react";
import { BoardList } from "@/components/board-list";
import { Empty, LibraryGate } from "@/components/library-gate";
import { Folder } from "@/components/folder";
import { PageTop } from "@/components/page-top";
import { folderColor } from "@/lib/folders";
import { count } from "@/lib/names";
import { sorted } from "@/lib/sorting";
import type { Library } from "@/lib/types";
import { changeLibrary } from "@/lib/use-library";
import { switchWorkspace } from "@/lib/workspaces";
import "./collections.css";

export function WorkspaceOverview({ id }: { id: string }) {
  return (
    <LibraryGate title="Workspace">
      {(library) => library.workspaces.some((w) => w.id === id)
        ? <Overview library={library} id={id} />
        : <><h1>Workspace</h1><Empty title="Workspace not found">It may have been deleted. <Link href="/workspaces">See all workspaces</Link></Empty></>}
    </LibraryGate>
  );
}

function Overview({ library, id }: { library: Library; id: string }) {
  const active = library.activeId === id;
  // Opening a workspace means working in it, so new boards and collections land here.
  useEffect(() => {
    if (!active) changeLibrary((l) => switchWorkspace(l, id));
    // Only when it's opened. Switching in another tab later shouldn't be undone.
  }, [id]);
  if (!active) return <p role="status">Opening the workspace…</p>;

  const collections = sorted(library.collections.filter((c) => c.workspaceId === id), "edited");
  return (
    <>
      <nav aria-label="Breadcrumb" className="breadcrumbs"><Link href="/workspaces">Workspaces</Link></nav>
      <PageTop title={library.workspaces.find((w) => w.id === id)!.name} />
      <div className="two-panes">
      <section className="pane folder-pane" aria-labelledby="collections-title">
        <div className="pane-top"><h2 id="collections-title">Collections</h2></div>
        {collections.length === 0
          ? <p>None in this workspace yet. <Link href="/saved">Make one</Link></p>
          : (
            <>
              <ul className="folders">
                {collections.map((c) => (
                  <li key={c.id}>
                    <Link href={`/collections/${c.id}`}>
                      <Folder color={folderColor(c)} images={c.imageIds.slice(0, 3).map((i) => library.images[i])} />
                      <strong className="item-name">{c.name}</strong>
                      <span className="muted">{c.imageIds.length ? count(c.imageIds.length, "image") : "No images yet"}</span>
                    </Link>
                  </li>
                ))}
              </ul>
              <p><Link href="/saved">All collections</Link></p>
            </>
          )}
      </section>
      <section className="pane-column" aria-labelledby="boards-title"><BoardList library={library} /></section>
      </div>
    </>
  );
}
