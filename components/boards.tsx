"use client";

import { BoardList } from "@/components/board-list";
import { LibraryGate } from "@/components/library-gate";

export function Boards() {
  return <LibraryGate>{(library) => <BoardList library={library} />}</LibraryGate>;
}
