"use client";

import Link from "next/link";
import { BoardPreview } from "@/components/board-preview";
import { Folder } from "@/components/folder";
import { folderColor } from "@/lib/folders";
import { count } from "@/lib/names";
import { sorted } from "@/lib/sorting";
import { useLibrary } from "@/lib/use-library";

/** The newest boards and collections, for people who already have some. */
export function RecentWork() {
  const snapshot = useLibrary();
  if (snapshot.status !== "ready") return null;
  const { library } = snapshot;
  const here = (item: { workspaceId: string }) => item.workspaceId === library.activeId;
  const boards = sorted(library.boards.filter(here), "edited").slice(0, 3);
  const collections = sorted(library.collections.filter((c) => here(c) && c.imageIds.length > 0), "edited").slice(0, 4 - boards.length);
  if (boards.length + collections.length === 0) return null;

  return (
    <section className="recent-work" aria-labelledby="recent-title">
      <h2 id="recent-title">Pick up where you left off</h2>
      <ul>
        {boards.map((b) => (
          <li key={b.id}><Link href={`/boards/${b.id}`}>
            <span className="recent-cover"><BoardPreview board={b} images={library.images} /></span>
            <strong>{b.name}</strong><span>Board, {count(b.elements.length, "item")}</span>
          </Link></li>
        ))}
        {collections.map((c) => (
          <li key={c.id}><Link href={`/collections/${c.id}`}>
            <span className="recent-cover recent-folder"><Folder color={folderColor(c)} images={c.imageIds.slice(0, 3).map((id) => library.images[id])} /></span>
            <strong>{c.name}</strong><span>Collection, {count(c.imageIds.length, "image")}</span>
          </Link></li>
        ))}
      </ul>
    </section>
  );
}
