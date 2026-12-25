"use client";

import { BoardList } from "@/components/board-list";
import { LibraryGate } from "@/components/library-gate";

export function Boards() {
  return <LibraryGate title="Boards">{(library) => <BoardList library={library} title="Boards" />}</LibraryGate>;
}
