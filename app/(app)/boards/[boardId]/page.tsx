import type { Metadata } from "next";
import { BoardView } from "@/components/boards";

export const metadata: Metadata = { title: "Board" };

export default async function Page({ params }: { params: Promise<{ boardId: string }> }) {
  return <BoardView id={(await params).boardId} />;
}
