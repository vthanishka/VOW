"use client";

import Link from "next/link";
import { useEffect } from "react";
import { BoardList } from "@/components/board-list";
import { Empty, LibraryGate } from "@/components/library-gate";
import { Cover } from "@/components/picture";
import { count } from "@/lib/names";
import { sorted } from "@/lib/sorting";
import type { Library } from "@/lib/types";
import { changeLibrary } from "@/lib/use-library";
import { switchWorkspace } from "@/lib/workspaces";
import "./collections.css";

export function WorkspaceOverview({ id }: { id: string }) {
  return (
    <LibraryGate>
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
      <h1>{library.workspaces.find((w) => w.id === id)!.name}</h1>
      <section className="overview-part" aria-labelledby="boards-title">
        <h2 id="boards-title">Boards</h2>
        <BoardList library={library} />
      </section>
      <section className="overview-part" aria-labelledby="collections-title">
        <h2 id="collections-title">Collections</h2>
        {collections.length === 0
          ? <p>None in this workspace yet. <Link href="/collections">Make one</Link></p>
          : (
            <>
              <ul className="folders">
                {collections.slice(0, 5).map((c) => (
                  <li key={c.id}>
                    <Link href={`/collections/${c.id}`}>
                      <span className="collection-cover">
                        {c.imageIds.slice(0, 4).map((i) => <Cover key={i} image={library.images[i]} />)}
                        {!c.imageIds.length && "No images yet"}
                      </span>
                      <strong className="item-name">{c.name}</strong>
                      <span className="muted">{count(c.imageIds.length, "image")}</span>
                    </Link>
                  </li>
                ))}
              </ul>
              <p><Link href="/collections">All collections</Link></p>
            </>
          )}
      </section>
    </>
  );
}
