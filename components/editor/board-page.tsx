"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Empty, LibraryGate } from "@/components/library-gate";

// The canvas library only works in a browser, and only this page needs it.
const BoardEditor = dynamic(() => import("@/components/editor/board-editor"), {
  ssr: false,
  loading: () => <><h1 className="visually-hidden">Board</h1><p role="status" className="editor-loading">Opening your board…</p></>,
});

export function BoardPage({ id }: { id: string }) {
  const startWith = useSearchParams().get("item");
  return (
    <LibraryGate title="Board">
      {(library) => {
        const board = library.boards.find((b) => b.id === id);
        if (!board) return <><h1 className="visually-hidden">Board</h1><Empty title="Board not found">It may have been deleted. <Link href="/boards?all">See all boards</Link></Empty></>;
        return <BoardEditor key={id} board={board} library={library} startWith={startWith} />;
      }}
    </LibraryGate>
  );
}
