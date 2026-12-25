"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect } from "react";
import { BoardList } from "@/components/board-list";
import { LibraryGate } from "@/components/library-gate";
import { sorted } from "@/lib/sorting";
import type { Library } from "@/lib/types";

/** Goes straight to the board you last worked on. The arrow there leads to all of them. */
export function Boards() {
  const all = useSearchParams().has("all");
  return <LibraryGate title="Boards">{(library) => <Opening library={library} all={all} />}</LibraryGate>;
}

function Opening({ library, all }: { library: Library; all: boolean }) {
  const router = useRouter();
  const latest = all ? undefined : sorted(library.boards.filter((b) => b.workspaceId === library.activeId), "edited")[0]?.id;
  useEffect(() => {
    if (latest) router.replace(`/boards/${latest}`);
  }, [latest, router]);
  if (latest) return <div className="pane mat mat-green boards-table"><h1 className="visually-hidden">Boards</h1><p role="status" className="visually-hidden">Opening your board…</p></div>;
  return <BoardList library={library} title="Boards" />;
}
